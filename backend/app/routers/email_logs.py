import json
import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql import func
from sqlalchemy.orm import selectinload

from app.database import get_db, AsyncSessionLocal
from app.auth.deps import require_admin, get_current_user
from app.models.email_log import EmailLog, EmailStatus, EmailTemplate, EmailCampaign, EmailAutomationRule
from app.models.system_settings import SystemSettings
from app.models.user import Profile
from app.models.department import Department
from app.services.email_service import (
    send_email,
    retry_failed,
    test_smtp_connection,
    render_template_text,
    dispatch_campaign,
)

router = APIRouter(prefix="/email", tags=["email"])

# 1x1 Transparent GIF binary for tracking pixel
TRACKING_PIXEL_GIF = (
    b"GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04"
    b"\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;"
)


def to_naive_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalize datetime to timezone-naive UTC for consistent comparison and storage."""
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


# ============================================================================
# Schemas
# ============================================================================

class SmtpSettingsUpdate(BaseModel):
    smtp_host: Optional[str] = None
    smtp_port: Optional[str] = None
    smtp_user: Optional[str] = None
    smtp_pass: Optional[str] = None
    smtp_tls: Optional[str] = None
    email_from_name: Optional[str] = None
    email_from: Optional[str] = None


class SmtpTestRequest(BaseModel):
    test_email: str
    smtp_host: Optional[str] = None
    smtp_port: Optional[str] = None
    smtp_user: Optional[str] = None
    smtp_pass: Optional[str] = None
    smtp_tls: Optional[str] = None
    email_from_name: Optional[str] = None
    email_from: Optional[str] = None


class TemplateCreate(BaseModel):
    name: str
    subject: str
    body_html: str
    category: Optional[str] = "general"
    variables_json: Optional[str] = None


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    body_html: Optional[str] = None
    category: Optional[str] = None
    variables_json: Optional[str] = None


class TemplatePreviewRequest(BaseModel):
    subject: str
    body_html: str
    sample_context: Optional[Dict[str, Any]] = None


class CampaignCreate(BaseModel):
    name: str
    subject: str
    body_html: str
    template_id: Optional[str] = None
    recipient_type: str = "all"  # all, role, department, custom
    recipient_filter: Optional[str] = None  # JSON string
    scheduled_at: Optional[datetime] = None
    send_now: Optional[bool] = False


class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    body_html: Optional[str] = None
    template_id: Optional[str] = None
    recipient_type: Optional[str] = None
    recipient_filter: Optional[str] = None
    scheduled_at: Optional[datetime] = None


class AutomationRuleUpdate(BaseModel):
    template_id: Optional[str] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None


# ============================================================================
# Public Tracking Endpoints
# ============================================================================

@router.get("/track/open/{log_id}")
async def track_email_open(log_id: str, db: AsyncSession = Depends(get_db)):
    """Public tracking pixel for email opens."""
    res = await db.execute(select(EmailLog).where(EmailLog.id == log_id))
    log = res.scalar_one_or_none()
    if log:
        if not log.opened_at:
            log.opened_at = datetime.utcnow()
            if log.status in ("sent", "delivered"):
                log.status = "opened"
            
            # Increment campaign opened counter
            if log.campaign_id:
                c_res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == log.campaign_id))
                c = c_res.scalar_one_or_none()
                if c:
                    c.opened_count = (c.opened_count or 0) + 1
            await db.commit()

    return Response(
        content=TRACKING_PIXEL_GIF,
        media_type="image/gif",
        headers={"Cache-Control": "no-cache, no-store, must-revalidate", "Pragma": "no-cache"},
    )


@router.get("/track/click/{log_id}")
async def track_email_click(
    log_id: str,
    url: str = Query(..., description="Target destination URL"),
    db: AsyncSession = Depends(get_db),
):
    """Public link redirect tracking for email clicks."""
    res = await db.execute(select(EmailLog).where(EmailLog.id == log_id))
    log = res.scalar_one_or_none()
    if log:
        if not log.clicked_at:
            log.clicked_at = datetime.utcnow()
            log.status = "clicked"
            if log.campaign_id:
                c_res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == log.campaign_id))
                c = c_res.scalar_one_or_none()
                if c:
                    c.clicked_count = (c.clicked_count or 0) + 1
            await db.commit()

    # Safety check on target url
    target = url if url.startswith(("http://", "https://")) else f"https://{url}"
    return RedirectResponse(url=target, status_code=status.HTTP_302_FOUND)


# ============================================================================
# SMTP Configuration & Test Connection
# ============================================================================

@router.get("/settings")
async def get_smtp_settings(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get current SMTP configuration."""
    keys = ["smtp_host", "smtp_port", "smtp_user", "smtp_pass", "smtp_tls", "email_from_name", "email_from"]
    res = await db.execute(select(SystemSettings).where(SystemSettings.key_name.in_(keys)))
    rows = {r.key_name: r.value_data for r in res.scalars().all()}
    has_pass = bool(rows.get("smtp_pass"))
    rows["smtp_pass"] = "••••••••" if has_pass else ""
    return rows


