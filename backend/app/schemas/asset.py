from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime, date
from decimal import Decimal
from app.models.asset import AssetCondition, AssetStatus, AssetRequestType, AssetRequestStatus, AssetAssignmentStatus


# Category Schemas
class AssetCategoryBase(BaseModel):
    name: str
    description: Optional[str] = None


class AssetCategoryCreate(AssetCategoryBase):
    pass


class AssetCategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class AssetCategorySchema(AssetCategoryBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Asset Schemas
class AssetBase(BaseModel):
    asset_tag: str
    name: str
    category_id: str
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: str
    purchase_date: Optional[date] = None
    purchase_cost: Optional[Decimal] = None
    warranty_expiry: Optional[date] = None
    condition: AssetCondition = AssetCondition.good
    status: AssetStatus = AssetStatus.available
    department: Optional[str] = None
    team: Optional[str] = None
    vendor: Optional[str] = None
    invoice_number: Optional[str] = None
    notes: Optional[str] = None


class AssetCreate(AssetBase):
    assigned_to: Optional[str] = None


class AssetUpdate(BaseModel):
    asset_tag: Optional[str] = None
    name: Optional[str] = None
    category_id: Optional[str] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    purchase_date: Optional[date] = None
    purchase_cost: Optional[Decimal] = None
    warranty_expiry: Optional[date] = None
    condition: Optional[AssetCondition] = None
    status: Optional[AssetStatus] = None
    department: Optional[str] = None
    team: Optional[str] = None
    vendor: Optional[str] = None
    invoice_number: Optional[str] = None
    notes: Optional[str] = None


class AssetStatusUpdatePayload(BaseModel):
    status: AssetStatus
    condition: Optional[AssetCondition] = None
    notes: Optional[str] = None


class AssetAssignPayload(BaseModel):
    user_id: str
    notes: Optional[str] = None


class AssetUnassignPayload(BaseModel):
    return_condition: Optional[str] = "good"
    return_notes: Optional[str] = None
    next_status: Optional[AssetStatus] = AssetStatus.available


class AssetSchema(AssetBase):
    id: str
    assigned_to: Optional[str] = None
    assigned_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    category_name: Optional[str] = None
    assignee_name: Optional[str] = None
    assignee_email: Optional[str] = None
    assignee_role: Optional[str] = None

    class Config:
        from_attributes = True


# Assignment History Schemas
class AssetAssignmentSchema(BaseModel):
    id: str
    asset_id: str
    user_id: str
    assigned_by: Optional[str] = None
    assigned_at: datetime
    returned_at: Optional[datetime] = None
    return_condition: Optional[str] = None
    return_notes: Optional[str] = None
    status: AssetAssignmentStatus
    assignment_type: str
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    asset_name: Optional[str] = None
    asset_tag: Optional[str] = None

    class Config:
        from_attributes = True


# Request Schemas
class AssetRequestCreate(BaseModel):
    request_type: AssetRequestType = AssetRequestType.new_asset
    category_id: Optional[str] = None
    asset_id: Optional[str] = None          # For exchange, return, or repair
    target_user_id: Optional[str] = None    # When manager submits for a team member
    reason: str
    priority: Optional[str] = "medium"


class AssetRequestApprovePayload(BaseModel):
    allocated_asset_id: str
    admin_notes: Optional[str] = None


class AssetRequestRejectPayload(BaseModel):
    rejection_reason: str
    admin_notes: Optional[str] = None


class LaptopExchangeProcessPayload(BaseModel):
    replacement_asset_id: str
    old_asset_return_condition: AssetCondition = AssetCondition.good
    old_asset_notes: Optional[str] = None
    admin_notes: Optional[str] = None


class AssetReturnProcessPayload(BaseModel):
    return_condition: AssetCondition = AssetCondition.good
    next_status: AssetStatus = AssetStatus.available
    return_notes: Optional[str] = None
    admin_notes: Optional[str] = None


class ManagerRecommendationPayload(BaseModel):
    recommendation: str


class AssetRequestSchema(BaseModel):
    id: str
    request_number: str
    user_id: str
    submitted_by: str
    request_type: AssetRequestType
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    asset_id: Optional[str] = None
    asset_name: Optional[str] = None
    asset_tag: Optional[str] = None
    replacement_asset_id: Optional[str] = None
    replacement_asset_name: Optional[str] = None
    replacement_asset_tag: Optional[str] = None
    reason: str
    priority: str
    status: AssetRequestStatus
    admin_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    manager_recommendation: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_by_name: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    acknowledged_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    user_department: Optional[str] = None
    user_team: Optional[str] = None
    submitter_name: Optional[str] = None

    class Config:
        from_attributes = True


# Audit Log Schema
class AssetLogSchema(BaseModel):
    id: str
    asset_id: str
    action: str
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    from_user_id: Optional[str] = None
    from_user_name: Optional[str] = None
    to_user_id: Optional[str] = None
    to_user_name: Optional[str] = None
    request_id: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Stats & KPIs Schema
class AssetStatsSchema(BaseModel):
    total_assets: int
    unassigned_assets: int
    assigned_assets: int
    in_service_assets: int
    maintenance_assets: int
    damaged_assets: int
    overdue_assets: int
    warranty_expiring_assets: int
    pending_requests: int
    pending_exchanges: int
    pending_returns: int
