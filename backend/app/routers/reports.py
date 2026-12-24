import csv
import io
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy.sql import func, text

from app.database import get_db
from app.auth.deps import get_current_user, require_manager_or_admin
from app.models.user import Profile, AppRole
from app.models.assignment import Assignment, AssignmentStatus
from app.models.credit import CreditLedger, CreditTarget

router = APIRouter(prefix="/reports", tags=["reports"])

@router.get("/dashboard-stats")
async def get_dashboard_stats(
    period: Optional[str] = "annual",
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    year = datetime.now().year
    today = date.today()
    norm_period = (period or "annual").strip()

    # Admins get consolidated organization-wide stats instead of personal ones
    is_admin_user = any(r.role == AppRole.admin for r in current_user.roles)
    if is_admin_user:
        from app.models.evidence import Evidence, EvidenceStatus
        from app.models.course import Course

        org_total = (await db.execute(select(func.count(Assignment.id)))).scalar() or 0
        org_completed = (await db.execute(select(func.count(Assignment.id)).where(Assignment.status == AssignmentStatus.approved))).scalar() or 0
        org_inprog = (await db.execute(select(func.count(Assignment.id)).where(Assignment.status.in_([AssignmentStatus.in_progress, AssignmentStatus.submitted])))).scalar() or 0
        org_overdue = (await db.execute(select(func.count(Assignment.id)).where(Assignment.deadline < today, Assignment.status != AssignmentStatus.approved))).scalar() or 0
        org_credits = int((await db.execute(select(func.coalesce(func.sum(CreditLedger.credits), 0)).where(CreditLedger.year == year))).scalar() or 0)
        total_users = (await db.execute(select(func.count(Profile.id)).where(Profile.is_active == True))).scalar() or 0
        total_courses = (await db.execute(select(func.count(Course.id)).where(Course.is_published == True))).scalar() or 0
        pending_appr = (await db.execute(select(func.count(Evidence.id)).where(Evidence.status == EvidenceStatus.pending))).scalar() or 0

        return {
            "total": org_total,
            "completed": org_completed,
            "inProgress": org_inprog,
            "credits": max(0, org_credits),
            "overdue": org_overdue,
            "target": 0,
            "streak": 0,
            "scope": "organization",
            "total_users": total_users,
            "total_courses": total_courses,
            "pending_approvals": pending_appr,
            "completion_rate": round((org_completed / org_total) * 100) if org_total else 0,
        }

    # 1. Total assignments count
    stmt_total = select(func.count(Assignment.id)).where(Assignment.user_id == current_user.id)
    res_total = await db.execute(stmt_total)
    total_assignments = res_total.scalar() or 0
    
    # 2. Approved/completed assignments count
    stmt_completed = select(func.count(Assignment.id)).where(
        Assignment.user_id == current_user.id,
        Assignment.status == AssignmentStatus.approved
    )
    res_completed = await db.execute(stmt_completed)
    completed_assignments = res_completed.scalar() or 0
    
    # 3. In progress / submitted assignments count
    stmt_inprogress = select(func.count(Assignment.id)).where(
        Assignment.user_id == current_user.id,
        Assignment.status.in_([AssignmentStatus.in_progress, AssignmentStatus.submitted])
    )
    res_inprogress = await db.execute(stmt_inprogress)
    inprogress_assignments = res_inprogress.scalar() or 0
    
    # 4. Credits breakdown (Course credits + Skill credits)
    from app.services.credit_service import get_user_credits_breakdown, get_effective_user_target
    breakdown = await get_user_credits_breakdown(db, current_user.id, year, period=norm_period)
    credits_earned = breakdown["total_credits"]
    course_credits = breakdown["course_credits"]
    skill_credits = breakdown["skill_credits"]
    
    # 5. Overdue assignments count
    stmt_overdue = select(func.count(Assignment.id)).where(
        Assignment.user_id == current_user.id,
        Assignment.deadline < today,
        Assignment.status != AssignmentStatus.approved
    )
    res_overdue = await db.execute(stmt_overdue)
    overdue_assignments = res_overdue.scalar() or 0
    
    # 6. Effective credit target for current year & period
    target_credits, target_source, _ = await get_effective_user_target(
        db=db,
        user_id=current_user.id,
        team=current_user.team,
        department=current_user.department,
        year=year,
        period=norm_period
    )
    
    # 7. Streak: consecutive ISO weeks ending this week with at least one completion
    res_weeks = await db.execute(
        text(
            "SELECT DISTINCT YEARWEEK(completed_at, 1) AS yw "
            "FROM assignments "
            "WHERE user_id = :uid AND status = 'approved' AND completed_at IS NOT NULL "
            "ORDER BY yw DESC"
        ),
        {"uid": current_user.id}
    )
    week_list = [row[0] for row in res_weeks.all()]

    streak = 0
    if week_list:
        # Convert YEARWEEK(x,1) to Monday of that ISO week and compare
        current_monday = today - timedelta(days=today.weekday())
        for i, yw in enumerate(week_list):
            yr, wk = yw // 100, yw % 100
            try:
                wk_monday = date.fromisocalendar(yr, wk, 1)
            except ValueError:
                break
            expected_monday = current_monday - timedelta(weeks=i)
            if wk_monday == expected_monday:
                streak += 1
            else:
                break

    return {
        "total": total_assignments,
        "completed": completed_assignments,
        "inProgress": inprogress_assignments,
        "credits": int(credits_earned),
        "courseCredits": int(course_credits),
        "skillCredits": int(skill_credits),
        "overdue": overdue_assignments,
        "target": target_credits,
        "targetSource": target_source,
        "streak": streak
    }

@router.get("/skills")
async def get_user_skills(
    user_id: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)
    is_manager_or_admin = is_admin or is_manager

    if user_id and user_id != current_user.id:
        if not is_manager_or_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to view other user's skills"
            )
        # Managers may only view skills of their own direct reports
        if not is_admin:
            stmt_check = select(Profile.id).where(
                Profile.id == user_id,
                Profile.reporting_manager_id == current_user.id
            )
            res_check = await db.execute(stmt_check)
            if not res_check.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Not authorized to view this user's skills"
                )

    target_user_id = user_id or current_user.id
    
    # Execute query against user_skills view joined with skill_catalog
    query_str = """
        SELECT us.user_id, us.skill_name, us.score, us.skill_family, us.skill_category, 
               us.evidence_count, us.last_earned_at, COALESCE(sc.credits, 10) as credits
        FROM user_skills us
        LEFT JOIN skill_catalog sc ON LOWER(sc.name) = LOWER(us.skill_name)
        WHERE us.user_id = :user_id
    """
    res = await db.execute(text(query_str), {"user_id": target_user_id})
    rows = res.all()
    
    # Map row tuples to dictionaries
    keys = ["user_id", "skill_name", "score", "skill_family", "skill_category", "evidence_count", "last_earned_at", "credits"]
    return [dict(zip(keys, row)) for row in rows]

