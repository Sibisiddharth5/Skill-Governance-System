from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class EvidenceStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(String(36), primary_key=True)
    assignment_id = Column(String(36), ForeignKey("assignments.id", ondelete="CASCADE"), nullable=True, index=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    file_path = Column(String(1000), nullable=False)
    file_name = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=True)
    credential_url = Column(String(1000), nullable=True)
    issued_date = Column(Date, nullable=True)
    expiry_date = Column(Date, nullable=True)
    certificate_id = Column(String(255), nullable=True)
    status = Column(Enum(EvidenceStatus), nullable=False, default=EvidenceStatus.pending)
    submitted_at = Column(DateTime, nullable=False, server_default=func.now())
    reviewed_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)

    # Relationships
    assignment = relationship("Assignment")
    user = relationship("Profile", foreign_keys=[user_id])
    reviewer = relationship("Profile", foreign_keys=[reviewed_by])
