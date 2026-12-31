"""Async email service — sends via SMTP, tracks delivery/opens/clicks,
and logs every attempt to email_log table.
"""

import asyncio
import smtplib
import uuid
import re
import os
import json
import logging
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional, Dict, Any, List

from app.database import AsyncSessionLocal
from app.models.email_log import EmailLog, EmailStatus, EmailCampaign, EmailTemplate
from app.models.user import Profile

logger = logging.getLogger("sgs.email")


def render_template_text(template_str: str, context: Dict[str, Any]) -> str:
    """Replaces {{variable}} and {{ variable }} placeholders with values from context."""
    if not template_str:
        return ""
    result = template_str
    for key, value in context.items():
        pattern = re.compile(r"\{\{\s*" + re.escape(key) + r"\s*\}\}", re.IGNORECASE)
        result = pattern.sub(str(value) if value is not None else "", result)
    return result


async def get_smtp_config(custom_overrides: Optional[dict] = None) -> dict:
    """Read SMTP settings from system_settings table, applying optional overrides."""
    try:
        async with AsyncSessionLocal() as session:
            from sqlalchemy.future import select
            from app.models.system_settings import SystemSettings
            res = await session.execute(
                select(SystemSettings).where(SystemSettings.key_name.in_([
                    "smtp_host", "smtp_port", "smtp_user", "smtp_pass",
                    "smtp_tls", "email_from_name", "email_from"
                ]))
            )
            rows = {r.key_name: r.value_data for r in res.scalars().all()}
            
            cfg = {
                "host": rows.get("smtp_host", ""),
                "port": int(rows.get("smtp_port", "587") or "587"),
                "user": rows.get("smtp_user", ""),
                "password": rows.get("smtp_pass", ""),
                "tls": str(rows.get("smtp_tls", "true")).lower() in ("true", "1", "yes"),
                "from_name": rows.get("email_from_name", "SGS Platform"),
                "from_email": rows.get("email_from", ""),
            }
            if custom_overrides:
                for k, v in custom_overrides.items():
                    if v is not None and v != "":
                        if k == "smtp_port":
                            cfg["port"] = int(v)
                        elif k == "smtp_host":
                            cfg["host"] = v
                        elif k == "smtp_user":
                            cfg["user"] = v
                        elif k == "smtp_pass":
                            cfg["password"] = v
                        elif k == "smtp_tls":
                            cfg["tls"] = str(v).lower() in ("true", "1", "yes")
                        elif k == "email_from_name":
                            cfg["from_name"] = v
                        elif k == "email_from":
                            cfg["from_email"] = v
            return cfg
    except Exception as e:
        logger.error(f"Error fetching SMTP config: {e}")
        return {}


def _from_addr(cfg: dict) -> str:
    """Build a valid From header. SES-style SMTP usernames aren't email addresses,
    so prefer the dedicated email_from setting, then a user that looks like an email."""
    email = cfg.get("from_email") or ""
    if not email and "@" in (cfg.get("user") or ""):
        email = cfg["user"]
    if not email:
        email = "noreply@localhost"
    name = cfg.get("from_name") or "SGS Platform"
    return f"{name} <{email}>"


def test_smtp_sync(cfg: dict, test_email: str) -> dict:
    """Synchronous test of SMTP credentials by connecting, authenticating, and sending a test email."""
    if not cfg.get("host"):
        return {"success": False, "error": "SMTP Host is required."}
    
    from_addr = _from_addr(cfg)
    
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "SGS Platform — SMTP Test Email"
    msg["From"] = from_addr
    msg["To"] = test_email
    
    test_html = f"""<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;">
  <div style="max-width: 550px; margin: 0 auto; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0; padding: 24px;">
    <h2 style="color: #16a34a; margin-top: 0;">✓ SMTP Configuration Verified</h2>
    <p>This is a test email sent from the <strong>Skill Governance System (SGS)</strong>.</p>
    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px; border-radius: 6px; font-size: 13px; color: #166534;">
      <p style="margin: 0;"><strong>Host:</strong> {cfg.get('host')}:{cfg.get('port')}</p>
      <p style="margin: 4px 0 0 0;"><strong>Username:</strong> {cfg.get('user') or 'None'}</p>
      <p style="margin: 4px 0 0 0;"><strong>TLS Enabled:</strong> {cfg.get('tls')}</p>
      <p style="margin: 4px 0 0 0;"><strong>Timestamp:</strong> {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}</p>
    </div>
    <p style="font-size: 13px; color: #64748b; margin-top: 20px;">If you received this message, your outbound mail settings are functioning properly.</p>
  </div>
</body>
</html>"""
    msg.attach(MIMEText(test_html, "html"))

    try:
        with smtplib.SMTP(cfg["host"], cfg["port"], timeout=12) as server:
            server.ehlo()
            if cfg.get("tls"):
                server.starttls()
                server.ehlo()
            if cfg.get("user") and cfg.get("password"):
                server.login(cfg["user"], cfg["password"])
            server.sendmail(from_addr, [test_email], msg.as_string())
        return {"success": True, "message": f"Test email successfully sent to {test_email}"}
    except Exception as exc:
        return {"success": False, "error": str(exc)}


