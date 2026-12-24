from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from app.database import Base

class SystemSettings(Base):
    __tablename__ = "system_settings"

    key_name = Column(String(100), primary_key=True)
    value_data = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    updated_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
