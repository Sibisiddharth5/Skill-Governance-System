from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy.sql import func
from typing import List, Optional
import uuid
import asyncio
from datetime import datetime

from app.database import get_db
from app.auth.deps import require_admin, require_manager_or_admin
from app.models.user import Profile, UserRole, AppRole
from app.models.audit import AuditLog
from app.models.credit import CreditLedger, CreditTarget, TxnType
from app.schemas.credit import CreditTargetSchema, CreditTargetCreate
from app.services.credit_service import get_all_targets_overview, get_effective_user_target
from app.audit_hook import log_audit_action

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/audit")
async def get_audit_logs(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(AuditLog)
        .options(selectinload(AuditLog.actor))
        .order_by(AuditLog.created_at.desc())
        .limit(200)
    )
    res = await db.execute(stmt)
    logs = res.scalars().all()
    return [
        {
            "id": log.id,
            "actor_id": log.actor_id,
            "actor_name": log.actor.full_name if log.actor else None,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "before_data": log.before_data,
            "after_data": log.after_data,
            "created_at": log.created_at,
        }
        for log in logs
    ]


@router.get("/targets", response_model=List[CreditTargetSchema])
async def list_credit_targets(
    year: Optional[int] = None,
    period: Optional[str] = None,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(CreditTarget)
        .where(CreditTarget.scope_type.in_(["team", "individual", "user"]))
        .order_by(CreditTarget.year.desc(), CreditTarget.period.asc(), CreditTarget.scope_type.asc())
    )
    if year:
        stmt = stmt.where(CreditTarget.year == year)
    if period:
        stmt = stmt.where(CreditTarget.period == period.strip())
    res = await db.execute(stmt)
    targets = res.scalars().all()

    # Preload users for labeling individuals
    user_ids = [t.scope_value for t in targets if t.scope_type in ("individual", "user") and t.scope_value]
    user_map = {}
    if user_ids:
        r_u = await db.execute(select(Profile).where(Profile.id.in_(user_ids)))
        for u in r_u.scalars().all():
            user_map[u.id] = u

    # Preload all active users for team progress
    r_all_u = await db.execute(select(Profile).where(Profile.is_active == True))
    all_users = r_all_u.scalars().all()

    # Preload ledger credits by user for target years
    years = list({t.year for t in targets})
    ledger_credits_by_user_year = {}
    if years:
        r_led = await db.execute(
            select(CreditLedger.user_id, CreditLedger.year, func.sum(CreditLedger.credits))
            .where(CreditLedger.year.in_(years))
            .group_by(CreditLedger.user_id, CreditLedger.year)
        )
        for uid, yr, cr in r_led.all():
            ledger_credits_by_user_year[(uid, yr)] = max(0, int(cr or 0))

    output = []
    for t in targets:
        scope_lbl = t.scope_value or "—"
        earned = 0
        m_count = 1

        if t.scope_type in ("individual", "user"):
            u = user_map.get(t.scope_value)
            scope_lbl = f"{u.full_name} ({u.email})" if u else (t.scope_value or "Unknown User")
            earned = ledger_credits_by_user_year.get((t.scope_value, t.year), 0)
            m_count = 1
        elif t.scope_type == "team":
            scope_lbl = f"Team: {t.scope_value}"
            team_members = [u for u in all_users if u.team == t.scope_value]
            m_count = len(team_members)
            earned = sum(ledger_credits_by_user_year.get((u.id, t.year), 0) for u in team_members)
        else:
            continue

        pct = round((earned / max(1, t.target_credits)) * 100, 1)

        output.append(CreditTargetSchema(
            id=t.id,
            scope_type=t.scope_type,
            scope_value=t.scope_value,
            scope_label=scope_lbl,
            year=t.year,
            period=t.period,
            target_credits=t.target_credits,
            earned_credits=earned,
            progress_pct=pct,
            member_count=m_count,
            created_by=t.created_by,
            created_at=t.created_at
        ))

    return output


