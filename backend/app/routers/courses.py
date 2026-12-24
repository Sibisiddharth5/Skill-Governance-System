import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
import uuid

from app.database import get_db
from app.auth.deps import get_current_user, require_admin, require_manager_or_admin
from app.models.user import Profile, AppRole
from app.models.course import Course, CourseFee, CourseSkillMap
from app.models.pathway import PathwayCourse, LearningPathway
from app.schemas.course import CourseDetail, CourseCreate, CourseUpdate, MappedPathwayInfo
from app.audit_hook import log_audit_action

router = APIRouter(prefix="/courses", tags=["courses"])

def _build_course_detail(c: Course, is_admin: bool) -> CourseDetail:
    detail = CourseDetail.from_orm(c)
    if not is_admin:
        detail.fees = None
    
    # Extract mapped pathways
    pw_list = []
    if hasattr(c, "pathway_links") and c.pathway_links:
        for pl in sorted(c.pathway_links, key=lambda x: x.sequence_order):
            if pl.pathway:
                pw_list.append(MappedPathwayInfo(
                    id=pl.pathway.id,
                    name=pl.pathway.name,
                    sequence_order=pl.sequence_order,
                    is_optional=pl.is_optional,
                    is_published=pl.pathway.is_published
                ))
    detail.pathways = pw_list
    return detail

