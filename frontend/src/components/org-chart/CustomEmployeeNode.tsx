import { memo, useState, useCallback } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useOrgChartStore } from "@/lib/orgChartStore";
import {
  Eye, Pencil, ArrowRightLeft, RefreshCw, Trash2,
  ChevronDown, ChevronRight, User
} from "lucide-react";

export interface EmployeeNodeData {
  id: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  roles: string[];
  roleTitle?: string;
  department: string;
  team: string;
  managerName: string;
  collaboratorName?: string;
  isActive: boolean;
  hasChildren: boolean;
  childCount: number;
  isAdmin: boolean;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onReassign: (id: string) => void;
  onConvert: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleExpand: (id: string) => void;
  isCollapsed: boolean;
  isHighlighted: boolean;
  isValidDropTarget: boolean;
  isInvalidDropTarget: boolean;
  isCut?: boolean;
  [key: string]: unknown;
}

const roleColors: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  admin: {
    bg: "linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)",
    border: "#3b82f6",
    text: "#ffffff",
    badge: "#1e40af",
  },
  manager: {
    bg: "linear-gradient(135deg, #15803d 0%, #22c55e 100%)",
    border: "#22c55e",
    text: "#ffffff",
    badge: "#15803d",
  },
  employee: {
    bg: "linear-gradient(135deg, #374151 0%, #6b7280 100%)",
    border: "#6b7280",
    text: "#ffffff",
    badge: "#374151",
  },
  intern: {
    bg: "linear-gradient(135deg, #c2410c 0%, #f97316 100%)",
    border: "#f97316",
    text: "#ffffff",
    badge: "#c2410c",
  },
};

function getStatusBadge(isActive: boolean, roles: string[]) {
  if (!isActive) return { label: "Inactive", color: "#ef4444", textColor: "#fff" };
  if (roles.includes("intern")) return { label: "Intern", color: "#f97316", textColor: "#fff" };
  return { label: "Active", color: "#22c55e", textColor: "#fff" };
}

function getPrimaryRole(roles: string[]): string {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("manager")) return "manager";
  if (roles.includes("employee")) return "employee";
  if (roles.includes("intern")) return "intern";
  return "employee";
}

