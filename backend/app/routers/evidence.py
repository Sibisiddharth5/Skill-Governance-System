import asyncio
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import or_, and_, func
from typing import List, Optional
import uuid
import os
from datetime import datetime, date, timedelta

from app.config import settings
from app.database import get_db
from app.auth.deps import get_current_user, require_manager_or_admin
from app.auth.jwt import decode_access_token
from app.models.user import Profile, AppRole
from app.models.assignment import Assignment, AssignmentStatus
from app.models.evidence import Evidence, EvidenceStatus
from app.models.credit import CreditLedger, TxnType
from app.models.course import Course
from app.schemas.evidence import EvidenceWithDetails, EvidenceReview
from app.audit_hook import log_audit_action
from app.services.email_service import send_email
from app.services import email_templates

router = APIRouter(prefix="/evidence", tags=["evidence"])

@router.post("", response_model=EvidenceWithDetails)
async def upload_evidence(
    assignment_id: Optional[str] = Form(None),
    credential_url: Optional[str] = Form(None),
    issued_date: Optional[str] = Form(None),
    expiry_date: Optional[str] = Form(None),
    certificate_id: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify assignment exists and belongs to current user (optional — past learning has none)
    assignment = None
    if assignment_id:
        stmt = select(Assignment).where(Assignment.id == assignment_id)
        res = await db.execute(stmt)
        assignment = res.scalar_one_or_none()
        if not assignment:
            raise HTTPException(status_code=404, detail="Assignment not found")

        if assignment.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="You can only submit evidence for your own assignments")
        if assignment.status == AssignmentStatus.locked:
            raise HTTPException(status_code=400, detail="This step is locked — complete the previous pathway step first")
        
    # Validate file type
    ALLOWED_CONTENT_TYPES = {"application/pdf", "image/jpeg", "image/png"}
    ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
    _, ext = os.path.splitext(file.filename or "")
    if ext.lower() not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF, JPG, and PNG files are allowed")

    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    # Read and validate file size (≤1 MB)
    MAX_SIZE = 1 * 1024 * 1024  # 1 MB
    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File must be ≤ 1 MB")

    # Magic-byte validation: content must actually be PDF/JPG/PNG, not just renamed
    magic_ok = (
        (ext.lower() == ".pdf" and contents.startswith(b"%PDF")) or
        (ext.lower() in (".jpg", ".jpeg") and contents[:3] == b"\xff\xd8\xff") or
        (ext.lower() == ".png" and contents[:8] == b"\x89PNG\r\n\x1a\n")
    )
    if not magic_ok:
        raise HTTPException(status_code=400, detail="File content does not match an allowed type (PDF/JPG/PNG)")

    # Save file
    file_id = str(uuid.uuid4())
    safe_filename = f"{file_id}{ext.lower()}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)

    with open(file_path, "wb") as buffer:
        buffer.write(contents)

    file_size = len(contents)
    
    # Parse dates if present
    parsed_issued = datetime.strptime(issued_date, "%Y-%m-%d").date() if issued_date else None
    parsed_expiry = datetime.strptime(expiry_date, "%Y-%m-%d").date() if expiry_date else None
    
    # Create evidence
    evidence_id = str(uuid.uuid4())
    evidence = Evidence(
        id=evidence_id,
        assignment_id=assignment_id,
        user_id=current_user.id,
        file_path=safe_filename,
        file_name=file.filename,
        file_size=file_size,
        credential_url=credential_url,
        issued_date=parsed_issued,
        expiry_date=parsed_expiry,
        certificate_id=certificate_id,
        status=EvidenceStatus.pending
    )
    db.add(evidence)
    
    # Update assignment status to submitted (skipped for past-learning submissions)
    if assignment:
        assignment.status = AssignmentStatus.submitted
    
    await db.commit()
    
    # Load with details
    stmt_reload = (
        select(Evidence)
        .where(Evidence.id == evidence_id)
        .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
    )
    res_reload = await db.execute(stmt_reload)
    evt = res_reload.scalar_one()
    
    evt_detail = EvidenceWithDetails.from_orm(evt)
    evt_detail.user_name = current_user.full_name
    evt_detail.user_email = current_user.email

    asyncio.ensure_future(log_audit_action(
        action="EVIDENCE_UPLOADED",
        entity_type="evidence",
        entity_id=evidence_id,
        after_data={"assignment_id": assignment_id, "file_name": file.filename, "file_size": file_size},
        actor_id=current_user.id
    ))
    # Confirmation email to submitter
    subject, body = email_templates.evidence_confirmation(
        assignee_name=current_user.full_name,
        course_name=(evt.assignment.course.name if evt.assignment else "your prior learning")
    )
    asyncio.ensure_future(send_email(
        recipient_email=current_user.email,
        subject=subject,
        body_html=body,
        event_type="evidence_confirmation",
        recipient_id=current_user.id,
        entity_id=evidence_id
    ))
    return evt_detail


