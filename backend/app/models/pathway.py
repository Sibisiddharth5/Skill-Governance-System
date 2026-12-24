from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, Text, Enum, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class DifficultyLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"
    expert = "expert"

class LearningPathway(Base):
    __tablename__ = "learning_pathways"

    id = Column(String(36), primary_key=True)
    name = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    target_role = Column(String(255), nullable=True)
    target_department = Column(String(255), nullable=True)
    difficulty_level = Column(Enum(DifficultyLevel), nullable=False, default=DifficultyLevel.beginner)
    estimated_duration_days = Column(Integer, nullable=False, default=30)
    is_published = Column(Boolean, nullable=False, default=False)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("Profile", foreign_keys=[created_by])
    courses = relationship("PathwayCourse", back_populates="pathway", cascade="all, delete-orphan", order_by="PathwayCourse.sequence_order")

class PathwayCourse(Base):
    __tablename__ = "pathway_courses"

    id = Column(String(36), primary_key=True)
    pathway_id = Column(String(36), ForeignKey("learning_pathways.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id = Column(String(36), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    sequence_order = Column(Integer, nullable=False, default=1)
    is_optional = Column(Boolean, nullable=False, default=False)

    # Relationships
    pathway = relationship("LearningPathway", back_populates="courses")
    course = relationship("Course", back_populates="pathway_links")

    __table_args__ = (
        UniqueConstraint("pathway_id", "course_id", name="uq_pathway_course"),
    )

class CoursePrerequisite(Base):
    __tablename__ = "course_prerequisites"

    id = Column(String(36), primary_key=True)
    course_id = Column(String(36), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    prerequisite_course_id = Column(String(36), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    is_mandatory = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    course = relationship("Course", foreign_keys=[course_id])
    prerequisite = relationship("Course", foreign_keys=[prerequisite_course_id])

    __table_args__ = (
        UniqueConstraint("course_id", "prerequisite_course_id", name="uq_course_prereq"),
    )
