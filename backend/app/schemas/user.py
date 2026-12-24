from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from app.models.user import AppRole

class UserRoleSchema(BaseModel):
    id: str
    user_id: str
    role: AppRole
    created_at: datetime

    class Config:
        from_attributes = True

class ProfileSchema(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    employee_code: Optional[str] = None
    department: Optional[str] = None
    team: Optional[str] = None
    role_title: Optional[str] = None
    reporting_manager_id: Optional[str] = None
    collaborating_employee_id: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    employee_code: Optional[str] = None
    department: Optional[str] = None
    team: Optional[str] = None
    role_title: Optional[str] = None
    reporting_manager_id: Optional[str] = None
    collaborating_employee_id: Optional[str] = None
    role: Optional[AppRole] = None
    is_active: Optional[bool] = None

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str
    role: AppRole
    employee_code: Optional[str] = None
    department: Optional[str] = None
    team: Optional[str] = None
    role_title: Optional[str] = None
    reporting_manager_id: Optional[str] = None
    collaborating_employee_id: Optional[str] = None

class ProfileWithRoles(ProfileSchema):
    roles: List[AppRole] = []
    manager_name: Optional[str] = None
    collaborator_name: Optional[str] = None

    class Config:
        from_attributes = True
