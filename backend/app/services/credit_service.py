from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, or_, text
from typing import Optional, List, Dict, Any
from datetime import datetime

from app.models.credit import CreditLedger, CreditTarget, TxnType
from app.models.user import Profile, UserRole
from app.models.skill_catalog import SkillCatalog
from app.models.assignment import Assignment, AssignmentStatus
from app.models.course import Course, CourseSkillMap


def _quarter_number(period: Optional[str]) -> Optional[int]:
    if not period:
        return None
    p = period.strip().upper()
    if p in ("Q1", "Q2", "Q3", "Q4"):
        return int(p[1])
    return None


async def get_effective_user_target(
    db: AsyncSession,
    user_id: str,
    team: Optional[str],
    department: Optional[str],
    year: int,
    period: Optional[str] = "annual"
) -> tuple[int, str, Optional[str]]:
    """
    Returns (target_credits, target_source, target_id)
    Logic:
    1. Team Base Split: If user is in a team with a team target, the team target
       is split equally among all members: base_split = round(team_target / member_count).
    2. Individual Credit Added: If the user has an individual target, it is ADDED
       to their base team share: total_target = base_split + custom_individual_target.
    """
    norm_period = (period or "annual").strip()

    # 1. Custom Individual Target
    stmt_ind = select(CreditTarget).where(
        CreditTarget.year == year,
        CreditTarget.period == norm_period,
        CreditTarget.scope_type.in_(["individual", "user"]),
        CreditTarget.scope_value == user_id
    )
    res_ind = await db.execute(stmt_ind)
    target_ind = res_ind.scalar_one_or_none()
    custom_val = target_ind.target_credits if target_ind is not None else 0
    ind_id = target_ind.id if target_ind is not None else None

    # 2. Team Target Split
    base_split = 0
    team_id = None
    if team and team.strip():
        t_name = team.strip()
        stmt_team = select(CreditTarget).where(
            CreditTarget.year == year,
            CreditTarget.period == norm_period,
            CreditTarget.scope_type == "team",
            CreditTarget.scope_value == t_name
        )
        res_team = await db.execute(stmt_team)
        target_team = res_team.scalar_one_or_none()
        if target_team is not None:
            team_id = target_team.id
            r_members = await db.execute(
                select(Profile.id).where(Profile.is_active == True, Profile.team == t_name)
            )
            team_member_ids = r_members.scalars().all()
            if team_member_ids:
                base_split = round(target_team.target_credits / len(team_member_ids))

    total_target = base_split + custom_val
    eff_id = ind_id or team_id

    if custom_val > 0 and base_split > 0:
        return total_target, "team_plus_individual", eff_id
    elif custom_val > 0:
        return total_target, "individual", eff_id
    elif base_split > 0:
        return total_target, "team_split", eff_id
    else:
        return 0, "none", None


async def get_user_credits_breakdown(
    db: AsyncSession,
    user_id: str,
    year: int,
    period: Optional[str] = "annual"
) -> Dict[str, Any]:
    """
    Calculates:
    - Course credits: net credits from CreditLedger for (year, period)
    - Skill credits: sum of credits for skills achieved by the user
    - Total credits
    - Completed courses count
    - Achieved skills list with competency scores
    """
    q_num = _quarter_number(period)

    # 1. Course credits from ledger
    ledger_filters = [
        CreditLedger.user_id == user_id,
        CreditLedger.year == year
    ]
    if q_num is not None:
        ledger_filters.append(func.quarter(CreditLedger.created_at) == q_num)

    stmt_ledger = select(func.coalesce(func.sum(CreditLedger.credits), 0)).where(*ledger_filters)
    res_ledger = await db.execute(stmt_ledger)
    course_credits = max(0, int(res_ledger.scalar() or 0))

    # 2. Completed courses count
    course_filters = [
        Assignment.user_id == user_id,
        Assignment.status == AssignmentStatus.approved,
        func.year(Assignment.completed_at) == year
    ]
    if q_num is not None:
        course_filters.append(func.quarter(Assignment.completed_at) == q_num)

    stmt_courses = select(func.count(Assignment.id)).where(*course_filters)
    res_courses = await db.execute(stmt_courses)
    completed_courses = int(res_courses.scalar() or 0)

    # 3. Skills achieved from user_skills view
    stmt_skills = text("""
        SELECT us.skill_name, us.score, us.evidence_count, us.last_earned_at,
               COALESCE(sc.credits, 10) as predefined_credits, sc.id as skill_id
        FROM user_skills us
        LEFT JOIN skill_catalog sc ON LOWER(sc.name) = LOWER(us.skill_name)
        WHERE us.user_id = :uid
    """)
    res_skills = await db.execute(stmt_skills, {"uid": user_id})
    skill_rows = res_skills.fetchall()

    achieved_skills = []
    skill_credits = 0
    seen_skills = set()
    for row in skill_rows:
        s_name = row[0]
        s_score = float(row[1]) if row[1] is not None else 0.0
        e_count = int(row[2]) if row[2] is not None else 0
        l_earned = row[3]
        s_credits = int(row[4]) if row[4] is not None else 10
        s_id = row[5]

        if s_name.lower() not in seen_skills:
            seen_skills.add(s_name.lower())
            skill_credits += s_credits

        achieved_skills.append({
            "skill_id": s_id,
            "skill_name": s_name,
            "score": round(s_score, 2),
            "credits": s_credits,
            "evidence_count": e_count,
            "last_earned_at": l_earned.isoformat() if l_earned else None
        })

    total_credits = course_credits + skill_credits

    return {
        "course_credits": course_credits,
        "skill_credits": skill_credits,
        "total_credits": total_credits,
        "completed_courses_count": completed_courses,
        "achieved_skills_count": len(achieved_skills),
        "achieved_skills": achieved_skills
    }


