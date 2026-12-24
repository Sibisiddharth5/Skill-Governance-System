from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, Text, Enum, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class CriteriaType(str, enum.Enum):
    credits = "credits"
    completions = "completions"
    streak = "streak"
    skill = "skill"
    custom = "custom"

class BadgeTier(str, enum.Enum):
    bronze = "bronze"
    silver = "silver"
    gold = "gold"
    platinum = "platinum"

class Badge(Base):
    __tablename__ = "badges"

    id = Column(String(36), primary_key=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    icon = Column(String(50), nullable=False, default="🏅")
    criteria_type = Column(Enum(CriteriaType), nullable=False)
    criteria_value = Column(Integer, nullable=False, default=0)
    tier = Column(Enum(BadgeTier), nullable=False, default=BadgeTier.bronze)
    is_active = Column(Boolean, nullable=False, default=True)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    creator = relationship("Profile", foreign_keys=[created_by])
    user_badges = relationship("UserBadge", back_populates="badge", cascade="all, delete-orphan")

class UserBadge(Base):
    __tablename__ = "user_badges"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    badge_id = Column(String(36), ForeignKey("badges.id", ondelete="CASCADE"), nullable=False)
    awarded_at = Column(DateTime, nullable=False, server_default=func.now())
    awarded_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    user = relationship("Profile", foreign_keys=[user_id])
    badge = relationship("Badge", back_populates="user_badges")
    awarder = relationship("Profile", foreign_keys=[awarded_by])

    __table_args__ = (
        UniqueConstraint("user_id", "badge_id", name="uq_user_badge"),
    )
