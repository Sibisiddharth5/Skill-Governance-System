from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
import uuid
import asyncio

from app.database import get_db
from app.auth.deps import require_admin, get_current_user
from app.models.user import Profile
from app.models.department import Department
from app.audit_hook import log_audit_action
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentSchema, OrgChartNode

router = APIRouter(prefix="/departments", tags=["departments"])

@router.get("", response_model=List[DepartmentSchema])
async def list_departments(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Department).order_by(Department.name))
    return result.scalars().all()

@router.get("/org-chart", response_model=List[OrgChartNode])
async def get_org_chart(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Department).order_by(Department.name))
    depts = result.scalars().all()
    
    # Simple tree builder
    nodes_by_id = {}
    for d in depts:
        head_name = None
        if d.head_id:
            head_res = await db.execute(select(Profile).where(Profile.id == d.head_id))
            head_user = head_res.scalar_one_or_none()
            if head_user:
                head_name = head_user.full_name or head_user.email
                
        nodes_by_id[d.id] = OrgChartNode(
            id=d.id,
            name=d.name,
            description=d.description,
            head_id=d.head_id,
            parent_id=d.parent_id,
            is_active=d.is_active,
            created_at=d.created_at,
            updated_at=d.updated_at,
            head_name=head_name,
            children=[]
        )
        
    # Build tree
    tree = []
    for node in nodes_by_id.values():
        if node.parent_id and node.parent_id in nodes_by_id:
            nodes_by_id[node.parent_id].children.append(node)
        else:
            tree.append(node)
            
    return tree

@router.post("", response_model=DepartmentSchema)
async def create_department(
    dept: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_admin)
):
    new_dept = Department(
        id=str(uuid.uuid4()),
        name=dept.name,
        description=dept.description,
        head_id=dept.head_id,
        parent_id=dept.parent_id,
        is_active=dept.is_active
    )
    db.add(new_dept)
    try:
        await db.commit()
        await db.refresh(new_dept)
        asyncio.ensure_future(log_audit_action(action="DEPARTMENT_CREATED", entity_type="department", entity_id=new_dept.id, after_data={"name": new_dept.name}, actor_id=current_user.id))
        return new_dept
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")

@router.patch("/{dept_id}", response_model=DepartmentSchema)
async def update_department(
    dept_id: str,
    update_data: DepartmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_admin)
):
    res = await db.execute(select(Department).where(Department.id == dept_id))
    dept = res.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
        
    for key, value in update_data.model_dump(exclude_unset=True).items():
        setattr(dept, key, value)
        
    try:
        await db.commit()
        await db.refresh(dept)
        asyncio.ensure_future(log_audit_action(action="DEPARTMENT_UPDATED", entity_type="department", entity_id=dept.id, after_data={"name": dept.name}, actor_id=current_user.id))
        return dept
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Invalid request")