async def get_all_targets_overview(
    db: AsyncSession,
    year: int,
    period: Optional[str] = "annual"
) -> Dict[str, Any]:
    """
    Full real-time overview of Credit Targets, Team-wise progress, and Individual-wise progress.
    1. Team target is split equally across all members (500 / 3 = 167 each).
    2. Any custom individual target is ADDED to that member's allocation (167 + 100 = 267).
    3. The team's total target is base team credits PLUS all individual custom credits added (500 + 100 = 600).
    """
    norm_period = (period or "annual").strip()

    # 1. Fetch all active users with roles
    stmt_users = select(Profile).where(Profile.is_active == True).order_by(Profile.full_name)
    res_users = await db.execute(stmt_users)
    active_users = res_users.scalars().all()

    # User roles lookup
    res_roles = await db.execute(select(UserRole))
    all_roles = res_roles.scalars().all()
    user_roles_map = {}
    for r in all_roles:
        val = r.role.value if hasattr(r.role, "value") else str(r.role)
        user_roles_map.setdefault(r.user_id, []).append(val)

    # 2. Fetch all targets for this year and period
    stmt_targets = select(CreditTarget).where(
        CreditTarget.year == year,
        CreditTarget.period == norm_period,
        CreditTarget.scope_type.in_(["team", "individual", "user"])
    )
    res_targets = await db.execute(stmt_targets)
    all_targets = res_targets.scalars().all()

    custom_ind_map = {}
    custom_team_map = {}
    for t in all_targets:
        if t.scope_type in ("individual", "user"):
            custom_ind_map[t.scope_value or ""] = t
        elif t.scope_type == "team":
            custom_team_map[t.scope_value or ""] = t

    # 3. Compute distinct teams
    teams_set = set()
    for u in active_users:
        if u.team and u.team.strip():
            teams_set.add(u.team.strip())
    available_teams = sorted(list(teams_set))

    # 4. Precalculate Team-splits and member allocations
    user_allocations: Dict[str, Dict[str, Any]] = {}
    teams_computed: Dict[str, Dict[str, Any]] = {}

    for t_name in available_teams:
        team_members = [u for u in active_users if u.team == t_name]
        member_count = len(team_members)

        team_target_obj = custom_team_map.get(t_name)
        base_team_credits = team_target_obj.target_credits if team_target_obj else 0
        base_split = round(base_team_credits / member_count) if (team_target_obj and member_count > 0) else 0

        sum_custom = sum(custom_ind_map[m.id].target_credits for m in team_members if m.id in custom_ind_map)
        custom_count = sum(1 for m in team_members if m.id in custom_ind_map)

        # Team total target incorporates the base team credits + all individual credits added
        team_total_target = (base_team_credits + sum_custom) if team_target_obj else sum_custom
        has_custom_t = bool(team_target_obj)
        t_id = team_target_obj.id if team_target_obj else None

        teams_computed[t_name] = {
            "target_credits": team_total_target,
            "base_target_credits": base_team_credits,
            "has_custom_target": has_custom_t,
            "target_id": t_id,
            "base_split": base_split,
            "sum_custom": sum_custom,
            "custom_count": custom_count,
            "member_count": member_count,
        }

        for m in team_members:
            ind_t = custom_ind_map.get(m.id)
            custom_val = ind_t.target_credits if ind_t else 0
            ind_target_id = ind_t.id if ind_t else None

            # User target = base split from team + individual credit added!
            user_target = base_split + custom_val

            if custom_val > 0 and base_split > 0:
                u_source = "team_plus_individual"
                u_has_custom = True
                eff_id = ind_target_id
            elif custom_val > 0:
                u_source = "individual"
                u_has_custom = True
                eff_id = ind_target_id
            elif base_split > 0:
                u_source = "team_split"
                u_has_custom = False
                eff_id = t_id
            else:
                u_source = "none"
                u_has_custom = False
                eff_id = None

            user_allocations[m.id] = {
                "target_credits": user_target,
                "base_split": base_split,
                "custom_credits": custom_val,
                "target_source": u_source,
                "target_id": eff_id,
                "has_custom_target": u_has_custom
            }

    # Handle users with no team assigned
    for u in active_users:
        if u.id not in user_allocations:
            if u.id in custom_ind_map:
                ind_t = custom_ind_map[u.id]
                user_allocations[u.id] = {
                    "target_credits": ind_t.target_credits,
                    "base_split": 0,
                    "custom_credits": ind_t.target_credits,
                    "target_source": "individual",
                    "target_id": ind_t.id,
                    "has_custom_target": True
                }
            else:
                user_allocations[u.id] = {
                    "target_credits": 0,
                    "base_split": 0,
                    "custom_credits": 0,
                    "target_source": "none",
                    "target_id": None,
                    "has_custom_target": False
                }

    # 5. Compute per-user progress and breakdown
    individuals = []
    total_credits_awarded = 0

    for u in active_users:
        u_role = user_roles_map.get(u.id, ["employee"])[0]
        breakdown = await get_user_credits_breakdown(db, u.id, year, norm_period)
        alloc = user_allocations.get(u.id, {
            "target_credits": 0,
            "base_split": 0,
            "custom_credits": 0,
            "target_source": "none",
            "target_id": None,
            "has_custom_target": False
        })
        target_credits = alloc["target_credits"]
        target_source = alloc["target_source"]
        target_id = alloc["target_id"]
        has_custom = alloc["has_custom_target"]

        progress_pct = round((breakdown["total_credits"] / max(1, target_credits)) * 100, 1)

        if breakdown["total_credits"] >= target_credits and target_credits > 0:
            status = "completed"
        elif progress_pct >= 50:
            status = "on_track"
        elif breakdown["total_credits"] > 0:
            status = "in_progress"
        else:
            status = "not_started"

        total_credits_awarded += breakdown["total_credits"]

        individuals.append({
            "user_id": u.id,
            "full_name": u.full_name or u.email,
            "email": u.email,
            "role": u_role,
            "department": u.department,
            "team": u.team,
            "target_credits": target_credits,
            "base_split": alloc["base_split"],
            "custom_credits": alloc["custom_credits"],
            "has_custom_target": has_custom,
            "target_id": target_id,
            "target_source": target_source,
            "course_credits": breakdown["course_credits"],
            "skill_credits": breakdown["skill_credits"],
            "total_credits": breakdown["total_credits"],
            "progress_pct": progress_pct,
            "completed_courses_count": breakdown["completed_courses_count"],
            "achieved_skills_count": breakdown["achieved_skills_count"],
            "achieved_skills": breakdown["achieved_skills"],
            "status": status
        })

    # 6. Compute Team-wise aggregations
    teams_data = []
    for t_name in available_teams:
        team_members = [ind for ind in individuals if ind["team"] == t_name]
        member_count = len(team_members)
        t_meta = teams_computed.get(t_name, {
            "target_credits": 0,
            "base_target_credits": 0,
            "has_custom_target": False,
            "target_id": None,
            "base_split": 0,
            "sum_custom": 0,
            "custom_count": 0,
            "member_count": member_count,
        })

        t_target_credits = t_meta["target_credits"]
        has_custom_t = t_meta["has_custom_target"]
        t_id = t_meta["target_id"]

        t_course_credits = sum(m["course_credits"] for m in team_members)
        t_skill_credits = sum(m["skill_credits"] for m in team_members)
        t_total_credits = sum(m["total_credits"] for m in team_members)
        t_progress = round((t_total_credits / max(1, t_target_credits)) * 100, 1)

        teams_data.append({
            "team_name": t_name,
            "target_credits": t_target_credits,
            "base_target_credits": t_meta["base_target_credits"],
            "has_custom_target": has_custom_t,
            "target_id": t_id,
            "course_credits": t_course_credits,
            "skill_credits": t_skill_credits,
            "total_credits": t_total_credits,
            "progress_pct": t_progress,
            "member_count": member_count,
            "base_split": t_meta["base_split"],
            "sum_custom": t_meta["sum_custom"],
            "custom_count": t_meta["custom_count"],
            "members": [
                {
                    "user_id": m["user_id"],
                    "full_name": m["full_name"],
                    "email": m["email"],
                    "role": m["role"],
                    "course_credits": m["course_credits"],
                    "skill_credits": m["skill_credits"],
                    "total_credits": m["total_credits"],
                    "target_credits": m["target_credits"],
                    "base_split": m["base_split"],
                    "custom_credits": m["custom_credits"],
                    "target_source": m["target_source"],
                    "has_custom_target": m["has_custom_target"],
                    "progress_pct": m["progress_pct"]
                }
                for m in team_members
            ]
        })

    return {
        "year": year,
        "period": norm_period,
        "total_credits_awarded": total_credits_awarded,
        "total_active_users": len(active_users),
        "available_teams": available_teams,
        "available_users": [
            {
                "id": u.id,
                "full_name": u.full_name or u.email,
                "email": u.email,
                "department": u.department,
                "team": u.team,
                "role": user_roles_map.get(u.id, ["employee"])[0]
            }
            for u in active_users
        ],
        "teams": teams_data,
        "individuals": individuals
    }
