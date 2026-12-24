import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
import uuid
from datetime import datetime, date, timedelta

from app.database import get_db
from app.auth.deps import get_current_user, require_manager_or_admin, require_admin
from app.models.user import Profile, AppRole
from app.models.assignment import Assignment, AssignmentStatus, AssignmentSource
from app.models.course import Course, CourseFee
from app.models.pathway import LearningPathway, PathwayCourse
from app.models.credit import CreditLedger, TxnType
from app.schemas.assignment import AssignmentWithCourse, AssignmentWithCourseDetail, AssignmentCreate, AssignmentUpdate, TeamAssignRequest, PathwayAssignRequest
from app.audit_hook import log_audit_action
from app.services.email_service import send_email
from app.services import email_templates

router = APIRouter(prefix="/assignments", tags=["assignments"])

@router.get("/mine", response_model=List[AssignmentWithCourse])
async def list_my_assignments(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Assignment)
        .where(Assignment.user_id == current_user.id)
        .options(selectinload(Assignment.course))
        .order_by(Assignment.deadline.asc())
    )
    res = await db.execute(stmt)
    assignments = res.scalars().all()

    # Build a map: pathway_id -> list of (sequence, assignment) sorted by sequence
    pathway_map: dict[str, list] = {}
    for a in assignments:
        if a.pathway_id and a.pathway_sequence is not None:
            pathway_map.setdefault(a.pathway_id, []).append(a)
    for pid in pathway_map:
        pathway_map[pid].sort(key=lambda x: x.pathway_sequence)

    # Build set of assignment IDs that are approved per pathway (for locking check)
    # assignment.id -> is_locked
    locked_ids: set[str] = set()
    for pid, plist in pathway_map.items():
        for i, a in enumerate(plist):
            if i == 0:
                continue  # first step is never locked
            prev = plist[i - 1]
            if prev.status != AssignmentStatus.approved:
                locked_ids.add(a.id)

    result = []
    for a in assignments:
        a_with_course = AssignmentWithCourse.from_orm(a)
        a_with_course.user_name = current_user.full_name
        a_with_course.user_email = current_user.email
        a_with_course.is_locked = a.id in locked_ids
        result.append(a_with_course)

    return result