@router.get("/team")
async def get_manager_team(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    # Fetch profiles that report to current user
    stmt = select(Profile).where(Profile.reporting_manager_id == current_user.id).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    profiles = res.scalars().all()
    
    result = []
    for p in profiles:
        roles = [r.role.value for r in p.roles]
        result.append({
            "id": p.id,
            "email": p.email,
            "full_name": p.full_name,
            "employee_code": p.employee_code,
            "department": p.department,
            "team": p.team,
            "role_title": p.role_title,
            "reporting_manager_id": p.reporting_manager_id,
            "is_active": p.is_active,
            "created_at": p.created_at,
            "updated_at": p.updated_at,
            "roles": roles
        })
    return result


@router.get("/team-skills")
async def get_team_skills(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    if is_admin:
        res = await db.execute(text("SELECT * FROM user_skills"))
    else:
        # Managers see only their direct reports' skills
        res = await db.execute(
            text(
                "SELECT us.* FROM user_skills us"
                " JOIN profiles p ON p.id = us.user_id"
                " WHERE p.reporting_manager_id = :manager_id"
            ),
            {"manager_id": current_user.id}
        )

    rows = res.all()
    keys = ["user_id", "skill_name", "score", "skill_family", "skill_category", "evidence_count", "last_earned_at"]
    return [dict(zip(keys, row)) for row in rows]


@router.get("/leaderboard")
async def get_leaderboard(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    year = datetime.now().year
    stmt = (
        select(
            Profile.id.label("user_id"),
            Profile.full_name,
            Profile.email,
            func.coalesce(func.sum(CreditLedger.credits), 0).label("credits")
        )
        .outerjoin(CreditLedger, (CreditLedger.user_id == Profile.id) & (CreditLedger.year == year))
        .where(Profile.is_active == True)
        .group_by(Profile.id, Profile.full_name, Profile.email)
        .order_by(func.coalesce(func.sum(CreditLedger.credits), 0).desc())
        .limit(20)
    )
    res = await db.execute(stmt)
    rows = res.all()
    return [
        {"user_id": r[0], "full_name": r[1], "email": r[2], "credits": int(r[3])}
        for r in rows
    ]


@router.get("/badges")
async def get_my_badges(
    user_id: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.badge import Badge, UserBadge, CriteriaType
    from app.services.badges import maybe_award_badges
    from app.services.credit_service import get_user_credits_breakdown

    target_user_id = current_user.id
    if user_id and user_id != current_user.id:
        user_roles = {
            r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower()
            for r in current_user.roles
        }
        if "admin" in user_roles or "manager" in user_roles:
            target_user_id = user_id

    # 1. Dynamically evaluate and award any newly qualified badges
    try:
        await maybe_award_badges(db, target_user_id)
    except Exception:
        pass

    # 2. Get user's current progress metrics
    year = datetime.now().year
    breakdown = await get_user_credits_breakdown(db, target_user_id, year)
    total_credits = breakdown.get("total_credits", 0)
    total_completed = breakdown.get("completed_courses_count", 0)
    total_skills = breakdown.get("achieved_skills_count", 0)

    # 3. Fetch all active badges
    stmt_b = select(Badge).where(Badge.is_active == True).order_by(Badge.criteria_value.asc())
    badges_res = await db.execute(stmt_b)
    all_badges = badges_res.scalars().all()

    # 4. Fetch awarded user badges
    stmt_ub = select(UserBadge).where(UserBadge.user_id == target_user_id)
    ub_res = await db.execute(stmt_ub)
    awarded_map = {ub.badge_id: ub for ub in ub_res.scalars().all()}

    output = []
    for b in all_badges:
        c_type = b.criteria_type
        c_type_str = c_type.value if hasattr(c_type, "value") else str(c_type)

        # Current progress towards this badge
        if c_type == CriteriaType.credits or c_type_str == "credits":
            curr = total_credits
        elif c_type == CriteriaType.completions or c_type_str == "completions":
            curr = total_completed
        elif c_type == CriteriaType.skill or c_type_str == "skill":
            curr = total_skills
        else:
            curr = 0

        thresh = b.criteria_value or 0
        ub = awarded_map.get(b.id)
        is_unlocked = (ub is not None) or (thresh > 0 and curr >= thresh)

        progress_pct = 100.0 if is_unlocked else min(100.0, round((curr / max(1, thresh)) * 100, 1))
        needed = 0 if is_unlocked else max(0, thresh - curr)

        tier_str = b.tier.value if hasattr(b.tier, "value") else str(b.tier)

        output.append({
            "id": ub.id if ub else b.id,
            "badge_id": b.id,
            "name": b.name,
            "description": b.description or "",
            "icon": b.icon or "🏅",
            "tier": tier_str,
            "criteria_type": c_type_str,
            "criteria_value": thresh,
            "current_value": curr,
            "unlocked": is_unlocked,
            "progress_pct": progress_pct,
            "needed_value": needed,
            "awarded_at": ub.awarded_at.isoformat() if ub and ub.awarded_at else None,
            "awarded_by": ub.awarded_by if ub else None,
        })

    # Sort: unlocked first, then highest progress locked
    output.sort(key=lambda x: (not x["unlocked"], -x["progress_pct"], x["criteria_value"]))
    return output


def _safe_export_cell(v) -> str:
    """Neutralise spreadsheet formula injection in exported cells."""
    s = "" if v is None else str(v)
    if s[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


@router.get("/export")
async def export_report(
    type: str = Query("assignments", description="assignments | skills | credits"),
    format: str = Query("csv", description="csv | xlsx"),
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Export reports as CSV or Excel (admin/manager)."""
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    if type == "assignments":
        if is_admin:
            rows = await db.execute(text(
                "SELECT a.id, p.full_name, p.email, c.name AS course, "
                "a.status, a.deadline, a.completed_at, a.source, a.reason "
                "FROM assignments a "
                "JOIN profiles p ON p.id = a.user_id "
                "JOIN courses c ON c.id = a.course_id "
                "ORDER BY a.created_at DESC"
            ))
        else:
            rows = await db.execute(text(
                "SELECT a.id, p.full_name, p.email, c.name AS course, "
                "a.status, a.deadline, a.completed_at, a.source, a.reason "
                "FROM assignments a "
                "JOIN profiles p ON p.id = a.user_id "
                "JOIN courses c ON c.id = a.course_id "
                "WHERE p.reporting_manager_id = :mid "
                "ORDER BY a.created_at DESC"
            ), {"mid": current_user.id})
        headers = ["id", "full_name", "email", "course", "status", "deadline", "completed_at", "source", "reason"]

    elif type == "skills":
        if is_admin:
            rows = await db.execute(text(
                "SELECT us.user_id, p.full_name, p.email, us.skill_name, "
                "us.score, us.skill_family, us.skill_category, us.evidence_count, us.last_earned_at "
                "FROM user_skills us JOIN profiles p ON p.id = us.user_id "
                "ORDER BY p.full_name, us.skill_name"
            ))
        else:
            rows = await db.execute(text(
                "SELECT us.user_id, p.full_name, p.email, us.skill_name, "
                "us.score, us.skill_family, us.skill_category, us.evidence_count, us.last_earned_at "
                "FROM user_skills us JOIN profiles p ON p.id = us.user_id "
                "WHERE p.reporting_manager_id = :mid "
                "ORDER BY p.full_name, us.skill_name"
            ), {"mid": current_user.id})
        headers = ["user_id", "full_name", "email", "skill_name", "score", "skill_family", "skill_category", "evidence_count", "last_earned_at"]

    elif type == "credits":
        if is_admin:
            rows = await db.execute(text(
                "SELECT cl.id, p.full_name, p.email, c.name AS course, "
                "cl.credits, cl.txn_type, cl.year, cl.note, cl.created_at "
                "FROM credit_ledger cl "
                "JOIN profiles p ON p.id = cl.user_id "
                "LEFT JOIN courses c ON c.id = cl.course_id "
                "ORDER BY cl.created_at DESC"
            ))
        else:
            rows = await db.execute(text(
                "SELECT cl.id, p.full_name, p.email, c.name AS course, "
                "cl.credits, cl.txn_type, cl.year, cl.note, cl.created_at "
                "FROM credit_ledger cl "
                "JOIN profiles p ON p.id = cl.user_id "
                "LEFT JOIN courses c ON c.id = cl.course_id "
                "WHERE p.reporting_manager_id = :mid "
                "ORDER BY cl.created_at DESC"
            ), {"mid": current_user.id})
        headers = ["id", "full_name", "email", "course", "credits", "txn_type", "year", "note", "created_at"]

    else:
        raise HTTPException(status_code=400, detail="Invalid type. Use: assignments, skills, credits")

    data = [list(row) for row in rows.all()]
    safe_cell = _safe_export_cell

    if format == "xlsx":
        try:
            import openpyxl
            from openpyxl.styles import Font
        except ImportError:
            raise HTTPException(status_code=500, detail="openpyxl not installed; use format=csv")

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = type.capitalize()
        ws.append(headers)
        for cell in ws[1]:
            cell.font = Font(bold=True)
        for row in data:
            ws.append([safe_cell(v) for v in row])

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        filename = f"{type}_export_{date.today()}.xlsx"
        return StreamingResponse(
            buf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    # Default: CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    for row in data:
        writer.writerow([safe_cell(v) for v in row])
    output.seek(0)
    filename = f"{type}_export_{date.today()}.csv"
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8-sig")),  # utf-8-sig for Excel CSV compatibility
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
