import { create } from "zustand";

export interface OrgUser {
  id: string;
  full_name: string;
  email: string;
  employee_code?: string;
  department?: string;
  team?: string;
  role_title?: string;
  roles: string[];
  reporting_manager_id?: string;
  manager_name?: string;
  collaborating_employee_id?: string;
  collaborator_name?: string;
  is_active: boolean;
  children: OrgUser[];
}

interface OrgChartState {
  // Search
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  highlightedNodeId: string | null;
  setHighlightedNodeId: (id: string | null) => void;

  // Filters
  filterRole: string;
  setFilterRole: (r: string) => void;
  filterDepartment: string;
  setFilterDepartment: (d: string) => void;
  filterTeam: string;
  setFilterTeam: (t: string) => void;
  filterStatus: string;
  setFilterStatus: (s: string) => void;

  // Sidebar / Drawer
  selectedUserId: string | null;
  setSelectedUserId: (id: string | null) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;

  // Expand / Collapse
  collapsedNodes: Set<string>;
  toggleCollapsed: (id: string) => void;
  expandAll: () => void;
  collapseAll: (ids: string[]) => void;

  // Reassign modal
  reassignData: {
    employeeId: string;
    employeeName: string;
    oldManagerId: string;
    oldManagerName: string;
    newManagerId: string;
    newManagerName: string;
  } | null;
  setReassignData: (data: OrgChartState["reassignData"]) => void;

  // Filter sidebar visibility
  isFilterSidebarOpen: boolean;
  setIsFilterSidebarOpen: (open: boolean) => void;
}

export const useOrgChartStore = create<OrgChartState>((set) => ({
  searchQuery: "",
  setSearchQuery: (q) => set({ searchQuery: q }),
  highlightedNodeId: null,
  setHighlightedNodeId: (id) => set({ highlightedNodeId: id }),

  filterRole: "all",
  setFilterRole: (r) => set({ filterRole: r }),
  filterDepartment: "all",
  setFilterDepartment: (d) => set({ filterDepartment: d }),
  filterTeam: "all",
  setFilterTeam: (t) => set({ filterTeam: t }),
  filterStatus: "all",
  setFilterStatus: (s) => set({ filterStatus: s }),

  selectedUserId: null,
  setSelectedUserId: (id) => set({ selectedUserId: id }),
  isDrawerOpen: false,
  setIsDrawerOpen: (open) => set({ isDrawerOpen: open }),

  collapsedNodes: new Set<string>(),
  toggleCollapsed: (id) =>
    set((state) => {
      const newSet = new Set(state.collapsedNodes);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return { collapsedNodes: newSet };
    }),
  expandAll: () => set({ collapsedNodes: new Set() }),
  collapseAll: (ids) => set({ collapsedNodes: new Set(ids) }),

  reassignData: null,
  setReassignData: (data) => set({ reassignData: data }),

  isFilterSidebarOpen: false,
  setIsFilterSidebarOpen: (open) => set({ isFilterSidebarOpen: open }),
}));