async def test_smtp_connection(test_email: str, custom_cfg: Optional[dict] = None) -> dict:
    """Async test of SMTP settings."""
    cfg = await get_smtp_config(custom_cfg)
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, test_smtp_sync, cfg, test_email)


async def send_email(
    recipient_email: str,
    subject: str,
    body_html: str,
    event_type: str,
    recipient_id: Optional[str] = None,
    entity_id: Optional[str] = None,
    campaign_id: Optional[str] = None,
    template_id: Optional[str] = None,
) -> str:
    """Queue an email, write an initial log record, and asynchronously dispatch via SMTP.
    Appends an open tracking pixel to HTML emails.
    """
    log_id = str(uuid.uuid4())

    # Build tracking pixel:
    tracking_pixel = f'<img src="http://localhost:8000/api/email/track/open/{log_id}" width="1" height="1" alt="" style="display:none;" />'
    if "</body>" in body_html:
        tracked_body = body_html.replace("</body>", f"{tracking_pixel}</body>")
    else:
        tracked_body = body_html + tracking_pixel

    async with AsyncSessionLocal() as session:
        session.add(EmailLog(
            id=log_id,
            recipient_email=recipient_email,
            recipient_id=recipient_id,
            campaign_id=campaign_id,
            template_id=template_id,
            event_type=event_type,
            entity_id=entity_id,
            subject=subject,
            body_html=tracked_body,
            status=EmailStatus.queued.value,
        ))
        try:
            await session.commit()
        except Exception as e:
            logger.error(f"Failed to record email log: {e}")
            await session.rollback()

    asyncio.ensure_future(_deliver(log_id, recipient_email, subject, tracked_body, campaign_id))
    return log_id


async def retry_failed(log_id: str) -> bool:
    """Re-attempt delivery for a failed email using the saved HTML body."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy.future import select
        res = await session.execute(select(EmailLog).where(EmailLog.id == log_id))
        log = res.scalar_one_or_none()
        if not log or log.status == EmailStatus.sent.value:
            return False
        
        log.status = EmailStatus.retry.value
        log.retry_count += 1
        recipient_email = log.recipient_email
        subject = log.subject
        body_html = log.body_html or f"<p>{log.subject}</p>"
        campaign_id = log.campaign_id
        await session.commit()

    asyncio.ensure_future(_deliver(log_id, recipient_email, subject, body_html, campaign_id))
    return True


def _smtp_send(cfg: dict, to_email: str, subject: str, body_html: str) -> None:
    """Synchronous SMTP send running inside thread executor."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    from_addr = _from_addr(cfg)
    msg["From"] = from_addr
    msg["To"] = to_email
    msg.attach(MIMEText(body_html, "html"))

    with smtplib.SMTP(cfg["host"], cfg["port"], timeout=12) as server:
        if cfg.get("tls"):
            server.starttls()
        if cfg.get("user") and cfg.get("password"):
            server.login(cfg["user"], cfg["password"])
        server.sendmail(from_addr, [to_email], msg.as_string())


async def _deliver(log_id: str, to_email: str, subject: str, body_html: str, campaign_id: Optional[str] = None) -> None:
    """Background delivery task."""
    success = False
    error_msg: Optional[str] = None

    smtp_cfg = await get_smtp_config()

    if not smtp_cfg.get("host"):
        # SMTP not configured: simulated delivery in dev environment
        # Keep log as queued or mark simulated delivery if requested
        logger.info(f"SMTP host not configured. Email {log_id} to {to_email} stays queued.")
        return

    try:
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, _smtp_send, smtp_cfg, to_email, subject, body_html)
        success = True
    except Exception as exc:
        error_msg = str(exc)[:500]
        logger.error(f"SMTP delivery failed for {log_id}: {exc}")

    async with AsyncSessionLocal() as session:
        from sqlalchemy.future import select
        res = await session.execute(select(EmailLog).where(EmailLog.id == log_id))
        log = res.scalar_one_or_none()
        if log:
            if success:
                log.status = EmailStatus.sent.value
                log.sent_at = datetime.utcnow()
                log.error_message = None
            else:
                log.status = EmailStatus.failed.value
                log.error_message = error_msg
        
        # Update campaign metrics if linked to a campaign
        if campaign_id:
            c_res = await session.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
            campaign = c_res.scalar_one_or_none()
            if campaign:
                if success:
                    campaign.sent_count = (campaign.sent_count or 0) + 1
                    campaign.delivered_count = (campaign.delivered_count or 0) + 1
                else:
                    campaign.failed_count = (campaign.failed_count or 0) + 1

        try:
            await session.commit()
        except Exception as e:
            logger.error(f"Error committing delivery status: {e}")
            await session.rollback()


