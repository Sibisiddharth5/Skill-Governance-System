import { useMemo } from "react";
import { X, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOrgChartStore, type OrgUser } from "@/lib/orgChartStore";

interface FilterSidebarProps {
  allUsers: OrgUser[];
}

export function FilterSidebar({ allUsers }: FilterSidebarProps) {
  const {
    isFilterSidebarOpen,
    setIsFilterSidebarOpen,
    filterRole,
    setFilterRole,
    filterDepartment,
    setFilterDepartment,
    filterTeam,
    setFilterTeam,
    filterStatus,
    setFilterStatus,
  } = useOrgChartStore();

  const flatUsers = useMemo(() => {
    const flat: OrgUser[] = [];
    function walk(nodes: OrgUser[]) {
      for (const n of nodes) {
        flat.push(n);
        if (n.children) walk(n.children);
      }
    }
    walk(allUsers);
    return flat;
  }, [allUsers]);

  const departments = useMemo(() => {
    const deps = new Set<string>();
    flatUsers.forEach((u) => {
      if (u.department) deps.add(u.department);
    });
    return Array.from(deps).sort();
  }, [flatUsers]);

  const teams = useMemo(() => {
    const t = new Set<string>();
    flatUsers.forEach((u) => {
      if (u.team) t.add(u.team);
    });
    return Array.from(t).sort();
  }, [flatUsers]);

  function resetFilters() {
    setFilterRole("all");
    setFilterDepartment("all");
    setFilterTeam("all");
    setFilterStatus("all");
  }

  const hasActiveFilters =
    filterRole !== "all" ||
    filterDepartment !== "all" ||
    filterTeam !== "all" ||
    filterStatus !== "all";

  if (!isFilterSidebarOpen) return null;

  return (
    <div
      className="bg-white border-r border-gray-200 overflow-y-auto shrink-0"
      style={{ width: 260 }}
    >
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-semibold text-sm">Filters</h3>
        <div className="flex items-center gap-1">
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters} title="Reset">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setIsFilterSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Role Filter */}
      <FilterSection title="Role">
        {["all", "admin", "manager", "employee", "intern"].map((role) => (
          <FilterOption
            key={role}
            label={role === "all" ? "All Roles" : role}
            isActive={filterRole === role}
            onClick={() => setFilterRole(role)}
            color={
              role === "admin"
                ? "#3b82f6"
                : role === "manager"
                ? "#22c55e"
                : role === "employee"
                ? "#6b7280"
                : role === "intern"
                ? "#f97316"
                : undefined
            }
            count={
              role === "all"
                ? flatUsers.length
                : flatUsers.filter((u) => u.roles.includes(role)).length
            }
          />
        ))}
      </FilterSection>

      {/* Department Filter */}
      <FilterSection title="Department">
        <FilterOption
          label="All Departments"
          isActive={filterDepartment === "all"}
          onClick={() => setFilterDepartment("all")}
          count={flatUsers.length}
        />
        {departments.map((dept) => (
          <FilterOption
            key={dept}
            label={dept}
            isActive={filterDepartment === dept}
            onClick={() => setFilterDepartment(dept)}
            count={flatUsers.filter((u) => u.department === dept).length}
          />
        ))}
      </FilterSection>

      {/* Team Filter */}
      <FilterSection title="Team">
        <FilterOption
          label="All Teams"
          isActive={filterTeam === "all"}
          onClick={() => setFilterTeam("all")}
          count={flatUsers.length}
        />
        {teams.map((team) => (
          <FilterOption
            key={team}
            label={team}
            isActive={filterTeam === team}
            onClick={() => setFilterTeam(team)}
            count={flatUsers.filter((u) => u.team === team).length}
          />
        ))}
      </FilterSection>

      {/* Status Filter */}
      <FilterSection title="Status">
        {["all", "active", "inactive"].map((s) => (
          <FilterOption
            key={s}
            label={s === "all" ? "All" : s}
            isActive={filterStatus === s}
            onClick={() => setFilterStatus(s)}
            color={
              s === "active" ? "#22c55e" : s === "inactive" ? "#ef4444" : undefined
            }
            count={
              s === "all"
                ? flatUsers.length
                : s === "active"
                ? flatUsers.filter((u) => u.is_active).length
                : flatUsers.filter((u) => !u.is_active).length
            }
          />
        ))}
      </FilterSection>
    </div>
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-4 border-b border-gray-100">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function FilterOption({
  label,
  isActive,
  onClick,
  color,
  count,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  color?: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition ${
        isActive
          ? "bg-blue-50 text-blue-700 font-medium"
          : "text-gray-600 hover:bg-gray-50"
      }`}
    >
      {color && (
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ background: color }}
        />
      )}
      <span className="flex-1 text-left capitalize truncate">{label}</span>
      <span className="text-xs text-gray-400 shrink-0">{count}</span>
    </button>
  );
}
