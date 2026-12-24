from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Enum, Index, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

class AppRole(str, enum.Enum):
    admin = "admin"
    manager = "manager"
    employee = "employee"
    intern = "intern"

class Profile(Base):
    __tablename__ = "profiles"

    id = Column(String(36), primary_key=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    full_name = Column(String(255), nullable=False, default="")
    employee_code = Column(String(100), unique=True, nullable=True)
    department = Column(String(255), nullable=True)
    team = Column(String(255), nullable=True)
    role_title = Column(String(255), nullable=True)
    reporting_manager_id = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    collaborating_employee_id = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    password_hash = Column(String(255), nullable=False)
    mfa_secret = Column(String(64), nullable=True)
    mfa_enabled = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    manager = relationship("Profile", foreign_keys=[reporting_manager_id], remote_side=[id], backref="direct_reports")
    collaborator = relationship("Profile", foreign_keys=[collaborating_employee_id], remote_side=[id])
    roles = relationship("UserRole", back_populates="user", cascade="all, delete-orphan")

class UserRole(Base):
    __tablename__ = "user_roles"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(Enum(AppRole), nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    user = relationship("Profile", back_populates="roles")

    __table_args__ = (
        UniqueConstraint("user_id", "role", name="uq_user_role"),
    )
