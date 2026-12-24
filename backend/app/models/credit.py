from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Enum, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class TxnType(str, enum.Enum):
    award = "award"
    reset = "reset"
    expire = "expire"
    adjustment = "adjustment"

class CreditLedger(Base):
    __tablename__ = "credit_ledger"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id = Column(String(36), ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    assignment_id = Column(String(36), ForeignKey("assignments.id", ondelete="SET NULL"), nullable=True)
    credits = Column(Integer, nullable=False)
    txn_type = Column(Enum(TxnType), nullable=False)
    year = Column(Integer, nullable=False, default=func.year(func.current_date()), index=True)
    note = Column(Text, nullable=True)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    user = relationship("Profile", foreign_keys=[user_id])
    course = relationship("Course")
    assignment = relationship("Assignment")
    creator = relationship("Profile", foreign_keys=[created_by])

class CreditTarget(Base):
    __tablename__ = "credit_targets"

    id = Column(String(36), primary_key=True)
    scope_type = Column(String(50), nullable=False)  # 'team', 'individual'
    scope_value = Column(String(255), nullable=True)
    year = Column(Integer, nullable=False)
    period = Column(String(20), nullable=False, default="annual")  # 'annual', 'Q1', 'Q2', 'Q3', 'Q4'
    target_credits = Column(Integer, nullable=False, default=0)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    creator = relationship("Profile", foreign_keys=[created_by])

    __table_args__ = (
        UniqueConstraint("scope_type", "scope_value", "year", "period", name="uq_scope_year_period"),
    )
