from sqlalchemy import Column, String, DateTime, ForeignKey, Text, UniqueConstraint, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class NotificationPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    kind = Column(String(100), nullable=False)
    title = Column(String(500), nullable=False)
    body = Column(Text, nullable=True)
    link = Column(String(500), nullable=True)
    entity_id = Column(String(255), nullable=True)
    priority = Column(Enum(NotificationPriority), nullable=False, default=NotificationPriority.medium)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    user = relationship("Profile", foreign_keys=[user_id])

    __table_args__ = (
        UniqueConstraint("user_id", "kind", "entity_id", name="uq_notifications_dedupe"),
    )
