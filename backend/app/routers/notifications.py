from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy.sql import func
from typing import List
from datetime import datetime, date
import uuid
import asyncio

from app.database import get_db, AsyncSessionLocal
from app.auth.deps import get_current_user, require_admin
from app.models.user import Profile, UserRole, AppRole
from app.services.email_service import send_email
from app.services import email_templates
from app.audit_hook import log_audit_action
from app.models.notification import Notification
from app.models.assignment import Assignment, AssignmentStatus
from app.models.escalation import EscalationRule, EscalateTo
from app.schemas.notification import NotificationSchema

router = APIRouter(prefix="/notifications", tags=["notifications"])


async def run_notification_cycle(db: AsyncSession) -> int:
    """One pass of the notification + escalation engine.

    Called by the admin endpoint and by the background scheduler.
    Returns the number of notifications created.
    """
    today = date.today()
    generated_count = 0

    # ── 1. Mark overdue assignments + notify the employee (D0) ──────────────
    stmt = select(Assignment).where(
        Assignment.status.in_([AssignmentStatus.assigned, AssignmentStatus.in_progress]),
        Assignment.deadline < today
    ).options(selectinload(Assignment.course))
    res = await db.execute(stmt)
    overdue_assignments = res.scalars().all()

    for assign in overdue_assignments:
        assign.status = AssignmentStatus.overdue

        stmt_check = select(Notification).where(
            Notification.user_id == assign.user_id,
            Notification.kind == "assignment_overdue",
            Notification.entity_id == assign.id
        )
        res_check = await db.execute(stmt_check)
        if res_check.scalar_one_or_none():
            continue

        db.add(Notification(
            id=str(uuid.uuid4()),
            user_id=assign.user_id,
            kind="assignment_overdue",
            title=f"Action Required: Overdue Assignment '{assign.course.name}'",
            body=f"Your assignment was due on {assign.deadline.strftime('%Y-%m-%d')}. Please upload evidence immediately.",
            link="/assignments",
            entity_id=assign.id,
            priority="high"
        ))
        generated_count += 1

        stmt_usr = select(Profile).where(Profile.id == assign.user_id)
        usr = (await db.execute(stmt_usr)).scalar_one_or_none()
        if usr:
            subj, body_html = email_templates.overdue_notification(
                assignee_name=usr.full_name,
                course_name=assign.course.name,
                deadline=assign.deadline.strftime("%Y-%m-%d"),
                days_overdue=(today - assign.deadline).days
            )
            import asyncio as _aio
            _aio.ensure_future(send_email(
                recipient_email=usr.email, subject=subj, body_html=body_html,
                event_type="overdue_notification", recipient_id=usr.id, entity_id=assign.id
            ))

    # ── 2. Deadline reminders at 7 / 3 / 1 / 0 days before due ──────────────
    stmt_soon = select(Assignment).where(
        Assignment.status.in_([AssignmentStatus.assigned, AssignmentStatus.in_progress]),
        func.datediff(Assignment.deadline, today) <= 7,
        func.datediff(Assignment.deadline, today) >= 0
    ).options(selectinload(Assignment.course))
    upcoming_assignments = (await db.execute(stmt_soon)).scalars().all()

    for assign in upcoming_assignments:
        days_left = (assign.deadline - today).days
        if days_left not in (7, 3, 1, 0):
            continue
        entity_key = f"{assign.id}:{days_left}"

        stmt_check = select(Notification).where(
            Notification.user_id == assign.user_id,
            Notification.kind == "deadline_soon",
            Notification.entity_id == entity_key
        )
        if (await db.execute(stmt_check)).scalar_one_or_none():
            continue

        db.add(Notification(
            id=str(uuid.uuid4()),
            user_id=assign.user_id,
            kind="deadline_soon",
            title=f"Reminder: '{assign.course.name}' due in {days_left} day{'s' if days_left != 1 else ''}",
            body=f"Your assignment is due on {assign.deadline.strftime('%Y-%m-%d')}. Submit your evidence before the deadline.",
            link="/assignments",
            entity_id=entity_key,
            priority="medium" if days_left > 1 else "high"
        ))
        generated_count += 1

        stmt_usr = select(Profile).where(Profile.id == assign.user_id)
        usr = (await db.execute(stmt_usr)).scalar_one_or_none()
        if usr:
            subj, body_html = email_templates.deadline_reminder(
                assignee_name=usr.full_name,
                course_name=assign.course.name,
                deadline=assign.deadline.strftime("%Y-%m-%d"),
                days_left=days_left
            )
            import asyncio as _aio
            _aio.ensure_future(send_email(
                recipient_email=usr.email, subject=subj, body_html=body_html,
                event_type="deadline_reminder", recipient_id=usr.id, entity_id=entity_key
            ))

    # ── 3. Escalations: D+1 manager, D+X admin (configurable via rules) ─────
    stmt_rules = select(EscalationRule).where(EscalationRule.is_active == True)
    rules = (await db.execute(stmt_rules)).scalars().all()
    mgr_rule = next((r for r in rules if r.trigger_event == "assignment_overdue"
                     and r.escalate_to in (EscalateTo.manager, EscalateTo.both)), None)
    adm_rule = next((r for r in rules if r.trigger_event == "assignment_overdue"
                     and r.escalate_to in (EscalateTo.admin, EscalateTo.both)), None)
    mgr_days = mgr_rule.days_threshold if mgr_rule else 1
    adm_days = adm_rule.days_threshold if adm_rule else 7

    stmt_over = select(Assignment).where(
        Assignment.status == AssignmentStatus.overdue,
        func.datediff(today, Assignment.deadline) >= min(mgr_days, adm_days)
    ).options(selectinload(Assignment.course), selectinload(Assignment.user))
    overdue_escalations = (await db.execute(stmt_over)).scalars().all()

    stmt_admins = (
        select(Profile)
        .join(UserRole, UserRole.user_id == Profile.id)
        .where(UserRole.role == AppRole.admin, Profile.is_active == True)
    )
    admins = (await db.execute(stmt_admins)).scalars().all()

    for assign in overdue_escalations:
        days_overdue = (today - assign.deadline).days

        # D+mgr_days → notify the employee's manager
        manager_id = assign.user.reporting_manager_id
        if manager_id and days_overdue >= mgr_days:
            entity_key = f"{assign.id}:manager"
            stmt_check = select(Notification).where(
                Notification.user_id == manager_id,
                Notification.kind == "escalation",
                Notification.entity_id == entity_key
            )
            if not (await db.execute(stmt_check)).scalar_one_or_none():
                db.add(Notification(
                    id=str(uuid.uuid4()),
                    user_id=manager_id,
                    kind="escalation",
                    title=f"Escalation: {assign.user.full_name} is {days_overdue}d overdue for '{assign.course.name}'",
                    body=f"{assign.user.full_name} has an assignment overdue by {days_overdue} days. Please follow up.",
                    link="/manager/team",
                    entity_id=entity_key,
                    priority="critical"
                ))
                generated_count += 1

                stmt_mgr = select(Profile).where(Profile.id == manager_id)
                mgr = (await db.execute(stmt_mgr)).scalar_one_or_none()
                if mgr:
                    subj, body_html = email_templates.manager_escalation(
                        manager_name=mgr.full_name,
                        employee_name=assign.user.full_name,
                        course_name=assign.course.name,
                        deadline=assign.deadline.strftime("%Y-%m-%d"),
                        days_overdue=days_overdue
                    )
                    import asyncio as _aio
                    _aio.ensure_future(send_email(
                        recipient_email=mgr.email, subject=subj, body_html=body_html,
                        event_type="manager_escalation", recipient_id=manager_id, entity_id=entity_key
                    ))

        # D+adm_days → escalate to all admins
        if days_overdue >= adm_days:
            for admin in admins:
                entity_key = f"{assign.id}:admin:{admin.id}"
                stmt_check = select(Notification).where(
                    Notification.user_id == admin.id,
                    Notification.kind == "escalation_admin",
                    Notification.entity_id == entity_key
                )
                if (await db.execute(stmt_check)).scalar_one_or_none():
                    continue
                db.add(Notification(
                    id=str(uuid.uuid4()),
                    user_id=admin.id,
                    kind="escalation_admin",
                    title=f"Admin escalation: {assign.user.full_name} — '{assign.course.name}' {days_overdue}d overdue",
                    body=f"{assign.user.full_name} ({assign.user.email}) has an assignment overdue by {days_overdue} days. Manager: {assign.user.reporting_manager_id or 'unassigned'}.",
                    link="/admin/users",
                    entity_id=entity_key,
                    priority="critical"
                ))
                generated_count += 1

                subj, body_html = email_templates.manager_escalation(
                    manager_name=admin.full_name,
                    employee_name=assign.user.full_name,
                    course_name=assign.course.name,
                    deadline=assign.deadline.strftime("%Y-%m-%d"),
                    days_overdue=days_overdue
                )
                import asyncio as _aio
                _aio.ensure_future(send_email(
                    recipient_email=admin.email, subject=f"[SGS Escalation] {subj}",
                    body_html=body_html, event_type="admin_escalation",
                    recipient_id=admin.id, entity_id=entity_key
                ))

    await db.commit()
    return generated_count


@router.get("", response_model=List[NotificationSchema])
async def list_my_notifications(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(200)
    )
    res = await db.execute(stmt)
    return res.scalars().all()

@router.post("/read-all")
async def mark_all_notifications_read(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Notification).where(Notification.user_id == current_user.id, Notification.read_at == None)
    res = await db.execute(stmt)
    unreads = res.scalars().all()
    for notif in unreads:
        notif.read_at = datetime.utcnow()
    await db.commit()
    return {"message": f"Marked {len(unreads)} notifications as read"}

@router.patch("/{id}/read", response_model=NotificationSchema)
async def mark_notification_read(
    id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Notification).where(Notification.id == id, Notification.user_id == current_user.id)
    res = await db.execute(stmt)
    notif = res.scalar_one_or_none()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")

    notif.read_at = datetime.utcnow()
    await db.commit()
    return notif

@router.post("/generate")
async def generate_notifications(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Manual trigger for the notification/escalation engine (also runs on a schedule)."""
    count = await run_notification_cycle(db)
    asyncio.ensure_future(log_audit_action(action="NOTIFICATIONS_GENERATED", entity_type="notification", after_data={"count": count}, actor_id=current_user.id))
    return {"message": f"Generated {count} notifications and escalations"}