async def dispatch_campaign(campaign_id: str) -> dict:
    """Dispatches all emails for an email campaign according to its recipient criteria."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy.future import select
        res = await session.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
        campaign = res.scalar_one_or_none()
        if not campaign:
            return {"error": "Campaign not found"}
        if campaign.status in ("sent", "cancelled"):
            return {"error": f"Campaign is already {campaign.status}"}

        campaign.status = "sending"
        await session.commit()

        # Parse recipient target
        recipients: List[Profile] = []
        custom_emails: List[str] = []

        if campaign.recipient_type == "all":
            u_res = await session.execute(select(Profile).where(Profile.is_active == True))
            recipients = u_res.scalars().all()
        elif campaign.recipient_type == "role":
            filter_data = {}
            if campaign.recipient_filter:
                try:
                    filter_data = json.loads(campaign.recipient_filter)
                except Exception:
                    pass
            target_role = filter_data.get("role", "employee")
            from app.models.user import UserRole
            u_res = await session.execute(
                select(Profile).join(UserRole, UserRole.user_id == Profile.id)
                .where(UserRole.role == target_role, Profile.is_active == True)
            )
            recipients = u_res.scalars().all()
        elif campaign.recipient_type == "department":
            filter_data = {}
            if campaign.recipient_filter:
                try:
                    filter_data = json.loads(campaign.recipient_filter)
                except Exception:
                    pass
            dept_name = filter_data.get("department") or filter_data.get("department_id")
            if dept_name:
                u_res = await session.execute(select(Profile).where(Profile.department == dept_name, Profile.is_active == True))
                recipients = u_res.scalars().all()
        elif campaign.recipient_type == "custom":
            if campaign.recipient_filter:
                try:
                    parsed = json.loads(campaign.recipient_filter)
                    if isinstance(parsed, list):
                        custom_emails = [str(e).strip() for e in parsed if "@" in str(e)]
                    elif isinstance(parsed, dict) and "emails" in parsed:
                        custom_emails = [str(e).strip() for e in parsed["emails"] if "@" in str(e)]
                except Exception:
                    pass

        total = len(recipients) + len(custom_emails)
        campaign.total_recipients = total
        campaign.sent_at = datetime.utcnow()
        await session.commit()

    # Dispatch to Profile recipients
    for user in recipients:
        u_role = "employee"
        if hasattr(user, "roles") and user.roles:
            role_val = user.roles[0].role
            u_role = role_val.value if hasattr(role_val, "value") else str(role_val)

        ctx = {
            "user_name": user.full_name or user.email.split("@")[0],
            "user_email": user.email,
            "role": u_role,
            "department": user.department or "General",
            "team": user.team or "",
            "login_url": "http://localhost:5173/login",
            "campaign_name": campaign.name,
            "company_name": "Skill Governance System",
            "current_year": datetime.utcnow().year,
        }
        personalized_subject = render_template_text(campaign.subject, ctx)
        personalized_body = render_template_text(campaign.body_html, ctx)
        await send_email(
            recipient_email=user.email,
            subject=personalized_subject,
            body_html=personalized_body,
            event_type=f"campaign:{campaign.id}",
            recipient_id=user.id,
            campaign_id=campaign.id,
            template_id=campaign.template_id,
        )

    # Dispatch to custom email recipients
    for email in custom_emails:
        ctx = {
            "user_name": email.split("@")[0],
            "user_email": email,
            "role": "Recipient",
            "login_url": "http://localhost:5173/login",
            "campaign_name": campaign.name,
            "company_name": "Skill Governance System",
            "current_year": datetime.utcnow().year,
        }
        personalized_subject = render_template_text(campaign.subject, ctx)
        personalized_body = render_template_text(campaign.body_html, ctx)
        await send_email(
            recipient_email=email,
            subject=personalized_subject,
            body_html=personalized_body,
            event_type=f"campaign:{campaign.id}",
            campaign_id=campaign.id,
            template_id=campaign.template_id,
        )

    async with AsyncSessionLocal() as session:
        from sqlalchemy.future import select
        res = await session.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
        c = res.scalar_one_or_none()
        if c:
            c.status = "sent"
            await session.commit()

    return {"message": f"Campaign dispatched to {total} recipients", "total": total}


async def process_scheduled_campaigns():
    """Runs periodically to trigger any campaigns whose scheduled_at has arrived."""
    try:
        now = datetime.utcnow()
        async with AsyncSessionLocal() as session:
            from sqlalchemy.future import select
            res = await session.execute(
                select(EmailCampaign.id).where(
                    EmailCampaign.status == "scheduled",
                    EmailCampaign.scheduled_at <= now
                )
            )
            campaign_ids = res.scalars().all()

        for c_id in campaign_ids:
            logger.info(f"Triggering scheduled campaign: {c_id}")
            await dispatch_campaign(c_id)
    except Exception as e:
        logger.error(f"Error checking scheduled campaigns: {e}")
