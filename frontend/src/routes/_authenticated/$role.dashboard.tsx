import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  ClipboardCheck, Award, AlertTriangle, GraduationCap, TrendingUp,
  Calendar, Bell, ArrowRight, Target, CheckCircle2, Clock, BookOpen,
  Flame, Trophy, Star, Zap, Lock, Unlock,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/$role/dashboard")({
  component: DashboardWrapper,
});

function DashboardWrapper() {
  const { role } = Route.useParams();
  const portalName = role === "admin" ? "Admin Portal" 
                   : role === "manager" ? "Manager Portal" 
                   : role === "intern" ? "Intern Hub" 
                   : "Employee Portal";
  
  return <UniversalDashboard portalName={portalName} role={role} />;
}

type Tone = "primary" | "success" | "warning" | "info";

export function UniversalDashboard({ portalName, role: routeRole }: { portalName: string; role: string }) {
  const { user, roles, role, isAdmin, isManager } = useAuth();
  const effectiveRole = routeRole;
  const year = new Date().getFullYear();
  const today = new Date().toISOString().slice(0, 10);
  const in14 = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);

  const { data: stats } = useQuery({
    queryKey: ["dash-stats", user?.id, year],
    enabled: !!user,
    queryFn: () => apiFetch("/api/reports/dashboard-stats"),
  });

  const { data: assignmentFeed } = useQuery({
    queryKey: ["dash-assignments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const data = await apiFetch<any[]>("/api/assignments/mine");
      const open = data.filter((u) => u.status !== "approved");
      const overdue = open
        .filter((u) => u.deadline < today)
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 5);
      const upcoming = open
        .filter((u) => u.deadline >= today && u.deadline <= in14)
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 5);
      return { overdue, upcoming };
    },
  });
  const upcoming = assignmentFeed?.upcoming;
  const overdue = assignmentFeed?.overdue;

  const { data: recent } = useQuery({
    queryKey: ["dash-recent", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const data = await apiFetch<any[]>("/api/credits/mine");
      return data.slice(0, 5);
    },
  });

  const { data: notifs } = useQuery({
    queryKey: ["dash-notifs", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<any[]>("/api/notifications"),
  });

  const { data: leaderboard } = useQuery({
    queryKey: ["leaderboard"],
    enabled: !!user,
    queryFn: () => apiFetch<any[]>("/api/reports/leaderboard"),
  });

  const { data: badges } = useQuery({
    queryKey: ["my-badges", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<any[]>("/api/reports/badges"),
  });

  const [badgeFilter, setBadgeFilter] = useState<"all" | "unlocked" | "locked">("all");

  const credits = stats?.credits ?? 0;
  const target = stats?.target ?? 40;
  const progress = Math.min(100, Math.round((credits / Math.max(1, target)) * 100));
  const completionRate = stats?.total ? Math.round((stats.completed / stats.total) * 100) : 0;
  const unreadCount = (notifs ?? []).filter((n: any) => !n.read_at).length;

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();
  const name = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "there";

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {portalName} · {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
          <h1 className="text-page-title md:text-4xl">
            {greeting}, <span className="capitalize">{name}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {roles.map((r) => (
              <Badge key={r} variant="secondary" className="capitalize">{r}</Badge>
            ))}
            <span className="text-sm text-muted-foreground">· {year} learning cycle</span>
            {(stats?.streak ?? 0) > 0 && (
              <Badge variant="outline" className="gap-1 text-orange-500 border-orange-300">
                <Flame className="h-3 w-3" /> {stats.streak} day streak
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to="/$role/courses" params={{ role: effectiveRole }}><BookOpen className="h-4 w-4" /> Browse catalog</Link></Button>
          <Button asChild><Link to="/$role/assignments" params={{ role: effectiveRole }}><ClipboardCheck className="h-4 w-4" /> My assignments</Link></Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={ClipboardCheck} label="Total assignments" value={stats?.total ?? 0} sub={`${stats?.inProgress ?? 0} in progress`} tone="primary" />
        <Stat icon={CheckCircle2} label="Completed" value={stats?.completed ?? 0} sub={`${completionRate}% completion rate`} tone="success" />
        <Stat icon={Award} label={`Credits ${year}`} value={credits} sub={`Target: ${target}`} tone="info" />
        <Stat icon={AlertTriangle} label="Overdue" value={stats?.overdue ?? 0} sub={stats?.overdue ? "Action required" : "All on track"} tone={stats?.overdue ? "warning" : "success"} />
      </div>

      {/* Needs attention: overdue items + alerts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-l-4 border-l-destructive/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> Overdue assignments</CardTitle>
              <CardDescription>{stats?.overdue ?? 0} past deadline — act on these first</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/$role/assignments" params={{ role: effectiveRole }}>View all <ArrowRight className="h-4 w-4" /></Link></Button>
          </CardHeader>
          <CardContent>
            {(overdue?.length ?? 0) === 0 ? (
              <EmptyRow icon={CheckCircle2} text="No overdue assignments — you're on track." />
            ) : (
              <ul className="divide-y">
                {overdue!.map((u: any) => {
                  const daysLate = Math.max(1, Math.ceil((Date.now() - new Date(u.deadline).getTime()) / 864e5));
                  return (
                    <li key={u.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{u.course?.name ?? "Course"}</p>
                        <p className="text-xs text-muted-foreground">Was due {new Date(u.deadline).toLocaleDateString()} · {u.course?.fixed_credits ?? 0} credits</p>
                      </div>
                      <Badge variant="destructive">
                        <Clock className="mr-1 h-3 w-3" />{daysLate}d late
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5 text-primary" /> Alerts</CardTitle>
              <CardDescription>{unreadCount} unread</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/$role/notifications" params={{ role: effectiveRole }}><ArrowRight className="h-4 w-4" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {(notifs?.length ?? 0) === 0 ? (
              <EmptyRow icon={Bell} text="No new alerts." />
            ) : (
              (notifs ?? []).slice(0, 5).map((n: any) => (
                <div key={n.id} className={`rounded-lg border p-3 ${n.read_at ? "opacity-60 bg-muted/10" : "bg-muted/30"}`}>
                  <p className="text-sm font-medium leading-tight">{n.title}</p>
                  {n.body && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>}
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">{n.kind?.replace(/_/g, " ")}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming deadlines + credit target */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> Upcoming deadlines</CardTitle>
              <CardDescription>Due in the next 14 days</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/$role/assignments" params={{ role: effectiveRole }}>View all <ArrowRight className="h-4 w-4" /></Link></Button>
          </CardHeader>
          <CardContent>
            {(upcoming?.length ?? 0) === 0 ? (
              <EmptyRow icon={CheckCircle2} text="No upcoming deadlines — you're all clear." />
            ) : (
              <ul className="divide-y">
                {upcoming!.map((u: any) => {
                  const days = Math.ceil((new Date(u.deadline).getTime() - Date.now()) / 864e5);
                  return (
                    <li key={u.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{u.course?.name ?? "Course"}</p>
                        <p className="text-xs text-muted-foreground">Due {new Date(u.deadline).toLocaleDateString()} · {u.course?.fixed_credits ?? 0} credits</p>
                      </div>
                      <Badge variant={days <= 3 ? "destructive" : days <= 7 ? "default" : "secondary"}>
                        <Clock className="mr-1 h-3 w-3" />{days === 0 ? "Today" : `${days}d`}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Credit progress */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><Target className="h-5 w-5 text-primary" /> Annual credit target</CardTitle>
              <CardDescription>{year} goal</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-end justify-between">
              <p className="text-2xl font-bold">{credits}<span className="text-muted-foreground text-base">/{target}</span></p>
              <p className="text-xs text-muted-foreground">{progress}% complete</p>
            </div>
            <Progress value={progress} className="h-2.5" />
            <div className="space-y-1 text-xs text-muted-foreground">
              <div className="flex justify-between"><span>Course credits</span><strong className="text-foreground">{stats?.courseCredits ?? credits} cr</strong></div>
              <div className="flex justify-between"><span>Skill credits</span><strong className="text-foreground">{stats?.skillCredits ?? 0} cr</strong></div>
              {stats?.targetSource && (
                <Badge variant="outline" className="text-[10px] capitalize font-medium mt-1">
                  {stats.targetSource} Target
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Badges & Achievements */}
      {(() => {
        const allBadgesList = badges ?? [];
        const unlockedBadges = allBadgesList.filter((b: any) => b.unlocked);
        const lockedBadges = allBadgesList.filter((b: any) => !b.unlocked);
        const displayedBadges =
          badgeFilter === "unlocked"
            ? unlockedBadges
            : badgeFilter === "locked"
            ? lockedBadges
            : allBadgesList;

        return (
          <Card className="border shadow-sm">
            <CardHeader className="pb-3 border-b bg-slate-50/50 dark:bg-slate-900/20">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    Badges & Achievements
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Milestones and recognitions unlocked through course completions and earned learning credits
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-xs font-semibold px-2 py-1 bg-amber-50/60 text-amber-800 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400">
                    <Trophy className="h-3.5 w-3.5 mr-1 text-amber-600 inline" />
                    {unlockedBadges.length} / {allBadgesList.length} Unlocked
                  </Badge>
                  <div className="flex rounded-lg border bg-muted/40 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setBadgeFilter("all")}
                      className={`rounded-md px-2.5 py-1 font-medium text-xs transition-colors ${
                        badgeFilter === "all"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      All ({allBadgesList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBadgeFilter("unlocked")}
                      className={`rounded-md px-2.5 py-1 font-medium text-xs transition-colors ${
                        badgeFilter === "unlocked"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Unlocked ({unlockedBadges.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBadgeFilter("locked")}
                      className={`rounded-md px-2.5 py-1 font-medium text-xs transition-colors ${
                        badgeFilter === "locked"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Locked ({lockedBadges.length})
                    </button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {displayedBadges.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No badges match the selected filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                  {displayedBadges.map((b: any) => {
                    const isUnlocked = !!b.unlocked;
                    const tierColor =
                      b.tier === "platinum"
                        ? "border-indigo-400/80 bg-gradient-to-b from-indigo-50/90 to-indigo-100/50 text-indigo-900 shadow-sm dark:border-indigo-500/50 dark:from-indigo-950/40 dark:to-indigo-900/20 dark:text-indigo-200"
                        : b.tier === "gold"
                        ? "border-amber-400/80 bg-gradient-to-b from-amber-50/90 to-amber-100/50 text-amber-900 shadow-sm dark:border-amber-500/50 dark:from-amber-950/40 dark:to-amber-900/20 dark:text-amber-200"
                        : b.tier === "silver"
                        ? "border-slate-300 bg-gradient-to-b from-slate-50/90 to-slate-100/50 text-slate-800 shadow-sm dark:border-slate-600 dark:from-slate-900/50 dark:to-slate-800/30 dark:text-slate-200"
                        : "border-orange-300/80 bg-gradient-to-b from-orange-50/90 to-orange-100/50 text-orange-950 shadow-sm dark:border-orange-600/50 dark:from-orange-950/40 dark:to-orange-900/20 dark:text-orange-200";

                    const lockedStyle =
                      "border-dashed border-slate-300 bg-slate-50/70 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400";

                    return (
                      <div
                        key={b.id || b.badge_id}
                        className={`group flex flex-col justify-between items-center rounded-xl border p-3.5 text-center transition-all duration-200 hover:shadow-md ${
                          isUnlocked ? tierColor : lockedStyle
                        }`}
                      >
                        <div className="flex flex-col items-center w-full">
                          {/* Icon with status badge */}
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl shadow-sm mb-2 relative ${
                              isUnlocked
                                ? "bg-white dark:bg-slate-800 ring-2 ring-emerald-500/30"
                                : "bg-slate-200/70 dark:bg-slate-800 grayscale"
                            }`}
                          >
                            <span>{b.icon || "🏅"}</span>
                            {isUnlocked ? (
                              <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                                <CheckCircle2 className="h-3 w-3" />
                              </span>
                            ) : (
                              <span className="absolute -top-1 -right-1 bg-slate-600 text-white rounded-full p-0.5 shadow-sm">
                                <Lock className="h-3 w-3" />
                              </span>
                            )}
                          </div>

                          {/* Name */}
                          <p className="text-xs font-bold line-clamp-1">
                            {b.name}
                          </p>

                          {/* Tier & Status pill */}
                          <div className="flex items-center gap-1 mt-1">
                            <Badge
                              variant="outline"
                              className={`text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0 ${
                                isUnlocked ? "bg-white/80 dark:bg-slate-800" : "text-muted-foreground"
                              }`}
                            >
                              {b.tier || "achievement"}
                            </Badge>
                            {isUnlocked ? (
                              <Badge className="bg-emerald-600 text-white text-[9px] px-1.5 py-0 font-bold hover:bg-emerald-600">
                                Unlocked
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 text-slate-600">
                                Locked
                              </Badge>
                            )}
                          </div>

                          {/* Description */}
                          <p className="mt-1.5 line-clamp-2 text-[10.5px] text-muted-foreground">
                            {b.description || `${b.criteria_value} ${b.criteria_type}`}
                          </p>
                        </div>

                        {/* Footer: Progress bar / Achieved info */}
                        <div className="w-full mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                          {isUnlocked ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-center text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold gap-1">
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                <span>{b.criteria_value} {b.criteria_type} achieved</span>
                              </div>
                              {b.awarded_at && (
                                <span className="text-[9px] text-muted-foreground block font-mono">
                                  {new Date(b.awarded_at).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-1.5 w-full">
                              <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400 font-medium">
                                <span>
                                  {b.current_value ?? 0} / {b.criteria_value} {b.criteria_type}
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                  {Math.round(b.progress_pct ?? 0)}%
                                </span>
                              </div>
                              <Progress
                                value={b.progress_pct ?? 0}
                                className="h-1.5 bg-slate-200 dark:bg-slate-700"
                              />
                              <span className="text-[9.5px] text-amber-700 dark:text-amber-400 font-semibold block text-center pt-0.5">
                                {b.needed_value} more {b.criteria_type === "completions" ? "course" : b.criteria_type === "skill" ? "skills" : "credits"} needed
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}

      {/* Recent activity + leaderboard */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /> Recent credit activity</CardTitle>
            <CardDescription>Your latest ledger entries</CardDescription>
          </CardHeader>
          <CardContent>
            {(recent?.length ?? 0) === 0 ? (
              <EmptyRow icon={Award} text="No credits earned yet. Submit evidence to start your ledger." />
            ) : (
              <ul className="divide-y">
                {recent!.map((r: any) => (
                  <li key={r.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium">{r.course?.name ?? r.note ?? "Ledger entry"}</p>
                      <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()} · {r.txn_type}</p>
                    </div>
                    <span className={`text-sm font-semibold ${r.credits >= 0 ? "text-green-600" : "text-destructive"}`}>
                      {r.credits >= 0 ? "+" : ""}{r.credits}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Trophy className="h-5 w-5 text-yellow-500" /> Leaderboard</CardTitle>
            <CardDescription>Top learners this year</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(leaderboard ?? []).length === 0 ? (
              <EmptyRow icon={Star} text="No data yet." />
            ) : (
              (leaderboard ?? []).slice(0, 5).map((l: any, idx: number) => (
                <div key={l.user_id} className="flex items-center gap-3 rounded-md border px-3 py-2">
                  <span className={`text-sm font-bold w-5 ${idx === 0 ? "text-yellow-500" : idx === 1 ? "text-gray-400" : idx === 2 ? "text-orange-400" : "text-muted-foreground"}`}>
                    {idx + 1}
                  </span>
                  <span className="flex-1 text-sm truncate">{l.full_name || l.email}</span>
                  <Badge variant="secondary"><Zap className="h-3 w-3 mr-1" />{l.credits}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
          <CardDescription>Jump to common workflows</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <QuickLink to="/$role/courses" params={{ role }} icon={GraduationCap} label="Browse course catalog" />
          <QuickLink to="/$role/skills" params={{ role }} icon={Award} label="View my skills & gaps" />
          <QuickLink to="/$role/knowledge" params={{ role }} icon={BookOpen} label="Knowledge hub" />
          <QuickLink to="/$role/reports" params={{ role }} icon={TrendingUp} label="My reports" />
          {(isManager || effectiveRole === "manager") && <QuickLink to="/manager/team" icon={ClipboardCheck} label="Manage my team" />}
          {(isAdmin || effectiveRole === "admin") && <QuickLink to="/admin/approvals" icon={CheckCircle2} label="Pending approvals" />}
          {(isAdmin || effectiveRole === "admin") && <QuickLink to="/admin/courses" icon={GraduationCap} label="Manage courses" />}
        </CardContent>
      </Card>

      {isAdmin && stats?.scope === "organization" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total users", value: stats.total_users ?? 0 },
            { label: "Published courses", value: stats.total_courses ?? 0 },
            { label: "Pending approvals", value: stats.pending_approvals ?? 0 },
            { label: "Completion rate", value: `${stats.completion_rate ?? 0}%` },
          ].map((s) => (
            <Card key={s.label}><CardContent className="p-5">
              <p className="text-secondary text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold">{s.value}</p>
            </CardContent></Card>
          ))}
        </div>
      )}

      <MfaCard />
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, tone }: { icon: any; label: string; value: number | string; sub?: string; tone: Tone }) {
  const tones: Record<Tone, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-green-500/15 text-green-600",
    warning: "bg-orange-500/15 text-orange-500",
    info: "bg-accent text-accent-foreground",
  };
  return (
    <Card className="overflow-hidden transition hover:shadow-md">
      <CardContent className="p-6">
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-page-title">{value}</p>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function QuickLink({ to, params, icon: Icon, label }: { to: string; params?: any; icon: any; label: string }) {
  return (
    <Link to={to} params={params} className="group flex items-center justify-between rounded-md border bg-card px-3 py-2.5 text-sm transition hover:border-primary hover:bg-accent">
      <span className="flex items-center gap-3"><Icon className="h-4 w-4 text-primary" /> {label}</span>
      <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}

function EmptyRow({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-muted-foreground">
      <Icon className="h-8 w-8 opacity-40" />
      <p>{text}</p>
    </div>
  );
}

function MfaCard() {
  const [open, setOpen] = useState(false);
  const [setup, setSetup] = useState<any>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);

  async function loadStatus() {
    try {
      const me = await apiFetch<any>("/api/auth/me");
      setEnabled(!!me.mfa_enabled);
    } catch { setEnabled(false); }
  }
  useState(() => { loadStatus(); });

  async function startSetup() {
    setBusy(true);
    try {
      const d = await apiFetch<any>("/api/auth/mfa/setup", { method: "POST" });
      setSetup(d); setOpen(true);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function confirmEnable() {
    setBusy(true);
    try {
      await apiFetch("/api/auth/mfa/enable", { method: "POST", body: JSON.stringify({ code }) });
      toast.success("Two-factor authentication enabled");
      setEnabled(true); setOpen(false); setSetup(null); setCode("");
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function disable() {
    const c = prompt("Enter your current authenticator code to disable 2FA:");
    if (!c) return;
    try {
      await apiFetch("/api/auth/mfa/disable", { method: "POST", body: JSON.stringify({ code: c }) });
      toast.success("2FA disabled"); setEnabled(false);
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" />Two-Factor Authentication</CardTitle>
          <CardDescription>Add an authenticator-app code on top of your password.</CardDescription>
        </div>
        {enabled === true ? (
          <Button variant="outline" size="sm" onClick={disable}>Disable</Button>
        ) : (
          <Button size="sm" onClick={startSetup} disabled={busy}>Enable 2FA</Button>
        )}
      </CardHeader>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Set up two-factor authentication</DialogTitle></DialogHeader>
          {setup && (
            <div className="space-y-4 text-center">
              <img src={setup.qr_code} alt="MFA QR" className="mx-auto h-44 w-44 rounded-md border" />
              <p className="text-xs text-muted-foreground break-all">Or enter manually: <code className="font-mono">{setup.secret}</code></p>
              <div className="text-left">
                <Label>Verification code</Label>
                <Input inputMode="numeric" maxLength={6} value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
              </div>
              <Button className="w-full" disabled={busy || code.length !== 6} onClick={confirmEnable}>
                {busy ? "Verifying…" : "Enable 2FA"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
