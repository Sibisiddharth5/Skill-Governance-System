from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class DepartmentBase(BaseModel):
    name: str
    description: Optional[str] = None
    head_id: Optional[str] = None
    parent_id: Optional[str] = None
    is_active: bool = True

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    head_id: Optional[str] = None
    parent_id: Optional[str] = None
    is_active: Optional[bool] = None

class DepartmentSchema(DepartmentBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class OrgChartNode(DepartmentSchema):
    head_name: Optional[str] = None
    children: List['OrgChartNode'] = []
    
    class Config:
        from_attributes = True
