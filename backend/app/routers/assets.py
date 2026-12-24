from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func, or_, and_, desc
from typing import List, Optional
import uuid
from datetime import datetime, date, timedelta

from app.database import get_db
from app.auth.deps import get_current_user, require_admin, require_manager_or_admin
from app.models.user import Profile, AppRole, UserRole
from app.models.notification import Notification, NotificationPriority
from app.models.asset import (
    AssetCategory,
    Asset,
    AssetAssignment,
    AssetRequest,
    AssetLog,
    AssetCondition,
    AssetStatus,
    AssetRequestType,
    AssetRequestStatus,
    AssetAssignmentStatus,
)
from app.schemas.asset import (
    AssetCategoryCreate,
    AssetCategoryUpdate,
    AssetCategorySchema,
    AssetCreate,
    AssetUpdate,
    AssetStatusUpdatePayload,
    AssetAssignPayload,
    AssetUnassignPayload,
    AssetSchema,
    AssetAssignmentSchema,
    AssetRequestCreate,
    AssetRequestApprovePayload,
    AssetRequestRejectPayload,
    LaptopExchangeProcessPayload,
    AssetReturnProcessPayload,
    ManagerRecommendationPayload,
    AssetRequestSchema,
    AssetLogSchema,
    AssetStatsSchema,
)

router = APIRouter(prefix="/assets", tags=["assets"])


# Helper: send notification
async def create_asset_notification(
    db: AsyncSession,
    user_id: str,
    title: str,
    body: str,
    link: str,
    kind: str = "asset_update",
    priority: NotificationPriority = NotificationPriority.medium,
):
    try:
        notif = Notification(
            id=str(uuid.uuid4()),
            user_id=user_id,
            kind=kind,
            title=title,
            body=body,
            link=link,
            priority=priority,
            created_at=datetime.now(),
        )
        db.add(notif)
    except Exception:
        pass


# Helper: generate request number
async def generate_request_number(db: AsyncSession, prefix: str = "REQ") -> str:
    count_stmt = select(func.count(AssetRequest.id))
    cnt = (await db.execute(count_stmt)).scalar() or 0
    return f"{prefix}-{1001 + cnt}"


# Helper: log asset audit
def log_asset_action(
    db: AsyncSession,
    asset_id: str,
    action: str,
    actor_id: Optional[str] = None,
    from_user_id: Optional[str] = None,
    to_user_id: Optional[str] = None,
    request_id: Optional[str] = None,
    details: Optional[str] = None,
):
    entry = AssetLog(
        id=str(uuid.uuid4()),
        asset_id=asset_id,
        action=action,
        actor_id=actor_id,
        from_user_id=from_user_id,
        to_user_id=to_user_id,
        request_id=request_id,
        details=details,
        created_at=datetime.now(),
    )
    db.add(entry)


# -------------------------------------------------------------
# 1. STATS & KPIS
# -------------------------------------------------------------
@router.get("/stats", response_model=AssetStatsSchema)
async def get_asset_stats(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    today = date.today()
    exp_threshold = today + timedelta(days=90) # Warranty expiring in next 90 days

    if is_admin:
        # Full company-wide metrics matching the UI screenshot
        total = (await db.execute(select(func.count(Asset.id)))).scalar() or 0
        unassigned = (await db.execute(select(func.count(Asset.id)).where(Asset.status == AssetStatus.available))).scalar() or 0
        assigned = (await db.execute(select(func.count(Asset.id)).where(Asset.status == AssetStatus.assigned))).scalar() or 0
        in_service = (await db.execute(select(func.count(Asset.id)).where(Asset.status.in_([AssetStatus.in_service, AssetStatus.maintenance])))).scalar() or 0
        maintenance = (await db.execute(select(func.count(Asset.id)).where(Asset.status == AssetStatus.maintenance))).scalar() or 0
        damaged = (await db.execute(select(func.count(Asset.id)).where(Asset.status == AssetStatus.damaged))).scalar() or 0
        overdue = (await db.execute(select(func.count(Asset.id)).where(Asset.warranty_expiry != None, Asset.warranty_expiry < today))).scalar() or 0
        warranty_expiring = (await db.execute(
            select(func.count(Asset.id)).where(Asset.warranty_expiry != None, Asset.warranty_expiry >= today, Asset.warranty_expiry <= exp_threshold)
        )).scalar() or 0

        pending_requests = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved]))
        )).scalar() or 0
        pending_exchanges = (await db.execute(
            select(func.count(AssetRequest.id)).where(
                AssetRequest.request_type == AssetRequestType.laptop_exchange,
                AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved])
            )
        )).scalar() or 0
        pending_returns = (await db.execute(
            select(func.count(AssetRequest.id)).where(
                AssetRequest.request_type == AssetRequestType.return_asset,
                AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved])
            )
        )).scalar() or 0

        return AssetStatsSchema(
            total_assets=total,
            unassigned_assets=unassigned,
            assigned_assets=assigned,
            in_service_assets=in_service,
            maintenance_assets=maintenance,
            damaged_assets=damaged,
            overdue_assets=overdue,
            warranty_expiring_assets=warranty_expiring,
            pending_requests=pending_requests,
            pending_exchanges=pending_exchanges,
            pending_returns=pending_returns,
        )

    elif is_manager:
        # Team assets metrics
        team_members = (await db.execute(select(Profile.id).where(Profile.reporting_manager_id == current_user.id))).scalars().all()
        team_ids = list(team_members) + [current_user.id]

        total = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to.in_(team_ids)))).scalar() or 0
        assigned = total
        unassigned = 0
        in_service = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to.in_(team_ids), Asset.status == AssetStatus.in_service))).scalar() or 0
        maintenance = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to.in_(team_ids), Asset.status == AssetStatus.maintenance))).scalar() or 0
        damaged = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to.in_(team_ids), Asset.status == AssetStatus.damaged))).scalar() or 0
        overdue = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to.in_(team_ids), Asset.warranty_expiry != None, Asset.warranty_expiry < today))).scalar() or 0
        warranty_expiring = (await db.execute(
            select(func.count(Asset.id)).where(Asset.assigned_to.in_(team_ids), Asset.warranty_expiry != None, Asset.warranty_expiry >= today, Asset.warranty_expiry <= exp_threshold)
        )).scalar() or 0

        pending_requests = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.user_id.in_(team_ids), AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved]))
        )).scalar() or 0
        pending_exchanges = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.user_id.in_(team_ids), AssetRequest.request_type == AssetRequestType.laptop_exchange, AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved]))
        )).scalar() or 0
        pending_returns = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.user_id.in_(team_ids), AssetRequest.request_type == AssetRequestType.return_asset, AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved]))
        )).scalar() or 0

        return AssetStatsSchema(
            total_assets=total,
            unassigned_assets=unassigned,
            assigned_assets=assigned,
            in_service_assets=in_service,
            maintenance_assets=maintenance,
            damaged_assets=damaged,
            overdue_assets=overdue,
            warranty_expiring_assets=warranty_expiring,
            pending_requests=pending_requests,
            pending_exchanges=pending_exchanges,
            pending_returns=pending_returns,
        )

    else:
        # Employee / Intern personal metrics
        total = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to == current_user.id))).scalar() or 0
        assigned = total
        unassigned = 0
        in_service = total
        maintenance = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to == current_user.id, Asset.status == AssetStatus.maintenance))).scalar() or 0
        damaged = (await db.execute(select(func.count(Asset.id)).where(Asset.assigned_to == current_user.id, Asset.status == AssetStatus.damaged))).scalar() or 0
        overdue = 0
        warranty_expiring = 0
        pending_requests = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.user_id == current_user.id, AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved, AssetRequestStatus.allocated]))
        )).scalar() or 0
        pending_exchanges = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.user_id == current_user.id, AssetRequest.request_type == AssetRequestType.laptop_exchange, AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved]))
        )).scalar() or 0
        pending_returns = (await db.execute(
            select(func.count(AssetRequest.id)).where(AssetRequest.user_id == current_user.id, AssetRequest.request_type == AssetRequestType.return_asset, AssetRequest.status.in_([AssetRequestStatus.pending, AssetRequestStatus.manager_approved]))
        )).scalar() or 0

        return AssetStatsSchema(
            total_assets=total,
            unassigned_assets=unassigned,
            assigned_assets=assigned,
            in_service_assets=in_service,
            maintenance_assets=maintenance,
            damaged_assets=damaged,
            overdue_assets=overdue,
            warranty_expiring_assets=warranty_expiring,
            pending_requests=pending_requests,
            pending_exchanges=pending_exchanges,
            pending_returns=pending_returns,
        )


