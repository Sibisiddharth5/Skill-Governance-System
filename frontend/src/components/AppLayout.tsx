import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  Users,
  BookOpen,
  Stamp,
  LogOut,
  ShieldCheck,
  Award,
  BarChart3,
  Target,
  ScrollText,
  UsersRound,
  Bell,
  Lightbulb,
  Sparkles,
  ChevronRight,
  Map,
  Library,
  Medal,
  Mail,
  Laptop,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  User as UserIcon,
  Search,
  Moon,
  Sun,
} from "lucide-react";
import { useState, useEffect, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type AppRole = "admin" | "manager" | "employee" | "intern";

type NavItem =
  | { kind: "role"; path: string; label: string; icon: any }
  | { kind: "fixed"; path: string; label: string; icon: any };

type NavGroup = { label: string; items: NavItem[] };

const SIDEBAR: Record<AppRole, NavGroup[]> = {
  admin: [
    {
      label: "Workspace",
      items: [
        { kind: "role", path: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { kind: "role", path: "reports", label: "Reports", icon: BarChart3 },
        { kind: "role", path: "knowledge", label: "Knowledge Hub", icon: Lightbulb },
      ],
    },
    {
      label: "Academics",
      items: [
        { kind: "fixed", path: "/admin/courses", label: "Manage Courses", icon: BookOpen },
        { kind: "fixed", path: "/admin/pathways", label: "Learning Pathways", icon: Map },
        { kind: "fixed", path: "/admin/skills", label: "Skill Catalog", icon: Library },
        { kind: "fixed", path: "/admin/badges", label: "Badges & Rewards", icon: Medal },
      ],
    },
    {
      label: "People & Assets",
      items: [
        { kind: "fixed", path: "/admin/assets", label: "Asset Management", icon: Laptop },
        { kind: "fixed", path: "/admin/users", label: "Users & Org", icon: Users },
        { kind: "fixed", path: "/admin/approvals", label: "Approvals", icon: Stamp },
        { kind: "fixed", path: "/admin/targets", label: "Credit Targets", icon: Target },
      ],
    },
    {
      label: "System",
      items: [
        { kind: "fixed", path: "/admin/audit", label: "Audit Log", icon: ScrollText },
        { kind: "fixed", path: "/admin/security", label: "Security", icon: ShieldCheck },
        { kind: "fixed", path: "/admin/email", label: "Email System", icon: Mail },
      ],
    },
  ],
  manager: [
    {
      label: "Workspace",
      items: [
        { kind: "role", path: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { kind: "role", path: "assignments", label: "My Assignments", icon: ClipboardCheck },
        { kind: "role", path: "pathways", label: "My Pathways", icon: Map },
        { kind: "role", path: "notifications", label: "Notifications", icon: Bell },
      ],
    },
    {
      label: "Academics",
      items: [
        { kind: "fixed", path: "/admin/courses", label: "Course Catalog", icon: BookOpen },
        { kind: "fixed", path: "/admin/pathways", label: "Learning Pathways", icon: Map },
        { kind: "fixed", path: "/admin/skills", label: "Skill Catalog", icon: Library },
      ],
    },
    {
      label: "Management",
      items: [
        { kind: "fixed", path: "/manager/team", label: "My Team", icon: UsersRound },
        { kind: "role", path: "assets", label: "Asset Management", icon: Laptop },
        { kind: "fixed", path: "/admin/approvals", label: "Approvals", icon: Stamp },
        { kind: "fixed", path: "/admin/targets", label: "Credit Targets", icon: Target },
        { kind: "role", path: "skills", label: "Competency Matrix", icon: Award },
        { kind: "role", path: "reports", label: "Team Reports", icon: BarChart3 },
        { kind: "role", path: "knowledge", label: "Knowledge", icon: Lightbulb },
      ],
    },
  ],
  employee: [
    {
      label: "Workspace",
      items: [
        { kind: "role", path: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { kind: "role", path: "assignments", label: "My Assignments", icon: ClipboardCheck },
        { kind: "role", path: "assets", label: "Asset Management", icon: Laptop },
        { kind: "role", path: "courses", label: "Course Catalog", icon: GraduationCap },
        { kind: "role", path: "skills", label: "My Skills", icon: Award },
      ],
    },
    {
      label: "Engage",
      items: [
        { kind: "role", path: "knowledge", label: "Knowledge", icon: Lightbulb },
        { kind: "role", path: "pathways", label: "My Pathways", icon: Map },
        { kind: "role", path: "notifications", label: "Notifications", icon: Bell },
        { kind: "role", path: "reports", label: "My Reports", icon: BarChart3 },
      ],
    },
  ],
  intern: [
    {
      label: "Onboarding",
      items: [
        { kind: "role", path: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { kind: "fixed", path: "/intern", label: "Intern Hub", icon: Sparkles },
        { kind: "role", path: "assets", label: "Asset Management", icon: Laptop },
        { kind: "role", path: "assignments", label: "My Assignments", icon: ClipboardCheck },
      ],
    },
    {
      label: "Engage",
      items: [
        { kind: "role", path: "courses", label: "Browse Catalog", icon: GraduationCap },
        { kind: "role", path: "knowledge", label: "Knowledge", icon: Lightbulb },
        { kind: "role", path: "pathways", label: "My Pathways", icon: Map },
        { kind: "role", path: "notifications", label: "Notifications", icon: Bell },
      ],
    },
  ],
};

const ROUTE_ACCESS: [string, AppRole[]][] = [
  ["/admin/approvals", ["admin", "manager"]],
  ["/admin/", ["admin"]],
  ["/manager/", ["manager", "admin"]],
  ["/intern", ["intern"]],
];

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, role, signOut } = useAuth();
  const nav = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    } else {
      document.documentElement.classList.remove("dark");
      setIsDark(false);
    }
  }, []);

  const toggleDarkMode = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  const groups: NavGroup[] = role ? (SIDEBAR[role] ?? []) : [];
  const initials = (user?.full_name || user?.email || "?").slice(0, 2).toUpperCase();

  const { data: notifs } = useQuery({
    queryKey: ["nav-notifications"],
    enabled: !!user,
    refetchInterval: 60000,
    queryFn: () => apiFetch<any[]>("/api/notifications"),
  });
  const unreadCount = (notifs ?? []).filter((n: any) => !n.read_at).length;

  function resolvedPath(item: NavItem): string {
    return item.kind === "fixed" ? item.path : `/${role}/${item.path}`;
  }
  function isActive(item: NavItem): boolean {
    const rp = resolvedPath(item);
    return pathname === rp || pathname.startsWith(rp + "/");
  }
  const blocked = checkAccess(pathname, role);

  function NavList({ onNavigate }: { onNavigate?: () => void }) {
    return (
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((g) => (
          <div key={g.label}>
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {g.label}
              </p>
            )}
            <div className="space-y-1">
              {g.items.map((item) => {
                const to = resolvedPath(item);
                const active = isActive(item);
                return (
                  <Link
                    key={to}
                    to={to as any}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                      collapsed && "justify-center px-0 py-2.5",
                      active
                        ? "bg-blue-50/90 text-blue-600 font-semibold dark:bg-blue-950/40 dark:text-blue-400"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-white",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-4.5 w-4.5 shrink-0 transition-colors",
                        active
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200",
                      )}
                    />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    );
  }

  const sidebarBody = (onNavigate?: () => void) => (
    <>
      {/* Brand logo at top of sidebar */}
      <div
        className={cn(
          "flex items-center border-b border-sidebar-border transition-all",
          collapsed ? "h-16 justify-center px-2" : "h-24 justify-center px-4 py-2",
        )}
      >
        <Link
          to={`/${role}/dashboard` as any}
          className="flex items-center justify-center transition hover:opacity-90"
        >
          <img
            src="/logo.png"
            alt="Kambaa"
            className={cn(
              "object-contain transition-all",
              collapsed ? "h-11 w-11" : "h-20 max-w-[210px] w-auto",
            )}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </Link>
      </div>

      <NavList onNavigate={onNavigate} />

      {/* Bottom of sidebar: Theme toggle matching screenshot */}
      <div className="border-t border-sidebar-border px-5 py-4 flex items-center justify-between">
        {!collapsed ? (
          <>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              Theme
            </span>
            <button
              onClick={toggleDarkMode}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </>
        ) : (
          <button
            onClick={toggleDarkMode}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex",
          collapsed ? "w-[68px]" : "w-60",
        )}
      >
        {sidebarBody()}
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-64 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <div className="flex h-full flex-col">{sidebarBody(() => setMobileOpen(false))}</div>
        </SheetContent>
      </Sheet>

      {/* Main Container */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header matching sample screenshot */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 md:px-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 md:block"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              ) : (
                <PanelLeftClose className="h-4.5 w-4.5" />
              )}
            </button>

            {/* Search Bar matching screenshot */}
            <div className="relative w-64 sm:w-80 md:w-96">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search plans, people..."
                className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-4 text-xs md:text-sm text-slate-800 placeholder-slate-400 shadow-2xs transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Theme toggle */}
            <button
              onClick={toggleDarkMode}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="rounded-full p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Notifications */}
            <Link
              to={role ? (`/${role}/notifications` as any) : "/"}
              className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white shadow-2xs">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            {/* Profile Avatar & Info linking to /profile */}
            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-full p-1 pl-1.5 pr-2.5 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Manage Profile"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-sm font-bold text-white shadow-xs">
                {initials.slice(0, 1)}
              </div>
              <div className="hidden flex-col text-left sm:flex">
                <span className="text-sm font-bold text-slate-900 leading-tight dark:text-white">
                  {user?.full_name || user?.email?.split("@")[0] || "User"}
                </span>
                <span className="text-[11px] font-medium text-slate-500 leading-tight dark:text-slate-400">
                  Profile
                </span>
              </div>
            </Link>

            {/* Sign out */}
            <button
              onClick={async () => {
                await signOut();
                nav({ to: "/login" });
              }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950">
          {blocked ? (
            <AccessDenied role={role} homeHref={`/${role}/dashboard`} />
          ) : (
            <div className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-8 md:py-8">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function checkAccess(pathname: string, role: AppRole | null): boolean {
  if (!role) return false;
  if (pathname === "/profile" || pathname.startsWith("/profile")) return false;
  for (const [prefix, allowed] of ROUTE_ACCESS) {
    if (pathname.startsWith(prefix)) return !allowed.includes(role);
  }
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length >= 2) {
    const routeRole = segments[0] as AppRole;
    const validRoles: AppRole[] = ["admin", "manager", "employee", "intern"];
    if (validRoles.includes(routeRole) && routeRole !== role) return true;
  }
  return false;
}

function AccessDenied({ role, homeHref }: { role: AppRole | null; homeHref: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-32 text-center">
      <ShieldCheck className="h-14 w-14 text-muted-foreground/30" />
      <h2 className="text-page-title">Access denied</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Your role (<span className="font-medium capitalize">{role}</span>) does not have permission
        to view this page.
      </p>
      <Button asChild className="mt-2">
        <Link to={homeHref as any}>Go to dashboard</Link>
      </Button>
    </div>
  );
}
