from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class EscalateTo(str, enum.Enum):
    manager = "manager"
    admin = "admin"
    both = "both"

class EscalationRule(Base):
    __tablename__ = "escalation_rules"

    id = Column(String(36), primary_key=True)
    name = Column(String(255), nullable=False)
    trigger_event = Column(String(100), nullable=False)
    days_threshold = Column(Integer, nullable=False, default=7)
    escalate_to = Column(Enum(EscalateTo), nullable=False, default=EscalateTo.manager)
    notification_template = Column(Text, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    creator = relationship("Profile", foreign_keys=[created_by])