# -------------------------------------------------------------
# 2. CATEGORIES MANAGEMENT
# -------------------------------------------------------------
@router.get("/categories", response_model=List[AssetCategorySchema])
async def list_categories(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(AssetCategory).order_by(AssetCategory.name)
    return (await db.execute(stmt)).scalars().all()


@router.post("/categories", response_model=AssetCategorySchema)
async def create_category(
    payload: AssetCategoryCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Category name cannot be empty")

    existing = (await db.execute(select(AssetCategory).where(func.lower(AssetCategory.name) == name.lower()))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail=f"Category '{name}' already exists")

    cat = AssetCategory(
        id=str(uuid.uuid4()),
        name=name,
        description=payload.description.strip() if payload.description else None,
    )
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    return cat


@router.put("/categories/{category_id}", response_model=AssetCategorySchema)
async def update_category(
    category_id: str,
    payload: AssetCategoryUpdate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    cat = (await db.execute(select(AssetCategory).where(AssetCategory.id == category_id))).scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    if payload.name is not None:
        name = payload.name.strip()
        if not name:
            raise HTTPException(status_code=400, detail="Category name cannot be empty")
        existing = (await db.execute(
            select(AssetCategory).where(func.lower(AssetCategory.name) == name.lower(), AssetCategory.id != category_id)
        )).scalar_one_or_none()
        if existing:
            raise HTTPException(status_code=400, detail=f"Category '{name}' already exists")
        cat.name = name

    if payload.description is not None:
        cat.description = payload.description.strip() or None

    await db.commit()
    await db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}")
async def delete_category(
    category_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    cat = (await db.execute(select(AssetCategory).where(AssetCategory.id == category_id))).scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    # Check if any assets belong to this category
    asset_count = (await db.execute(select(func.count(Asset.id)).where(Asset.category_id == category_id))).scalar() or 0
    if asset_count > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete category: {asset_count} assets currently belong to it. Reassign or delete those assets first.")

    await db.delete(cat)
    await db.commit()
    return {"message": "Category deleted successfully", "id": category_id}


# -------------------------------------------------------------
# 3. STATIC ASSET QUERIES (my, team, available)
# -------------------------------------------------------------
@router.get("/my", response_model=List[AssetSchema])
async def get_my_assets(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve all assets currently assigned to the logged-in employee/intern."""
    stmt = (
        select(Asset, AssetCategory.name.label("category_name"))
        .join(AssetCategory, AssetCategory.id == Asset.category_id)
        .where(Asset.assigned_to == current_user.id)
        .order_by(Asset.asset_tag)
    )
    rows = (await db.execute(stmt)).all()

    result = []
    for ast, cat_name in rows:
        item = AssetSchema.from_orm(ast)
        item.category_name = cat_name
        item.assignee_name = current_user.full_name
        item.assignee_email = current_user.email
        result.append(item)

    return result


@router.get("/team", response_model=List[AssetSchema])
async def get_team_assets(
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve all assets assigned to the manager's team members."""
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    if is_admin:
        stmt = (
            select(Asset, AssetCategory.name.label("category_name"), Profile.full_name.label("assignee_name"), Profile.email.label("assignee_email"))
            .join(AssetCategory, AssetCategory.id == Asset.category_id)
            .join(Profile, Profile.id == Asset.assigned_to)
            .where(Asset.assigned_to != None)
            .order_by(Asset.asset_tag)
        )
    else:
        team_members = (await db.execute(select(Profile.id).where(Profile.reporting_manager_id == current_user.id))).scalars().all()
        team_ids = list(team_members)

        stmt = (
            select(Asset, AssetCategory.name.label("category_name"), Profile.full_name.label("assignee_name"), Profile.email.label("assignee_email"))
            .join(AssetCategory, AssetCategory.id == Asset.category_id)
            .join(Profile, Profile.id == Asset.assigned_to)
            .where(Asset.assigned_to.in_(team_ids))
            .order_by(Asset.asset_tag)
        )

    rows = (await db.execute(stmt)).all()
    result = []
    for ast, cat_name, u_name, u_email in rows:
        item = AssetSchema.from_orm(ast)
        item.category_name = cat_name
        item.assignee_name = u_name
        item.assignee_email = u_email
        result.append(item)

    return result


@router.get("/available", response_model=List[AssetSchema])
async def get_available_assets(
    category_id: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve all assets currently available (unassigned) for allocation."""
    stmt = (
        select(Asset, AssetCategory.name.label("category_name"))
        .join(AssetCategory, AssetCategory.id == Asset.category_id)
        .where(Asset.status == AssetStatus.available)
    )
    if category_id:
        stmt = stmt.where(Asset.category_id == category_id)

    stmt = stmt.order_by(Asset.asset_tag)
    rows = (await db.execute(stmt)).all()

    result = []
    for ast, cat_name in rows:
        item = AssetSchema.from_orm(ast)
        item.category_name = cat_name
        result.append(item)

    return result


# -------------------------------------------------------------
# 4. ASSET REQUESTS WORKFLOW (MUST BE BEFORE /{asset_id} TO PREVENT 404!)
# -------------------------------------------------------------
@router.get("/requests", response_model=List[AssetRequestSchema])
async def list_asset_requests(
    status: Optional[str] = None,
    request_type: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Lists requests filtered by user role: Admin (all), Manager (team), Employee/Intern (own)."""
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    stmt = (
        select(
            AssetRequest,
            Profile.full_name.label("user_name"),
            Profile.email.label("user_email"),
            Profile.department.label("user_department"),
            Profile.team.label("user_team"),
            AssetCategory.name.label("category_name"),
        )
        .join(Profile, Profile.id == AssetRequest.user_id)
        .outerjoin(AssetCategory, AssetCategory.id == AssetRequest.category_id)
    )

    if not is_admin:
        if is_manager:
            team_members = (await db.execute(select(Profile.id).where(Profile.reporting_manager_id == current_user.id))).scalars().all()
            team_ids = list(team_members) + [current_user.id]
            stmt = stmt.where(AssetRequest.user_id.in_(team_ids))
        else:
            stmt = stmt.where(AssetRequest.user_id == current_user.id)

    if status and status != "all":
        try:
            stmt = stmt.where(AssetRequest.status == AssetRequestStatus(status))
        except ValueError:
            pass

    if request_type and request_type != "all":
        try:
            stmt = stmt.where(AssetRequest.request_type == AssetRequestType(request_type))
        except ValueError:
            pass

    stmt = stmt.order_by(desc(AssetRequest.created_at))
    rows = (await db.execute(stmt)).all()

    result = []
    for req, uname, uemail, udept, uteam, catname in rows:
        item = AssetRequestSchema.from_orm(req)
        item.user_name = uname
        item.user_email = uemail
        item.user_department = udept
        item.user_team = uteam
        item.category_name = catname

        # If asset_id present, load asset tag and name
        if req.asset_id:
            ast = (await db.execute(select(Asset).where(Asset.id == req.asset_id))).scalar_one_or_none()
            if ast:
                item.asset_name = ast.name
                item.asset_tag = ast.asset_tag

        # If replacement_asset_id present
        if req.replacement_asset_id:
            rep = (await db.execute(select(Asset).where(Asset.id == req.replacement_asset_id))).scalar_one_or_none()
            if rep:
                item.replacement_asset_name = rep.name
                item.replacement_asset_tag = rep.asset_tag

        result.append(item)

    return result


@router.post("/requests", response_model=AssetRequestSchema)
async def create_asset_request(
    payload: AssetRequestCreate,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Employee, intern, or manager creates an asset request."""
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    # Determine target user: if manager submitting for team member
    target_user_id = current_user.id
    if payload.target_user_id and payload.target_user_id != current_user.id:
        if not (is_admin or is_manager):
            raise HTTPException(status_code=403, detail="Only Managers and Admins can submit requests on behalf of others")
        if is_manager and not is_admin:
            # Verify target is direct report
            check = (await db.execute(
                select(Profile.id).where(Profile.id == payload.target_user_id, Profile.reporting_manager_id == current_user.id)
            )).scalar_one_or_none()
            if not check:
                raise HTTPException(status_code=403, detail="You can only submit requests for members of your own team")
        target_user_id = payload.target_user_id

    # If exchange or return, asset_id must be provided and must be assigned to target user
    if payload.request_type in [AssetRequestType.laptop_exchange, AssetRequestType.return_asset, AssetRequestType.repair_damage]:
        if not payload.asset_id:
            raise HTTPException(status_code=400, detail="Please select the asset for this exchange/return/repair request")
        target_asset = (await db.execute(select(Asset).where(Asset.id == payload.asset_id))).scalar_one_or_none()
        if not target_asset:
            raise HTTPException(status_code=404, detail="Selected asset not found")
        if target_asset.assigned_to != target_user_id:
            raise HTTPException(status_code=400, detail="The selected asset is not currently assigned to this user")

    prefix = "EXC" if payload.request_type == AssetRequestType.laptop_exchange else "RET" if payload.request_type == AssetRequestType.return_asset else "REQ"
    req_number = await generate_request_number(db, prefix=prefix)

    new_req = AssetRequest(
        id=str(uuid.uuid4()),
        request_number=req_number,
        user_id=target_user_id,
        submitted_by=current_user.id,
        request_type=payload.request_type,
        category_id=payload.category_id,
        asset_id=payload.asset_id,
        reason=payload.reason.strip(),
        priority=payload.priority or "medium",
        status=AssetRequestStatus.pending,
    )
    db.add(new_req)

    # Notify all admins about new pending request
    admin_users = (await db.execute(
        select(Profile.id).join(UserRole, UserRole.user_id == Profile.id).where(UserRole.role == AppRole.admin)
    )).scalars().all()
    for aid in admin_users:
        await create_asset_notification(
            db=db,
            user_id=aid,
            title=f"New Asset Request: {req_number}",
            body=f"New {payload.request_type.value.replace('_', ' ')} request submitted for review ({req_number}).",
            link="/admin/assets",
            kind="asset_request",
        )

    await db.commit()
    await db.refresh(new_req)

    # Format return
    user_info = (await db.execute(select(Profile).where(Profile.id == target_user_id))).scalar_one_or_none()
    cat_name = None
    if payload.category_id:
        cat_name = (await db.execute(select(AssetCategory.name).where(AssetCategory.id == payload.category_id))).scalar()

    item = AssetRequestSchema.from_orm(new_req)
    item.user_name = user_info.full_name if user_info else None
    item.user_email = user_info.email if user_info else None
    item.user_department = user_info.department if user_info else None
    item.user_team = user_info.team if user_info else None
    item.category_name = cat_name
    return item


@router.post("/requests/{request_id}/approve", response_model=AssetRequestSchema)
async def approve_asset_request(
    request_id: str,
    payload: AssetRequestApprovePayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin approves a new asset request and allocates an available asset to the user."""
    req = (await db.execute(select(AssetRequest).where(AssetRequest.id == request_id))).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if req.status not in [AssetRequestStatus.pending, AssetRequestStatus.manager_approved]:
        raise HTTPException(status_code=400, detail=f"Request cannot be approved in its current status ({req.status.value})")

    # Verify allocated asset exists and is available
    ast = (await db.execute(select(Asset).where(Asset.id == payload.allocated_asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Allocated asset not found")
    if ast.status != AssetStatus.available:
        raise HTTPException(status_code=400, detail=f"Selected asset {ast.asset_tag} is not available (Current status: {ast.status.value})")

    now = datetime.now()
    # Update asset
    ast.assigned_to = req.user_id
    ast.assigned_at = now
    ast.status = AssetStatus.assigned

    user_info = (await db.execute(select(Profile).where(Profile.id == req.user_id))).scalar_one_or_none()
    if user_info:
        if user_info.department:
            ast.department = user_info.department
        if user_info.team:
            ast.team = user_info.team

    # Create assignment record
    asg = AssetAssignment(
        id=str(uuid.uuid4()),
        asset_id=ast.id,
        user_id=req.user_id,
        assigned_by=current_user.id,
        assigned_at=now,
        status=AssetAssignmentStatus.active,
        assignment_type="initial",
    )
    db.add(asg)

    # Update request
    req.status = AssetRequestStatus.allocated
    req.asset_id = ast.id
    req.admin_notes = payload.admin_notes
    req.reviewed_by = current_user.id
    req.reviewed_at = now

    # Log action
    log_asset_action(
        db=db,
        asset_id=ast.id,
        action="ALLOCATED_FOR_REQUEST",
        actor_id=current_user.id,
        to_user_id=req.user_id,
        request_id=req.id,
        details=f"Asset {ast.asset_tag} allocated for request {req.request_number}",
    )

    # Notify requester
    await create_asset_notification(
        db=db,
        user_id=req.user_id,
        title=f"Asset Request Approved: {ast.name}",
        body=f"Your request {req.request_number} has been approved! {ast.name} ({ast.asset_tag}) has been allocated to you. Please acknowledge receipt.",
        link="/employee/assets",
        kind="asset_allocated",
    )

    await db.commit()
    await db.refresh(req)

    item = AssetRequestSchema.from_orm(req)
    item.asset_name = ast.name
    item.asset_tag = ast.asset_tag
    item.user_name = user_info.full_name if user_info else None
    item.user_email = user_info.email if user_info else None
    return item


@router.post("/requests/{request_id}/reject", response_model=AssetRequestSchema)
async def reject_asset_request(
    request_id: str,
    payload: AssetRequestRejectPayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin rejects an asset request with reason."""
    req = (await db.execute(select(AssetRequest).where(AssetRequest.id == request_id))).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    reason = payload.rejection_reason.strip()
    if not reason:
        raise HTTPException(status_code=400, detail="Rejection reason is required")

    req.status = AssetRequestStatus.rejected
    req.rejection_reason = reason
    req.admin_notes = payload.admin_notes
    req.reviewed_by = current_user.id
    req.reviewed_at = datetime.now()

    # Notify requester
    await create_asset_notification(
        db=db,
        user_id=req.user_id,
        title=f"Asset Request Rejected: {req.request_number}",
        body=f"Your request {req.request_number} was rejected. Reason: {reason}",
        link="/employee/assets",
        kind="asset_rejected",
        priority=NotificationPriority.high,
    )

    await db.commit()
    await db.refresh(req)
    return AssetRequestSchema.from_orm(req)


@router.post("/requests/{request_id}/acknowledge")
async def acknowledge_asset_receipt(
    request_id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """User acknowledges physical receipt of their allocated asset."""
    req = (await db.execute(select(AssetRequest).where(AssetRequest.id == request_id))).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if req.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only acknowledge your own allocated asset requests")

    if req.status != AssetRequestStatus.allocated:
        raise HTTPException(status_code=400, detail="Only allocated requests can be acknowledged")

    now = datetime.now()
    req.status = AssetRequestStatus.completed
    req.acknowledged_at = now

    if req.asset_id:
        log_asset_action(
            db=db,
            asset_id=req.asset_id,
            action="RECEIPT_ACKNOWLEDGED",
            actor_id=current_user.id,
            request_id=req.id,
            details=f"Employee {current_user.full_name or current_user.email} acknowledged physical receipt of asset",
        )

    await db.commit()
    return {"message": "Receipt acknowledged successfully", "status": "completed"}


@router.post("/requests/{request_id}/manager-review")
async def manager_review_request(
    request_id: str,
    payload: ManagerRecommendationPayload,
    current_user: Profile = Depends(require_manager_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Manager provides endorsement or recommendation on a team member's request."""
    req = (await db.execute(select(AssetRequest).where(AssetRequest.id == request_id))).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    req.manager_recommendation = payload.recommendation.strip()
    req.status = AssetRequestStatus.manager_approved

    await db.commit()
    return {"message": "Manager recommendation saved", "status": req.status.value}


@router.post("/requests/{request_id}/process-exchange")
async def process_laptop_exchange(
    request_id: str,
    payload: LaptopExchangeProcessPayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Executes a complete Laptop Exchange:
    1. Returns Old Laptop A: records condition, notes, closes old assignment.
    2. Assigns Replacement Laptop B: marks assigned to employee, creates new assignment.
    3. Completes exchange request.
    4. Maintains full old and new assignment history and logs.
    """
    req = (await db.execute(select(AssetRequest).where(AssetRequest.id == request_id))).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Exchange request not found")

    if req.request_type != AssetRequestType.laptop_exchange:
        raise HTTPException(status_code=400, detail="This request is not a laptop exchange request")

    if req.status in [AssetRequestStatus.completed, AssetRequestStatus.rejected, AssetRequestStatus.cancelled]:
        raise HTTPException(status_code=400, detail=f"Exchange request is already {req.status.value}")

    # 1. Old Laptop
    old_asset = (await db.execute(select(Asset).where(Asset.id == req.asset_id))).scalar_one_or_none()
    if not old_asset:
        raise HTTPException(status_code=404, detail="Existing laptop record not found")

    # 2. Replacement Laptop
    new_asset = (await db.execute(select(Asset).where(Asset.id == payload.replacement_asset_id))).scalar_one_or_none()
    if not new_asset:
        raise HTTPException(status_code=404, detail="Replacement laptop record not found")
    if new_asset.status != AssetStatus.available:
        raise HTTPException(status_code=400, detail=f"Replacement laptop {new_asset.asset_tag} is not available (Current status: {new_asset.status.value})")

    now = datetime.now()
    user_id = req.user_id
    user_info = (await db.execute(select(Profile).where(Profile.id == user_id))).scalar_one_or_none()

    # 3. Process Old Laptop Return
    stmt_old_asg = select(AssetAssignment).where(
        AssetAssignment.asset_id == old_asset.id,
        AssetAssignment.user_id == user_id,
        AssetAssignment.status == AssetAssignmentStatus.active
    )
    old_asg = (await db.execute(stmt_old_asg)).scalar_one_or_none()
    if old_asg:
        old_asg.returned_at = now
        old_asg.status = AssetAssignmentStatus.exchanged
        old_asg.return_condition = payload.old_asset_return_condition.value
        old_asg.return_notes = f"Exchanged for {new_asset.asset_tag} ({new_asset.name}). Notes: {payload.old_asset_notes or 'None'}"

    old_asset.assigned_to = None
    old_asset.assigned_at = None
    old_asset.condition = payload.old_asset_return_condition
    if payload.old_asset_return_condition in [AssetCondition.damaged, AssetCondition.poor]:
        old_asset.status = AssetStatus.maintenance
    else:
        old_asset.status = AssetStatus.available

    log_asset_action(
        db=db,
        asset_id=old_asset.id,
        action="EXCHANGED_RETURNED",
        actor_id=current_user.id,
        from_user_id=user_id,
        request_id=req.id,
        details=f"Returned in exchange for {new_asset.asset_tag}. Condition: {payload.old_asset_return_condition.value}. Notes: {payload.old_asset_notes or 'None'}",
    )

    # 4. Process Replacement Laptop Assignment
    new_asset.assigned_to = user_id
    new_asset.assigned_at = now
    new_asset.status = AssetStatus.assigned
    if user_info:
        if user_info.department:
            new_asset.department = user_info.department
        if user_info.team:
            new_asset.team = user_info.team

    new_asg = AssetAssignment(
        id=str(uuid.uuid4()),
        asset_id=new_asset.id,
        user_id=user_id,
        assigned_by=current_user.id,
        assigned_at=now,
        status=AssetAssignmentStatus.active,
        assignment_type="exchange",
    )
    db.add(new_asg)

    log_asset_action(
        db=db,
        asset_id=new_asset.id,
        action="EXCHANGE_ALLOCATED",
        actor_id=current_user.id,
        to_user_id=user_id,
        request_id=req.id,
        details=f"Assigned as replacement laptop for {old_asset.asset_tag}",
    )

    # 5. Update Request
    req.replacement_asset_id = new_asset.id
    req.status = AssetRequestStatus.completed
    req.admin_notes = payload.admin_notes
    req.reviewed_by = current_user.id
    req.reviewed_at = now
    req.acknowledged_at = now

    # Notify employee
    await create_asset_notification(
        db=db,
        user_id=user_id,
        title=f"Laptop Exchange Completed",
        body=f"Your laptop exchange is processed: Old {old_asset.name} ({old_asset.asset_tag}) returned, and new {new_asset.name} ({new_asset.asset_tag}) is assigned to you.",
        link="/employee/assets",
        kind="asset_exchanged",
    )

    await db.commit()

    return {
        "message": "Laptop exchange completed successfully",
        "request_number": req.request_number,
        "old_laptop": {"tag": old_asset.asset_tag, "status": old_asset.status.value},
        "replacement_laptop": {"tag": new_asset.asset_tag, "status": new_asset.status.value},
    }


@router.post("/requests/{request_id}/process-return")
async def process_asset_return(
    request_id: str,
    payload: AssetReturnProcessPayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Executes an Asset Return process:
    1. Records return date, condition, and remarks.
    2. If condition good/fair, marks asset available; if damaged, marks maintenance/damaged.
    3. Closes active assignment record and preserves complete history.
    4. Completes return request.
    """
    req = (await db.execute(select(AssetRequest).where(AssetRequest.id == request_id))).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Return request not found")

    if not req.asset_id:
        raise HTTPException(status_code=400, detail="No asset linked to this return request")

    ast = (await db.execute(select(Asset).where(Asset.id == req.asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Asset not found")

    now = datetime.now()
    user_id = req.user_id

    # Close assignment record
    stmt_asg = select(AssetAssignment).where(
        AssetAssignment.asset_id == ast.id,
        AssetAssignment.user_id == user_id,
        AssetAssignment.status == AssetAssignmentStatus.active
    )
    asg = (await db.execute(stmt_asg)).scalar_one_or_none()
    if asg:
        asg.returned_at = now
        asg.status = AssetAssignmentStatus.returned
        asg.return_condition = payload.return_condition.value
        asg.return_notes = payload.return_notes or "Processed through return workflow"

    # Update asset
    ast.assigned_to = None
    ast.assigned_at = None
    ast.condition = payload.return_condition
    ast.status = payload.next_status

    log_asset_action(
        db=db,
        asset_id=ast.id,
        action="RETURN_PROCESSED",
        actor_id=current_user.id,
        from_user_id=user_id,
        request_id=req.id,
        details=f"Asset return processed by admin. Condition: {payload.return_condition.value}. Next status: {payload.next_status.value}. Notes: {payload.return_notes or 'None'}",
    )

    # Complete request
    req.status = AssetRequestStatus.completed
    req.admin_notes = payload.admin_notes
    req.reviewed_by = current_user.id
    req.reviewed_at = now

    # Notify employee
    await create_asset_notification(
        db=db,
        user_id=user_id,
        title=f"Asset Return Accepted: {ast.name}",
        body=f"Your return request for {ast.name} ({ast.asset_tag}) has been processed and accepted.",
        link="/employee/assets",
        kind="asset_returned",
    )

    await db.commit()
    return {"message": "Asset return processed successfully", "asset_tag": ast.asset_tag, "status": ast.status.value}


# -------------------------------------------------------------
# 5. AUDIT LOGS COMPANY-WIDE (MUST BE BEFORE /{asset_id})
# -------------------------------------------------------------
@router.get("/audit-logs", response_model=List[AssetLogSchema])
async def list_asset_audit_logs(
    limit: int = 100,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(
            AssetLog,
            Profile.full_name.label("actor_name"),
        )
        .outerjoin(Profile, Profile.id == AssetLog.actor_id)
        .order_by(desc(AssetLog.created_at))
        .limit(min(limit, 500))
    )
    rows = (await db.execute(stmt)).all()

    result = []
    for log, actor_name in rows:
        item = AssetLogSchema.from_orm(log)
        item.actor_name = actor_name
        result.append(item)
    return result


# -------------------------------------------------------------
# 6. ASSET CREATION & GENERAL ASSETS LIST
# -------------------------------------------------------------
@router.get("", response_model=List[AssetSchema])
async def list_assets(
    category_id: Optional[str] = None,
    status: Optional[str] = None,
    condition: Optional[str] = None,
    search: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    stmt = (
        select(Asset, AssetCategory.name.label("category_name"), Profile.full_name.label("assignee_name"), Profile.email.label("assignee_email"))
        .join(AssetCategory, AssetCategory.id == Asset.category_id)
        .outerjoin(Profile, Profile.id == Asset.assigned_to)
    )

    if not is_admin:
        if is_manager:
            team_members = (await db.execute(select(Profile.id).where(Profile.reporting_manager_id == current_user.id))).scalars().all()
            team_ids = list(team_members) + [current_user.id]
            stmt = stmt.where(or_(Asset.assigned_to.in_(team_ids), Asset.status == AssetStatus.available))
        else:
            stmt = stmt.where(Asset.assigned_to == current_user.id)

    if category_id and category_id != "all":
        stmt = stmt.where(Asset.category_id == category_id)

    if status and status != "all":
        try:
            stmt = stmt.where(Asset.status == AssetStatus(status))
        except ValueError:
            pass

    if condition and condition != "all":
        try:
            stmt = stmt.where(Asset.condition == AssetCondition(condition))
        except ValueError:
            pass

    if search:
        pattern = f"%{search.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Asset.name).like(pattern),
                func.lower(Asset.asset_tag).like(pattern),
                func.lower(Asset.serial_number).like(pattern),
                func.lower(Asset.brand).like(pattern),
                func.lower(Asset.model).like(pattern),
                func.lower(Profile.full_name).like(pattern),
                func.lower(Profile.email).like(pattern),
            )
        )

    stmt = stmt.order_by(Asset.asset_tag)
    rows = (await db.execute(stmt)).all()

    result = []
    for ast, cat_name, u_name, u_email in rows:
        item = AssetSchema.from_orm(ast)
        item.category_name = cat_name
        item.assignee_name = u_name
        item.assignee_email = u_email
        result.append(item)

    return result


@router.post("", response_model=AssetSchema)
async def create_asset(
    payload: AssetCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin creates a new asset."""
    tag = payload.asset_tag.strip().upper()
    existing_tag = (await db.execute(select(Asset).where(func.upper(Asset.asset_tag) == tag))).scalar_one_or_none()
    if existing_tag:
        raise HTTPException(status_code=400, detail=f"Asset tag '{tag}' is already registered")

    serial = payload.serial_number.strip()
    existing_serial = (await db.execute(select(Asset).where(func.lower(Asset.serial_number) == serial.lower()))).scalar_one_or_none()
    if existing_serial:
        raise HTTPException(status_code=400, detail=f"Serial number '{serial}' is already in use by asset {existing_serial.asset_tag}")

    cat = (await db.execute(select(AssetCategory).where(AssetCategory.id == payload.category_id))).scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=400, detail="Invalid category_id")

    assignee_name = None
    assignee_email = None
    status_val = payload.status
    assigned_at = None

    if payload.assigned_to:
        target_user = (await db.execute(select(Profile).where(Profile.id == payload.assigned_to))).scalar_one_or_none()
        if not target_user:
            raise HTTPException(status_code=400, detail="Target user not found")
        status_val = AssetStatus.assigned
        assigned_at = datetime.now()
        assignee_name = target_user.full_name
        assignee_email = target_user.email

    new_asset_id = str(uuid.uuid4())
    ast = Asset(
        id=new_asset_id,
        asset_tag=tag,
        name=payload.name.strip(),
        category_id=payload.category_id,
        brand=payload.brand.strip() if payload.brand else None,
        model=payload.model.strip() if payload.model else None,
        serial_number=serial,
        purchase_date=payload.purchase_date,
        purchase_cost=payload.purchase_cost,
        warranty_expiry=payload.warranty_expiry,
        condition=payload.condition,
        status=status_val,
        assigned_to=payload.assigned_to,
        assigned_at=assigned_at,
        department=payload.department.strip() if payload.department else None,
        team=payload.team.strip() if payload.team else None,
        vendor=payload.vendor.strip() if payload.vendor else None,
        invoice_number=payload.invoice_number.strip() if payload.invoice_number else None,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(ast)

    if payload.assigned_to:
        asg = AssetAssignment(
            id=str(uuid.uuid4()),
            asset_id=new_asset_id,
            user_id=payload.assigned_to,
            assigned_by=current_user.id,
            assigned_at=assigned_at,
            status=AssetAssignmentStatus.active,
            assignment_type="initial",
        )
        db.add(asg)

    log_asset_action(
        db=db,
        asset_id=new_asset_id,
        action="CREATED",
        actor_id=current_user.id,
        to_user_id=payload.assigned_to,
        details=f"Asset {tag} ({payload.name}) created by admin",
    )

    await db.commit()
    await db.refresh(ast)

    schema_item = AssetSchema.from_orm(ast)
    schema_item.category_name = cat.name
    schema_item.assignee_name = assignee_name
    schema_item.assignee_email = assignee_email
    return schema_item


# -------------------------------------------------------------
# 7. PARAMETERIZED ASSET DETAIL & MUTATIONS (DECLARED LAST)
# -------------------------------------------------------------
@router.get("/{asset_id}")
async def get_asset_detail(
    asset_id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get full details of a specific asset, including its complete assignment history and audit logs."""
    stmt = (
        select(Asset, AssetCategory.name.label("category_name"), Profile.full_name.label("assignee_name"), Profile.email.label("assignee_email"))
        .join(AssetCategory, AssetCategory.id == Asset.category_id)
        .outerjoin(Profile, Profile.id == Asset.assigned_to)
        .where(Asset.id == asset_id)
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")

    ast, cat_name, u_name, u_email = row

    # Assignment history
    stmt_assignments = (
        select(AssetAssignment, Profile.full_name.label("user_name"), Profile.email.label("user_email"))
        .join(Profile, Profile.id == AssetAssignment.user_id)
        .where(AssetAssignment.asset_id == asset_id)
        .order_by(desc(AssetAssignment.assigned_at))
    )
    assign_rows = (await db.execute(stmt_assignments)).all()
    assignments = []
    for asg, uname, uemail in assign_rows:
        assignments.append({
            "id": asg.id,
            "user_id": asg.user_id,
            "user_name": uname,
            "user_email": uemail,
            "assigned_at": asg.assigned_at.isoformat() if asg.assigned_at else None,
            "returned_at": asg.returned_at.isoformat() if asg.returned_at else None,
            "return_condition": asg.return_condition,
            "return_notes": asg.return_notes,
            "status": asg.status.value,
            "assignment_type": asg.assignment_type,
        })

    # Audit logs
    stmt_logs = (
        select(AssetLog, Profile.full_name.label("actor_name"))
        .outerjoin(Profile, Profile.id == AssetLog.actor_id)
        .where(AssetLog.asset_id == asset_id)
        .order_by(desc(AssetLog.created_at))
    )
    log_rows = (await db.execute(stmt_logs)).all()
    logs = []
    for l, aname in log_rows:
        logs.append({
            "id": l.id,
            "action": l.action,
            "actor_id": l.actor_id,
            "actor_name": aname,
            "details": l.details,
            "created_at": l.created_at.isoformat() if l.created_at else None,
        })

    asset_dict = AssetSchema.from_orm(ast).dict()
    asset_dict["category_name"] = cat_name
    asset_dict["assignee_name"] = u_name
    asset_dict["assignee_email"] = u_email
    asset_dict["assignments_history"] = assignments
    asset_dict["audit_logs"] = logs

    return asset_dict


@router.put("/{asset_id}", response_model=AssetSchema)
async def update_asset(
    asset_id: str,
    payload: AssetUpdate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin edits asset details."""
    ast = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Asset not found")

    if payload.asset_tag is not None:
        tag = payload.asset_tag.strip().upper()
        if not tag:
            raise HTTPException(status_code=400, detail="Asset tag cannot be empty")
        existing_tag = (await db.execute(
            select(Asset).where(func.upper(Asset.asset_tag) == tag, Asset.id != asset_id)
        )).scalar_one_or_none()
        if existing_tag:
            raise HTTPException(status_code=400, detail=f"Asset tag '{tag}' is already registered")
        ast.asset_tag = tag

    if payload.serial_number is not None:
        serial = payload.serial_number.strip()
        if not serial:
            raise HTTPException(status_code=400, detail="Serial number cannot be empty")
        existing_serial = (await db.execute(
            select(Asset).where(func.lower(Asset.serial_number) == serial.lower(), Asset.id != asset_id)
        )).scalar_one_or_none()
        if existing_serial:
            raise HTTPException(status_code=400, detail=f"Serial number '{serial}' is already used")
        ast.serial_number = serial

    if payload.name is not None:
        ast.name = payload.name.strip()
    if payload.category_id is not None:
        cat = (await db.execute(select(AssetCategory).where(AssetCategory.id == payload.category_id))).scalar_one_or_none()
        if not cat:
            raise HTTPException(status_code=400, detail="Invalid category_id")
        ast.category_id = payload.category_id
    if payload.brand is not None:
        ast.brand = payload.brand.strip() or None
    if payload.model is not None:
        ast.model = payload.model.strip() or None
    if payload.purchase_date is not None:
        ast.purchase_date = payload.purchase_date
    if payload.purchase_cost is not None:
        ast.purchase_cost = payload.purchase_cost
    if payload.warranty_expiry is not None:
        ast.warranty_expiry = payload.warranty_expiry
    if payload.condition is not None:
        ast.condition = payload.condition
    unassigned_user_id = None
    if payload.status is not None:
        if payload.status == AssetStatus.available and ast.assigned_to:
            unassigned_user_id = ast.assigned_to
            stmt_asg = select(AssetAssignment).where(
                AssetAssignment.asset_id == asset_id,
                AssetAssignment.user_id == unassigned_user_id,
                AssetAssignment.status == AssetAssignmentStatus.active
            )
            asg = (await db.execute(stmt_asg)).scalar_one_or_none()
            if asg:
                asg.returned_at = datetime.now()
                asg.status = AssetAssignmentStatus.returned
                asg.return_notes = "Asset set to unassigned/inventory status"
            ast.assigned_to = None
            ast.assigned_at = None
        ast.status = payload.status
    if payload.department is not None:
        ast.department = payload.department.strip() or None
    if payload.team is not None:
        ast.team = payload.team.strip() or None
    if payload.vendor is not None:
        ast.vendor = payload.vendor.strip() or None
    if payload.invoice_number is not None:
        ast.invoice_number = payload.invoice_number.strip() or None
    if payload.notes is not None:
        ast.notes = payload.notes.strip() or None

    log_asset_action(
        db=db,
        asset_id=ast.id,
        action="UPDATED",
        actor_id=current_user.id,
        from_user_id=unassigned_user_id,
        details="Asset details updated by admin"
        + (f"; assignee {unassigned_user_id} removed (status set to unassigned)" if unassigned_user_id else ""),
    )

    await db.commit()
    await db.refresh(ast)

    cat_name = (await db.execute(select(AssetCategory.name).where(AssetCategory.id == ast.category_id))).scalar()
    assignee = None
    if ast.assigned_to:
        assignee = (await db.execute(select(Profile).where(Profile.id == ast.assigned_to))).scalar_one_or_none()

    schema_item = AssetSchema.from_orm(ast)
    schema_item.category_name = cat_name
    schema_item.assignee_name = assignee.full_name if assignee else None
    schema_item.assignee_email = assignee.email if assignee else None
    return schema_item


@router.delete("/{asset_id}")
async def delete_asset(
    asset_id: str,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin permanently deletes an asset."""
    ast = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Asset not found")

    if ast.assigned_to is not None or ast.status == AssetStatus.assigned:
        raise HTTPException(status_code=400, detail="Cannot delete an actively assigned asset. Please unassign or process a return first.")

    await db.delete(ast)
    await db.commit()
    return {"message": "Asset deleted successfully", "id": asset_id}


@router.post("/{asset_id}/assign", response_model=AssetSchema)
async def assign_asset(
    asset_id: str,
    payload: AssetAssignPayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin assigns or reassigns an asset to an employee or intern."""
    ast = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Asset not found")

    target_user = (await db.execute(select(Profile).where(Profile.id == payload.user_id))).scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="Employee not found")

    old_user_id = ast.assigned_to
    is_reassign = old_user_id is not None and old_user_id != payload.user_id

    # If already assigned to someone else, close previous active assignment record
    if old_user_id:
        stmt_prev = select(AssetAssignment).where(
            AssetAssignment.asset_id == asset_id,
            AssetAssignment.user_id == old_user_id,
            AssetAssignment.status == AssetAssignmentStatus.active
        )
        prev_asg = (await db.execute(stmt_prev)).scalar_one_or_none()
        if prev_asg:
            prev_asg.returned_at = datetime.now()
            prev_asg.status = AssetAssignmentStatus.returned
            prev_asg.return_notes = f"Reassigned to {target_user.full_name or target_user.email} by admin"

    now = datetime.now()
    ast.assigned_to = payload.user_id
    ast.assigned_at = now
    ast.status = AssetStatus.assigned
    if target_user.department:
        ast.department = target_user.department
    if target_user.team:
        ast.team = target_user.team
    if payload.notes:
        ast.notes = payload.notes

    new_asg = AssetAssignment(
        id=str(uuid.uuid4()),
        asset_id=asset_id,
        user_id=payload.user_id,
        assigned_by=current_user.id,
        assigned_at=now,
        status=AssetAssignmentStatus.active,
        assignment_type="reassigned" if is_reassign else "initial",
    )
    db.add(new_asg)

    log_asset_action(
        db=db,
        asset_id=asset_id,
        action="REASSIGNED" if is_reassign else "ASSIGNED",
        actor_id=current_user.id,
        from_user_id=old_user_id,
        to_user_id=payload.user_id,
        details=f"Asset {ast.asset_tag} assigned to {target_user.full_name} ({target_user.email})",
    )

    await create_asset_notification(
        db=db,
        user_id=payload.user_id,
        title=f"Asset Assigned: {ast.name} ({ast.asset_tag})",
        body=f"You have been assigned {ast.name} [Tag: {ast.asset_tag}, Serial: {ast.serial_number}]. Please check your Asset Management dashboard.",
        link="/employee/assets",
        kind="asset_assigned",
    )

    await db.commit()
    await db.refresh(ast)

    cat_name = (await db.execute(select(AssetCategory.name).where(AssetCategory.id == ast.category_id))).scalar()
    schema_item = AssetSchema.from_orm(ast)
    schema_item.category_name = cat_name
    schema_item.assignee_name = target_user.full_name
    schema_item.assignee_email = target_user.email
    return schema_item


@router.post("/{asset_id}/unassign", response_model=AssetSchema)
async def unassign_asset(
    asset_id: str,
    payload: AssetUnassignPayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin unassigns an asset from its current user."""
    ast = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Asset not found")

    old_user_id = ast.assigned_to
    if not old_user_id:
        raise HTTPException(status_code=400, detail="Asset is not currently assigned to anyone")

    stmt_asg = select(AssetAssignment).where(
        AssetAssignment.asset_id == asset_id,
        AssetAssignment.user_id == old_user_id,
        AssetAssignment.status == AssetAssignmentStatus.active
    )
    asg = (await db.execute(stmt_asg)).scalar_one_or_none()
    if asg:
        asg.returned_at = datetime.now()
        asg.status = AssetAssignmentStatus.returned
        asg.return_condition = payload.return_condition or "good"
        asg.return_notes = payload.return_notes or "Unassigned by admin"

    ast.assigned_to = None
    ast.assigned_at = None
    ast.status = payload.next_status or AssetStatus.available
    if payload.return_condition:
        try:
            ast.condition = AssetCondition(payload.return_condition)
        except ValueError:
            pass

    log_asset_action(
        db=db,
        asset_id=asset_id,
        action="UNASSIGNED",
        actor_id=current_user.id,
        from_user_id=old_user_id,
        details=f"Asset {ast.asset_tag} unassigned by admin. Return condition: {payload.return_condition}",
    )

    await db.commit()
    await db.refresh(ast)

    cat_name = (await db.execute(select(AssetCategory.name).where(AssetCategory.id == ast.category_id))).scalar()
    schema_item = AssetSchema.from_orm(ast)
    schema_item.category_name = cat_name
    return schema_item


@router.post("/{asset_id}/status")
async def update_asset_status(
    asset_id: str,
    payload: AssetStatusUpdatePayload,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin updates status of asset (e.g. to maintenance, damaged, retired, in_service)."""
    ast = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if not ast:
        raise HTTPException(status_code=404, detail="Asset not found")

    old_status = ast.status.value
    ast.status = payload.status
    if payload.condition:
        ast.condition = payload.condition
    if payload.notes:
        ast.notes = payload.notes

    unassigned_user_id = None
    if payload.status == AssetStatus.available and ast.assigned_to:
        unassigned_user_id = ast.assigned_to
        stmt_asg = select(AssetAssignment).where(
            AssetAssignment.asset_id == asset_id,
            AssetAssignment.user_id == unassigned_user_id,
            AssetAssignment.status == AssetAssignmentStatus.active
        )
        asg = (await db.execute(stmt_asg)).scalar_one_or_none()
        if asg:
            asg.returned_at = datetime.now()
            asg.status = AssetAssignmentStatus.returned
            asg.return_notes = "Asset set to unassigned/inventory status"
        ast.assigned_to = None
        ast.assigned_at = None

    log_asset_action(
        db=db,
        asset_id=asset_id,
        action="STATUS_CHANGE",
        actor_id=current_user.id,
        from_user_id=unassigned_user_id,
        details=f"Status changed from {old_status} to {payload.status.value}."
        + (f" Assignee {unassigned_user_id} removed (asset unassigned)." if unassigned_user_id else "")
        + f" Notes: {payload.notes or 'None'}",
    )

    await db.commit()
    return {"message": "Status updated successfully", "asset_id": asset_id, "status": payload.status.value}