@router.get("", response_model=List[CourseDetail])
async def list_published_courses(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    stmt = (
        select(Course)
        .where(Course.is_active == True, Course.is_published == True)
        .options(
            selectinload(Course.skills),
            selectinload(Course.fees),
            selectinload(Course.pathway_links).selectinload(PathwayCourse.pathway)
        )
    )
    res = await db.execute(stmt)
    courses = res.scalars().all()
    return [_build_course_detail(c, is_admin) for c in courses]

@router.get("/all", response_model=List[CourseDetail])
async def list_all_courses(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    stmt = (
        select(Course)
        .options(
            selectinload(Course.skills),
            selectinload(Course.fees),
            selectinload(Course.pathway_links).selectinload(PathwayCourse.pathway)
        )
    )
    res = await db.execute(stmt)
    courses = res.scalars().all()
    return [_build_course_detail(c, is_admin) for c in courses]

@router.get("/{id}", response_model=CourseDetail)
async def get_course(
    id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    stmt = (
        select(Course)
        .where(Course.id == id)
        .options(
            selectinload(Course.skills),
            selectinload(Course.fees),
            selectinload(Course.pathway_links).selectinload(PathwayCourse.pathway)
        )
    )
    res = await db.execute(stmt)
    course = res.scalar_one_or_none()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        
    return _build_course_detail(course, is_admin)

@router.post("", response_model=CourseDetail)
async def create_course(
    payload: CourseCreate,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    course_id = str(uuid.uuid4())
    
    # Create course object
    course_data = payload.dict(exclude={"skills", "fees"})
    course = Course(
        id=course_id,
        created_by=current_user.id,
        **course_data
    )
    db.add(course)
    
    # Create skills maps with duplicate prevention
    seen_skills = set()
    for skill_payload in payload.skills:
        s_name = (skill_payload.skill_name or "").strip()
        if not s_name or s_name.lower() in seen_skills:
            continue
        seen_skills.add(s_name.lower())
        skill_map = CourseSkillMap(
            id=str(uuid.uuid4()),
            course_id=course_id,
            skill_id=skill_payload.skill_id,
            skill_name=s_name,
            level_gain=skill_payload.level_gain or 1,
            weightage=skill_payload.weightage or 1.0
        )
        db.add(skill_map)
        
    # Create course fee
    if payload.fees:
        fee = CourseFee(
            course_id=course_id,
            course_fee_amount=payload.fees.course_fee_amount,
            currency=payload.fees.currency,
            course_fee_paid_by_company=payload.fees.course_fee_paid_by_company,
            purchase_status=payload.fees.purchase_status,
            vendor_invoice_ref=payload.fees.vendor_invoice_ref,
            payment_ref=payload.fees.payment_ref,
            updated_by=current_user.id
        )
        db.add(fee)
    else:
        # Default empty fee
        fee = CourseFee(
            course_id=course_id,
            updated_by=current_user.id
        )
        db.add(fee)
        
    await db.commit()

    # Fetch complete course detail
    stmt = (
        select(Course)
        .where(Course.id == course_id)
        .options(
            selectinload(Course.skills),
            selectinload(Course.fees),
            selectinload(Course.pathway_links).selectinload(PathwayCourse.pathway)
        )
    )
    res = await db.execute(stmt)
    created_course = res.scalar_one()

    asyncio.ensure_future(log_audit_action(
        action="COURSE_CREATED",
        entity_type="course",
        entity_id=course_id,
        after_data={"name": payload.name, "fixed_credits": payload.fixed_credits, "course_category": str(payload.course_category)},
        actor_id=current_user.id
    ))
    return _build_course_detail(created_course, True)

@router.patch("/{id}", response_model=CourseDetail)
async def update_course(
    id: str,
    payload: CourseUpdate,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Course)
        .where(Course.id == id)
        .options(selectinload(Course.skills), selectinload(Course.fees))
    )
    res = await db.execute(stmt)
    course = res.scalar_one_or_none()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        
    # Update course fields
    course_data = payload.dict(exclude={"skills", "fees"}, exclude_unset=True)
    if course.is_published and "fixed_credits" in course_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot modify fixed_credits after a course has been published"
        )
    for field, val in course_data.items():
        setattr(course, field, val)
        
    # Update skills if provided
    if payload.skills is not None:
        # Delete old skills map
        stmt_del = select(CourseSkillMap).where(CourseSkillMap.course_id == id)
        res_del = await db.execute(stmt_del)
        for s in res_del.scalars().all():
            await db.delete(s)
            
        # Add new skills map with duplicate prevention
        seen_skills = set()
        for skill_payload in payload.skills:
            s_name = (skill_payload.skill_name or "").strip()
            if not s_name or s_name.lower() in seen_skills:
                continue
            seen_skills.add(s_name.lower())
            skill_map = CourseSkillMap(
                id=str(uuid.uuid4()),
                course_id=id,
                skill_id=skill_payload.skill_id,
                skill_name=s_name,
                level_gain=skill_payload.level_gain or 1,
                weightage=skill_payload.weightage or 1.0
            )
            db.add(skill_map)
            
    # Update fees if provided
    if payload.fees is not None:
        if not course.fees:
            course.fees = CourseFee(course_id=id)
            db.add(course.fees)
        
        fee_data = payload.fees.dict(exclude_unset=True)
        for field, val in fee_data.items():
            setattr(course.fees, field, val)
        course.fees.updated_by = current_user.id
        
    await db.commit()
    
    # Reload complete course detail
    stmt_reload = (
        select(Course)
        .where(Course.id == id)
        .options(
            selectinload(Course.skills),
            selectinload(Course.fees),
            selectinload(Course.pathway_links).selectinload(PathwayCourse.pathway)
        )
    )
    res_reload = await db.execute(stmt_reload)
    return _build_course_detail(res_reload.scalar_one(), True)

@router.patch("/{id}/publish", response_model=CourseDetail)
async def publish_course(
    id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Course)
        .where(Course.id == id)
        .options(selectinload(Course.skills), selectinload(Course.fees))
    )
    res = await db.execute(stmt)
    course = res.scalar_one_or_none()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        
    course.is_published = True
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="COURSE_PUBLISHED",
        entity_type="course",
        entity_id=id,
        before_data={"is_published": False},
        after_data={"is_published": True, "name": course.name},
        actor_id=current_user.id
    ))

    stmt_reload = (
        select(Course)
        .where(Course.id == id)
        .options(
            selectinload(Course.skills),
            selectinload(Course.fees),
            selectinload(Course.pathway_links).selectinload(PathwayCourse.pathway)
        )
    )
    res_reload = await db.execute(stmt_reload)
    return _build_course_detail(res_reload.scalar_one(), True)

@router.delete("/{id}")
async def delete_course(
    id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Course).where(Course.id == id)
    res = await db.execute(stmt)
    course = res.scalar_one_or_none()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    course_name = course.name

    # Cascade delete any assignments associated with this course explicitly
    from app.models.assignment import Assignment
    from sqlalchemy import delete as sql_delete
    await db.execute(sql_delete(Assignment).where(Assignment.course_id == id))

    await db.delete(course)
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="COURSE_DELETED",
        entity_type="course",
        entity_id=id,
        before_data={"name": course_name},
        actor_id=current_user.id
    ))

    return {"message": "Course and associated assignments deleted successfully"}
