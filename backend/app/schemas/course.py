from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
from decimal import Decimal
from app.models.course import CourseCategory, CourseType, PurchaseStatus

class CourseSkillMapBase(BaseModel):
    skill_id: Optional[str] = None
    skill_name: str
    level_gain: int = 1
    weightage: Decimal = Decimal("1.0")

class CourseSkillMapCreate(CourseSkillMapBase):
    pass

class CourseSkillMapSchema(CourseSkillMapBase):
    id: str
    course_id: str

    class Config:
        from_attributes = True

class CourseFeeBase(BaseModel):
    course_fee_amount: Optional[Decimal] = None
    currency: str = "INR"
    course_fee_paid_by_company: bool = True
    purchase_status: PurchaseStatus = PurchaseStatus.not_required
    vendor_invoice_ref: Optional[str] = None
    payment_ref: Optional[str] = None

class CourseFeeUpdate(CourseFeeBase):
    pass

class CourseFeeSchema(CourseFeeBase):
    course_id: str
    updated_by: Optional[str] = None
    updated_at: datetime

    class Config:
        from_attributes = True

class CourseBase(BaseModel):
    name: str
    description: Optional[str] = None
    course_category: CourseCategory = CourseCategory.internal
    course_type: CourseType = CourseType.optional
    duration_days: int = 1
    applicable_year: int
    is_active: bool = True
    fixed_credits: int = 0
    skill_family: Optional[str] = None
    skill_category: Optional[str] = None
    skill_level: Optional[str] = None
    provider_name: Optional[str] = None
    provider_link: Optional[str] = None
    certification_code: Optional[str] = None
    certificate_required: bool = True
    certification_validity_months: Optional[int] = None
    is_client_required: bool = False
    client_name: Optional[str] = None
    project_code: Optional[str] = None

class CourseCreate(CourseBase):
    skills: List[CourseSkillMapCreate] = []
    fees: Optional[CourseFeeUpdate] = None

class CourseUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    course_category: Optional[CourseCategory] = None
    course_type: Optional[CourseType] = None
    duration_days: Optional[int] = None
    applicable_year: Optional[int] = None
    is_active: Optional[bool] = None
    is_published: Optional[bool] = None
    fixed_credits: Optional[int] = None
    skill_family: Optional[str] = None
    skill_category: Optional[str] = None
    skill_level: Optional[str] = None
    provider_name: Optional[str] = None
    provider_link: Optional[str] = None
    certification_code: Optional[str] = None
    certificate_required: Optional[bool] = None
    certification_validity_months: Optional[int] = None
    is_client_required: Optional[bool] = None
    client_name: Optional[str] = None
    project_code: Optional[str] = None
    skills: Optional[List[CourseSkillMapCreate]] = None
    fees: Optional[CourseFeeUpdate] = None

class CourseSchema(CourseBase):
    id: str
    is_published: bool
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class MappedPathwayInfo(BaseModel):
    id: str
    name: str
    sequence_order: int = 1
    is_optional: bool = False
    is_published: bool = False

    class Config:
        from_attributes = True

class CourseDetail(CourseSchema):
    skills: List[CourseSkillMapSchema] = []
    fees: Optional[CourseFeeSchema] = None
    pathways: List[MappedPathwayInfo] = []

    class Config:
        from_attributes = True
