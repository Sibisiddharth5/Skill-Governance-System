import uuid
import json
from fastapi import Request, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import AsyncSessionLocal
from app.models.audit import AuditLog
from app.auth.jwt import decode_access_token

async def log_audit_action(
    action: str,
    entity_type: str,
    entity_id: str = None,
    before_data: dict = None,
    after_data: dict = None,
    actor_id: str = None,
    request: Request = None
):
    # Try to extract actor_id from request if not provided
    if not actor_id and request:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                payload = decode_access_token(token)
                if payload and "sub" in payload:
                    actor_id = payload["sub"]
            except Exception:
                pass

    ip_address = None
    if request and request.client:
        ip_address = request.client.host

    async with AsyncSessionLocal() as session:
        log = AuditLog(
            id=str(uuid.uuid4()),
            actor_id=actor_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            before_data=before_data,
            after_data=after_data,
            ip_address=ip_address
        )
        session.add(log)
        try:
            await session.commit()
        except Exception as e:
            await session.rollback()
            print(f"Failed to write audit log: {e}")

def create_audit_task(
    background_tasks: BackgroundTasks,
    action: str,
    entity_type: str,
    entity_id: str = None,
    before_data: dict = None,
    after_data: dict = None,
    actor_id: str = None,
    request: Request = None
):
    background_tasks.add_task(
        log_audit_action,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        before_data=before_data,
        after_data=after_data,
        actor_id=actor_id,
        request=request
    )
