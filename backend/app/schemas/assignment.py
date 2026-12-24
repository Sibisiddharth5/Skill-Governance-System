from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from app.models.assignment import AssignmentStatus, AssignmentReason, AssignmentSource
from app.schemas.course import CourseSchema, CourseDetail

class AssignmentCreate(BaseModel):
    course_id: str
    user_id: str
    deadline: date
    reason: AssignmentReason = AssignmentReason.upskilling
    source: AssignmentSource = AssignmentSource.admin
    notes: Optional[str] = None

class AssignmentUpdate(BaseModel):
    status: Optional[AssignmentStatus] = None
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None

class AssignmentSchema(BaseModel):
    id: str
    course_id: str
    user_id: str
    assigned_by: Optional[str] = None
    deadline: date
    status: AssignmentStatus
    reason: AssignmentReason
    source: AssignmentSource
    notes: Optional[str] = None
    pathway_id: Optional[str] = None
    pathway_sequence: Optional[int] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class AssignmentWithCourse(AssignmentSchema):
    course: CourseSchema
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    assigner_name: Optional[str] = None
    is_locked: bool = False

    class Config:
        from_attributes = True

class AssignmentWithCourseDetail(AssignmentSchema):
    course: CourseDetail
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    assigner_name: Optional[str] = None

    class Config:
        from_attributes = True

class PathwayAssignRequest(BaseModel):
    user_id: str
    deadline: date
    reason: AssignmentReason = AssignmentReason.upskilling

class TeamAssignRequest(BaseModel):
    team: str  # team name, or "all" for everyone in scope
    deadline: date
    reason: AssignmentReason = AssignmentReason.upskilling
    source: AssignmentSource = AssignmentSource.admin
    notes: Optional[str] = None
    course_id: Optional[str] = None
    pathway_id: Optional[str] = None
