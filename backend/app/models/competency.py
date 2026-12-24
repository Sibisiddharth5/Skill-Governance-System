from sqlalchemy import Column, String, Integer, DateTime, Numeric, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from app.database import Base

class CompetencyMatrix(Base):
    __tablename__ = "competency_matrix"

    id = Column(String(36), primary_key=True)
    role = Column(String(100), nullable=False)
    skill_name = Column(String(255), nullable=False)
    required_level = Column(Integer, nullable=False, default=1)
    weightage = Column(Numeric(5, 2), nullable=False, default=1.00)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    __table_args__ = (
        UniqueConstraint("role", "skill_name", name="uq_role_skill"),
    )
