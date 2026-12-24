import uuid
import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql import text
from typing import List, Optional
from pydantic import BaseModel
from decimal import Decimal

from app.database import get_db
from app.auth.deps import get_current_user, require_admin, require_manager_or_admin
from app.models.user import Profile, AppRole
from app.models.competency import CompetencyMatrix
from app.audit_hook import log_audit_action

router = APIRouter(prefix="/competency", tags=["competency"])


class CompetencyCreate(BaseModel):
    role: str
    skill_name: str
    required_level: int = 1
    weightage: float = 1.0


class CompetencyOut(BaseModel):
    id: str
    role: str
    skill_name: str
    required_level: int
    weightage: float

    class Config:
        from_attributes = True


class GapItem(BaseModel):
    skill_name: str
    required_level: int
    current_score: float
    gap: float
    weightage: float
    status: str  # "met", "partial", "missing"


class GapAnalysis(BaseModel):
    user_id: str
    user_name: str
    role: str
    items: List[GapItem]
    overall_readiness_pct: float


@router.get("", response_model=List[CompetencyOut])
async def list_matrix(
    role: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List competency requirements. Filter by role."""
    stmt = select(CompetencyMatrix).order_by(CompetencyMatrix.role, CompetencyMatrix.skill_name)
    if role:
        stmt = stmt.where(CompetencyMatrix.role == role)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=CompetencyOut)
async def upsert_competency(
    payload: CompetencyCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin: add or update a role/skill requirement."""
    res = await db.execute(
        select(CompetencyMatrix).where(
            CompetencyMatrix.role == payload.role,
            CompetencyMatrix.skill_name == payload.skill_name
        )
    )
    existing = res.scalar_one_or_none()
    if existing:
        existing.required_level = payload.required_level
        existing.weightage = Decimal(str(payload.weightage))
    else:
        existing = CompetencyMatrix(
            id=str(uuid.uuid4()),
            role=payload.role,
            skill_name=payload.skill_name,
            required_level=payload.required_level,
            weightage=Decimal(str(payload.weightage)),
            created_by=current_user.id
        )
        db.add(existing)
    await db.commit()
    await db.refresh(existing)
    asyncio.ensure_future(log_audit_action(
        action="COMPETENCY_UPSERTED", entity_type="competency_matrix", entity_id=existing.id,
        after_data={"role": payload.role, "skill_name": payload.skill_name,
                    "required_level": payload.required_level, "weightage": str(payload.weightage)},
        actor_id=current_user.id,
    ))
    return existing


@router.delete("/{id}")
async def delete_competency(
    id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(select(CompetencyMatrix).where(CompetencyMatrix.id == id))
    entry = res.scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    await db.delete(entry)
    await db.commit()
    asyncio.ensure_future(log_audit_action(
        action="COMPETENCY_DELETED", entity_type="competency_matrix", entity_id=id,
        after_data={"role": entry.role, "skill_name": entry.skill_name},
        actor_id=current_user.id,
    ))
    return {"message": "Deleted"}


@router.get("/gap/{user_id}", response_model=GapAnalysis)
async def get_gap_analysis(
    user_id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Gap analysis for a user: compares their skill scores vs their role's competency requirements."""
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    # Access control: self or manager's team or admin
    if user_id != current_user.id and not is_admin:
        if is_manager:
            stmt_check = select(Profile.id).where(
                Profile.id == user_id,
                Profile.reporting_manager_id == current_user.id
            )
            res_check = await db.execute(stmt_check)
            if not res_check.scalar_one_or_none():
                raise HTTPException(status_code=403, detail="Not authorized")
        else:
            raise HTTPException(status_code=403, detail="Not authorized")

    res_user = await db.execute(select(Profile).where(Profile.id == user_id))
    user = res_user.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Determine the role to use for gap analysis (primary role)
    from app.models.user import UserRole
    res_roles = await db.execute(select(UserRole).where(UserRole.user_id == user_id))
    user_roles = res_roles.scalars().all()
    role_priority = {"admin": 0, "manager": 1, "employee": 2, "intern": 3}
    primary_role = min(
        (r.role.value for r in user_roles),
        key=lambda r: role_priority.get(r, 9),
        default="employee"
    )

    # Get competency requirements for this role
    res_cm = await db.execute(
        select(CompetencyMatrix).where(CompetencyMatrix.role == primary_role)
    )
    requirements = res_cm.scalars().all()

    if not requirements:
        return GapAnalysis(
            user_id=user_id,
            user_name=user.full_name,
            role=primary_role,
            items=[],
            overall_readiness_pct=100.0
        )

    # Get current skill scores from user_skills view
    skill_names = [r.skill_name for r in requirements]
    placeholders = ", ".join([f"'{s}'" for s in skill_names])
    res_skills = await db.execute(
        text(f"SELECT skill_name, score FROM user_skills WHERE user_id = :uid AND skill_name IN ({placeholders})"),
        {"uid": user_id}
    )
    skill_scores = {row[0]: float(row[1]) for row in res_skills.all()}

    items = []
    total_weight = 0.0
    weighted_readiness = 0.0

    for req in requirements:
        current = skill_scores.get(req.skill_name, 0.0)
        required = float(req.required_level)
        gap = max(0.0, required - current)
        weight = float(req.weightage)

        if current >= required:
            s = "met"
        elif current > 0:
            s = "partial"
        else:
            s = "missing"

        items.append(GapItem(
            skill_name=req.skill_name,
            required_level=req.required_level,
            current_score=round(current, 2),
            gap=round(gap, 2),
            weightage=weight,
            status=s
        ))

        total_weight += weight
        # Readiness contribution: min(current / required, 1) * weight
        readiness_ratio = min(current / required, 1.0) if required > 0 else 1.0
        weighted_readiness += readiness_ratio * weight

    overall = round((weighted_readiness / total_weight * 100) if total_weight > 0 else 100.0, 1)

    return GapAnalysis(
        user_id=user_id,
        user_name=user.full_name,
        role=primary_role,
        items=sorted(items, key=lambda x: x.gap, reverse=True),
        overall_readiness_pct=overall
    )


@router.get("/team-gap")
async def get_team_gap_summary(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Manager/Admin: gap summary for all team members."""
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    if is_admin:
        res_team = await db.execute(select(Profile).where(Profile.is_active == True))
    else:
        res_team = await db.execute(
            select(Profile).where(Profile.reporting_manager_id == current_user.id, Profile.is_active == True)
        )
    team = res_team.scalars().all()

    summaries = []
    for member in team:
        from app.models.user import UserRole
        res_roles = await db.execute(select(UserRole).where(UserRole.user_id == member.id))
        user_roles = res_roles.scalars().all()
        role_priority = {"admin": 0, "manager": 1, "employee": 2, "intern": 3}
        primary_role = min(
            (r.role.value for r in user_roles),
            key=lambda r: role_priority.get(r, 9),
            default="employee"
        )

        res_cm = await db.execute(
            select(CompetencyMatrix).where(CompetencyMatrix.role == primary_role)
        )
        requirements = res_cm.scalars().all()

        if not requirements:
            summaries.append({
                "user_id": member.id,
                "user_name": member.full_name,
                "role": primary_role,
                "overall_readiness_pct": 100.0,
                "skills_missing": 0,
                "skills_partial": 0,
                "skills_met": 0
            })
            continue

        skill_names = [r.skill_name for r in requirements]
        placeholders = ", ".join([f"'{s}'" for s in skill_names])
        res_skills = await db.execute(
            text(f"SELECT skill_name, score FROM user_skills WHERE user_id = :uid AND skill_name IN ({placeholders})"),
            {"uid": member.id}
        )
        skill_scores = {row[0]: float(row[1]) for row in res_skills.all()}

        met = partial = missing = 0
        total_w = weighted_r = 0.0
        for req in requirements:
            cur = skill_scores.get(req.skill_name, 0.0)
            req_l = float(req.required_level)
            w = float(req.weightage)
            total_w += w
            weighted_r += min(cur / req_l, 1.0) * w if req_l > 0 else w
            if cur >= req_l:
                met += 1
            elif cur > 0:
                partial += 1
            else:
                missing += 1

        overall = round((weighted_r / total_w * 100) if total_w > 0 else 100.0, 1)
        summaries.append({
            "user_id": member.id,
            "user_name": member.full_name,
            "role": primary_role,
            "overall_readiness_pct": overall,
            "skills_missing": missing,
            "skills_partial": partial,
            "skills_met": met
        })

    return sorted(summaries, key=lambda x: x["overall_readiness_pct"])