@router.get("/all", response_model=List[AssignmentWithCourse])
async def list_all_assignments(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    if is_admin:
        stmt = (
            select(Assignment)
            .options(selectinload(Assignment.course))
            .order_by(Assignment.created_at.desc())
        )
    else:
        # Managers see only their direct team members' assignments
        stmt = (
            select(Assignment)
            .join(Profile, Profile.id == Assignment.user_id)
            .where(Profile.reporting_manager_id == current_user.id)
            .options(selectinload(Assignment.course))
            .order_by(Assignment.created_at.desc())
        )
    res = await db.execute(stmt)
    assignments = res.scalars().all()
    
    # Pre-fetch user and assigner names
    user_ids = {a.user_id for a in assignments}
    assigner_ids = {a.assigned_by for a in assignments if a.assigned_by}
    all_uids = user_ids.union(assigner_ids)
    
    user_names = {}
    user_emails = {}
    if all_uids:
        stmt_u = select(Profile.id, Profile.full_name, Profile.email).where(Profile.id.in_(list(all_uids)))
        res_u = await db.execute(stmt_u)
        for row in res_u.all():
            user_names[row[0]] = row[1]
            user_emails[row[0]] = row[2]
            
    result = []
    for a in assignments:
        a_with_course = AssignmentWithCourse.from_orm(a)
        a_with_course.user_name = user_names.get(a.user_id)
        a_with_course.user_email = user_emails.get(a.user_id)
        a_with_course.assigner_name = user_names.get(a.assigned_by) if a.assigned_by else None
        result.append(a_with_course)
        
    return result

@router.get("/admin-report", response_model=List[AssignmentWithCourseDetail])
async def admin_assignment_report(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin-only: all assignments with full course detail including confidential fee data."""
    stmt = (
        select(Assignment)
        .options(
            selectinload(Assignment.course).selectinload(Course.fees),
            selectinload(Assignment.course).selectinload(Course.skills)
        )
        .order_by(Assignment.created_at.desc())
    )
    res = await db.execute(stmt)
    assignments = res.scalars().all()

    user_ids = {a.user_id for a in assignments}
    assigner_ids = {a.assigned_by for a in assignments if a.assigned_by}
    all_uids = user_ids.union(assigner_ids)

    user_names: dict = {}
    user_emails: dict = {}
    if all_uids:
        stmt_u = select(Profile.id, Profile.full_name, Profile.email).where(Profile.id.in_(list(all_uids)))
        res_u = await db.execute(stmt_u)
        for row in res_u.all():
            user_names[row[0]] = row[1]
            user_emails[row[0]] = row[2]

    result = []
    for a in assignments:
        a_detail = AssignmentWithCourseDetail.from_orm(a)
        a_detail.user_name = user_names.get(a.user_id)
        a_detail.user_email = user_emails.get(a.user_id)
        a_detail.assigner_name = user_names.get(a.assigned_by) if a.assigned_by else None
        result.append(a_detail)

    return result


@router.post("", response_model=AssignmentWithCourse)
async def assign_course(
    payload: AssignmentCreate,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    # Managers can assign to their direct AND indirect reports (recursive scope)
    if not is_admin:
        from sqlalchemy import text as sa_text
        res_scope = await db.execute(sa_text(
            "WITH RECURSIVE team AS ("
            "  SELECT id FROM profiles WHERE reporting_manager_id = :mid"
            "  UNION ALL"
            "  SELECT p.id FROM profiles p JOIN team t ON p.reporting_manager_id = t.id"
            ") SELECT id FROM team WHERE id = :uid"
        ), {"mid": current_user.id, "uid": payload.user_id})
        if not res_scope.first():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers can only assign courses to members of their team"
            )

    # Check if assignment already exists
    stmt_check = select(Assignment).where(
        Assignment.course_id == payload.course_id,
        Assignment.user_id == payload.user_id
    )
    res_check = await db.execute(stmt_check)
    if res_check.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Course is already assigned to this user"
        )
        
    assignment_id = str(uuid.uuid4())
    assignment = Assignment(
        id=assignment_id,
        course_id=payload.course_id,
        user_id=payload.user_id,
        assigned_by=current_user.id,
        deadline=payload.deadline,
        status=AssignmentStatus.assigned,
        reason=payload.reason,
        source=payload.source,
        notes=payload.notes
    )
    db.add(assignment)
    await db.commit()
    
    # Load created assignment
    stmt = (
        select(Assignment)
        .where(Assignment.id == assignment_id)
        .options(selectinload(Assignment.course))
    )
    res = await db.execute(stmt)
    created_a = res.scalar_one()
    
    # Get user profiles info
    stmt_u = select(Profile.full_name, Profile.email).where(Profile.id == payload.user_id)
    res_u = await db.execute(stmt_u)
    u_row = res_u.first()
    
    a_with_course = AssignmentWithCourse.from_orm(created_a)
    if u_row:
        a_with_course.user_name = u_row[0]
        a_with_course.user_email = u_row[1]
    a_with_course.assigner_name = current_user.full_name

    asyncio.ensure_future(log_audit_action(
        action="ASSIGNMENT_CREATED",
        entity_type="assignment",
        entity_id=assignment_id,
        after_data={
            "course_id": payload.course_id,
            "user_id": payload.user_id,
            "deadline": str(payload.deadline),
            "reason": str(payload.reason) if payload.reason else None
        },
        actor_id=current_user.id
    ))
    # Fire allocation email to the assignee
    if u_row:
        subject, body = email_templates.assignment_allocated(
            assignee_name=u_row[0],
            course_name=created_a.course.name,
            deadline=str(payload.deadline),
            assigner_name=current_user.full_name,
            course_type=str(created_a.course.course_type.value) if created_a.course.course_type else ""
        )
        asyncio.ensure_future(send_email(
            recipient_email=u_row[1],
            subject=subject,
            body_html=body,
            event_type="assignment_allocated",
            recipient_id=payload.user_id,
            entity_id=assignment_id
        ))
    return a_with_course

@router.post("/pathway/{pathway_id}")
async def assign_pathway(
    pathway_id: str,
    payload: PathwayAssignRequest,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Assign all courses in a pathway to a user, in sequence order. Already-assigned courses are skipped."""
    from datetime import date as _date
    user_id = payload.user_id
    dl = payload.deadline
    assign_reason = payload.reason or AssignmentReason.upskilling

    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    if not is_admin:
        stmt_team = select(Profile).where(
            Profile.id == user_id,
            Profile.reporting_manager_id == current_user.id
        )
        res_team = await db.execute(stmt_team)
        if not res_team.scalar_one_or_none():
            raise HTTPException(status_code=403, detail="Managers can only assign to their direct reports")

    res_pathway = await db.execute(
        select(LearningPathway)
        .where(LearningPathway.id == pathway_id)
        .options(selectinload(LearningPathway.courses).selectinload(PathwayCourse.course))
    )
    pathway = res_pathway.scalar_one_or_none()
    if not pathway:
        raise HTTPException(status_code=404, detail="Pathway not found")

    created = []
    skipped = []
    sorted_courses = sorted(pathway.courses, key=lambda x: x.sequence_order)

    # Preload existing assignments for this user upfront to prevent duplicate keys and autoflush issues
    res_existing = await db.execute(
        select(Assignment).where(
            Assignment.user_id == user_id,
            Assignment.course_id.in_([pc.course_id for pc in sorted_courses])
        )
    )
    existing_map = {a.course_id: a for a in res_existing.scalars().all()}

    first_unlocked = True
    for pc in sorted_courses:
        existing = existing_map.get(pc.course_id)
        if existing:
            if not existing.pathway_id:
                existing.pathway_id = pathway_id
                existing.pathway_sequence = pc.sequence_order
            skipped.append(pc.course_id)
            first_unlocked = False
            continue

        a_id = str(uuid.uuid4())
        assignment = Assignment(
            id=a_id,
            course_id=pc.course_id,
            user_id=user_id,
            assigned_by=current_user.id,
            deadline=dl,
            status=AssignmentStatus.assigned if first_unlocked else AssignmentStatus.locked,
            reason=assign_reason,
            source=AssignmentSource.pathway,
            pathway_id=pathway_id,
            pathway_sequence=pc.sequence_order
        )
        if first_unlocked:
            first_unlocked = False
        db.add(assignment)
        created.append({"course_id": pc.course_id, "sequence": pc.sequence_order, "assignment_id": a_id})

    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="PATHWAY_ASSIGNED",
        entity_type="pathway",
        entity_id=pathway_id,
        after_data={"user_id": user_id, "created": len(created), "skipped": len(skipped)},
        actor_id=current_user.id
    ))

    return {
        "message": f"Pathway '{pathway.name}' assigned",
        "created": created,
        "skipped_already_assigned": skipped
    }