@router.get("/targets/overview")
async def get_targets_overview(
    year: Optional[int] = None,
    period: Optional[str] = "annual",
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    target_year = year or datetime.now().year
    target_period = (period or "annual").strip()
    return await get_all_targets_overview(db=db, year=target_year, period=target_period)


@router.post("/targets", response_model=CreditTargetSchema)
async def upsert_credit_target(
    payload: CreditTargetCreate,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    # Normalize scope_type
    scope_t = "individual" if payload.scope_type == "user" else payload.scope_type
    if scope_t not in ("team", "individual"):
        raise HTTPException(
            status_code=400,
            detail="Invalid scope_type. Only 'team' and 'individual' credit targets are supported."
        )

    scope_val = payload.scope_value.strip() if payload.scope_value else None

    if scope_t == "individual" and not scope_val:
        raise HTTPException(status_code=400, detail="Individual user selection is required.")

    if scope_t == "team" and not scope_val:
        raise HTTPException(status_code=400, detail="Team name is required.")

    if payload.target_credits < 0:
        raise HTTPException(status_code=400, detail="Target credits must be non-negative.")

    # Manager authorization: managers can only configure targets for their own team
    user_roles = {
        r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower()
        for r in current_user.roles
    }
    is_admin = "admin" in user_roles
    if not is_admin:
        manager_team = (current_user.team or "").strip().lower()
        if scope_t == "team":
            if not manager_team or manager_team != scope_val.strip().lower():
                raise HTTPException(status_code=403, detail="Managers can only configure credit targets for their own team.")
        elif scope_t == "individual":
            target_user = (await db.execute(select(Profile).where(Profile.id == scope_val))).scalar_one_or_none()
            if not target_user:
                target_user = (await db.execute(select(Profile).where(Profile.email == scope_val))).scalar_one_or_none()
            if not target_user:
                raise HTTPException(status_code=404, detail="Selected employee not found.")
            target_user_team = (target_user.team or "").strip().lower()
            if not manager_team or target_user_team != manager_team:
                raise HTTPException(status_code=403, detail="Managers can only configure credit targets for members of their own team.")

    norm_period = (payload.period or "annual").strip()

    stmt = select(CreditTarget).where(
        CreditTarget.scope_type == scope_t,
        CreditTarget.scope_value == scope_val,
        CreditTarget.year == payload.year,
        CreditTarget.period == norm_period
    )
    res = await db.execute(stmt)
    existing = res.scalar_one_or_none()

    if existing:
        existing.target_credits = payload.target_credits
        existing.created_by = current_user.id
        await db.commit()
        await db.refresh(existing)
        target_obj = existing
    else:
        new_target = CreditTarget(
            id=str(uuid.uuid4()),
            scope_type=scope_t,
            scope_value=scope_val,
            year=payload.year,
            period=norm_period,
            target_credits=payload.target_credits,
            created_by=current_user.id
        )
        db.add(new_target)
        await db.commit()
        await db.refresh(new_target)
        target_obj = new_target

    # Determine scope label
    scope_lbl = target_obj.scope_value or "—"
    if target_obj.scope_type in ("individual", "user"):
        r_u = await db.execute(select(Profile).where(Profile.id == target_obj.scope_value))
        u = r_u.scalar_one_or_none()
        scope_lbl = f"{u.full_name} ({u.email})" if u else (target_obj.scope_value or "User")
    elif target_obj.scope_type == "team":
        scope_lbl = f"Team: {target_obj.scope_value}"

    return CreditTargetSchema(
        id=target_obj.id,
        scope_type=target_obj.scope_type,
        scope_value=target_obj.scope_value,
        scope_label=scope_lbl,
        year=target_obj.year,
        period=target_obj.period,
        target_credits=target_obj.target_credits,
        earned_credits=0,
        progress_pct=0.0,
        member_count=1,
        created_by=target_obj.created_by,
        created_at=target_obj.created_at
    )


@router.delete("/targets/{target_id}")
async def delete_credit_target(
    target_id: str,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin or Manager: delete a specific credit target rule by ID."""
    stmt = select(CreditTarget).where(CreditTarget.id == target_id)
    res = await db.execute(stmt)
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Credit target not found")

    user_roles = {
        r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower()
        for r in current_user.roles
    }
    is_admin = "admin" in user_roles
    if not is_admin:
        manager_team = (current_user.team or "").strip().lower()
        if target.scope_type == "team":
            if not manager_team or manager_team != (target.scope_value or "").strip().lower():
                raise HTTPException(status_code=403, detail="Managers can only delete targets for their own team.")
        elif target.scope_type in ("individual", "user"):
            target_user = (await db.execute(select(Profile).where(Profile.id == target.scope_value))).scalar_one_or_none()
            if not target_user:
                target_user = (await db.execute(select(Profile).where(Profile.email == target.scope_value))).scalar_one_or_none()
            target_user_team = (target_user.team or "").strip().lower() if target_user else ""
            if not manager_team or target_user_team != manager_team:
                raise HTTPException(status_code=403, detail="Managers can only delete targets for members of their own team.")

    scope_type = target.scope_type
    scope_value = target.scope_value
    target_year = target.year

    await db.delete(target)
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="CREDIT_TARGET_DELETED",
        entity_type="credit_target",
        entity_id=target_id,
        before_data={"scope_type": scope_type, "scope_value": scope_value, "year": target_year},
        actor_id=current_user.id
    ))

    return {"message": "Credit target deleted successfully"}


@router.delete("/targets/by-scope/{scope_type}/{scope_value}")
async def delete_credit_target_by_scope(
    scope_type: str,
    scope_value: str,
    year: Optional[int] = None,
    period: Optional[str] = "annual",
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin or Manager: delete a credit target by scope type, scope value, year, and period."""
    target_year = year or datetime.now().year
    norm_period = (period or "annual").strip()
    s_type = "individual" if scope_type in ("individual", "user") else scope_type

    user_roles = {
        r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower()
        for r in current_user.roles
    }
    is_admin = "admin" in user_roles
    if not is_admin:
        manager_team = (current_user.team or "").strip().lower()
        if s_type == "team":
            if not manager_team or manager_team != scope_value.strip().lower():
                raise HTTPException(status_code=403, detail="Managers can only delete targets for their own team.")
        elif s_type in ("individual", "user"):
            target_user = (await db.execute(select(Profile).where(Profile.id == scope_value))).scalar_one_or_none()
            if not target_user:
                target_user = (await db.execute(select(Profile).where(Profile.email == scope_value))).scalar_one_or_none()
            target_user_team = (target_user.team or "").strip().lower() if target_user else ""
            if not manager_team or target_user_team != manager_team:
                raise HTTPException(status_code=403, detail="Managers can only delete targets for members of their own team.")

    stmt = select(CreditTarget).where(
        CreditTarget.scope_type == s_type,
        CreditTarget.scope_value == scope_value,
        CreditTarget.year == target_year,
        CreditTarget.period == norm_period
    )
    res = await db.execute(stmt)
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Credit target not found")

    target_id = target.id
    await db.delete(target)
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="CREDIT_TARGET_DELETED",
        entity_type="credit_target",
        entity_id=target_id,
        before_data={"scope_type": s_type, "scope_value": scope_value, "year": target_year, "period": norm_period},
        actor_id=current_user.id
    ))

    return {"message": "Credit target deleted successfully"}


@router.post("/intern-convert/{user_id}")
async def convert_intern_to_employee(
    user_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Profile).where(Profile.id == user_id).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")

    is_intern = any(r.role == AppRole.intern for r in profile.roles)
    if not is_intern:
        raise HTTPException(status_code=400, detail="User is not an intern")

    # Replace all roles with employee
    for role_obj in list(profile.roles):
        await db.delete(role_obj)

    db.add(UserRole(id=str(uuid.uuid4()), user_id=user_id, role=AppRole.employee))

    # Reset intern credits via RESET ledger entry
    stmt_sum = select(func.coalesce(func.sum(CreditLedger.credits), 0)).where(
        CreditLedger.user_id == user_id
    )
    res_sum = await db.execute(stmt_sum)
    total_intern_credits = int(res_sum.scalar() or 0)

    if total_intern_credits != 0:
        db.add(CreditLedger(
            id=str(uuid.uuid4()),
            user_id=user_id,
            credits=-total_intern_credits,
            txn_type=TxnType.reset,
            year=datetime.now().year,
            note="Intern to Employee conversion — intern credits reset",
            created_by=current_user.id
        ))

    db.add(AuditLog(
        id=str(uuid.uuid4()),
        actor_id=current_user.id,
        action="intern_convert",
        entity_type="profile",
        entity_id=user_id,
        before_data={"role": "intern"},
        after_data={"role": "employee", "credits_reset": total_intern_credits}
    ))

    await db.commit()
    return {"message": "Intern converted to employee", "credits_reset": total_intern_credits}

@router.delete("/targets/{target_id}")
async def delete_credit_target(
    target_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(CreditTarget).where(CreditTarget.id == target_id)
    res = await db.execute(stmt)
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
        
    await db.delete(target)
    try:
        await db.commit()
        return {"message": "Target deleted successfully"}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")



@router.get("/badges")
async def list_badges(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """List badge definitions with per-badge award counts (admin only)."""
    from app.models.badge import Badge, UserBadge
    from sqlalchemy import func as _func
    stmt = (
        select(Badge, _func.count(UserBadge.id).label("award_count"))
        .outerjoin(UserBadge, UserBadge.badge_id == Badge.id)
        .group_by(Badge.id)
        .order_by(Badge.tier, Badge.name)
    )
    rows = (await db.execute(stmt)).all()
    return [
        {
            "id": b.id,
            "name": b.name,
            "description": b.description,
            "icon": b.icon,
            "criteria_type": b.criteria_type.value if b.criteria_type else None,
            "criteria_value": b.criteria_value,
            "tier": b.tier.value if b.tier else None,
            "is_active": b.is_active,
            "award_count": int(cnt or 0),
        }
        for b, cnt in rows
    ]


@router.get("/badges/{badge_id}/recipients")
async def get_badge_recipients(
    badge_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """List all employees who have been awarded this badge."""
    from app.models.badge import Badge, UserBadge
    badge = (await db.execute(select(Badge).where(Badge.id == badge_id))).scalar_one_or_none()
    if not badge:
        raise HTTPException(status_code=404, detail="Badge not found")

    stmt = (
        select(UserBadge, Profile)
        .join(Profile, Profile.id == UserBadge.user_id)
        .where(UserBadge.badge_id == badge_id)
        .order_by(UserBadge.awarded_at.desc())
    )
    rows = (await db.execute(stmt)).all()
    return [
        {
            "user_badge_id": ub.id,
            "user_id": p.id,
            "full_name": p.full_name or p.email,
            "email": p.email,
            "employee_code": p.employee_code,
            "department": p.department,
            "team": p.team,
            "awarded_at": ub.awarded_at.isoformat() if ub.awarded_at else None,
            "awarded_by": ub.awarded_by,
        }
        for ub, p in rows
    ]


@router.post("/badges")
async def create_badge(
    payload: dict,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin creates a new custom badge with specified criteria, tier, icon, and threshold."""
    from app.models.badge import Badge, CriteriaType, BadgeTier
    from app.services.badges import sync_all_user_badges

    name = (payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Badge name is required")

    # Check uniqueness
    existing = (await db.execute(select(Badge).where(func.lower(Badge.name) == name.lower()))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail=f"A badge with name '{name}' already exists")

    criteria_type_str = payload.get("criteria_type", "credits")
    try:
        criteria_type = CriteriaType(criteria_type_str)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid criteria_type: {criteria_type_str}")

    tier_str = payload.get("tier", "bronze")
    try:
        tier = BadgeTier(tier_str)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid tier: {tier_str}")

    criteria_value = int(payload.get("criteria_value", 0))
    if criteria_value < 0:
        raise HTTPException(status_code=400, detail="Criteria value must be non-negative")

    badge = Badge(
        id=str(uuid.uuid4()),
        name=name,
        description=payload.get("description", "").strip(),
        icon=payload.get("icon", "🏅") or "🏅",
        criteria_type=criteria_type,
        criteria_value=criteria_value,
        tier=tier,
        is_active=bool(payload.get("is_active", True)),
        created_by=current_user.id,
    )
    db.add(badge)
    await db.commit()
    await db.refresh(badge)

    # Automatically sweep & award badge to qualifying users
    try:
        await sync_all_user_badges(db)
    except Exception:
        pass

    return {
        "id": badge.id,
        "name": badge.name,
        "description": badge.description,
        "icon": badge.icon,
        "criteria_type": badge.criteria_type.value,
        "criteria_value": badge.criteria_value,
        "tier": badge.tier.value,
        "is_active": badge.is_active,
        "award_count": 0,
    }


@router.put("/badges/{badge_id}")
async def update_badge(
    badge_id: str,
    payload: dict,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin updates/customizes an existing badge."""
    from app.models.badge import Badge, CriteriaType, BadgeTier
    from app.services.badges import sync_all_user_badges

    stmt = select(Badge).where(Badge.id == badge_id)
    badge = (await db.execute(stmt)).scalar_one_or_none()
    if not badge:
        raise HTTPException(status_code=404, detail="Badge not found")

    if "name" in payload:
        new_name = payload["name"].strip()
        if not new_name:
            raise HTTPException(status_code=400, detail="Badge name cannot be empty")
        existing = (await db.execute(
            select(Badge).where(func.lower(Badge.name) == new_name.lower(), Badge.id != badge_id)
        )).scalar_one_or_none()
        if existing:
            raise HTTPException(status_code=400, detail=f"A badge with name '{new_name}' already exists")
        badge.name = new_name

    if "description" in payload:
        badge.description = payload["description"]
    if "icon" in payload and payload["icon"]:
        badge.icon = payload["icon"]
    if "criteria_type" in payload:
        try:
            badge.criteria_type = CriteriaType(payload["criteria_type"])
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid criteria_type: {payload['criteria_type']}")
    if "criteria_value" in payload:
        val = int(payload["criteria_value"])
        if val < 0:
            raise HTTPException(status_code=400, detail="Criteria value must be non-negative")
        badge.criteria_value = val
    if "tier" in payload:
        try:
            badge.tier = BadgeTier(payload["tier"])
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid tier: {payload['tier']}")
    if "is_active" in payload:
        badge.is_active = bool(payload["is_active"])

    await db.commit()
    await db.refresh(badge)

    # Auto-sweep to grant badge if threshold was modified
    try:
        await sync_all_user_badges(db)
    except Exception:
        pass

    return {
        "id": badge.id,
        "name": badge.name,
        "description": badge.description,
        "icon": badge.icon,
        "criteria_type": badge.criteria_type.value,
        "criteria_value": badge.criteria_value,
        "tier": badge.tier.value,
        "is_active": badge.is_active,
    }


@router.delete("/badges/{badge_id}")
async def delete_badge(
    badge_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin permanently deletes a badge definition and all associated award records."""
    from app.models.badge import Badge, UserBadge
    from sqlalchemy import delete as _sql_delete
    stmt = select(Badge).where(Badge.id == badge_id)
    badge = (await db.execute(stmt)).scalar_one_or_none()
    if not badge:
        raise HTTPException(status_code=404, detail="Badge not found")

    await db.execute(_sql_delete(UserBadge).where(UserBadge.badge_id == badge_id))
    await db.delete(badge)
    await db.commit()
    return {"message": "Badge deleted successfully", "id": badge_id}


@router.patch("/badges/{badge_id}")
async def toggle_badge(
    badge_id: str,
    payload: dict,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    from app.models.badge import Badge
    stmt = select(Badge).where(Badge.id == badge_id)
    badge = (await db.execute(stmt)).scalar_one_or_none()
    if not badge:
        raise HTTPException(status_code=404, detail="Badge not found")
    if "is_active" in payload:
        badge.is_active = bool(payload["is_active"])
    await db.commit()
    return {"id": badge.id, "is_active": badge.is_active}


@router.post("/badges/sync")
async def sync_badges_organization(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin manually triggers a badge sweep across all employees."""
    from app.services.badges import sync_all_user_badges
    summary = await sync_all_user_badges(db)
    return {
        "message": "Badge synchronization completed",
        "awarded_count": sum(len(badges) for badges in summary.values()),
        "users_affected": len(summary),
        "details": summary,
    }


@router.get("/security/login-history")
async def login_history(
    limit: int = 100,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Security console: recent login attempts (success + failure) from the audit log."""
    stmt = (
        select(AuditLog)
        .where(AuditLog.action.in_(["LOGIN_SUCCESS", "LOGIN_FAILED"]))
        .order_by(AuditLog.created_at.desc())
        .limit(min(limit, 500))
    )
    rows = (await db.execute(stmt)).scalars().all()
    return [
        {
            "id": r.id,
            "action": r.action,
            "email": (r.after_data or {}).get("email"),
            "reason": (r.after_data or {}).get("reason"),
            "actor_id": r.actor_id,
            "ip_address": r.ip_address,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
