from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, Enum, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class AssignmentStatus(str, enum.Enum):
    assigned = "assigned"
    in_progress = "in_progress"
    submitted = "submitted"
    approved = "approved"
    rejected = "rejected"
    overdue = "overdue"
    locked = "locked"

class AssignmentReason(str, enum.Enum):
    mandatory_policy = "mandatory_policy"
    client_requirement = "client_requirement"
    compliance = "compliance"
    upskilling = "upskilling"

class AssignmentSource(str, enum.Enum):
    admin = "admin"
    manager = "manager"
    pathway = "pathway"

class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(String(36), primary_key=True)
    course_id = Column(String(36), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    deadline = Column(Date, nullable=False)
    status = Column(Enum(AssignmentStatus), nullable=False, default=AssignmentStatus.assigned, index=True)
    reason = Column(Enum(AssignmentReason), nullable=False, default=AssignmentReason.upskilling)
    source = Column(Enum(AssignmentSource), nullable=False, default=AssignmentSource.admin)
    notes = Column(Text, nullable=True)
    pathway_id = Column(String(36), ForeignKey("learning_pathways.id", ondelete="SET NULL"), nullable=True, index=True)
    pathway_sequence = Column(Integer, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    course = relationship("Course", back_populates="assignments")
    user = relationship("Profile", foreign_keys=[user_id])
    assigner = relationship("Profile", foreign_keys=[assigned_by])

    __table_args__ = (
        UniqueConstraint("course_id", "user_id", name="uq_course_user"),
    )
