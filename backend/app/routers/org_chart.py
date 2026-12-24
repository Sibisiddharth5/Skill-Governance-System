from fastapi import APIRouter, Depends, HTTPException, status, Request, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
from pydantic import BaseModel
import uuid

from app.database import get_db
from app.auth.deps import get_current_user, require_admin
from app.models.user import Profile, UserRole, AppRole
from app.models.audit import AuditLog
from app.audit_hook import create_audit_task

router = APIRouter(prefix="/org-chart", tags=["org-chart"])


class OrgChartUserNode(BaseModel):
    id: str
    full_name: str
    email: str
    employee_code: Optional[str] = None
    department: Optional[str] = None
    team: Optional[str] = None
    role_title: Optional[str] = None
    roles: List[str] = []
    reporting_manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    collaborating_employee_id: Optional[str] = None
    collaborator_name: Optional[str] = None
    is_active: bool = True
    children: List["OrgChartUserNode"] = []

    class Config:
        from_attributes = True


class ReassignPayload(BaseModel):
    employeeId: str
    oldManagerId: Optional[str] = None
    newManagerId: str


class ReassignResponse(BaseModel):
    message: str
    employeeId: str
    newManagerId: str


@router.get("/hierarchy", response_model=List[OrgChartUserNode])
async def get_org_hierarchy(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get full org hierarchy as a tree based on reporting_manager_id relationships."""
    stmt = select(Profile).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    all_users = res.scalars().all()

    # Build lookup
    user_map = {}
    for u in all_users:
        roles = [r.role.value if hasattr(r.role, 'value') else str(r.role) for r in u.roles]
        user_map[u.id] = {
            "id": u.id,
            "full_name": u.full_name or u.email,
            "email": u.email,
            "employee_code": u.employee_code,
            "department": u.department,
            "team": u.team,
            "role_title": u.role_title,
            "roles": roles,
            "reporting_manager_id": u.reporting_manager_id,
            "manager_name": None,
            "collaborating_employee_id": u.collaborating_employee_id,
            "collaborator_name": None,
            "is_active": u.is_active,
            "children": []
        }

    # Set manager and collaborator names
    for uid, udata in user_map.items():
        if udata["reporting_manager_id"] and udata["reporting_manager_id"] in user_map:
            udata["manager_name"] = user_map[udata["reporting_manager_id"]]["full_name"]
        if udata["collaborating_employee_id"] and udata["collaborating_employee_id"] in user_map:
            udata["collaborator_name"] = user_map[udata["collaborating_employee_id"]]["full_name"]

    # Build tree with cycle prevention
    roots = []
    for uid, udata in user_map.items():
        parent_id = udata["reporting_manager_id"]
        if parent_id and parent_id in user_map and parent_id != uid:
            # Check cycle before appending
            curr = parent_id
            is_cycle = False
            visited_check = {uid}
            while curr:
                if curr in visited_check:
                    is_cycle = True
                    break
                visited_check.add(curr)
                curr = user_map.get(curr, {}).get("reporting_manager_id")

            if not is_cycle:
                user_map[parent_id]["children"].append(udata)
            else:
                roots.append(udata)
        else:
            roots.append(udata)

    # Sort: admins first, then managers, then employees, then interns
    role_priority = {"admin": 0, "manager": 1, "employee": 2, "intern": 3}

    def sort_key(node):
        roles = node.get("roles", [])
        min_priority = min((role_priority.get(r, 9) for r in roles), default=9)
        return (min_priority, node.get("full_name", ""))

    def sort_tree(nodes):
        nodes.sort(key=sort_key)
        for n in nodes:
            if n["children"]:
                sort_tree(n["children"])

    sort_tree(roots)

    return roots


@router.put("/reassign", response_model=ReassignResponse)
async def reassign_employee(
    payload: ReassignPayload,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Reassign an employee to a new manager following SGS hierarchy rules. Admin only."""
    # Fetch the employee
    stmt = select(Profile).where(Profile.id == payload.employeeId).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    employee = res.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Fetch new manager
    stmt_mgr = select(Profile).where(Profile.id == payload.newManagerId).options(selectinload(Profile.roles))
    res_mgr = await db.execute(stmt_mgr)
    new_manager = res_mgr.scalar_one_or_none()
    if not new_manager or not new_manager.is_active:
        raise HTTPException(status_code=404, detail="New manager not found or is inactive")

    # Prevent self-reporting
    if payload.employeeId == payload.newManagerId:
        raise HTTPException(status_code=400, detail="Cannot assign user as their own manager")

    emp_roles = [r.role.value if hasattr(r.role, 'value') else str(r.role) for r in employee.roles]
    mgr_roles = [r.role.value if hasattr(r.role, 'value') else str(r.role) for r in new_manager.roles]

    if "admin" in emp_roles:
        raise HTTPException(status_code=400, detail="Admin users do not report to anyone and cannot be reassigned.")

    if "manager" in emp_roles:
        if "admin" not in mgr_roles:
            raise HTTPException(status_code=400, detail="A Manager must report directly to an Admin.")
    else:
        # Employee or intern
        if "manager" not in mgr_roles:
            raise HTTPException(status_code=400, detail="Employees and Interns must report directly to a Manager.")

    # Prevent circular reporting - walk up the chain from new_manager
    current_check_id = new_manager.reporting_manager_id
    visited = {payload.newManagerId}
    while current_check_id:
        if current_check_id == payload.employeeId:
            raise HTTPException(status_code=400, detail="Circular reporting detected")
        if current_check_id in visited:
            break
        visited.add(current_check_id)
        stmt_check = select(Profile.reporting_manager_id).where(Profile.id == current_check_id)
        res_check = await db.execute(stmt_check)
        current_check_id = res_check.scalar_one_or_none()

    old_manager_id = employee.reporting_manager_id
    old_manager_name = None
    if old_manager_id:
        stmt_old = select(Profile.full_name).where(Profile.id == old_manager_id)
        res_old = await db.execute(stmt_old)
        old_manager_name = res_old.scalar_one_or_none()

    # Perform reassignment
    employee.reporting_manager_id = payload.newManagerId
    await db.commit()

    # Audit log
    create_audit_task(
        background_tasks,
        action="ORG_CHART_REASSIGN",
        entity_type="profile",
        entity_id=payload.employeeId,
        before_data={
            "reporting_manager_id": old_manager_id,
            "old_manager_name": old_manager_name
        },
        after_data={
            "reporting_manager_id": payload.newManagerId,
            "new_manager_name": new_manager.full_name
        },
        actor_id=current_user.id,
        request=request
    )

    return ReassignResponse(
        message=f"Successfully reassigned {employee.full_name} to {new_manager.full_name}",
        employeeId=payload.employeeId,
        newManagerId=payload.newManagerId
    )
