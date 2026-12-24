from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class NotificationSchema(BaseModel):
    id: str
    user_id: str
    kind: str
    title: str
    body: Optional[str] = None
    link: Optional[str] = None
    entity_id: Optional[str] = None
    priority: Optional[str] = "medium"
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True
