import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Panel,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  BackgroundVariant,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useQueryClient } from "@tanstack/react-query";
import { Scissors } from "lucide-react";

import CustomEmployeeNode from "./CustomEmployeeNode";
import { SearchToolbar } from "./SearchToolbar";
import { FilterSidebar } from "./FilterSidebar";
import { EmployeeDetailsDrawer } from "./EmployeeDetailsDrawer";
import { ReassignModal } from "./ReassignModal";
import { OrgContextMenu } from "./OrgContextMenu";
import { DragDropRoleModal } from "./DragDropRoleModal";
import { Button } from "@/components/ui/button";
import { getLayoutedElements } from "@/lib/dagreLayout";
import { useOrgChartStore, type OrgUser } from "@/lib/orgChartStore";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const nodeTypes = { employeeNode: CustomEmployeeNode };

interface OrganizationChartProps {
  orgData: OrgUser[];
  onReassign: (employeeId: string, oldManagerId: string, newManagerId: string) => Promise<void>;
  onConvertIntern: (userId: string) => Promise<void>;
  onDeleteUser: (userId: string) => Promise<void>;
  onEditUser?: (user: OrgUser) => void;
  isReassigning: boolean;
}

function OrganizationChartInner({
  orgData,
  onReassign,
  onConvertIntern,
  onDeleteUser,
  onEditUser,
  isReassigning,
}: OrganizationChartProps) {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const { fitView, setCenter } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredDropTargetId, setHoveredDropTargetId] = useState<string | null>(null);
  const [isDropTargetValid, setIsDropTargetValid] = useState<boolean>(false);

  // Right-click context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    user: OrgUser;
  } | null>(null);

  // Cut & Join state
  const [cutUser, setCutUser] = useState<OrgUser | null>(null);

  // Drag & drop role adapt confirmation modal state
  const [dragDropModalData, setDragDropModalData] = useState<{
    draggedUser: OrgUser;
    targetUser: OrgUser;
    actionType: "promote_to_manager" | "demote_to_employee" | "reassign";
  } | null>(null);

  const [isActionLoading, setIsActionLoading] = useState(false);

  const {
    highlightedNodeId,
    setHighlightedNodeId,
    collapsedNodes,
    toggleCollapsed,
    filterRole,
    filterDepartment,
    filterTeam,
    filterStatus,
    selectedUserId,
    setSelectedUserId,
    isDrawerOpen,
    setIsDrawerOpen,
    reassignData,
    setReassignData,
  } = useOrgChartStore();

  // Flatten org data for lookups
  const flatUsers = useMemo(() => {
    const flat: OrgUser[] = [];
    const seen = new Set<string>();
    function walk(nodes: OrgUser[]) {
      for (const n of nodes) {
        if (!seen.has(n.id)) {
          seen.add(n.id);
          flat.push(n);
          if (n.children) walk(n.children);
        }
      }
    }
    walk(orgData);
    return flat;
  }, [orgData]);

  // Handlers
  const handleView = useCallback(
    (id: string) => {
      setSelectedUserId(id);
      setIsDrawerOpen(true);
    },
    [setSelectedUserId, setIsDrawerOpen]
  );

  const handleEdit = useCallback(
    (id: string) => {
      const user = flatUsers.find((u) => u.id === id);
      if (user && onEditUser) {
        onEditUser(user);
      } else {
        setSelectedUserId(id);
        setIsDrawerOpen(true);
      }
    },
    [flatUsers, onEditUser, setSelectedUserId, setIsDrawerOpen]
  );

  const handleReassignInit = useCallback(
    (employeeId: string) => {
      const employee = flatUsers.find((u) => u.id === employeeId);
      if (!employee) return;

      if (employee.roles.includes("admin")) {
        toast.error("Admin users operate at the top level and cannot report to a manager.");
        return;
      }

      const oldManager = flatUsers.find((u) => u.id === employee.reporting_manager_id);

      setReassignData({
        employeeId,
        employeeName: employee.full_name,
        oldManagerId: employee.reporting_manager_id || "",
        oldManagerName: oldManager?.full_name || "None",
        newManagerId: "",
        newManagerName: "",
      });
    },
    [flatUsers, setReassignData]
  );

  const handleConvert = useCallback(
    async (userId: string) => {
      if (confirm("Convert this intern to employee?")) {
        await onConvertIntern(userId);
      }
    },
    [onConvertIntern]
  );

  const handleDelete = useCallback(
    async (userId: string) => {
      if (confirm("Are you sure you want to delete this user?")) {
        await onDeleteUser(userId);
      }
    },
    [onDeleteUser]
  );

  const handleToggleExpand = useCallback(
    (id: string) => {
      toggleCollapsed(id);
    },
    [toggleCollapsed]
  );

  // Cut & Join handlers
  const handleCut = useCallback((user: OrgUser) => {
    setCutUser(user);
    setContextMenu(null);
    toast.info(`✂️ Cut "${user.full_name}". Right-click any manager/admin to Join under them.`);
  }, []);

  const handleCancelCut = useCallback(() => {
    setCutUser(null);
    toast.info("Cut action cancelled.");
  }, []);

  const handleJoin = useCallback(
    async (cutUserToJoin: OrgUser, targetUser: OrgUser) => {
      if (cutUserToJoin.id === targetUser.id) {
        toast.error("Cannot join user under themselves.");
        return;
      }

      function isDescendant(userId: string, ancestorId: string): boolean {
        const u = flatUsers.find((x) => x.id === userId);
        if (!u?.children) return false;
        for (const c of u.children) {
          if (c.id === ancestorId || isDescendant(c.id, ancestorId)) return true;
        }
        return false;
      }

      if (isDescendant(cutUserToJoin.id, targetUser.id)) {
        toast.error("Circular reporting hierarchy detected. Cannot join under a subordinate.");
        return;
      }

      const targetIsAdmin = targetUser.roles.includes("admin");
      const targetIsManager = targetUser.roles.includes("manager");

      if (!targetIsAdmin && !targetIsManager) {
        toast.error("Users can only be joined under an Admin or Manager.");
        return;
      }

      let newRole: string;
      if (targetIsAdmin) {
        newRole = "manager";
      } else {
        newRole = cutUserToJoin.roles.includes("intern") ? "intern" : "employee";
      }

      try {
        setIsActionLoading(true);
        await apiFetch(`/api/users/${cutUserToJoin.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            role: newRole,
            reporting_manager_id: targetUser.id,
          }),
        });
        toast.success(`Joined ${cutUserToJoin.full_name} under ${targetUser.full_name} as ${newRole.toUpperCase()}`);
        setCutUser(null);
        setContextMenu(null);
        qc.invalidateQueries({ queryKey: ["org-chart"] });
        qc.invalidateQueries({ queryKey: ["admin-users"] });
      } catch (err: any) {
        toast.error(err.message || "Failed to join employee");
      } finally {
        setIsActionLoading(false);
      }
    },
    [flatUsers, qc]
  );

  // Quick Role Change from context menu
  const handleChangeRole = useCallback(
    async (user: OrgUser, newRole: "admin" | "manager" | "employee" | "intern") => {
      setContextMenu(null);
      const currentRole = user.roles.includes("admin")
        ? "admin"
        : user.roles.includes("manager")
        ? "manager"
        : user.roles.includes("intern")
        ? "intern"
        : "employee";

      if (currentRole === newRole) {
        toast.info(`${user.full_name} is already ${newRole.toUpperCase()}`);
        return;
      }

      let newManagerId: string | null = user.reporting_manager_id || null;

      if (newRole === "admin") {
        newManagerId = null;
      } else if (newRole === "manager") {
        const currentMgr = flatUsers.find((u) => u.id === user.reporting_manager_id);
        if (!currentMgr || !currentMgr.roles.includes("admin")) {
          const defaultAdmin = flatUsers.find(
            (u) => u.is_active && u.roles.includes("admin") && u.id !== user.id
          );
          if (!defaultAdmin) {
            toast.error("No active Admin available to assign as reporting manager.");
            return;
          }
          newManagerId = defaultAdmin.id;
        }
      } else {
        const currentMgr = flatUsers.find((u) => u.id === user.reporting_manager_id);
        if (!currentMgr || !currentMgr.roles.includes("manager")) {
          const defaultManager = flatUsers.find(
            (u) => u.is_active && u.roles.includes("manager") && u.id !== user.id
          );
          if (!defaultManager) {
            toast.error("No active Manager available to assign as reporting manager.");
            return;
          }
          newManagerId = defaultManager.id;
        }
      }

      try {
        setIsActionLoading(true);
        await apiFetch(`/api/users/${user.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            role: newRole,
            reporting_manager_id: newManagerId,
          }),
        });
        toast.success(`Role changed to ${newRole.toUpperCase()} for ${user.full_name}`);
        qc.invalidateQueries({ queryKey: ["org-chart"] });
        qc.invalidateQueries({ queryKey: ["admin-users"] });
      } catch (err: any) {
        toast.error(err.message || "Failed to change role");
      } finally {
        setIsActionLoading(false);
      }
    },
    [flatUsers, qc]
  );

  // Drag & drop role adapt confirmation
  const handleDragDropConfirm = useCallback(async () => {
    if (!dragDropModalData) return;
    const { draggedUser, targetUser, actionType } = dragDropModalData;
    const targetRole = actionType === "promote_to_manager" ? "manager" : "employee";

    try {
      setIsActionLoading(true);
      await apiFetch(`/api/users/${draggedUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          role: targetRole,
          reporting_manager_id: targetUser.id,
        }),
      });
      toast.success(
        actionType === "promote_to_manager"
          ? `Promoted ${draggedUser.full_name} to Manager reporting to ${targetUser.full_name}`
          : `Changed ${draggedUser.full_name} to Employee reporting to ${targetUser.full_name}`
      );
      qc.invalidateQueries({ queryKey: ["org-chart"] });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    } finally {
      setIsActionLoading(false);
      setDragDropModalData(null);
    }
  }, [dragDropModalData, qc]);

  // Compute eligible managers for reassign based on selected employee
  const eligibleManagersForReassign = useMemo(() => {
    if (!reassignData) return [];
    const emp = flatUsers.find((u) => u.id === reassignData.employeeId);
    if (!emp) return [];

    const isMgr = emp.roles.includes("manager");
    const targetRole = isMgr ? "admin" : "manager";

    const descendantIds = new Set<string>();
    function getDescendants(node: OrgUser) {
      if (node.children) {
        for (const c of node.children) {
          descendantIds.add(c.id);
          getDescendants(c);
        }
      }
    }
    const empNode = flatUsers.find((u) => u.id === emp.id);
    if (empNode) getDescendants(empNode);

    return flatUsers
      .filter(
        (u) =>
          u.is_active &&
          u.id !== emp.id &&
          !descendantIds.has(u.id) &&
          u.roles.includes(targetRole)
      )
      .map((u) => ({
        id: u.id,
        fullName: `${u.full_name} (${u.roles[0].toUpperCase()}${u.department ? ` · ${u.department}` : ""})`,
      }));
  }, [reassignData, flatUsers]);

  // Determine which nodes should be visible based on filters and collapse state
  const { visibleNodes, visibleEdges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];

    function shouldInclude(user: OrgUser): boolean {
      if (filterRole !== "all" && !user.roles.includes(filterRole)) return false;
      if (filterDepartment !== "all" && user.department !== filterDepartment) return false;
      if (filterTeam !== "all" && user.team !== filterTeam) return false;
      if (filterStatus === "active" && !user.is_active) return false;
      if (filterStatus === "inactive" && user.is_active) return false;
      return true;
    }

    const walkedNodes = new Set<string>();

    function walk(user: OrgUser, parentId?: string) {
      if (walkedNodes.has(user.id)) return;
      walkedNodes.add(user.id);

      if (!shouldInclude(user)) {
        if (user.children) {
          user.children.forEach((child) => walk(child, parentId));
        }
        return;
      }

      const primaryRole = user.roles.includes("admin")
        ? "admin"
        : user.roles.includes("manager")
          ? "manager"
          : user.roles.includes("employee")
            ? "employee"
            : "intern";

      const isCollapsed = collapsedNodes.has(user.id);
      const directChildCount = user.children?.filter(shouldInclude).length || 0;

      nodes.push({
        id: user.id,
        type: "employeeNode",
        position: { x: 0, y: 0 },
        data: {
          id: user.id,
          fullName: user.full_name,
          employeeCode: user.employee_code || "",
          email: user.email,
          role: primaryRole,
          roles: user.roles,
          roleTitle: user.role_title || "",
          department: user.department || "",
          team: user.team || "",
          managerName: user.manager_name || "",
          collaboratorName: user.collaborator_name || "",
          isActive: user.is_active,
          hasChildren: directChildCount > 0,
          childCount: directChildCount,
          isAdmin,
          onView: handleView,
          onEdit: handleEdit,
          onReassign: handleReassignInit,
          onConvert: handleConvert,
          onDelete: handleDelete,
          onToggleExpand: handleToggleExpand,
          isCollapsed,
          isHighlighted: highlightedNodeId === user.id,
          isValidDropTarget: hoveredDropTargetId === user.id && isDropTargetValid,
          isInvalidDropTarget: hoveredDropTargetId === user.id && !isDropTargetValid,
          isCut: cutUser?.id === user.id,
        },
        draggable: isAdmin && primaryRole !== "admin",
      });

      if (parentId) {
        edges.push({
          id: `e-${parentId}-${user.id}`,
          source: parentId,
          target: user.id,
          type: "smoothstep",
          animated: false,
          style: { stroke: "#cbd5e1", strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8", width: 12, height: 12 },
        });
      }

      if (!isCollapsed && user.children) {
        user.children.forEach((child) => walk(child, user.id));
      }
    }

    orgData.forEach((root) => walk(root));

    const nodeIds = new Set(nodes.map((n) => n.id));
    const validEdges = edges.filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target));

    return { visibleNodes: nodes, visibleEdges: validEdges };
  }, [
    orgData,
    collapsedNodes,
    filterRole,
    filterDepartment,
    filterTeam,
    filterStatus,
    highlightedNodeId,
    isAdmin,
    handleView,
    handleEdit,
    handleReassignInit,
    handleConvert,
    handleDelete,
    handleToggleExpand,
    hoveredDropTargetId,
    isDropTargetValid,
    cutUser,
  ]);

  // Apply dagre layout
  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    return getLayoutedElements(visibleNodes, visibleEdges);
  }, [visibleNodes, visibleEdges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

  // Sync layout when data or drop state changes
  useEffect(() => {
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [layoutedNodes, layoutedEdges, setNodes, setEdges]);

  // Fit view on initial load
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 300 });
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  // Drag Reassignment - track drop target during drag
  const handleNodeDrag = useCallback(
    (_event: any, draggedNode: Node) => {
      if (!isAdmin) return;
      const draggedUser = flatUsers.find((u) => u.id === draggedNode.id);
      if (!draggedUser || draggedUser.roles.includes("admin")) {
        setHoveredDropTargetId(null);
        return;
      }

      const target = nodes
        .filter((n) => n.id !== draggedNode.id)
        .map((n) => {
          const dx = n.position.x - draggedNode.position.x;
          const dy = n.position.y - draggedNode.position.y;
          return { id: n.id, dist: Math.sqrt(dx * dx + dy * dy) };
        })
        .filter((n) => n.dist < 220)
        .sort((a, b) => a.dist - b.dist)[0];

      if (!target) {
        setHoveredDropTargetId(null);
        return;
      }

      const targetUser = flatUsers.find((u) => u.id === target.id);
      if (!targetUser) {
        setHoveredDropTargetId(null);
        return;
      }

      setHoveredDropTargetId(target.id);

      const isCurrentManager = draggedUser.reporting_manager_id === targetUser.id;
      const isSelf = draggedUser.id === targetUser.id;

      function isDescendant(userId: string, ancestorId: string): boolean {
        const u = flatUsers.find((x) => x.id === userId);
        if (!u?.children) return false;
        for (const c of u.children) {
          if (c.id === ancestorId || isDescendant(c.id, ancestorId)) return true;
        }
        return false;
      }

      const isCircular = isDescendant(draggedUser.id, targetUser.id);
      const targetCanSupervise = targetUser.roles.includes("admin") || targetUser.roles.includes("manager");
      setIsDropTargetValid(targetCanSupervise && !isCurrentManager && !isSelf && !isCircular);
    },
    [isAdmin, flatUsers, nodes]
  );

  // Drag and Drop Reassignment - commit, promote, or snap back
  const handleNodeDragStop = useCallback(
    (_event: any, draggedNode: Node) => {
      setHoveredDropTargetId(null);
      if (!isAdmin) return;

      const draggedUser = flatUsers.find((u) => u.id === draggedNode.id);
      if (!draggedUser || draggedUser.roles.includes("admin")) {
        setNodes(layoutedNodes);
        return;
      }

      const target = nodes
        .filter((n) => n.id !== draggedNode.id)
        .map((n) => {
          const dx = n.position.x - draggedNode.position.x;
          const dy = n.position.y - draggedNode.position.y;
          return { id: n.id, dist: Math.sqrt(dx * dx + dy * dy) };
        })
        .filter((n) => n.dist < 220)
        .sort((a, b) => a.dist - b.dist)[0];

      if (!target) {
        setNodes(layoutedNodes);
        return;
      }

      const targetUser = flatUsers.find((u) => u.id === target.id);
      if (!targetUser) {
        setNodes(layoutedNodes);
        return;
      }

      if (draggedUser.reporting_manager_id === targetUser.id) {
        setNodes(layoutedNodes);
        return;
      }

      if (draggedUser.id === targetUser.id) {
        setNodes(layoutedNodes);
        return;
      }

      function isDescendant(userId: string, ancestorId: string): boolean {
        const u = flatUsers.find((x) => x.id === userId);
        if (!u?.children) return false;
        for (const c of u.children) {
          if (c.id === ancestorId || isDescendant(c.id, ancestorId)) return true;
        }
        return false;
      }

      if (isDescendant(draggedUser.id, targetUser.id)) {
        toast.error("Circular reporting hierarchy detected.");
        setNodes(layoutedNodes);
        return;
      }

      const draggedIsManager = draggedUser.roles.includes("manager");
      const targetIsAdmin = targetUser.roles.includes("admin");
      const targetIsManager = targetUser.roles.includes("manager");

      if (targetIsAdmin) {
        if (draggedIsManager) {
          // Manager onto Admin -> Direct Reassignment
          const oldManager = flatUsers.find((u) => u.id === draggedUser.reporting_manager_id);
          setReassignData({
            employeeId: draggedUser.id,
            employeeName: draggedUser.full_name,
            oldManagerId: draggedUser.reporting_manager_id || "",
            oldManagerName: oldManager?.full_name || "None",
            newManagerId: targetUser.id,
            newManagerName: targetUser.full_name,
          });
        } else {
          // Employee/Intern dropped onto Admin -> Smart Role Adapt Prompt: Promote to Manager
          setDragDropModalData({
            draggedUser,
            targetUser,
            actionType: "promote_to_manager",
          });
        }
      } else if (targetIsManager) {
        if (draggedIsManager) {
          // Manager dropped onto Manager -> Smart Role Adapt Prompt: Demote/Change to Employee
          setDragDropModalData({
            draggedUser,
            targetUser,
            actionType: "demote_to_employee",
          });
        } else {
          // Employee/Intern dropped onto Manager -> Direct Reassignment
          const oldManager = flatUsers.find((u) => u.id === draggedUser.reporting_manager_id);
          setReassignData({
            employeeId: draggedUser.id,
            employeeName: draggedUser.full_name,
            oldManagerId: draggedUser.reporting_manager_id || "",
            oldManagerName: oldManager?.full_name || "None",
            newManagerId: targetUser.id,
            newManagerName: targetUser.full_name,
          });
        }
      } else {
        toast.error("Users can only report directly to an Admin or Manager.");
      }

      setNodes(layoutedNodes);
    },
    [isAdmin, flatUsers, nodes, layoutedNodes, setNodes, setReassignData]
  );

  // Focus on a specific node from search
  const handleSelectUser = useCallback(
    (userId: string) => {
      const node = nodes.find((n) => n.id === userId);
      if (node) {
        expandToNode(userId);

        setTimeout(() => {
          setCenter(node.position.x + 140, node.position.y + 80, {
            zoom: 1.2,
            duration: 600,
          });
        }, 100);
      }
    },
    [nodes, setCenter]
  );

  function expandToNode(userId: string) {
    const user = flatUsers.find((u) => u.id === userId);
    if (!user) return;

    let current = user;
    const visited = new Set<string>();
    while (current?.reporting_manager_id) {
      if (visited.has(current.id)) break;
      visited.add(current.id);
      if (collapsedNodes.has(current.reporting_manager_id)) {
        toggleCollapsed(current.reporting_manager_id);
      }
      current = flatUsers.find((u) => u.id === current.reporting_manager_id)!;
    }
  }

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.2, duration: 300 });
  }, [fitView]);

  const handleToggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    } else {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    }
  }, []);

  useEffect(() => {
    function handleFsChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const selectedUser = flatUsers.find((u) => u.id === selectedUserId) || null;

  function miniMapNodeColor(node: Node) {
    const data = node.data as any;
    if (!data) return "#9ca3af";
    const roles = data.roles || [];
    if (roles.includes("admin")) return "#3b82f6";
    if (roles.includes("manager")) return "#22c55e";
    if (roles.includes("intern")) return "#f97316";
    return "#6b7280";
  }

  return (
    <div
      ref={containerRef}
      className="relative flex bg-slate-50 rounded-xl overflow-hidden border border-slate-200"
      style={{ height: isFullscreen ? "100vh" : "calc(100vh - 200px)", minHeight: 600 }}
    >
      {/* Floating Cut Notification Banner */}
      {cutUser && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-amber-500/95 text-white px-5 py-2.5 rounded-full shadow-xl border-2 border-white flex items-center gap-3 backdrop-blur animate-in fade-in slide-in-from-top-3">
          <Scissors className="h-4 w-4 shrink-0" />
          <span className="font-medium text-xs">
            <strong>{cutUser.full_name}</strong> is cut. Right-click any manager/admin to <strong>Join</strong> under them.
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleCancelCut}
            className="h-6 px-2.5 text-xs text-white bg-white/20 hover:bg-white/30 rounded-full font-semibold"
          >
            Cancel
          </Button>
        </div>
      )}

      {/* Filter Sidebar */}
      <FilterSidebar allUsers={orgData} />

      {/* Main Chart Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="px-4 py-3 bg-white border-b border-slate-200">
          <SearchToolbar
            allUsers={orgData}
            onSelectUser={handleSelectUser}
            onFitView={handleFitView}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
          />
        </div>

        {/* React Flow Canvas */}
        <div className="flex-1 relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDrag={handleNodeDrag}
            onNodeDragStop={handleNodeDragStop}
            onNodeContextMenu={(event, node) => {
              event.preventDefault();
              const u = flatUsers.find((x) => x.id === node.id);
              if (u) {
                setContextMenu({ x: event.clientX, y: event.clientY, user: u });
              }
            }}
            onPaneClick={() => {
              setContextMenu(null);
            }}
            onNodeClick={(_e, node) => {
              setContextMenu(null);
              setHighlightedNodeId(node.id);
              setSelectedUserId(node.id);
              setIsDrawerOpen(true);
            }}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.1}
            maxZoom={2}
            proOptions={{ hideAttribution: true }}
            nodesDraggable={isAdmin}
            style={{ background: "#f8fafc" }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#cbd5e1" />
            <Controls
              showInteractive={false}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 4,
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              }}
            />
            <MiniMap
              nodeColor={miniMapNodeColor}
              nodeStrokeWidth={3}
              zoomable
              pannable
              style={{
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
              }}
            />

            {/* Stats Panel */}
            <Panel position="bottom-left" className="!m-4">
              <div className="bg-white/95 backdrop-blur rounded-lg border border-slate-200 px-4 py-2 flex items-center gap-4 text-xs shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  <span className="text-slate-600 font-medium">
                    Admin ({flatUsers.filter((u) => u.roles.includes("admin")).length})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  <span className="text-slate-600 font-medium">
                    Manager ({flatUsers.filter((u) => u.roles.includes("manager")).length})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                  <span className="text-slate-600 font-medium">
                    Employee ({flatUsers.filter((u) => u.roles.includes("employee")).length})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                  <span className="text-slate-600 font-medium">
                    Intern ({flatUsers.filter((u) => u.roles.includes("intern")).length})
                  </span>
                </div>
                <div className="border-l border-slate-200 pl-4 font-semibold text-slate-800">
                  Total: {flatUsers.length}
                </div>
              </div>
            </Panel>
          </ReactFlow>
        </div>
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <OrgContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          user={contextMenu.user}
          cutUser={cutUser}
          onClose={() => setContextMenu(null)}
          onCut={handleCut}
          onJoin={handleJoin}
          onChangeRole={handleChangeRole}
          onEdit={(u) => {
            setContextMenu(null);
            handleEdit(u.id);
          }}
          onView={(u) => {
            setContextMenu(null);
            handleView(u.id);
          }}
          onReassign={(u) => {
            setContextMenu(null);
            handleReassignInit(u.id);
          }}
          onDelete={(u) => {
            setContextMenu(null);
            handleDelete(u.id);
          }}
          isAdmin={isAdmin}
        />
      )}

      {/* Drag & Drop Role Adapt Confirmation Modal */}
      <DragDropRoleModal
        isOpen={!!dragDropModalData}
        onClose={() => setDragDropModalData(null)}
        onConfirm={handleDragDropConfirm}
        isLoading={isActionLoading}
        draggedUser={dragDropModalData?.draggedUser || null}
        targetUser={dragDropModalData?.targetUser || null}
        actionType={dragDropModalData?.actionType || "reassign"}
      />

      {/* Employee Details Drawer */}
      <EmployeeDetailsDrawer
        user={selectedUser}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedUserId(null);
        }}
        allUsers={orgData}
        onEdit={(u) => {
          if (onEditUser) onEditUser(u);
        }}
      />

      {/* Reassign Confirmation Modal */}
      <ReassignModal
        isOpen={!!reassignData}
        onClose={() => setReassignData(null)}
        onConfirm={async (newManagerId) => {
          if (!reassignData) return;
          await onReassign(
            reassignData.employeeId,
            reassignData.oldManagerId,
            newManagerId || reassignData.newManagerId
          );
          setReassignData(null);
        }}
        isLoading={isReassigning}
        managers={eligibleManagersForReassign}
        data={reassignData}
      />
    </div>
  );
}

export function OrganizationChart(props: OrganizationChartProps) {
  return (
    <ReactFlowProvider>
      <OrganizationChartInner {...props} />
    </ReactFlowProvider>
  );
}
