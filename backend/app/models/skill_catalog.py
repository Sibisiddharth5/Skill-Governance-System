from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, Text, JSON, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class SkillCatalog(Base):
    __tablename__ = "skill_catalog"

    id = Column(String(36), primary_key=True)
    name = Column(String(255), nullable=False)
    family = Column(String(255), nullable=True)
    category = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    credits = Column(Integer, nullable=False, default=10)
    evidence_required = Column(Boolean, nullable=False, default=True)
    proficiency_levels = Column(JSON, nullable=False, default=["beginner", "intermediate", "advanced", "expert"])
    is_active = Column(Boolean, nullable=False, default=True)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("Profile", foreign_keys=[created_by])

    __table_args__ = (
        UniqueConstraint("name", "family", name="uq_skill_name_family"),
    )
