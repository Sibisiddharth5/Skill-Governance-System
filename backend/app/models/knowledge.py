from sqlalchemy import Column, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class KnowledgePost(Base):
    __tablename__ = "knowledge_posts"

    id = Column(String(36), primary_key=True)
    author_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), nullable=False)
    body = Column(Text, nullable=False)
    course_id = Column(String(36), ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    skill_tags = Column(JSON, nullable=False, default=list)
    visibility = Column(String(50), nullable=False, default="org")
    status = Column(String(50), nullable=False, default="submitted")  # draft, submitted, approved, shared, rejected, archived
    rejection_reason = Column(Text, nullable=True)
    override_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    author = relationship("Profile", foreign_keys=[author_id])
    course = relationship("Course")
    comments = relationship("KnowledgeComment", back_populates="post", cascade="all, delete-orphan")

class KnowledgeComment(Base):
    __tablename__ = "knowledge_comments"

    id = Column(String(36), primary_key=True)
    post_id = Column(String(36), ForeignKey("knowledge_posts.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    post = relationship("KnowledgePost", back_populates="comments")
    author = relationship("Profile", foreign_keys=[author_id])
