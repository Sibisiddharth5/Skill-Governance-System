from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Date, ForeignKey, Text, Enum, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class AssetCondition(str, enum.Enum):
    new = "new"
    excellent = "excellent"
    good = "good"
    fair = "fair"
    poor = "poor"
    damaged = "damaged"


class AssetStatus(str, enum.Enum):
    available = "available"      # Unassigned & ready for allocation
    assigned = "assigned"        # Currently assigned to employee/intern
    in_service = "in_service"    # In use / active in service
    maintenance = "maintenance"  # Under repair / servicing
    damaged = "damaged"          # Faulty / damaged
    lost = "lost"                # Missing / lost
    retired = "retired"          # Decommissioned / disposed


class AssetRequestType(str, enum.Enum):
    new_asset = "new_asset"
    laptop_exchange = "laptop_exchange"
    replacement = "replacement"
    return_asset = "return"
    repair_damage = "repair_damage"


class AssetRequestStatus(str, enum.Enum):
    pending = "pending"
    manager_approved = "manager_approved"
    approved = "approved"
    rejected = "rejected"
    allocated = "allocated"
    acknowledged = "acknowledged"
    completed = "completed"
    cancelled = "cancelled"


class AssetAssignmentStatus(str, enum.Enum):
    active = "active"
    returned = "returned"
    exchanged = "exchanged"


class AssetCategory(Base):
    __tablename__ = "asset_categories"

    id = Column(String(36), primary_key=True)
    name = Column(String(100), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    assets = relationship("Asset", back_populates="category", cascade="all, delete-orphan")


class Asset(Base):
    __tablename__ = "assets"

    id = Column(String(36), primary_key=True)
    asset_tag = Column(String(50), nullable=False, unique=True, index=True) # e.g. AST-0001
    name = Column(String(255), nullable=False)                            # e.g. Lenovo ThinkPad - Ultra 5
    category_id = Column(String(36), ForeignKey("asset_categories.id", ondelete="RESTRICT"), nullable=False)
    brand = Column(String(100), nullable=True)                            # e.g. Lenovo, Dell, Apple
    model = Column(String(100), nullable=True)                            # e.g. ThinkPad T14
    serial_number = Column(String(100), nullable=False, unique=True, index=True)
    purchase_date = Column(Date, nullable=True)
    purchase_cost = Column(Numeric(10, 2), nullable=True)
    warranty_expiry = Column(Date, nullable=True)
    condition = Column(Enum(AssetCondition), nullable=False, default=AssetCondition.good)
    status = Column(Enum(AssetStatus), nullable=False, default=AssetStatus.available)
    assigned_to = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True, index=True)
    assigned_at = Column(DateTime, nullable=True)
    department = Column(String(100), nullable=True)
    team = Column(String(100), nullable=True)
    vendor = Column(String(150), nullable=True)
    invoice_number = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    category = relationship("AssetCategory", back_populates="assets")
    assignee = relationship("Profile", foreign_keys=[assigned_to])
    assignments = relationship("AssetAssignment", back_populates="asset", foreign_keys="AssetAssignment.asset_id", cascade="all, delete-orphan")
    requests = relationship("AssetRequest", back_populates="asset", foreign_keys="AssetRequest.asset_id")
    logs = relationship("AssetLog", back_populates="asset", cascade="all, delete-orphan")


class AssetAssignment(Base):
    __tablename__ = "asset_assignments"

    id = Column(String(36), primary_key=True)
    asset_id = Column(String(36), ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    assigned_at = Column(DateTime, nullable=False, server_default=func.now())
    returned_at = Column(DateTime, nullable=True)
    return_condition = Column(String(50), nullable=True)
    return_notes = Column(Text, nullable=True)
    status = Column(Enum(AssetAssignmentStatus), nullable=False, default=AssetAssignmentStatus.active)
    assignment_type = Column(String(50), nullable=False, default="initial") # initial, reassigned, exchange, return

    # Relationships
    asset = relationship("Asset", back_populates="assignments", foreign_keys=[asset_id])
    user = relationship("Profile", foreign_keys=[user_id])
    assigner = relationship("Profile", foreign_keys=[assigned_by])


class AssetRequest(Base):
    __tablename__ = "asset_requests"

    id = Column(String(36), primary_key=True)
    request_number = Column(String(50), nullable=False, unique=True, index=True) # e.g. REQ-1001, EXC-1001
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    submitted_by = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    request_type = Column(Enum(AssetRequestType), nullable=False, default=AssetRequestType.new_asset)
    category_id = Column(String(36), ForeignKey("asset_categories.id", ondelete="SET NULL"), nullable=True)
    asset_id = Column(String(36), ForeignKey("assets.id", ondelete="SET NULL"), nullable=True) # Old asset for exchange/return/repair
    replacement_asset_id = Column(String(36), ForeignKey("assets.id", ondelete="SET NULL"), nullable=True) # Replacement laptop
    reason = Column(Text, nullable=False)
    priority = Column(String(20), nullable=False, default="medium") # low, medium, high, urgent
    status = Column(Enum(AssetRequestStatus), nullable=False, default=AssetRequestStatus.pending)
    admin_notes = Column(Text, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    manager_recommendation = Column(Text, nullable=True)
    reviewed_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("Profile", foreign_keys=[user_id])
    submitter = relationship("Profile", foreign_keys=[submitted_by])
    reviewer = relationship("Profile", foreign_keys=[reviewed_by])
    category = relationship("AssetCategory")
    asset = relationship("Asset", foreign_keys=[asset_id])
    replacement_asset = relationship("Asset", foreign_keys=[replacement_asset_id])


class AssetLog(Base):
    __tablename__ = "asset_logs"

    id = Column(String(36), primary_key=True)
    asset_id = Column(String(36), ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(100), nullable=False) # CREATED, ASSIGNED, REASSIGNED, EXCHANGED, RETURNED, MAINTENANCE, STATUS_CHANGE, DELETED
    actor_id = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    from_user_id = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    to_user_id = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    request_id = Column(String(36), ForeignKey("asset_requests.id", ondelete="SET NULL"), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    # Relationships
    asset = relationship("Asset", back_populates="logs")
    actor = relationship("Profile", foreign_keys=[actor_id])
    from_user = relationship("Profile", foreign_keys=[from_user_id])
    to_user = relationship("Profile", foreign_keys=[to_user_id])
