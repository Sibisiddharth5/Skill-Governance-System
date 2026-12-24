import { useState, useRef, useEffect, useMemo } from "react";
import { Search, X, Filter, Maximize2, Minimize2, ChevronsDown, ChevronsUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useOrgChartStore, type OrgUser } from "@/lib/orgChartStore";

interface SearchToolbarProps {
  allUsers: OrgUser[];
  onSelectUser: (userId: string) => void;
  onFitView: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function SearchToolbar({
  allUsers,
  onSelectUser,
  onFitView,
  isFullscreen,
  onToggleFullscreen,
}: SearchToolbarProps) {
  const {
    searchQuery,
    setSearchQuery,
    setHighlightedNodeId,
    isFilterSidebarOpen,
    setIsFilterSidebarOpen,
    expandAll,
    collapseAll,
  } = useOrgChartStore();
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  const parentIds = useMemo(() => {
    return flatUsers.filter((u) => u.children && u.children.length > 0).map((u) => u.id);
  }, [flatUsers]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return flatUsers
      .filter(
        (u) =>
          u.full_name?.toLowerCase().includes(q) ||
          u.employee_code?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.role_title?.toLowerCase().includes(q) ||
          u.department?.toLowerCase().includes(q) ||
          u.team?.toLowerCase().includes(q) ||
          u.roles?.some((r) => r.toLowerCase().includes(q))
      )
      .slice(0, 10);
  }, [searchQuery, flatUsers]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(userId: string) {
    setHighlightedNodeId(userId);
    onSelectUser(userId);
    setShowResults(false);
    setSearchQuery("");
  }

  function handleClear() {
    setSearchQuery("");
    setHighlightedNodeId(null);
    setShowResults(false);
  }

  const roleColorDot: Record<string, string> = {
    admin: "#3b82f6",
    manager: "#22c55e",
    employee: "#6b7280",
    intern: "#f97316",
  };

  return (
    <div className="flex items-center gap-2.5 w-full">
      {/* Filter Toggle */}
      <Button
        variant={isFilterSidebarOpen ? "default" : "outline"}
        size="sm"
        onClick={() => setIsFilterSidebarOpen(!isFilterSidebarOpen)}
        className="shrink-0"
      >
        <Filter className="h-4 w-4 mr-1" />
        Filters
      </Button>

      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
        <Input
          ref={inputRef}
          placeholder="Search by name, designation, department, team, role…"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => searchQuery && setShowResults(true)}
          className="pl-9 pr-8 h-9 bg-white"
        />
        {searchQuery && (
          <button
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Dropdown Results */}
        {showResults && searchResults.length > 0 && (
          <div
            ref={dropdownRef}
            className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-80 overflow-y-auto"
          >
            {searchResults.map((user) => (
              <button
                key={user.id}
                onClick={() => handleSelect(user.id)}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 text-left transition border-b border-gray-50 last:border-0"
              >
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-gray-600">
                    {user.full_name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{user.full_name}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {user.role_title ? `${user.role_title} · ` : ""}{user.department || "—"} · {user.team || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {user.roles.map((r) => (
                    <span
                      key={r}
                      className="w-2 h-2 rounded-full"
                      style={{ background: roleColorDot[r] || "#9ca3af" }}
                      title={r}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>
        )}
        {showResults && searchQuery && searchResults.length === 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-200 z-50 p-4 text-center text-sm text-gray-500">
            No results found for "{searchQuery}"
          </div>
        )}
      </div>

      {/* Expand / Collapse All */}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="outline"
          size="sm"
          onClick={() => expandAll()}
          title="Expand All Nodes"
          className="h-9"
        >
          <ChevronsDown className="h-3.5 w-3.5 mr-1" /> Expand
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => collapseAll(parentIds)}
          title="Collapse All Nodes"
          className="h-9"
        >
          <ChevronsUp className="h-3.5 w-3.5 mr-1" /> Collapse
        </Button>
      </div>

      {/* Fit View */}
      <Button variant="outline" size="sm" onClick={onFitView} className="shrink-0 h-9">
        Fit View
      </Button>

      {/* Fullscreen */}
      <Button variant="outline" size="sm" onClick={onToggleFullscreen} className="shrink-0 h-9">
        {isFullscreen ? (
          <Minimize2 className="h-4 w-4" />
        ) : (
          <Maximize2 className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
