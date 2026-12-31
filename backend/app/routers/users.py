import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
import uuid

from app.database import get_db
from app.auth.deps import get_current_user, require_admin
from app.auth.jwt import hash_password
from app.models.user import Profile, UserRole, AppRole
from app.schemas.user import ProfileSchema, ProfileWithRoles, ProfileUpdate, UserCreate
from app.audit_hook import log_audit_action
from app.services.email_service import send_email
from app.services import email_templates

router = APIRouter(prefix="/users", tags=["users"])


async def check_circular_reporting(db: AsyncSession, user_id: str, manager_id: str):
    """Walk up the management chain to ensure user_id does not appear in manager_id's ancestors."""
    curr = manager_id
    visited = {curr}
    while curr:
        if curr == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Circular reporting hierarchy detected: a manager cannot report to their subordinate."
            )
        stmt = select(Profile.reporting_manager_id).where(Profile.id == curr)
        res = await db.execute(stmt)
        curr = res.scalar_one_or_none()
        if not curr or curr in visited:
            break
        visited.add(curr)


async def validate_hierarchy_rules(
    db: AsyncSession,
    role: AppRole,
    reporting_manager_id: Optional[str],
    collaborating_employee_id: Optional[str] = None,
    user_id: Optional[str] = None
) -> tuple[Optional[str], Optional[str]]:
    """
    Enforces SGS reporting hierarchy:
    - Admin: No manager (NULL), no collaborator (NULL)
    - Manager: Must report to an active Admin, no collaborator (NULL)
    - Employee: Must report to an active Manager, no collaborator (NULL)
    - Intern: Must report to an active Manager, optional collaborating active Employee
    """
    # 1. Self-reporting checks
    if user_id:
        if reporting_manager_id and reporting_manager_id == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user cannot report to themselves."
            )
        if collaborating_employee_id and collaborating_employee_id == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user cannot collaborate with themselves."
            )

    # 2. Admin role
    if role == AppRole.admin:
        if reporting_manager_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admin users do not report to anyone. Reporting manager must be empty."
            )
        if collaborating_employee_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admin users cannot have a collaborating employee."
            )
        return None, None

    # 3. Manager role
    if role == AppRole.manager:
        if not reporting_manager_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A Manager must report to an active Admin."
            )
        if collaborating_employee_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Managers cannot have a collaborating employee."
            )
        stmt = select(Profile).where(Profile.id == reporting_manager_id, Profile.is_active == True).options(selectinload(Profile.roles))
        res = await db.execute(stmt)
        mgr = res.scalar_one_or_none()
        if not mgr:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected reporting manager was not found or is inactive."
            )
        mgr_roles = [r.role for r in mgr.roles]
        if AppRole.admin not in mgr_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A Manager must report directly to an Admin."
            )
        if user_id:
            await check_circular_reporting(db, user_id, reporting_manager_id)
        return reporting_manager_id, None

    # 4. Employee role
    if role == AppRole.employee:
        if not reporting_manager_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An Employee must report to an active Manager."
            )
        if collaborating_employee_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Employees cannot have a collaborating employee."
            )
        stmt = select(Profile).where(Profile.id == reporting_manager_id, Profile.is_active == True).options(selectinload(Profile.roles))
        res = await db.execute(stmt)
        mgr = res.scalar_one_or_none()
        if not mgr:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected reporting manager was not found or is inactive."
            )
        mgr_roles = [r.role for r in mgr.roles]
        if AppRole.manager not in mgr_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An Employee must report directly to a Manager."
            )
        if user_id:
            await check_circular_reporting(db, user_id, reporting_manager_id)
        return reporting_manager_id, None

    # 5. Intern role
    if role == AppRole.intern:
        if not reporting_manager_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An Intern must report to an active Manager."
            )
        stmt = select(Profile).where(Profile.id == reporting_manager_id, Profile.is_active == True).options(selectinload(Profile.roles))
        res = await db.execute(stmt)
        mgr = res.scalar_one_or_none()
        if not mgr:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected reporting manager was not found or is inactive."
            )
        mgr_roles = [r.role for r in mgr.roles]
        if AppRole.manager not in mgr_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An Intern must report directly to a Manager."
            )
        if user_id:
            await check_circular_reporting(db, user_id, reporting_manager_id)

        collab_val = None
        if collaborating_employee_id:
            stmt_c = select(Profile).where(Profile.id == collaborating_employee_id, Profile.is_active == True).options(selectinload(Profile.roles))
            res_c = await db.execute(stmt_c)
            collab = res_c.scalar_one_or_none()
            if not collab:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Selected collaborating employee was not found or is inactive."
                )
            collab_roles = [r.role for r in collab.roles]
            if AppRole.employee not in collab_roles:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="A Collaborating Employee must have the Employee role."
                )
            collab_val = collaborating_employee_id

        return reporting_manager_id, collab_val

    return reporting_manager_id, collaborating_employee_id


