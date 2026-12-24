from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
import uuid
import asyncio

from app.database import get_db
from app.auth.deps import require_admin, require_manager_or_admin, get_current_user
from app.models.user import Profile, AppRole
from app.models.pathway import LearningPathway, PathwayCourse
from app.models.course import Course, CourseSkillMap
from app.audit_hook import log_audit_action
from app.schemas.pathway import LearningPathwayCreate, LearningPathwayUpdate, LearningPathwaySchema

router = APIRouter(prefix="/pathways", tags=["pathways"])

def extract_covered_skills(pw: LearningPathway) -> List[str]:
    seen = []
    if pw.courses:
        for pc in sorted(pw.courses, key=lambda x: x.sequence_order):
            if pc.course and pc.course.skills:
                for s in pc.course.skills:
                    if s.skill_name and s.skill_name not in seen:
                        seen.append(s.skill_name)
    return seen

def populate_pathway_aggregates(pw: LearningPathway) -> LearningPathway:
    pw.covered_skills = extract_covered_skills(pw)
    courses = pw.courses or []
    pw.course_count = len(courses)
    pw.skill_count = len(pw.covered_skills)
    pw.total_credits = sum((pc.course.fixed_credits or 0) for pc in courses if pc.course)
    return pw

@router.get("", response_model=List[LearningPathwaySchema])
async def list_pathways(
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)
    stmt = (
        select(LearningPathway)
        .options(
            selectinload(LearningPathway.courses)
            .selectinload(PathwayCourse.course)
            .selectinload(Course.skills)
        )
        .order_by(LearningPathway.name)
    )
    if not (is_admin or is_manager):
        stmt = stmt.where(LearningPathway.is_published == True)
        
    result = await db.execute(stmt)
    pathways = result.scalars().all()
    for pw in pathways:
        populate_pathway_aggregates(pw)
    return pathways