@router.patch("/{id}", response_model=AssignmentWithCourse)
async def update_assignment(
    id: str,
    payload: AssignmentUpdate,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Assignment)
        .where(Assignment.id == id)
        .options(selectinload(Assignment.course))
    )
    res = await db.execute(stmt)
    assignment = res.scalar_one_or_none()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
        
    # Check permissions: users can update status of their own assignments to 'in_progress' or 'submitted',
    # managers/admins can update any assignment to any status.
    is_manager_or_admin = any(r.role in [AppRole.manager, AppRole.admin] for r in current_user.roles)
    
    if not is_manager_or_admin and assignment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this assignment"
        )
        
    # Update fields
    if payload.status is not None:
        if not is_manager_or_admin:
            if payload.status not in [AssignmentStatus.in_progress, AssignmentStatus.submitted]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Users can only mark assignments as in_progress or submitted"
                )
        assignment.status = payload.status
        
    if payload.notes is not None:
        assignment.notes = payload.notes
        
    if payload.completed_at is not None:
        if not is_manager_or_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only managers/admins can set completion dates directly"
            )
        assignment.completed_at = payload.completed_at
        
    await db.commit()
    await db.refresh(assignment)
    
    # Build output
    stmt_u = select(Profile.full_name, Profile.email).where(Profile.id == assignment.user_id)
    res_u = await db.execute(stmt_u)
    u_row = res_u.first()
    
    a_with_course = AssignmentWithCourse.from_orm(assignment)
    if u_row:
        a_with_course.user_name = u_row[0]
        a_with_course.user_email = u_row[1]
        
    if assignment.assigned_by:
        stmt_a = select(Profile.full_name).where(Profile.id == assignment.assigned_by)
        res_a = await db.execute(stmt_a)
        a_with_course.assigner_name = res_a.scalar_one_or_none()
        
    return a_with_course


