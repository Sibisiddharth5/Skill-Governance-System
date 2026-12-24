from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.pathway import DifficultyLevel
from app.schemas.course import CourseSchema, CourseSkillMapSchema

class CourseInPathway(CourseSchema):
    skills: List[CourseSkillMapSchema] = []

    class Config:
        from_attributes = True

class PathwayCourseBase(BaseModel):
    course_id: str
    sequence_order: int = 1
    is_optional: bool = False

class PathwayCourseCreate(PathwayCourseBase):
    pass

class PathwayCourseSchema(PathwayCourseBase):
    id: str
    pathway_id: str
    course: Optional[CourseInPathway] = None

    class Config:
        from_attributes = True

class LearningPathwayBase(BaseModel):
    name: str
    description: Optional[str] = None
    target_role: Optional[str] = None
    target_department: Optional[str] = None
    difficulty_level: DifficultyLevel = DifficultyLevel.beginner
    estimated_duration_days: int = 30
    is_published: bool = False

class LearningPathwayCreate(LearningPathwayBase):
    courses: List[PathwayCourseCreate] = []

class LearningPathwayUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    target_role: Optional[str] = None
    target_department: Optional[str] = None
    difficulty_level: Optional[DifficultyLevel] = None
    estimated_duration_days: Optional[int] = None
    is_published: Optional[bool] = None
    courses: Optional[List[PathwayCourseCreate]] = None

class LearningPathwaySchema(LearningPathwayBase):
    id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    courses: List[PathwayCourseSchema] = []
    covered_skills: List[str] = []
    course_count: int = 0
    skill_count: int = 0
    total_credits: int = 0

    class Config:
        from_attributes = True

class CoursePrerequisiteBase(BaseModel):
    prerequisite_course_id: str
    is_mandatory: bool = True

class CoursePrerequisiteCreate(CoursePrerequisiteBase):
    course_id: str

class CoursePrerequisiteSchema(CoursePrerequisiteBase):
    id: str
    course_id: str
    created_at: datetime
    prerequisite: Optional[CourseSchema] = None

    class Config:
        from_attributes = True