@router.get("/mine")
async def my_pathways(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Pathways assigned to the current user, with per-step status and progress."""
    from app.models.assignment import Assignment, AssignmentStatus
    from app.models.course import Course
    from sqlalchemy import or_

    # Find pathways this user is enrolled in:
    # 1. Via assignments explicitly linked to a pathway
    res_direct = await db.execute(
        select(Assignment.pathway_id).where(
            Assignment.user_id == current_user.id,
            Assignment.pathway_id.isnot(None),
        ).distinct()
    )
    pw_ids = set(r[0] for r in res_direct.all() if r[0])

    # 2. Or via assignments whose courses are part of a pathway
    res_via_course = await db.execute(
        select(PathwayCourse.pathway_id)
        .join(Assignment, Assignment.course_id == PathwayCourse.course_id)
        .where(
            Assignment.user_id == current_user.id
        )
        .distinct()
    )
    for r in res_via_course.all():
        if r[0]:
            pw_ids.add(r[0])

    if not pw_ids:
        return []

    res_pw = await db.execute(
        select(LearningPathway)
        .where(LearningPathway.id.in_(list(pw_ids)))
        .options(
            selectinload(LearningPathway.courses)
            .selectinload(PathwayCourse.course)
            .selectinload(Course.skills)
        )
    )
    pathways = res_pw.scalars().all()

    out = []
    for pw in pathways:
        pw_course_ids = [pc.course_id for pc in pw.courses]
        # user's assignments for this pathway OR matching any course in this pathway
        res_a = await db.execute(
            select(Assignment).where(
                Assignment.user_id == current_user.id,
                or_(
                    Assignment.pathway_id == pw.id,
                    Assignment.course_id.in_(pw_course_ids)
                )
            )
        )
        assigns_list = res_a.scalars().all()

        # Auto-link orphaned assignments to this pathway if missing
        changed = False
        seq_map = {pc.course_id: pc.sequence_order for pc in pw.courses}
        for a in assigns_list:
            if a.course_id in seq_map:
                if not a.pathway_id:
                    a.pathway_id = pw.id
                    a.pathway_sequence = seq_map[a.course_id]
                    changed = True
                elif a.pathway_sequence is None:
                    a.pathway_sequence = seq_map[a.course_id]
                    changed = True

        if changed:
            await db.commit()

        assigns = {a.course_id: a for a in assigns_list}

        steps = []
        total_required = 0
        done_required = 0
        total_credits = 0
        earned_credits = 0

        for pc in sorted(pw.courses, key=lambda x: x.sequence_order):
            a = assigns.get(pc.course_id)
            status = a.status.value if a else "not_assigned"
            is_req = not pc.is_optional
            c_credits = pc.course.fixed_credits if (pc.course and pc.course.fixed_credits) else 0
            total_credits += c_credits

            if is_req:
                total_required += 1
                if status == "approved":
                    done_required += 1

            if status == "approved":
                earned_credits += c_credits

            step_skills = [s.skill_name for s in pc.course.skills] if (pc.course and pc.course.skills) else []
            steps.append({
                "course_id": pc.course_id,
                "course_name": pc.course.name if pc.course else "—",
                "assignment_id": a.id if a else None,
                "sequence": pc.sequence_order,
                "is_optional": pc.is_optional,
                "status": status,
                "deadline": a.deadline.isoformat() if a and a.deadline else None,
                "credits": c_credits,
                "skills": step_skills,
            })

        if total_required > 0:
            progress_pct = round((done_required / total_required) * 100)
            completed = (done_required == total_required)
        elif len(steps) > 0:
            approved_count = sum(1 for s in steps if s["status"] == "approved")
            progress_pct = round((approved_count / len(steps)) * 100)
            completed = (approved_count == len(steps))
        else:
            progress_pct = 0
            completed = False

        out.append({
            "id": pw.id,
            "name": pw.name,
            "description": pw.description,
            "target_role": pw.target_role,
            "target_department": pw.target_department,
            "difficulty_level": pw.difficulty_level.value if hasattr(pw.difficulty_level, "value") else str(pw.difficulty_level),
            "estimated_duration_days": pw.estimated_duration_days,
            "steps": steps,
            "covered_skills": extract_covered_skills(pw),
            "total_credits": total_credits,
            "earned_credits": earned_credits,
            "progress_pct": progress_pct,
            "completed": completed,
        })
    return out

@router.get("/{pathway_id}", response_model=LearningPathwaySchema)
async def get_pathway(
    pathway_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)
    stmt = (
        select(LearningPathway)
        .where(LearningPathway.id == pathway_id)
        .options(
            selectinload(LearningPathway.courses)
            .selectinload(PathwayCourse.course)
            .selectinload(Course.skills)
        )
    )
    res = await db.execute(stmt)
    pw = res.scalar_one_or_none()
    if not pw:
        raise HTTPException(status_code=404, detail="Pathway not found")
    if not (is_admin or is_manager) and not pw.is_published:
        raise HTTPException(status_code=403, detail="Pathway not published")

    return populate_pathway_aggregates(pw)

@router.post("", response_model=LearningPathwaySchema)
async def create_pathway(
    data: LearningPathwayCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_manager_or_admin)
):
    pathway = LearningPathway(
        id=str(uuid.uuid4()),
        name=data.name,
        description=data.description,
        target_role=data.target_role,
        target_department=data.target_department,
        difficulty_level=data.difficulty_level,
        estimated_duration_days=data.estimated_duration_days,
        is_published=data.is_published,
        created_by=current_user.id
    )
    db.add(pathway)
    
    seen_courses = set()
    for idx, course_data in enumerate(data.courses):
        if course_data.course_id in seen_courses:
            continue
        seen_courses.add(course_data.course_id)
        pc = PathwayCourse(
            id=str(uuid.uuid4()),
            pathway_id=pathway.id,
            course_id=course_data.course_id,
            sequence_order=course_data.sequence_order or (idx + 1),
            is_optional=course_data.is_optional
        )
        db.add(pc)
        
    try:
        await db.commit()
        await db.refresh(pathway)
        
        # Reload with courses and their mapped skills
        stmt = (
            select(LearningPathway)
            .where(LearningPathway.id == pathway.id)
            .options(
                selectinload(LearningPathway.courses)
                .selectinload(PathwayCourse.course)
                .selectinload(Course.skills)
            )
        )
        res = await db.execute(stmt)
        saved_pw = res.scalar_one()
        asyncio.ensure_future(log_audit_action(
            action="PATHWAY_CREATED", entity_type="learning_pathway", entity_id=pathway.id,
            after_data={"name": pathway.name, "is_published": pathway.is_published,
                        "course_count": len(seen_courses)},
            actor_id=current_user.id,
        ))
        return populate_pathway_aggregates(saved_pw)
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")

@router.patch("/{pathway_id}", response_model=LearningPathwaySchema)
async def update_pathway(
    pathway_id: str,
    update_data: LearningPathwayUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_manager_or_admin)
):
    res = await db.execute(
        select(LearningPathway)
        .where(LearningPathway.id == pathway_id)
        .options(selectinload(LearningPathway.courses))
    )
    pathway = res.scalar_one_or_none()
    if not pathway:
        raise HTTPException(status_code=404, detail="Pathway not found")

    update_dict = update_data.model_dump(exclude_unset=True)
    if 'courses' in update_dict:
        # Delete existing pathway courses and flush so DELETE runs before new INSERTs
        from sqlalchemy import delete as sa_delete
        await db.execute(sa_delete(PathwayCourse).where(PathwayCourse.pathway_id == pathway.id))
        await db.flush()

        seen_courses = set()
        for idx, course_data in enumerate(update_dict['courses']):
            cid = course_data['course_id']
            if cid in seen_courses:
                continue
            seen_courses.add(cid)
            pc = PathwayCourse(
                id=str(uuid.uuid4()),
                pathway_id=pathway.id,
                course_id=cid,
                sequence_order=course_data.get('sequence_order', idx + 1),
                is_optional=course_data.get('is_optional', False)
            )
            db.add(pc)
        del update_dict['courses']

    for key, value in update_dict.items():
        setattr(pathway, key, value)

    try:
        await db.commit()
        # Reload with courses and their skills
        stmt = (
            select(LearningPathway)
            .where(LearningPathway.id == pathway.id)
            .execution_options(populate_existing=True)
            .options(
                selectinload(LearningPathway.courses)
                .selectinload(PathwayCourse.course)
                .selectinload(Course.skills)
            )
        )
        res = await db.execute(stmt)
        saved_pw = res.scalar_one()
        asyncio.ensure_future(log_audit_action(
            action="PATHWAY_UPDATED", entity_type="learning_pathway", entity_id=pathway.id,
            after_data={"name": pathway.name, "fields": list(update_dict.keys())},
            actor_id=current_user.id,
        ))
        return populate_pathway_aggregates(saved_pw)
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")

@router.delete("/{pathway_id}")
async def delete_pathway(
    pathway_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_admin)
):
    res = await db.execute(select(LearningPathway).where(LearningPathway.id == pathway_id))
    pathway = res.scalar_one_or_none()
    if not pathway:
        raise HTTPException(status_code=404, detail="Pathway not found")

    # Guard: block delete while learners have non-terminal assignments
    from app.models.assignment import Assignment, AssignmentStatus
    res_active = await db.execute(select(Assignment.id).where(
        Assignment.pathway_id == pathway_id,
        Assignment.status.in_([
            AssignmentStatus.assigned, AssignmentStatus.locked,
            AssignmentStatus.in_progress, AssignmentStatus.submitted,
            AssignmentStatus.overdue,
        ])
    ).limit(1))
    if res_active.first():
        raise HTTPException(
            status_code=400,
            detail="Cannot delete: learners have active assignments in this pathway. Reassign or complete them first."
        )

    await db.delete(pathway)
    try:
        await db.commit()
        asyncio.ensure_future(log_audit_action(
            action="PATHWAY_DELETED", entity_type="learning_pathway", entity_id=pathway_id,
            after_data={"name": pathway.name},
            actor_id=current_user.id,
        ))
        return {"message": "Pathway deleted successfully"}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")
