from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class KnowledgeCommentCreate(BaseModel):
    body: str

class KnowledgeCommentSchema(BaseModel):
    id: str
    post_id: str
    author_id: str
    body: str
    created_at: datetime
    author_name: Optional[str] = None

    class Config:
        from_attributes = True

class KnowledgePostCreate(BaseModel):
    title: str
    body: str
    course_id: Optional[str] = None
    skill_tags: List[str] = []
    visibility: str = "org"

class KnowledgePostSchema(BaseModel):
    id: str
    author_id: str
    title: str
    body: str
    course_id: Optional[str] = None
    skill_tags: List[str] = []
    visibility: str
    status: str = "submitted"
    rejection_reason: Optional[str] = None
    override_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    author_name: Optional[str] = None
    course_name: Optional[str] = None
    comments_count: int = 0

    class Config:
        from_attributes = True

class KnowledgePostDetail(KnowledgePostSchema):
    comments: List[KnowledgeCommentSchema] = []

    class Config:
        from_attributes = True