@router.post("/{id}/complete", response_model=AssignmentWithCourse)
async def complete_assignment(
    id: str,
    notes: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Mark an assignment as completed directly when evidence is not required.
    If course.certificate_required is true, direct completion is rejected."""
    stmt = (
        select(Assignment)
        .where(Assignment.id == id)
        .options(selectinload(Assignment.course))
    )
    res = await db.execute(stmt)
    assignment = res.scalar_one_or_none()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    is_manager_or_admin = any(r.role in [AppRole.manager, AppRole.admin] for r in current_user.roles)
    if not is_manager_or_admin and assignment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only complete your own assignments"
        )

    if assignment.status == AssignmentStatus.approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assignment is already completed and approved"
        )

    if assignment.status == AssignmentStatus.locked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This assignment is currently locked. Complete earlier steps first."
        )

    # Check evidence requirement
    evidence_req = getattr(assignment.course, "certificate_required", True)
    if evidence_req:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Evidence submission is mandatory for this course before completion. Please upload required evidence."
        )

    # Evidence is not required -> Direct completion
    now = datetime.utcnow()
    assignment.status = AssignmentStatus.approved
    assignment.completed_at = now
    if notes:
        assignment.notes = notes

    # Award credits if applicable
    credits_to_award = assignment.course.fixed_credits if assignment.course else 0
    if credits_to_award > 0:
        ledger_entry = CreditLedger(
            id=str(uuid.uuid4()),
            user_id=assignment.user_id,
            course_id=assignment.course_id,
            assignment_id=assignment.id,
            credits=credits_to_award,
            txn_type=TxnType.award,
            note=f"Credits awarded for completion of course (no evidence required): {assignment.course.name}",
            created_by=current_user.id
        )
        db.add(ledger_entry)

    # Pathway sequential unlock: unlock next eligible locked step
    if assignment and not assignment.pathway_id:
        res_pc = await db.execute(
            select(PathwayCourse).where(PathwayCourse.course_id == assignment.course_id)
        )
        pc_match = res_pc.first()
        if pc_match:
            assignment.pathway_id = pc_match[0].pathway_id
            assignment.pathway_sequence = pc_match[0].sequence_order

    if assignment.pathway_id:
        res_pw = await db.execute(
            select(LearningPathway).where(LearningPathway.id == assignment.pathway_id)
            .options(selectinload(LearningPathway.courses).selectinload(PathwayCourse.course))
        )
        pw = res_pw.scalar_one_or_none()
        if pw:
            pcs = sorted(pw.courses, key=lambda x: x.sequence_order)
            res_done = await db.execute(select(Assignment.course_id).where(
                Assignment.user_id == assignment.user_id,
                Assignment.pathway_id == assignment.pathway_id,
                Assignment.status == AssignmentStatus.approved,
            ))
            done_ids = {r[0] for r in res_done.all()}
            done_ids.add(assignment.course_id)

            prior_required_done = True
            for pc in pcs:
                cid = pc.course_id
                if cid in done_ids:
                    continue
                res_a = await db.execute(select(Assignment).where(
                    Assignment.user_id == assignment.user_id,
                    Assignment.pathway_id == assignment.pathway_id,
                    Assignment.course_id == cid,
                ))
                a_step = res_a.scalar_one_or_none()
                if a_step and a_step.status == AssignmentStatus.locked and prior_required_done:
                    dur = pc.course.duration_days if pc.course else 7
                    a_step.status = AssignmentStatus.assigned
                    a_step.deadline = date.today() + timedelta(days=max(1, dur or 7))
                    break
                if not pc.is_optional:
                    prior_required_done = False

    await db.commit()
    await db.refresh(assignment)

    asyncio.ensure_future(log_audit_action(
        action="ASSIGNMENT_COMPLETED_DIRECT",
        entity_type="assignment",
        entity_id=assignment.id,
        after_data={
            "course_id": assignment.course_id,
            "user_id": assignment.user_id,
            "status": assignment.status.value,
            "completed_at": assignment.completed_at.isoformat() if assignment.completed_at else None,
            "credits_awarded": credits_to_award,
            "evidence_required": False
        },
        actor_id=current_user.id
    ))

    # Output details
    stmt_u = select(Profile.full_name, Profile.email).where(Profile.id == assignment.user_id)
    u_row = (await db.execute(stmt_u)).first()
    a_with_course = AssignmentWithCourse.from_orm(assignment)
    if u_row:
        a_with_course.user_name = u_row[0]
        a_with_course.user_email = u_row[1]
    if assignment.assigned_by:
        stmt_a = select(Profile.full_name).where(Profile.id == assignment.assigned_by)
        a_with_course.assigner_name = (await db.execute(stmt_a)).scalar_one_or_none()

    return a_with_course


@router.post("/team", response_model=dict)
async def assign_to_team(
    payload: TeamAssignRequest,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Assign a course or entire pathway to every active user in a team.
    Managers are restricted to their direct+indirect reports; admins unrestricted.
    Existing assignments are skipped (no duplicates)."""
    from sqlalchemy import text as sa_text
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    if not payload.course_id and not payload.pathway_id:
        raise HTTPException(status_code=400, detail="Provide course_id or pathway_id")
    if payload.course_id and payload.pathway_id:
        raise HTTPException(status_code=400, detail="Provide only one of course_id or pathway_id")

    # Resolve target users
    if payload.team == "all":
        stmt_users = select(Profile).where(Profile.is_active == True)
    else:
        from sqlalchemy import or_
        stmt_users = select(Profile).where(
            Profile.is_active == True,
            or_(Profile.team == payload.team, Profile.department == payload.team)
        )
    users = (await db.execute(stmt_users)).scalars().all()

    # Manager scope: intersect with recursive reports
    if not is_admin:
        res_scope = await db.execute(sa_text(
            "WITH RECURSIVE team AS ("
            "  SELECT id FROM profiles WHERE reporting_manager_id = :mid"
            "  UNION ALL"
            "  SELECT p.id FROM profiles p JOIN team t ON p.reporting_manager_id = t.id"
            ") SELECT id FROM team"
        ), {"mid": current_user.id})
        scope_ids = {r[0] for r in res_scope.all()}
        users = [u for u in users if u.id in scope_ids]

    if not users:
        raise HTTPException(status_code=404, detail="No active users found in that team within your scope")

    # Resolve course list: single course or all pathway courses
    course_ids: list[str] = []
    pathway_seq: dict[str, int] = {}
    pathway_name = None
    if payload.course_id:
        course_ids = [payload.course_id]
    else:
        res_pw = await db.execute(
            select(LearningPathway)
            .where(LearningPathway.id == payload.pathway_id)
            .options(selectinload(LearningPathway.courses))
        )
        pw = res_pw.scalar_one_or_none()
        if not pw:
            raise HTTPException(status_code=404, detail="Pathway not found")
        pathway_name = pw.name
        for pc in sorted(pw.courses, key=lambda x: x.sequence_order):
            course_ids.append(pc.course_id)
            pathway_seq[pc.course_id] = pc.sequence_order

    # Preload all existing assignments for targeted users and courses in a single query
    # to strictly obey uq_course_user (course_id, user_id) and prevent autoflush DuplicateKey errors
    user_ids = [u.id for u in users]
    existing_map = {}
    if user_ids and course_ids:
        res_existing = await db.execute(
            select(Assignment).where(
                Assignment.user_id.in_(user_ids),
                Assignment.course_id.in_(course_ids)
            )
        )
        existing_map = {(a.user_id, a.course_id): a for a in res_existing.scalars().all()}

    created = 0
    skipped = 0
    skipped_users = 0
    for u in users:
        user_created = False
        first_step_for_user = True
        for cid in course_ids:
            existing = existing_map.get((u.id, cid))
            if existing:
                # If this assignment was created standalone and is now part of a pathway, link it
                if payload.pathway_id and not existing.pathway_id:
                    existing.pathway_id = payload.pathway_id
                    existing.pathway_sequence = pathway_seq.get(cid)
                skipped += 1
                first_step_for_user = False
                continue

            # Pathway team-assign: first step unlocked, later steps locked
            is_unlocked = not payload.pathway_id or first_step_for_user
            if first_step_for_user:
                first_step_for_user = False

            db.add(Assignment(
                id=str(uuid.uuid4()),
                course_id=cid,
                user_id=u.id,
                assigned_by=current_user.id,
                deadline=payload.deadline,
                status=AssignmentStatus.assigned if is_unlocked else AssignmentStatus.locked,
                reason=payload.reason,
                source=payload.source,
                notes=payload.notes,
                pathway_id=payload.pathway_id,
                pathway_sequence=pathway_seq.get(cid),
            ))
            created += 1
            user_created = True
        if not user_created:
            skipped_users += 1

    await db.commit()
    target = pathway_name or payload.course_id
    asyncio.ensure_future(log_audit_action(
        action="TEAM_ASSIGNMENT",
        entity_type="assignment",
        after_data={"team": payload.team, "target": target, "created": created, "skipped": skipped, "users": len(users)},
        actor_id=current_user.id
    ))
    return {
        "message": f"Assigned to {len(users) - skipped_users} user(s) in team '{payload.team}' ({created} assignments created, {skipped} skipped)",
        "users_targeted": len(users),
        "assignments_created": created,
        "assignments_skipped": skipped,
    }


@router.delete("/{id}")
async def delete_assignment(
    id: str,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin or Manager: unassign a user / delete an assignment."""
    stmt = select(Assignment).where(Assignment.id == id)
    res = await db.execute(stmt)
    assignment = res.scalar_one_or_none()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    if not is_admin:
        # Check if current_user assigned it or is the reporting manager
        if assignment.assigned_by != current_user.id:
            u_stmt = select(Profile).where(Profile.id == assignment.user_id)
            u_res = await db.execute(u_stmt)
            target_user = u_res.scalar_one_or_none()
            if not target_user or target_user.reporting_manager_id != current_user.id:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot delete assignment for employee outside your team")

    user_id = assignment.user_id
    course_id = assignment.course_id
    current_status = assignment.status

    await db.delete(assignment)
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="ASSIGNMENT_DELETED",
        entity_type="assignment",
        entity_id=id,
        before_data={"user_id": user_id, "course_id": course_id, "status": current_status.value if hasattr(current_status, "value") else str(current_status)},
        actor_id=current_user.id
    ))

    return {"message": "Assignment deleted successfully"}
