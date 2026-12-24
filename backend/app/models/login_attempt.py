from sqlalchemy import Column, String, Boolean, DateTime
from sqlalchemy.sql import func
from app.database import Base


class LoginAttempt(Base):
    """Persistent record of login/MFA attempts for rate limiting (survives restarts)."""
    __tablename__ = "login_attempts"

    id = Column(String(36), primary_key=True)
    email = Column(String(255), nullable=False, index=True)
    ip_address = Column(String(45), nullable=True, index=True)
    kind = Column(String(20), nullable=False, default="login")  # login | mfa
    success = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now(), index=True)
