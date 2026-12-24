from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, or_
from typing import List
import uuid
import asyncio

from app.database import get_db
from app.auth.deps import require_admin, require_manager_or_admin, get_current_user
from app.models.user import Profile
from app.models.skill_catalog import SkillCatalog
from app.audit_hook import log_audit_action
from app.models.course import Course, CourseSkillMap
from app.schemas.skill_catalog import SkillCatalogCreate, SkillCatalogUpdate, SkillCatalogSchema, MappedCourseItem

router = APIRouter(prefix="/skills-catalog", tags=["skills-catalog"])

@router.get("", response_model=List[SkillCatalogSchema])
async def list_skills(
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user)
):
    result = await db.execute(select(SkillCatalog).order_by(SkillCatalog.name))
    skills = result.scalars().all()
    
    # Query course counts from course_skill_map
    res_maps = await db.execute(
        select(
            CourseSkillMap.skill_id,
            func.lower(CourseSkillMap.skill_name),
            func.count(func.distinct(CourseSkillMap.course_id))
        ).group_by(CourseSkillMap.skill_id, func.lower(CourseSkillMap.skill_name))
    )
    counts_by_id = {}
    counts_by_name = {}
    for sid, sname, cnt in res_maps.all():
        if sid:
            counts_by_id[sid] = counts_by_id.get(sid, 0) + cnt
        if sname:
            counts_by_name[sname] = counts_by_name.get(sname, 0) + cnt
            
    output = []
    for s in skills:
        c_count = counts_by_id.get(s.id, counts_by_name.get((s.name or "").lower(), 0))
        s_obj = SkillCatalogSchema(
            id=s.id,
            name=s.name,
            family=s.family,
            category=s.category,
            description=s.description,
            credits=getattr(s, "credits", 10) or 10,
            evidence_required=getattr(s, "evidence_required", True),
            proficiency_levels=s.proficiency_levels or ["beginner", "intermediate", "advanced", "expert"],
            is_active=s.is_active,
            created_by=s.created_by,
            created_at=s.created_at,
            updated_at=s.updated_at,
            course_count=c_count
        )
        output.append(s_obj)
    return output

@router.get("/{skill_id}", response_model=SkillCatalogSchema)
async def get_skill(
    skill_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user)
):
    res = await db.execute(select(SkillCatalog).where(SkillCatalog.id == skill_id))
    skill = res.scalar_one_or_none()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    res_maps = await db.execute(
        select(func.count(func.distinct(CourseSkillMap.course_id))).where(
            or_(
                CourseSkillMap.skill_id == skill_id,
                func.lower(CourseSkillMap.skill_name) == func.lower(skill.name)
            )
        )
    )
    c_count = res_maps.scalar() or 0

    return SkillCatalogSchema(
        id=skill.id,
        name=skill.name,
        family=skill.family,
        category=skill.category,
        description=skill.description,
        credits=getattr(skill, "credits", 10) or 10,
        evidence_required=getattr(skill, "evidence_required", True),
        proficiency_levels=skill.proficiency_levels or ["beginner", "intermediate", "advanced", "expert"],
        is_active=skill.is_active,
        created_by=skill.created_by,
        created_at=skill.created_at,
        updated_at=skill.updated_at,
        course_count=c_count
    )

@router.get("/{skill_id}/courses", response_model=List[MappedCourseItem])
async def get_skill_courses(
    skill_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user)
):
    res = await db.execute(select(SkillCatalog).where(SkillCatalog.id == skill_id))
    skill = res.scalar_one_or_none()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    stmt = (
        select(Course, CourseSkillMap)
        .join(CourseSkillMap, CourseSkillMap.course_id == Course.id)
        .where(
            or_(
                CourseSkillMap.skill_id == skill_id,
                func.lower(CourseSkillMap.skill_name) == func.lower(skill.name)
            )
        )
    )
    rows = (await db.execute(stmt)).all()
    mapped = []
    seen = set()
    for c, csm in rows:
        if c.id in seen:
            continue
        seen.add(c.id)
        cat_val = c.course_category.value if hasattr(c.course_category, "value") else str(c.course_category)
        type_val = c.course_type.value if hasattr(c.course_type, "value") else str(c.course_type)
        mapped.append(MappedCourseItem(
            id=c.id,
            name=c.name,
            course_category=cat_val,
            course_type=type_val,
            fixed_credits=c.fixed_credits,
            duration_days=c.duration_days,
            is_published=c.is_published,
            certificate_required=getattr(c, "certificate_required", True),
            level_gain=csm.level_gain or 1,
            weightage=float(csm.weightage or 1.0)
        ))
    return mapped

@router.post("", response_model=SkillCatalogSchema)
async def create_skill(
    skill: SkillCatalogCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_manager_or_admin)
):
    new_skill = SkillCatalog(
        id=str(uuid.uuid4()),
        name=skill.name,
        family=skill.family,
        category=skill.category,
        description=skill.description,
        credits=skill.credits if skill.credits is not None else 10,
        evidence_required=skill.evidence_required if skill.evidence_required is not None else True,
        proficiency_levels=skill.proficiency_levels,
        is_active=skill.is_active,
        created_by=current_user.id
    )
    db.add(new_skill)
    try:
        await db.commit()
        await db.refresh(new_skill)
        asyncio.ensure_future(log_audit_action(action="SKILL_CREATED", entity_type="skill_catalog", entity_id=new_skill.id, after_data={"name": new_skill.name, "family": new_skill.family, "credits": new_skill.credits}, actor_id=current_user.id))
        return new_skill
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")

@router.patch("/{skill_id}", response_model=SkillCatalogSchema)
async def update_skill(
    skill_id: str,
    update_data: SkillCatalogUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_manager_or_admin)
):
    res = await db.execute(select(SkillCatalog).where(SkillCatalog.id == skill_id))
    skill = res.scalar_one_or_none()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
        
    for key, value in update_data.model_dump(exclude_unset=True).items():
        setattr(skill, key, value)
        
    try:
        await db.commit()
        await db.refresh(skill)
        asyncio.ensure_future(log_audit_action(action="SKILL_UPDATED", entity_type="skill_catalog", entity_id=skill.id, after_data={"name": skill.name, "fields": list(update_data.model_dump(exclude_unset=True).keys())}, actor_id=current_user.id))
        return skill
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")

@router.delete("/{skill_id}")
async def delete_skill(
    skill_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_admin)
):
    res = await db.execute(select(SkillCatalog).where(SkillCatalog.id == skill_id))
    skill = res.scalar_one_or_none()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
        
    await db.delete(skill)
    try:
        await db.commit()
        asyncio.ensure_future(log_audit_action(action="SKILL_DELETED", entity_type="skill_catalog", entity_id=skill_id, after_data={"name": skill.name}, actor_id=current_user.id))
        return {"message": "Skill deleted successfully"}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")

