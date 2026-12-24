from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class SkillCatalogBase(BaseModel):
    name: str
    family: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    credits: int = 10
    evidence_required: bool = True
    proficiency_levels: List[str] = ["beginner", "intermediate", "advanced", "expert"]
    is_active: bool = True

class SkillCatalogCreate(SkillCatalogBase):
    pass

class SkillCatalogUpdate(BaseModel):
    name: Optional[str] = None
    family: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    credits: Optional[int] = None
    evidence_required: Optional[bool] = None
    proficiency_levels: Optional[List[str]] = None
    is_active: Optional[bool] = None

class SkillCatalogSchema(SkillCatalogBase):
    id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    course_count: int = 0

    class Config:
        from_attributes = True

class MappedCourseItem(BaseModel):
    id: str
    name: str
    course_category: str
    course_type: str
    fixed_credits: int
    duration_days: int
    is_published: bool
    certificate_required: bool = True
    level_gain: int = 1
    weightage: float = 1.0