@router.patch("/settings")
async def update_smtp_settings(
    payload: SmtpSettingsUpdate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: update SMTP configuration."""
    updates = payload.dict(exclude_none=True)
    for key, value in updates.items():
        if key == "smtp_pass" and value.startswith("••"):
            # Do not overwrite with mask
            continue
        res = await db.execute(select(SystemSettings).where(SystemSettings.key_name == key))
        setting = res.scalar_one_or_none()
        if setting:
            setting.value_data = value
            setting.updated_by = current_user.id
        else:
            db.add(SystemSettings(key_name=key, value_data=value, updated_by=current_user.id))
    await db.commit()
    return {"message": "SMTP settings updated successfully"}


@router.post("/settings/test")
async def test_smtp_endpoint(
    payload: SmtpTestRequest,
    current_user: Profile = Depends(require_admin),
):
    """Admin: verify SMTP configuration and send a live test message."""
    overrides = payload.dict(exclude_none=True)
    test_email = overrides.pop("test_email")
    if overrides.get("smtp_pass") and overrides["smtp_pass"].startswith("••"):
        overrides.pop("smtp_pass")  # Use stored password

    result = await test_smtp_connection(test_email=test_email, custom_cfg=overrides)
    if not result.get("success"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.get("error", "SMTP test failed. Check host, port, credentials, and TLS settings."),
        )
    return result


# ============================================================================
# Email Templates CRUD & Preview
# ============================================================================

@router.get("/templates")
async def list_email_templates(
    category: Optional[str] = None,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list all reusable email templates."""
    stmt = select(EmailTemplate).order_by(EmailTemplate.created_at.desc())
    if category and category != "all":
        stmt = stmt.where(EmailTemplate.category == category)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/templates/{template_id}")
async def get_email_template(
    template_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get a specific email template."""
    res = await db.execute(select(EmailTemplate).where(EmailTemplate.id == template_id))
    tmpl = res.scalar_one_or_none()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Email template not found")
    return tmpl


@router.post("/templates")
async def create_email_template(
    payload: TemplateCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: create a new reusable email template."""
    tmpl = EmailTemplate(
        id=str(uuid.uuid4()),
        name=payload.name,
        subject=payload.subject,
        body_html=payload.body_html,
        category=payload.category or "general",
        variables_json=payload.variables_json,
        created_by=current_user.id,
    )
    db.add(tmpl)
    await db.commit()
    await db.refresh(tmpl)
    return tmpl


@router.put("/templates/{template_id}")
async def update_email_template(
    template_id: str,
    payload: TemplateUpdate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: update an existing email template."""
    res = await db.execute(select(EmailTemplate).where(EmailTemplate.id == template_id))
    tmpl = res.scalar_one_or_none()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Email template not found")

    for k, v in payload.dict(exclude_none=True).items():
        setattr(tmpl, k, v)
    await db.commit()
    await db.refresh(tmpl)
    return tmpl


@router.delete("/templates/{template_id}")
async def delete_email_template(
    template_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: delete an email template."""
    res = await db.execute(select(EmailTemplate).where(EmailTemplate.id == template_id))
    tmpl = res.scalar_one_or_none()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Email template not found")
    await db.delete(tmpl)
    await db.commit()
    return {"message": "Template deleted successfully"}


@router.post("/templates/preview")
async def preview_email_template(
    payload: TemplatePreviewRequest,
    current_user: Profile = Depends(require_admin),
):
    """Admin: preview email template with simulated context variables."""
    user_role_str = "admin"
    if hasattr(current_user, "roles") and current_user.roles:
        role_obj = current_user.roles[0].role
        user_role_str = role_obj.value if hasattr(role_obj, "value") else str(role_obj)

    default_context = {
        "user_name": current_user.full_name or "Alex Morgan",
        "user_email": current_user.email,
        "role": user_role_str,
        "course_name": "Full Stack Mastery & Cloud Architecture",
        "course_type": "Technical Pathway",
        "deadline": "November 30, 2026",
        "days_left": "3",
        "credits": "50",
        "reviewer_name": "Sarah Connor (Lead Admin)",
        "badge_name": "Gold Master",
        "badge_level": "Level 3",
        "total_credits": "350",
        "announcement_title": "Q4 SGS Platform Updates & New Certifications",
        "content": "We are excited to roll out new advanced engineering pathways, automated credential tracking, and streamlined reward allocation across all teams.",
        "sender_name": "SGS Operations Team",
        "login_url": "http://localhost:5173/login",
    }
    if payload.sample_context:
        default_context.update(payload.sample_context)

    rendered_subject = render_template_text(payload.subject, default_context)
    rendered_body = render_template_text(payload.body_html, default_context)
    return {
        "rendered_subject": rendered_subject,
        "rendered_body_html": rendered_body,
        "context_used": default_context,
    }


# ============================================================================
# Email Campaign Management & Scheduling
# ============================================================================

@router.get("/campaigns")
async def list_campaigns(
    status_filter: Optional[str] = None,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list email campaigns with delivery and engagement metrics."""
    stmt = select(EmailCampaign).order_by(EmailCampaign.created_at.desc())
    if status_filter and status_filter != "all":
        stmt = stmt.where(EmailCampaign.status == status_filter)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/campaigns/{campaign_id}")
async def get_campaign(
    campaign_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get a campaign and its linked recipient delivery logs."""
    c_res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    campaign = c_res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # Fetch recipient logs
    logs_res = await db.execute(
        select(EmailLog)
        .where(EmailLog.campaign_id == campaign_id)
        .order_by(EmailLog.created_at.desc())
        .limit(100)
    )
    logs = logs_res.scalars().all()

    return {
        "campaign": campaign,
        "logs": logs,
    }


@router.post("/campaigns")
async def create_campaign(
    payload: CampaignCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: create a new email campaign (immediate send or scheduled)."""
    campaign_id = str(uuid.uuid4())
    scheduled_dt = to_naive_utc(payload.scheduled_at)
    now_utc = datetime.utcnow()

    status_val = "draft"
    if payload.send_now:
        status_val = "sending"
    elif scheduled_dt and scheduled_dt > now_utc:
        status_val = "scheduled"

    campaign = EmailCampaign(
        id=campaign_id,
        name=payload.name,
        subject=payload.subject,
        body_html=payload.body_html,
        template_id=payload.template_id,
        recipient_type=payload.recipient_type,
        recipient_filter=payload.recipient_filter,
        status=status_val,
        scheduled_at=scheduled_dt,
        created_by=current_user.id,
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)

    if payload.send_now:
        # Fire background dispatch
        import asyncio
        asyncio.ensure_future(dispatch_campaign(campaign_id))

    return campaign


@router.put("/campaigns/{campaign_id}")
async def update_campaign(
    campaign_id: str,
    payload: CampaignUpdate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: update campaign draft or scheduled details."""
    res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if campaign.status in ("sent", "sending"):
        raise HTTPException(status_code=400, detail="Cannot edit an in-flight or completed campaign")

    updates = payload.dict(exclude_none=True)
    if "scheduled_at" in updates:
        updates["scheduled_at"] = to_naive_utc(updates["scheduled_at"])

    for k, v in updates.items():
        setattr(campaign, k, v)

    # Re-evaluate status if scheduled_at modified
    sched_dt = to_naive_utc(campaign.scheduled_at)
    if sched_dt and sched_dt > datetime.utcnow():
        campaign.status = "scheduled"

    await db.commit()
    await db.refresh(campaign)
    return campaign


@router.post("/campaigns/{campaign_id}/send")
async def send_campaign_immediately(
    campaign_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: trigger immediate dispatch of a campaign."""
    res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if campaign.status in ("sent", "sending"):
        raise HTTPException(status_code=400, detail=f"Campaign is already {campaign.status}")

    import asyncio
    asyncio.ensure_future(dispatch_campaign(campaign_id))
    return {"message": "Campaign dispatch initiated"}


@router.post("/campaigns/{campaign_id}/cancel")
async def cancel_campaign(
    campaign_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: cancel a scheduled campaign."""
    res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if campaign.status == "sent":
        raise HTTPException(status_code=400, detail="Cannot cancel an already completed campaign")

    campaign.status = "cancelled"
    await db.commit()
    return {"message": "Campaign cancelled successfully"}


@router.delete("/campaigns/{campaign_id}")
async def delete_campaign(
    campaign_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: delete a campaign."""
    res = await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    campaign = res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    await db.delete(campaign)
    await db.commit()
    return {"message": "Campaign deleted successfully"}


# ============================================================================
# Email Automation Rules
# ============================================================================

@router.get("/automations")
async def list_automations(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list all system automated email trigger rules."""
    res = await db.execute(select(EmailAutomationRule).order_by(EmailAutomationRule.created_at.asc()))
    rules = res.scalars().all()
    return rules


@router.put("/automations/{rule_id}")
async def update_automation(
    rule_id: str,
    payload: AutomationRuleUpdate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: toggle automation rule or link a custom email template."""
    res = await db.execute(select(EmailAutomationRule).where(EmailAutomationRule.id == rule_id))
    rule = res.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="Automation rule not found")

    for k, v in payload.dict(exclude_none=True).items():
        setattr(rule, k, v)

    await db.commit()
    await db.refresh(rule)
    return rule


# ============================================================================
# Email Delivery Logs & Reports
# ============================================================================

@router.get("/logs/stats")
async def email_stats(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: overall email delivery and engagement statistics."""
    res = await db.execute(
        select(EmailLog.status, func.count(EmailLog.id).label("count"))
        .group_by(EmailLog.status)
    )
    rows = res.all()
    stats = {row[0]: row[1] for row in rows}

    # Count opened and clicked explicitly
    opened_res = await db.execute(select(func.count(EmailLog.id)).where(EmailLog.opened_at.isnot(None)))
    total_opened = opened_res.scalar() or 0

    clicked_res = await db.execute(select(func.count(EmailLog.id)).where(EmailLog.clicked_at.isnot(None)))
    total_clicked = clicked_res.scalar() or 0

    campaigns_res = await db.execute(select(func.count(EmailCampaign.id)))
    total_campaigns = campaigns_res.scalar() or 0

    templates_res = await db.execute(select(func.count(EmailTemplate.id)))
    total_templates = templates_res.scalar() or 0

    return {
        "queued": stats.get("queued", 0),
        "sent": stats.get("sent", 0),
        "delivered": stats.get("delivered", 0) + stats.get("sent", 0) + total_opened,
        "opened": total_opened,
        "clicked": total_clicked,
        "failed": stats.get("failed", 0),
        "retry": stats.get("retry", 0),
        "bounced": stats.get("bounced", 0),
        "total": sum(stats.values()),
        "total_campaigns": total_campaigns,
        "total_templates": total_templates,
    }


@router.get("/logs")
async def list_email_logs(
    status: Optional[str] = None,
    event_type: Optional[str] = None,
    campaign_id: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 100,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list email delivery logs with rich search and filtering."""
    stmt = select(EmailLog).order_by(EmailLog.created_at.desc()).limit(limit)
    if status and status != "all":
        stmt = stmt.where(EmailLog.status == status)
    if event_type and event_type != "all":
        stmt = stmt.where(EmailLog.event_type == event_type)
    if campaign_id:
        stmt = stmt.where(EmailLog.campaign_id == campaign_id)
    if search:
        search_filter = f"%{search}%"
        stmt = stmt.where(
            (EmailLog.recipient_email.ilike(search_filter)) |
            (EmailLog.subject.ilike(search_filter))
        )

    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/logs/{log_id}")
async def get_email_log(
    log_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get detailed log for a specific email including rendered body."""
    res = await db.execute(select(EmailLog).where(EmailLog.id == log_id))
    log = res.scalar_one_or_none()
    if not log:
        raise HTTPException(status_code=404, detail="Email log record not found")
    return log


@router.post("/logs/{log_id}/retry")
async def retry_email(
    log_id: str,
    current_user: Profile = Depends(require_admin),
):
    """Admin: mark a failed email for retry and attempt redelivery."""
    success = await retry_failed(log_id)
    if not success:
        raise HTTPException(status_code=400, detail="Email is already sent or cannot be retried")
    return {"message": "Email delivery re-attempt queued successfully"}
