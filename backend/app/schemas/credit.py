from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.credit import TxnType
from app.schemas.course import CourseSchema

class CreditLedgerCreate(BaseModel):
    user_id: str
    course_id: Optional[str] = None
    assignment_id: Optional[str] = None
    credits: int
    txn_type: TxnType
    year: int
    note: Optional[str] = None

class CreditLedgerSchema(BaseModel):
    id: str
    user_id: str
    course_id: Optional[str] = None
    assignment_id: Optional[str] = None
    credits: int
    txn_type: TxnType
    year: int
    note: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class CreditLedgerWithCourse(CreditLedgerSchema):
    course: Optional[CourseSchema] = None
    creator_name: Optional[str] = None

    class Config:
        from_attributes = True

class CreditTargetCreate(BaseModel):
    scope_type: str  # 'team', 'individual'
    scope_value: Optional[str] = None
    year: int
    period: Optional[str] = "annual"  # 'annual', 'Q1', 'Q2', 'Q3', 'Q4'
    target_credits: int

class CreditTargetSchema(CreditTargetCreate):
    id: str
    scope_label: Optional[str] = None
    earned_credits: Optional[int] = 0
    progress_pct: Optional[float] = 0.0
    member_count: Optional[int] = None
    created_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