@router.get("/eligible-supervisors", response_model=List[ProfileSchema])
async def get_eligible_supervisors(
    for_role: AppRole,
    exclude_user_id: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns active users eligible to be supervisor based on target role:
    - Admin: none (empty list)
    - Manager: active Admins
    - Employee: active Managers
    - Intern: active Managers
    """
    if for_role == AppRole.admin:
        return []

    target_role = AppRole.admin if for_role == AppRole.manager else AppRole.manager

    stmt = (
        select(Profile)
        .join(UserRole, UserRole.user_id == Profile.id)
        .where(
            UserRole.role == target_role,
            Profile.is_active == True
        )
    )
    if exclude_user_id:
        stmt = stmt.where(Profile.id != exclude_user_id)

    stmt = stmt.distinct().order_by(Profile.full_name)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/eligible-collaborators", response_model=List[ProfileSchema])
async def get_eligible_collaborators(
    exclude_user_id: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns active Employees eligible to collaborate with Interns.
    """
    stmt = (
        select(Profile)
        .join(UserRole, UserRole.user_id == Profile.id)
        .where(
            UserRole.role == AppRole.employee,
            Profile.is_active == True
        )
    )
    if exclude_user_id:
        stmt = stmt.where(Profile.id != exclude_user_id)

    stmt = stmt.distinct().order_by(Profile.full_name)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("", response_model=List[ProfileWithRoles])
async def list_users(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    if is_admin:
        stmt = select(Profile).options(selectinload(Profile.roles))
    elif is_manager:
        # Managers see their own team (direct reports) plus themselves
        stmt = (
            select(Profile)
            .where(
                (Profile.reporting_manager_id == current_user.id) |
                (Profile.id == current_user.id)
            )
            .options(selectinload(Profile.roles))
        )
    else:
        # Employees/interns see only themselves
        stmt = select(Profile).where(Profile.id == current_user.id).options(selectinload(Profile.roles))

    res = await db.execute(stmt)
    profiles = res.scalars().all()

    # Pre-fetch manager and collaborator names for speed
    manager_ids = {p.reporting_manager_id for p in profiles if p.reporting_manager_id}
    collab_ids = {p.collaborating_employee_id for p in profiles if p.collaborating_employee_id}
    all_ref_ids = list(manager_ids | collab_ids)
    ref_names = {}
    if all_ref_ids:
        stmt_m = select(Profile.id, Profile.full_name).where(Profile.id.in_(all_ref_ids))
        res_m = await db.execute(stmt_m)
        ref_names = {row[0]: row[1] for row in res_m.all()}

    result = []
    for p in profiles:
        roles = [r.role for r in p.roles]
        result.append(
            ProfileWithRoles(
                id=p.id,
                email=p.email,
                full_name=p.full_name,
                employee_code=p.employee_code,
                department=p.department,
                team=p.team,
                role_title=p.role_title,
                reporting_manager_id=p.reporting_manager_id,
                collaborating_employee_id=p.collaborating_employee_id,
                is_active=p.is_active,
                created_at=p.created_at,
                updated_at=p.updated_at,
                roles=roles,
                manager_name=ref_names.get(p.reporting_manager_id),
                collaborator_name=ref_names.get(p.collaborating_employee_id)
            )
        )
    return result


@router.post("", response_model=ProfileWithRoles)
async def create_user(
    payload: UserCreate,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create a new user with role and reporting/collaborating relationships. Admin only."""
    # Check email duplicate
    stmt = select(Profile).where(Profile.email == payload.email)
    existing = (await db.execute(stmt)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A user with this email already exists.")

    # Check employee code duplicate if provided
    if payload.employee_code:
        stmt_code = select(Profile).where(Profile.employee_code == payload.employee_code)
        existing_code = (await db.execute(stmt_code)).scalar_one_or_none()
        if existing_code:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Employee code already in use.")

    # Validate hierarchy rules
    mgr_id, collab_id = await validate_hierarchy_rules(
        db=db,
        role=payload.role,
        reporting_manager_id=payload.reporting_manager_id,
        collaborating_employee_id=payload.collaborating_employee_id,
        user_id=None
    )

    user_id = str(uuid.uuid4())
    new_profile = Profile(
        id=user_id,
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        employee_code=payload.employee_code,
        department=payload.department,
        team=payload.team,
        role_title=payload.role_title,
        reporting_manager_id=mgr_id,
        collaborating_employee_id=collab_id,
        is_active=True
    )
    db.add(new_profile)

    new_role = UserRole(
        id=str(uuid.uuid4()),
        user_id=user_id,
        role=payload.role
    )
    db.add(new_role)

    await db.commit()
    await db.refresh(new_profile)

    asyncio.ensure_future(log_audit_action(
        action="USER_CREATED",
        entity_type="profile",
        entity_id=user_id,
        after_data={
            "email": payload.email,
            "full_name": payload.full_name,
            "role": payload.role.value,
            "reporting_manager_id": mgr_id,
            "collaborating_employee_id": collab_id
        },
        actor_id=current_user.id
    ))

    subj, body = email_templates.account_created(
        user_name=new_profile.full_name,
        email=new_profile.email,
        role=payload.role.value if payload.role else "",
    )
    asyncio.ensure_future(send_email(
        recipient_email=new_profile.email,
        subject=subj,
        body_html=body,
        event_type="account_created",
        recipient_id=new_profile.id,
        entity_id=new_profile.id,
    ))

    # Fetch manager name and collaborator name
    mgr_name = None
    if mgr_id:
        r_m = await db.execute(select(Profile.full_name).where(Profile.id == mgr_id))
        mgr_name = r_m.scalar_one_or_none()

    collab_name = None
    if collab_id:
        r_c = await db.execute(select(Profile.full_name).where(Profile.id == collab_id))
        collab_name = r_c.scalar_one_or_none()

    return ProfileWithRoles(
        id=new_profile.id,
        email=new_profile.email,
        full_name=new_profile.full_name,
        employee_code=new_profile.employee_code,
        department=new_profile.department,
        team=new_profile.team,
        role_title=new_profile.role_title,
        reporting_manager_id=new_profile.reporting_manager_id,
        collaborating_employee_id=new_profile.collaborating_employee_id,
        is_active=new_profile.is_active,
        created_at=new_profile.created_at,
        updated_at=new_profile.updated_at,
        roles=[payload.role],
        manager_name=mgr_name,
        collaborator_name=collab_name
    )


@router.patch("/{id}", response_model=ProfileWithRoles)
async def update_user(
    id: str,
    payload: ProfileUpdate,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    if not is_admin and current_user.id != id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to update this profile"
        )

    stmt = select(Profile).where(Profile.id == id).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    update_data = payload.dict(exclude_unset=True)
    old_is_active = profile.is_active if "is_active" in update_data else None

    # Prevent self-deactivation
    if id == current_user.id and "is_active" in update_data and not update_data["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account."
        )

    # Check employee code uniqueness if updated
    if "employee_code" in update_data and update_data["employee_code"]:
        stmt_c = select(Profile).where(Profile.employee_code == update_data["employee_code"], Profile.id != id)
        existing_c = (await db.execute(stmt_c)).scalar_one_or_none()
        if existing_c:
            raise HTTPException(status_code=400, detail="Employee code already in use.")

    # Determine current role vs updated role
    current_role = profile.roles[0].role if profile.roles else AppRole.employee
    target_role = payload.role if (payload.role is not None and is_admin) else current_role

    # Check if hierarchy fields or role are being updated
    hierarchy_touched = (
        "role" in update_data or
        "reporting_manager_id" in update_data or
        "collaborating_employee_id" in update_data
    )

    if hierarchy_touched:
        if not is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only administrators can modify roles and reporting hierarchy."
            )

        target_mgr = payload.reporting_manager_id if "reporting_manager_id" in update_data else profile.reporting_manager_id
        target_collab = payload.collaborating_employee_id if "collaborating_employee_id" in update_data else profile.collaborating_employee_id

        val_mgr, val_collab = await validate_hierarchy_rules(
            db=db,
            role=target_role,
            reporting_manager_id=target_mgr,
            collaborating_employee_id=target_collab,
            user_id=id
        )
        profile.reporting_manager_id = val_mgr
        profile.collaborating_employee_id = val_collab

    # Sync role in UserRole if role changed
    if is_admin and payload.role is not None and payload.role != current_role:
        for r in list(profile.roles):
            await db.delete(r)
        new_r = UserRole(id=str(uuid.uuid4()), user_id=id, role=payload.role)
        db.add(new_r)
        profile.roles = [new_r]

    # Update other profile fields
    for field, val in update_data.items():
        if field in ("role", "reporting_manager_id", "collaborating_employee_id"):
            continue
        if field == "is_active" and not is_admin:
            continue
        setattr(profile, field, val)

    await db.commit()
    await db.refresh(profile)

    if is_admin and old_is_active is not None and old_is_active != profile.is_active:
        asyncio.ensure_future(log_audit_action(
            action="USER_DEACTIVATED" if not profile.is_active else "USER_ACTIVATED",
            entity_type="profile",
            entity_id=id,
            before_data={"is_active": old_is_active},
            after_data={"is_active": profile.is_active},
            actor_id=current_user.id
        ))

    # Fetch manager name and collaborator name
    manager_name = None
    if profile.reporting_manager_id:
        stmt_m = select(Profile.full_name).where(Profile.id == profile.reporting_manager_id)
        res_m = await db.execute(stmt_m)
        manager_name = res_m.scalar_one_or_none()

    collaborator_name = None
    if profile.collaborating_employee_id:
        stmt_c = select(Profile.full_name).where(Profile.id == profile.collaborating_employee_id)
        res_c = await db.execute(stmt_c)
        collaborator_name = res_c.scalar_one_or_none()

    roles = [r.role for r in profile.roles]
    return ProfileWithRoles(
        id=profile.id,
        email=profile.email,
        full_name=profile.full_name,
        employee_code=profile.employee_code,
        department=profile.department,
        team=profile.team,
        role_title=profile.role_title,
        reporting_manager_id=profile.reporting_manager_id,
        collaborating_employee_id=profile.collaborating_employee_id,
        is_active=profile.is_active,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        roles=roles,
        manager_name=manager_name,
        collaborator_name=collaborator_name
    )


@router.patch("/{id}/roles", response_model=ProfileWithRoles)
async def update_user_roles(
    id: str,
    roles: List[AppRole],
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    if not roles:
        raise HTTPException(status_code=400, detail="At least one role is required")

    stmt = select(Profile).where(Profile.id == id).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    primary_role = roles[0]
    # Validate hierarchy for this role
    val_mgr, val_collab = await validate_hierarchy_rules(
        db=db,
        role=primary_role,
        reporting_manager_id=profile.reporting_manager_id,
        collaborating_employee_id=profile.collaborating_employee_id,
        user_id=id
    )
    profile.reporting_manager_id = val_mgr
    profile.collaborating_employee_id = val_collab

    old_roles = [r.role.value for r in profile.roles]

    # Delete old roles
    for role_obj in list(profile.roles):
        await db.delete(role_obj)

    # Add new roles
    new_role_objs = []
    for r in roles:
        new_role = UserRole(
            id=str(uuid.uuid4()),
            user_id=id,
            role=r
        )
        db.add(new_role)
        new_role_objs.append(new_role)

    profile.roles = new_role_objs
    await db.commit()
    await db.refresh(profile)

    asyncio.ensure_future(log_audit_action(
        action="USER_ROLE_CHANGED",
        entity_type="profile",
        entity_id=id,
        before_data={"roles": old_roles},
        after_data={"roles": [r.value for r in roles]},
        actor_id=current_user.id
    ))

    # Fetch manager name
    manager_name = None
    if profile.reporting_manager_id:
        stmt_m = select(Profile.full_name).where(Profile.id == profile.reporting_manager_id)
        res_m = await db.execute(stmt_m)
        manager_name = res_m.scalar_one_or_none()

    collaborator_name = None
    if profile.collaborating_employee_id:
        stmt_c = select(Profile.full_name).where(Profile.id == profile.collaborating_employee_id)
        res_c = await db.execute(stmt_c)
        collaborator_name = res_c.scalar_one_or_none()

    return ProfileWithRoles(
        id=profile.id,
        email=profile.email,
        full_name=profile.full_name,
        employee_code=profile.employee_code,
        department=profile.department,
        team=profile.team,
        role_title=profile.role_title,
        reporting_manager_id=profile.reporting_manager_id,
        collaborating_employee_id=profile.collaborating_employee_id,
        is_active=profile.is_active,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        roles=roles,
        manager_name=manager_name,
        collaborator_name=collaborator_name
    )


@router.delete("/{id}")
async def delete_user(
    id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_admin)
):
    stmt = select(Profile).where(Profile.id == id)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete yourself")

    await db.delete(user)
    try:
        await db.commit()
        return {"message": "User deleted successfully"}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")