function CustomEmployeeNode({ data }: NodeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const nodeData = data as unknown as EmployeeNodeData;

  const primaryRole = getPrimaryRole(nodeData.roles);
  const colors = roleColors[primaryRole] || roleColors.employee;
  const status = getStatusBadge(nodeData.isActive, nodeData.roles);

  const handleView = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    nodeData.onView(nodeData.id);
  }, [nodeData]);

  const handleEdit = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    nodeData.onEdit(nodeData.id);
  }, [nodeData]);

  const handleReassign = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    nodeData.onReassign(nodeData.id);
  }, [nodeData]);

  const handleConvert = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    nodeData.onConvert(nodeData.id);
  }, [nodeData]);

  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    nodeData.onDelete(nodeData.id);
  }, [nodeData]);

  const handleToggleExpand = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    nodeData.onToggleExpand(nodeData.id);
  }, [nodeData]);

  return (
    <div
      className="org-node-wrapper"
      onClick={handleView}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        width: 280,
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: nodeData.isCut
          ? "0 0 0 3px #f59e0b, 0 8px 32px rgba(245, 158, 11, 0.4)"
          : nodeData.isHighlighted
            ? `0 0 0 3px ${colors.border}, 0 8px 32px rgba(59, 130, 246, 0.3)`
            : nodeData.isValidDropTarget
              ? "0 0 0 3px #22c55e, 0 8px 32px rgba(34, 197, 94, 0.4)"
              : nodeData.isInvalidDropTarget
                ? "0 0 0 3px #ef4444, 0 8px 32px rgba(239, 68, 68, 0.4)"
                : "0 2px 12px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06)",
        background: "#ffffff",
        border: nodeData.isCut
          ? "2px dashed #f59e0b"
          : `1px solid ${
              nodeData.isValidDropTarget
                ? "#22c55e"
                : nodeData.isInvalidDropTarget
                  ? "#ef4444"
                  : nodeData.isHighlighted
                    ? colors.border
                    : "#e5e7eb"
            }`,
        transition: "all 0.2s ease",
        transform: isHovered ? "translateY(-2px)" : "none",
        cursor: "pointer",
        position: "relative",
      }}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: colors.border,
          border: "2px solid #fff",
          width: 10,
          height: 10,
          top: -5,
        }}
      />

      {/* Header */}
      <div
        style={{
          background: colors.bg,
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            border: "2px solid rgba(255,255,255,0.3)",
          }}
        >
          <User style={{ width: 20, height: 20, color: "#fff" }} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p
            style={{
              color: colors.text,
              fontWeight: 600,
              fontSize: 14,
              lineHeight: "18px",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {nodeData.fullName}
          </p>
          <p
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 11,
              fontWeight: 500,
              marginTop: 2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {nodeData.roleTitle || nodeData.employeeCode || "—"}
          </p>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "10px 16px", fontSize: 12 }}>
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#6b7280" }}>Role</span>
            <span style={{ fontWeight: 600, color: "#111827", textTransform: "capitalize" }}>
              {primaryRole}
            </span>
          </div>

          {nodeData.roleTitle && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ color: "#6b7280" }}>Designation</span>
              <span style={{ fontWeight: 600, color: "#1e293b", textAlign: "right", maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {nodeData.roleTitle}
              </span>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#6b7280" }}>Department</span>
            <span style={{ fontWeight: 500, color: "#374151" }}>
              {nodeData.department || "—"}
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#6b7280" }}>Team</span>
            <span style={{ fontWeight: 500, color: "#374151" }}>
              {nodeData.team || "—"}
            </span>
          </div>

          {nodeData.managerName && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ color: "#6b7280" }}>Reports to</span>
              <span style={{ fontWeight: 500, color: "#374151", textAlign: "right", maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {nodeData.managerName}
              </span>
            </div>
          )}

          {nodeData.collaboratorName && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ color: "#ea580c" }}>Collaborator</span>
              <span style={{ fontWeight: 500, color: "#c2410c", textAlign: "right", maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {nodeData.collaboratorName}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          padding: "8px 16px",
          borderTop: "1px solid #f3f4f6",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: 11,
            fontWeight: 600,
            padding: "2px 8px",
            borderRadius: 12,
            background: status.color + "18",
            color: status.color,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: status.color,
            }}
          />
          {status.label}
        </span>

        {/* Expand / Collapse Button */}
        {nodeData.hasChildren && (
          <button
            onClick={handleToggleExpand}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11,
              color: "#6b7280",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "2px 6px",
              borderRadius: 6,
            }}
            className="hover:bg-gray-100"
          >
            {nodeData.isCollapsed ? (
              <>
                <ChevronRight style={{ width: 14, height: 14 }} />
                <span>{nodeData.childCount}</span>
              </>
            ) : (
              <ChevronDown style={{ width: 14, height: 14 }} />
            )}
          </button>
        )}
      </div>

      {/* Action Buttons - shown on hover */}
      {isHovered && nodeData.isAdmin && (
        <div
          style={{
            position: "absolute",
            top: -36,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: 4,
            background: "#fff",
            padding: "4px 8px",
            borderRadius: 8,
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            zIndex: 10,
          }}
        >
          <button
            onClick={handleView}
            title="View Details"
            style={actionBtnStyle}
            className="hover:bg-blue-50"
          >
            <Eye style={{ width: 14, height: 14, color: "#3b82f6" }} />
          </button>
          <button
            onClick={handleEdit}
            title="Edit Employee & Role"
            style={actionBtnStyle}
            className="hover:bg-green-50"
          >
            <Pencil style={{ width: 14, height: 14, color: "#22c55e" }} />
          </button>
          {primaryRole !== "admin" && (
            <button
              onClick={handleReassign}
              title="Reassign Reporting Manager"
              style={actionBtnStyle}
              className="hover:bg-orange-50"
            >
              <ArrowRightLeft style={{ width: 14, height: 14, color: "#f97316" }} />
            </button>
          )}
          {nodeData.roles.includes("intern") && (
            <button
              onClick={handleConvert}
              title="Convert to Employee"
              style={actionBtnStyle}
              className="hover:bg-purple-50"
            >
              <RefreshCw style={{ width: 14, height: 14, color: "#8b5cf6" }} />
            </button>
          )}
          <button
            onClick={handleDelete}
            title="Delete User"
            style={actionBtnStyle}
            className="hover:bg-red-50"
          >
            <Trash2 style={{ width: 14, height: 14, color: "#ef4444" }} />
          </button>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          background: colors.border,
          border: "2px solid #fff",
          width: 10,
          height: 10,
          bottom: -5,
        }}
      />
    </div>
  );
}

const actionBtnStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 28,
  height: 28,
  borderRadius: 6,
  border: "none",
  cursor: "pointer",
  transition: "all 0.15s ease",
};

export default memo(CustomEmployeeNode);
