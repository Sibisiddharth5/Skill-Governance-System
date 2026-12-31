from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy.sql import func
from typing import List
import uuid
import asyncio
from datetime import datetime, date

from app.database import get_db
from app.auth.deps import get_current_user, require_admin, require_manager_or_admin
from app.models.user import Profile, AppRole
from app.audit_hook import log_audit_action
from app.models.credit import CreditLedger, TxnType
from app.models.system_settings import SystemSettings
from app.schemas.credit import CreditLedgerWithCourse, CreditLedgerCreate

router = APIRouter(prefix="/credits", tags=["credits"])

@router.get("/mine", response_model=List[CreditLedgerWithCourse])
async def list_my_credits(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(CreditLedger)
        .where(CreditLedger.user_id == current_user.id)
        .options(selectinload(CreditLedger.course))
        .order_by(CreditLedger.created_at.desc())
    )
    res = await db.execute(stmt)
    entries = res.scalars().all()
    
    result = []
    for entry in entries:
        ledger_schema = CreditLedgerWithCourse.from_orm(entry)
        ledger_schema.creator_name = current_user.full_name
        result.append(ledger_schema)
        
    return result

@router.get("/all", response_model=List[CreditLedgerWithCourse])
async def list_all_credits(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)

    if is_admin:
        stmt = (
            select(CreditLedger)
            .options(selectinload(CreditLedger.course))
            .order_by(CreditLedger.created_at.desc())
        )
    else:
        # Managers see only their direct team members' credit entries
        stmt = (
            select(CreditLedger)
            .join(Profile, Profile.id == CreditLedger.user_id)
            .where(Profile.reporting_manager_id == current_user.id)
            .options(selectinload(CreditLedger.course))
            .order_by(CreditLedger.created_at.desc())
        )
    res = await db.execute(stmt)
    entries = res.scalars().all()
    
    # Fetch profiles for creators and users
    uids = {entry.created_by for entry in entries if entry.created_by}
    user_names = {}
    if uids:
        stmt_u = select(Profile.id, Profile.full_name).where(Profile.id.in_(list(uids)))
        res_u = await db.execute(stmt_u)
        user_names = {row[0]: row[1] for row in res_u.all()}
        
    result = []
    for entry in entries:
        ledger_schema = CreditLedgerWithCourse.from_orm(entry)
        if entry.created_by:
            ledger_schema.creator_name = user_names.get(entry.created_by)
        result.append(ledger_schema)
        
    return result

@router.post("", response_model=CreditLedgerWithCourse)
async def create_credit_entry(
    payload: CreditLedgerCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    entry_id = str(uuid.uuid4())
    entry = CreditLedger(
        id=entry_id,
        user_id=payload.user_id,
        course_id=payload.course_id,
        assignment_id=payload.assignment_id,
        credits=payload.credits,
        txn_type=payload.txn_type,
        year=payload.year,
        note=payload.note,
        created_by=current_user.id
    )
    db.add(entry)
    await db.commit()
    
    # Reload
    stmt = (
        select(CreditLedger)
        .where(CreditLedger.id == entry_id)
        .options(selectinload(CreditLedger.course))
    )
    res = await db.execute(stmt)
    created_entry = res.scalar_one()
    
    ledger_schema = CreditLedgerWithCourse.from_orm(created_entry)
    ledger_schema.creator_name = current_user.full_name
    asyncio.ensure_future(log_audit_action(
        action="CREDIT_CREATED", entity_type="credit_ledger", entity_id=entry_id,
        after_data={"user_id": payload.user_id, "course_id": payload.course_id,
                    "assignment_id": payload.assignment_id, "credits": payload.credits,
                    "txn_type": str(payload.txn_type), "year": payload.year},
        actor_id=current_user.id,
    ))
    return ledger_schema


@router.post("/expire")
async def expire_old_credits(
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin: expire credit awards older than the configured credit_expiry_years setting."""
    # Read expiry setting (default 3 years if not configured)
    res_setting = await db.execute(
        select(SystemSettings).where(SystemSettings.key_name == "credit_expiry_years")
    )
    setting = res_setting.scalar_one_or_none()
    expiry_years = int(setting.value_data) if setting else 3

    cutoff_year = date.today().year - expiry_years

    # Find all 'award' transactions from years <= cutoff_year that have no matching 'expire'
    # We identify them by finding awards that haven't been expired yet
    res_awards = await db.execute(
        select(CreditLedger).where(
            CreditLedger.txn_type == TxnType.award,
            CreditLedger.year <= cutoff_year
        )
    )
    awards = res_awards.scalars().all()

    # Collect existing expire transactions to avoid double-expiry
    if awards:
        expired_assignment_ids = set()
        res_existing_expires = await db.execute(
            select(CreditLedger.assignment_id).where(
                CreditLedger.txn_type == TxnType.expire,
                CreditLedger.assignment_id.in_([a.assignment_id for a in awards if a.assignment_id])
            )
        )
        expired_assignment_ids = {row[0] for row in res_existing_expires.all()}

    expired_count = 0
    total_expired_credits = 0
    current_year = date.today().year

    for award in awards:
        if award.assignment_id and award.assignment_id in expired_assignment_ids:
            continue  # Already expired

        expire_entry = CreditLedger(
            id=str(uuid.uuid4()),
            user_id=award.user_id,
            course_id=award.course_id,
            assignment_id=award.assignment_id,
            credits=-award.credits,  # Negative to cancel the award
            txn_type=TxnType.expire,
            year=current_year,
            note=f"Credits expired (awarded in {award.year}, expiry policy: {expiry_years} years)",
            created_by=current_user.id if current_user else None
        )
        db.add(expire_entry)
        expired_count += 1
        total_expired_credits += award.credits

    await db.commit()
    asyncio.ensure_future(log_audit_action(
        action="CREDITS_EXPIRED", entity_type="credit_ledger",
        after_data={"expired_count": expired_count, "total_credits": total_expired_credits,
                    "cutoff_year": cutoff_year, "expiry_years_policy": expiry_years},
        actor_id=current_user.id if current_user else None,
    ))
    return {
        "message": f"Expired {expired_count} credit awards",
        "total_credits_expired": total_expired_credits,
        "cutoff_year": cutoff_year,
        "expiry_years_policy": expiry_years
    }
