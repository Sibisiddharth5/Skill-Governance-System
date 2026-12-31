from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import csv
import io
import uuid
import asyncio
from app.database import get_db
from app.auth.deps import require_admin
from app.models.user import Profile, UserRole, AppRole
from app.auth.jwt import hash_password
from app.audit_hook import log_audit_action
from app.services.email_service import send_email
from app.services import email_templates

router = APIRouter(prefix="/bulk", tags=["bulk"])

@router.post("/import-users")
async def import_users(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_admin)
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")

    content = await file.read()
    try:
        decoded = content.decode('utf-8')
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file encoding")

    reader = csv.DictReader(io.StringIO(decoded))

    count_new = 0
    count_updated = 0
    errors: list[dict] = []
    created_users: list[dict] = []

    for row_num, row in enumerate(reader, start=2):  # row 1 is the header
        email = row.get("email", "").strip()
        if not email:
            errors.append({"row": row_num, "email": "", "error": "Missing email"})
            continue

        try:
            async with db.begin_nested():  # savepoint — rolls back only this row on failure
                stmt = select(Profile).where(Profile.email == email)
                result = await db.execute(stmt)
                existing = result.scalar_one_or_none()

                if existing:
                    if "full_name" in row and row["full_name"]:
                        existing.full_name = row["full_name"]
                    if "employee_code" in row:
                        existing.employee_code = row["employee_code"]
                    if "department" in row:
                        existing.department = row["department"]
                    if "team" in row:
                        existing.team = row["team"]
                    if "role_title" in row:
                        existing.role_title = row["role_title"]
                    count_updated += 1
                else:
                    password = hash_password(row.get("password", "Welcome@123"))
                    new_user = Profile(
                        id=str(uuid.uuid4()),
                        email=email,
                        full_name=row.get("full_name", ""),
                        employee_code=row.get("employee_code") or None,
                        department=row.get("department") or None,
                        team=row.get("team") or None,
                        role_title=row.get("role_title") or None,
                        password_hash=password,
                        is_active=True
                    )
                    db.add(new_user)

                    role_val = (row.get("role") or "employee").strip().lower()
                    if role_val not in ("admin", "manager", "employee", "intern"):
                        role_val = "employee"

                    new_role = UserRole(
                        id=str(uuid.uuid4()),
                        user_id=new_user.id,
                        role=AppRole(role_val)
                    )
                    db.add(new_role)
                    count_new += 1
                    created_users.append({
                        "id": new_user.id,
                        "email": email,
                        "name": row.get("full_name", ""),
                        "role": role_val,
                    })

        except Exception as e:
            errors.append({"row": row_num, "email": email, "error": str(e)})

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=f"Commit failed: {str(e)}")

    asyncio.ensure_future(log_audit_action(
        action="USERS_BULK_IMPORTED", entity_type="profile",
        after_data={"created": count_new, "updated": count_updated, "errors": len(errors)},
        actor_id=current_user.id,
    ))

    for u in created_users:
        subj, body = email_templates.account_created(
            user_name=u["name"], email=u["email"], role=u["role"],
        )
        asyncio.ensure_future(send_email(
            recipient_email=u["email"],
            subject=subj,
            body_html=body,
            event_type="account_created",
            recipient_id=u["id"],
            entity_id=u["id"],
        ))

    return {
        "message": f"Imported {count_new} new users, updated {count_updated} existing users.",
        "created": count_new,
        "updated": count_updated,
        "errors": errors
    }
