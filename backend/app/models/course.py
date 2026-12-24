from sqlalchemy import Column, String, Boolean, DateTime, Integer, Numeric, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class CourseCategory(str, enum.Enum):
    internal = "internal"
    external_certification = "external_certification"

class CourseType(str, enum.Enum):
    mandatory = "mandatory"
    role_mandatory = "role_mandatory"
    recommended = "recommended"
    optional = "optional"

class PurchaseStatus(str, enum.Enum):
    not_required = "not_required"
    requested = "requested"
    approved = "approved"
    purchased = "purchased"
    reimbursed = "reimbursed"

class Course(Base):
    __tablename__ = "courses"

    id = Column(String(36), primary_key=True)
    name = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    course_category = Column(Enum(CourseCategory), nullable=False, default=CourseCategory.internal)
    course_type = Column(Enum(CourseType), nullable=False, default=CourseType.optional)
    duration_days = Column(Integer, nullable=False, default=1)
    applicable_year = Column(Integer, nullable=False, default=func.year(func.current_date()))
    is_active = Column(Boolean, nullable=False, default=True)
    is_published = Column(Boolean, nullable=False, default=False)
    fixed_credits = Column(Integer, nullable=False, default=0)

    skill_family = Column(String(255), nullable=True)
    skill_category = Column(String(255), nullable=True)
    skill_level = Column(String(100), nullable=True)

    provider_name = Column(String(500), nullable=True)
    provider_link = Column(String(1000), nullable=True)
    certification_code = Column(String(255), nullable=True)
    certificate_required = Column(Boolean, nullable=False, default=True)
    certification_validity_months = Column(Integer, nullable=True)
    is_client_required = Column(Boolean, nullable=False, default=False)
    client_name = Column(String(500), nullable=True)
    project_code = Column(String(255), nullable=True)

    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("Profile", foreign_keys=[created_by])
    fees = relationship("CourseFee", uselist=False, back_populates="course", cascade="all, delete-orphan", lazy="selectin")
    skills = relationship("CourseSkillMap", back_populates="course", cascade="all, delete-orphan")
    assignments = relationship("Assignment", back_populates="course", cascade="all, delete-orphan", passive_deletes=True)
    pathway_links = relationship("PathwayCourse", back_populates="course", cascade="all, delete-orphan", passive_deletes=True)

class CourseFee(Base):
    __tablename__ = "course_fees"

    course_id = Column(String(36), ForeignKey("courses.id", ondelete="CASCADE"), primary_key=True)
    course_fee_amount = Column(Numeric(12, 2), nullable=True)
    currency = Column(String(10), nullable=False, default="INR")
    course_fee_paid_by_company = Column(Boolean, nullable=False, default=True)
    purchase_status = Column(Enum(PurchaseStatus), nullable=False, default=PurchaseStatus.not_required)
    vendor_invoice_ref = Column(String(255), nullable=True)
    payment_ref = Column(String(255), nullable=True)
    updated_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    course = relationship("Course", back_populates="fees")
    updater = relationship("Profile", foreign_keys=[updated_by])

class CourseSkillMap(Base):
    __tablename__ = "course_skill_map"

    id = Column(String(36), primary_key=True)
    course_id = Column(String(36), ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id = Column(String(36), ForeignKey("skill_catalog.id", ondelete="SET NULL"), nullable=True, index=True)
    skill_name = Column(String(255), nullable=False)
    level_gain = Column(Integer, nullable=False, default=1)
    weightage = Column(Numeric(5, 2), nullable=False, default=1.0)

    # Relationships
    course = relationship("Course", back_populates="skills")
    skill = relationship("SkillCatalog", foreign_keys=[skill_id])