async def _enrich_evidences(evidences: List[Evidence], db: AsyncSession) -> List[EvidenceWithDetails]:
    """Enriches evidence entities with submitter details, reviewer details, and credits awarded."""
    uids = {e.user_id for e in evidences if e.user_id}
    rev_ids = {e.reviewed_by for e in evidences if e.reviewed_by}
    all_pids = list(uids | rev_ids)

    user_map = {}
    if all_pids:
        stmt_u = select(Profile).where(Profile.id.in_(all_pids))
        res_u = await db.execute(stmt_u)
        for p in res_u.scalars().all():
            user_map[p.id] = p

    result = []
    for e in evidences:
        evt_detail = EvidenceWithDetails.from_orm(e)
        u = user_map.get(e.user_id)
        if u:
            evt_detail.user_name = u.full_name or u.email
            evt_detail.user_email = u.email
            evt_detail.user_department = u.department
            evt_detail.user_team = u.team

        if e.reviewed_by and e.reviewed_by in user_map:
            rev = user_map[e.reviewed_by]
            evt_detail.reviewer_name = rev.full_name or rev.email
            evt_detail.reviewer_email = rev.email

        # Credits awarded: only if approved
        fixed_cr = e.assignment.course.fixed_credits if (e.assignment and e.assignment.course) else 0
        evt_detail.credits_awarded = fixed_cr if e.status == EvidenceStatus.approved else 0

        result.append(evt_detail)

    return result


