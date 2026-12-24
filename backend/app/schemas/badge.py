from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.badge import CriteriaType, BadgeTier

class BadgeBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: str = "🏅"
    criteria_type: CriteriaType
    criteria_value: int = 0
    tier: BadgeTier = BadgeTier.bronze
    is_active: bool = True

class BadgeCreate(BadgeBase):
    pass

class BadgeUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    criteria_type: Optional[CriteriaType] = None
    criteria_value: Optional[int] = None
    tier: Optional[BadgeTier] = None
    is_active: Optional[bool] = None

class BadgeSchema(BadgeBase):
    id: str
    created_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class UserBadgeSchema(BaseModel):
    id: str
    user_id: str
    badge_id: str
    awarded_at: datetime
    awarded_by: Optional[str] = None
    badge: Optional[BadgeSchema] = None

    class Config:
        from_attributes = True
