from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from app.models.evidence import EvidenceStatus
from app.schemas.assignment import AssignmentWithCourse

class EvidenceCreate(BaseModel):
    assignment_id: Optional[str] = None
    credential_url: Optional[str] = None
    issued_date: Optional[date] = None
    expiry_date: Optional[date] = None
    certificate_id: Optional[str] = None

class EvidenceReview(BaseModel):
    rejection_reason: Optional[str] = None

class EvidenceSchema(BaseModel):
    id: str
    assignment_id: Optional[str] = None
    user_id: str
    file_path: str
    file_name: str
    file_size: Optional[int] = None
    credential_url: Optional[str] = None
    issued_date: Optional[date] = None
    expiry_date: Optional[date] = None
    certificate_id: Optional[str] = None
    status: EvidenceStatus
    submitted_at: datetime
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None

    class Config:
        from_attributes = True

class EvidenceWithDetails(EvidenceSchema):
    assignment: Optional[AssignmentWithCourse] = None
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    user_department: Optional[str] = None
    user_team: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewer_email: Optional[str] = None
    credits_awarded: Optional[int] = 0

    class Config:
        from_attributes = True