@router.get("/pending", response_model=List[EvidenceWithDetails])
async def list_pending_evidence(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    user_roles = {r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower() for r in current_user.roles}
    is_admin = "admin" in user_roles

    if is_admin:
        stmt = (
            select(Evidence)
            .where(Evidence.status == EvidenceStatus.pending)
            .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
            .order_by(Evidence.submitted_at.desc())
        )
    else:
        # Managers see pending evidence from their direct reports or team members
        mgr_team = (current_user.team or "").strip()
        cond = Profile.reporting_manager_id == current_user.id
        if mgr_team:
            cond = or_(cond, Profile.team == mgr_team)
        stmt = (
            select(Evidence)
            .join(Profile, Profile.id == Evidence.user_id)
            .where(Evidence.status == EvidenceStatus.pending, cond)
            .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
            .order_by(Evidence.submitted_at.desc())
        )

    res = await db.execute(stmt)
    evidences = res.scalars().all()
    return await _enrich_evidences(evidences, db)


@router.get("/history", response_model=List[EvidenceWithDetails])
async def list_evidence_history(
    status: Optional[str] = None,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    user_roles = {r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower() for r in current_user.roles}
    is_admin = "admin" in user_roles

    stmt = (
        select(Evidence)
        .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
    )

    if not is_admin:
        mgr_team = (current_user.team or "").strip()
        cond = or_(
            Profile.reporting_manager_id == current_user.id,
            Evidence.reviewed_by == current_user.id
        )
        if mgr_team:
            cond = or_(cond, Profile.team == mgr_team)
        stmt = stmt.join(Profile, Profile.id == Evidence.user_id).where(cond)

    if status and status.lower() != "all":
        try:
            target_status = EvidenceStatus(status.lower())
            stmt = stmt.where(Evidence.status == target_status)
        except ValueError:
            pass
    else:
        # By default, history shows reviewed evidence (approved + rejected)
        stmt = stmt.where(Evidence.status.in_([EvidenceStatus.approved, EvidenceStatus.rejected]))

    stmt = stmt.order_by(Evidence.reviewed_at.desc(), Evidence.submitted_at.desc())
    res = await db.execute(stmt)
    evidences = res.scalars().all()
    return await _enrich_evidences(evidences, db)


@router.get("/stats")
async def get_evidence_stats(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    user_roles = {r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower() for r in current_user.roles}
    is_admin = "admin" in user_roles

    if is_admin:
        stmt = select(Evidence).options(selectinload(Evidence.assignment).selectinload(Assignment.course))
    else:
        mgr_team = (current_user.team or "").strip()
        cond = or_(
            Profile.reporting_manager_id == current_user.id,
            Evidence.reviewed_by == current_user.id
        )
        if mgr_team:
            cond = or_(cond, Profile.team == mgr_team)
        stmt = (
            select(Evidence)
            .join(Profile, Profile.id == Evidence.user_id)
            .where(cond)
            .options(selectinload(Evidence.assignment).selectinload(Assignment.course))
        )

    res = await db.execute(stmt)
    all_ev = res.scalars().all()

    pending_cnt = sum(1 for e in all_ev if e.status == EvidenceStatus.pending)
    approved_cnt = sum(1 for e in all_ev if e.status == EvidenceStatus.approved)
    rejected_cnt = sum(1 for e in all_ev if e.status == EvidenceStatus.rejected)
    total_credits = sum(
        (e.assignment.course.fixed_credits if e.assignment and e.assignment.course else 0)
        for e in all_ev
        if e.status == EvidenceStatus.approved
    )

    return {
        "pending_count": pending_cnt,
        "approved_count": approved_cnt,
        "rejected_count": rejected_cnt,
        "total_reviewed": approved_cnt + rejected_cnt,
        "total_credits_awarded": total_credits,
    }

@router.patch("/{id}/approve", response_model=EvidenceWithDetails)
async def approve_evidence(
    id: str,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    try:
        stmt = (
            select(Evidence)
            .where(Evidence.id == id)
            .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
        )
        res = await db.execute(stmt)
        evidence = res.scalar_one_or_none()
        if not evidence:
            raise HTTPException(status_code=404, detail="Evidence not found")
            
        if evidence.status != EvidenceStatus.pending:
            raise HTTPException(status_code=400, detail="Evidence is already reviewed")

        evidence_user_id = evidence.user_id
        stmt_u = select(Profile.full_name, Profile.email).where(Profile.id == evidence_user_id)
        u_row = (await db.execute(stmt_u)).first()
            
        evidence.status = EvidenceStatus.approved
        evidence.reviewed_by = current_user.id
        evidence.reviewed_at = datetime.utcnow()
        
        # Update assignment (skipped for past-learning submissions)
        assignment = evidence.assignment
        course_name = assignment.course.name if assignment and assignment.course else "your prior learning"
        if assignment:
            assignment.status = AssignmentStatus.approved
            assignment.completed_at = datetime.utcnow()

        # Award credits (past-learning evidence earns no credits)
        credits_to_award = assignment.course.fixed_credits if assignment else 0
        if credits_to_award > 0:
            ledger_entry = CreditLedger(
                id=str(uuid.uuid4()),
                user_id=evidence.user_id,
                course_id=assignment.course_id,
                assignment_id=assignment.id,
                credits=credits_to_award,
                txn_type=TxnType.award,
                note=f"Credits awarded for completion of course: {assignment.course.name}",
                created_by=current_user.id
            )
            db.add(ledger_entry)

        # Pathway sequential unlock: approve -> unlock next eligible locked steps
        unlocked_steps = []
        if assignment and not assignment.pathway_id:
            from app.models.pathway import PathwayCourse as _PC
            res_pc = await db.execute(
                select(_PC).where(_PC.course_id == assignment.course_id)
            )
            pc_match = res_pc.first()
            if pc_match:
                assignment.pathway_id = pc_match[0].pathway_id
                assignment.pathway_sequence = pc_match[0].sequence_order

        if assignment and assignment.pathway_id:
            from app.models.pathway import LearningPathway as _LP, PathwayCourse as _PC
            from app.models.course import Course as _C
            res_pw = await db.execute(
                select(_LP).where(_LP.id == assignment.pathway_id)
                .options(selectinload(_LP.courses).selectinload(_PC.course))
            )
            pw = res_pw.scalar_one_or_none()
            if pw:
                pcs = sorted(pw.courses, key=lambda x: x.sequence_order)
                # approved course_ids for this user in this pathway
                res_done = await db.execute(select(Assignment.course_id).where(
                    Assignment.user_id == evidence.user_id,
                    Assignment.pathway_id == assignment.pathway_id,
                    Assignment.status == AssignmentStatus.approved,
                ))
                done_ids = {r[0] for r in res_done.all()}
                # a step unlocks when every earlier NON-optional step is approved
                prior_required_done = True
                for pc in pcs:
                    cid = pc.course_id
                    if cid in done_ids:
                        if not pc.is_optional:
                            continue
                        else:
                            continue
                    # cid not yet approved
                    if prior_required_done and not pc.is_optional is False:
                        pass
                    # find this user's assignment for this step
                    res_a = await db.execute(select(Assignment).where(
                        Assignment.user_id == evidence.user_id,
                        Assignment.pathway_id == assignment.pathway_id,
                        Assignment.course_id == cid,
                    ))
                    a_step = res_a.scalar_one_or_none()
                    if a_step and a_step.status == AssignmentStatus.locked and prior_required_done:
                        dur = pc.course.duration_days if pc.course else 7
                        a_step.status = AssignmentStatus.assigned
                        a_step.deadline = date.today() + timedelta(days=max(1, dur or 7))
                        unlocked_steps.append((a_step, pc.course.name if pc.course else cid))
                        if not pc.is_optional:
                            prior_required_done = False  # next required step waits for this one
                    elif not pc.is_optional and cid not in done_ids:
                        prior_required_done = False

        await db.commit()

        # Reload evidence with all relationships cleanly for return
        stmt_reload = (
            select(Evidence)
            .where(Evidence.id == id)
            .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
        )
        res_rel = await db.execute(stmt_reload)
        rel_ev = res_rel.scalar_one()
        evt_detail = EvidenceWithDetails.from_orm(rel_ev)
        if u_row:
            evt_detail.user_name = u_row[0]
            evt_detail.user_email = u_row[1]
        evt_detail.reviewer_name = current_user.full_name
        evt_detail.reviewer_email = current_user.email
        evt_detail.credits_awarded = credits_to_award

        # Evaluate badge criteria now that credits/completions changed
        from app.services.badges import maybe_award_badges
        try:
            awarded = await maybe_award_badges(db, evidence_user_id)
        except Exception:
            awarded = []
        if awarded:
            asyncio.ensure_future(log_audit_action(
                action="BADGES_AWARDED",
                entity_type="user",
                entity_id=evidence_user_id,
                after_data={"badges": awarded},
                actor_id=current_user.id
            ))

        # Allocation emails for newly unlocked pathway steps
        for a_step, cname in unlocked_steps:
            try:
                u_name = u_row[0] if u_row else "User"
                subj, body_html = email_templates.assignment_allocated(
                    assignee_name=u_name, course_name=cname,
                    deadline=a_step.deadline.strftime("%Y-%m-%d"),
                    assigner_name=current_user.full_name or "System",
                )
                asyncio.ensure_future(send_email(
                    recipient_email=u_row[1], subject=subj, body_html=body_html,
                    event_type="assignment_allocated", recipient_id=evidence_user_id, entity_id=a_step.id
                ))
            except Exception:
                pass

        asyncio.ensure_future(log_audit_action(
            action="EVIDENCE_APPROVED",
            entity_type="evidence",
            entity_id=id,
            before_data={"status": "pending"},
            after_data={"status": "approved", "credits_awarded": credits_to_award},
            actor_id=current_user.id
        ))
        # Completion email to the learner
        if u_row:
            subject, body = email_templates.approval_completion(
                assignee_name=u_row[0],
                course_name=course_name,
                credits=credits_to_award,
                reviewer_name=current_user.full_name
            )
            asyncio.ensure_future(send_email(
                recipient_email=u_row[1],
                subject=subject,
                body_html=body,
                event_type="approval_completion",
                recipient_id=evidence_user_id,
                entity_id=id
            ))
        return evt_detail
    except Exception as e:
        import traceback
        traceback.print_exc()
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=f"Approve error: {str(e)}")

@router.patch("/{id}/reject", response_model=EvidenceWithDetails)
async def reject_evidence(
    id: str,
    payload: EvidenceReview,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Evidence)
        .where(Evidence.id == id)
        .options(selectinload(Evidence.assignment).selectinload(Assignment.course).selectinload(Course.fees))
    )
    res = await db.execute(stmt)
    evidence = res.scalar_one_or_none()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    if evidence.status != EvidenceStatus.pending:
        raise HTTPException(status_code=400, detail="Evidence is already reviewed")

    if not payload.rejection_reason or not payload.rejection_reason.strip():
        raise HTTPException(status_code=400, detail="Rejection reason is required")

    evidence.status = EvidenceStatus.rejected
    evidence.reviewed_by = current_user.id
    evidence.reviewed_at = datetime.utcnow()
    evidence.rejection_reason = payload.rejection_reason
    
    # Update assignment (skipped for past-learning submissions)
    assignment = evidence.assignment
    if assignment:
        assignment.status = AssignmentStatus.rejected
    
    # Capture ORM values before commit (see approve_evidence note)
    evidence_user_id = evidence.user_id
    course_name = assignment.course.name if assignment else "your prior learning"
    # Serialize BEFORE the next query — autoflush expires server-onupdate
    # columns (updated_at), and lazy-loading them in async context fails
    evt_detail = EvidenceWithDetails.from_orm(evidence)
    stmt_u = select(Profile.full_name, Profile.email).where(Profile.id == evidence_user_id)
    u_row = (await db.execute(stmt_u)).first()
    if u_row:
        evt_detail.user_name = u_row[0]
        evt_detail.user_email = u_row[1]
    evt_detail.reviewer_name = current_user.full_name
    evt_detail.reviewer_email = current_user.email
    evt_detail.credits_awarded = 0

    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="EVIDENCE_REJECTED",
        entity_type="evidence",
        entity_id=id,
        before_data={"status": "pending"},
        after_data={"status": "rejected", "rejection_reason": payload.rejection_reason},
        actor_id=current_user.id
    ))
    # Rejection email to the learner
    if u_row:
        subject, body = email_templates.evidence_rejected(
            assignee_name=u_row[0],
            course_name=course_name,
            reason=payload.rejection_reason,
            reviewer_name=current_user.full_name
        )
        asyncio.ensure_future(send_email(
            recipient_email=u_row[1],
            subject=subject,
            body_html=body,
            event_type="evidence_rejected",
            recipient_id=evidence_user_id,
            entity_id=id
        ))
    return evt_detail

@router.get("/{id}/file")
async def download_evidence_file(
    id: str,
    token: Optional[str] = None,
    auth: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)),
    db: AsyncSession = Depends(get_db)
):
    final_token = auth.credentials if auth else token
    if not final_token:
        raise HTTPException(status_code=401, detail="Authentication required")
        
    payload = decode_access_token(final_token)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid token")
        
    user_id = payload.get("sub")
    stmt_u = select(Profile).where(Profile.id == user_id).options(selectinload(Profile.roles))
    res_u = await db.execute(stmt_u)
    current_user = res_u.scalar_one_or_none()
    
    if not current_user or not current_user.is_active:
        raise HTTPException(status_code=401, detail="Invalid or inactive user")

    stmt = select(Evidence).where(Evidence.id == id)
    res = await db.execute(stmt)
    evidence = res.scalar_one_or_none()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    # Check permissions: users can view their own files, manager/admin can view any file
    is_manager_or_admin = any(r.role in [AppRole.manager, AppRole.admin] for r in current_user.roles)
    if not is_manager_or_admin and evidence.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this file")
        
    file_path = os.path.join(settings.UPLOAD_DIR, evidence.file_path)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Physical file not found on disk")
        
    return FileResponse(file_path, filename=evidence.file_name)
