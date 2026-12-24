import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Target,
  Users,
  User,
  Award,
  TrendingUp,
  Plus,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  Layers,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Building,
  Shield,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/targets")({
  component: TargetsPage,
});

interface TargetDialogState {
  open: boolean;
  isEdit?: boolean;
  scopeType: "team" | "individual";
  scopeValue: string;
  credits: number;
  year: number;
  period: string;
  targetId?: string;
}

function TargetsPage() {
  const { isAdmin, isManager, user } = useAuth();
  const managerTeam = user?.team || "";
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("annual");

  // Search and filter states
  const [individualSearch, setIndividualSearch] = useState("");
  const [individualTeamFilter, setIndividualTeamFilter] = useState("all");
  const [individualStatusFilter, setIndividualStatusFilter] = useState("all");
  const [expandedTeams, setExpandedTeams] = useState<Record<string, boolean>>({});

  // Target modal state
  const [dialogState, setDialogState] = useState<TargetDialogState>({
    open: false,
    scopeType: "team",
    scopeValue: "",
    credits: 50,
    year: currentYear,
    period: "annual",
  });

  // Query Credit Targets Overview
  const {
    data: overview,
    isLoading: isOverviewLoading,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ["credit-targets-overview", selectedYear, selectedPeriod],
    queryFn: () =>
      apiFetch(`/api/admin/targets/overview?year=${selectedYear}&period=${selectedPeriod}`),
    enabled: isAdmin || isManager,
  });

  // Query All Configured Targets list
  const { data: targets, isLoading: isTargetsLoading } = useQuery({
    queryKey: ["credit-targets", selectedYear, selectedPeriod],
    queryFn: () => apiFetch(`/api/admin/targets?year=${selectedYear}&period=${selectedPeriod}`),
    enabled: isAdmin || isManager,
  });

  // Available teams for current user
  const selectableTeams = useMemo(() => {
    if (isAdmin) return overview?.available_teams ?? [];
    return managerTeam ? [managerTeam] : [];
  }, [isAdmin, overview?.available_teams, managerTeam]);

  // Available users for current user
  const selectableUsers = useMemo(() => {
    const list = overview?.available_users ?? [];
    if (isAdmin) return list;
    return list.filter((u: any) => u.team && u.team.toLowerCase() === managerTeam.toLowerCase());
  }, [isAdmin, overview?.available_users, managerTeam]);

  // Filtered teams to display
  const teamsToDisplay = useMemo(() => {
    const list = overview?.teams ?? [];
    if (isAdmin) return list;
    return list.filter(
      (t: any) => t.team_name && t.team_name.toLowerCase() === managerTeam.toLowerCase(),
    );
  }, [isAdmin, overview?.teams, managerTeam]);

  // Upsert target mutation
  const upsertMutation = useMutation({
    mutationFn: async (payload: {
      scope_type: string;
      scope_value: string | null;
      year: number;
      period: string;
      target_credits: number;
    }) => {
      return apiFetch("/api/admin/targets", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      toast.success("Credit target saved successfully");
      qc.invalidateQueries({ queryKey: ["credit-targets"] });
      qc.invalidateQueries({ queryKey: ["credit-targets-overview"] });
      qc.invalidateQueries({ queryKey: ["my-stats"] });
      setDialogState((prev) => ({ ...prev, open: false }));
    },
    onError: (e: any) => {
      toast.error(e.message || "Failed to save credit target");
    },
  });

  // Delete target mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiFetch(`/api/admin/targets/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      toast.success("Target deleted successfully");
      qc.invalidateQueries({ queryKey: ["credit-targets"] });
      qc.invalidateQueries({ queryKey: ["credit-targets-overview"] });
      qc.invalidateQueries({ queryKey: ["my-stats"] });
    },
    onError: (e: any) => {
      toast.error(e.message || "Failed to delete target");
    },
  });

  // Delete target by scope mutation
  const deleteByScopeMutation = useMutation({
    mutationFn: async ({
      scope_type,
      scope_value,
    }: {
      scope_type: string;
      scope_value: string;
    }) => {
      await apiFetch(
        `/api/admin/targets/by-scope/${encodeURIComponent(scope_type)}/${encodeURIComponent(scope_value)}?year=${selectedYear}&period=${selectedPeriod}`,
        { method: "DELETE" },
      );
    },
    onSuccess: () => {
      toast.success("Target removed successfully");
      qc.invalidateQueries({ queryKey: ["credit-targets"] });
      qc.invalidateQueries({ queryKey: ["credit-targets-overview"] });
      qc.invalidateQueries({ queryKey: ["my-stats"] });
    },
    onError: (e: any) => {
      toast.error(e.message || "Failed to remove target");
    },
  });

  // Filtered Individuals
  const filteredIndividuals = useMemo(() => {
    if (!overview?.individuals) return [];
    return overview.individuals.filter((ind: any) => {
      // Role scope restriction for managers
      if (!isAdmin && isManager && managerTeam && ind.team !== managerTeam) {
        return false;
      }
      // Team filter
      if (individualTeamFilter !== "all" && ind.team !== individualTeamFilter) {
        return false;
      }
      // Status filter
      if (individualStatusFilter !== "all" && ind.status !== individualStatusFilter) {
        return false;
      }
      // Text search
      if (individualSearch.trim()) {
        const q = individualSearch.toLowerCase();
        const matchName = ind.full_name?.toLowerCase().includes(q);
        const matchEmail = ind.email?.toLowerCase().includes(q);
        const matchRole = ind.role?.toLowerCase().includes(q);
        const matchDept = ind.department?.toLowerCase().includes(q);
        const matchTeam = ind.team?.toLowerCase().includes(q);
        return matchName || matchEmail || matchRole || matchDept || matchTeam;
      }
      return true;
    });
  }, [
    overview?.individuals,
    individualSearch,
    individualTeamFilter,
    individualStatusFilter,
    isAdmin,
    isManager,
    managerTeam,
  ]);

  // Handlers to open dialog prefilled
  const openSetTeamTarget = (
    teamName: string,
    currentCredits = 50,
    targetId?: string,
    isCustom = false,
  ) => {
    setDialogState({
      open: true,
      isEdit: isCustom,
      targetId: targetId,
      scopeType: "team",
      scopeValue: teamName,
      credits: currentCredits || 50,
      year: selectedYear,
      period: selectedPeriod,
    });
  };

  const openSetIndividualTarget = (
    userId: string,
    currentCredits = 50,
    targetId?: string,
    isCustom = false,
  ) => {
    setDialogState({
      open: true,
      isEdit: isCustom,
      targetId: targetId,
      scopeType: "individual",
      scopeValue: userId,
      credits: currentCredits || 50,
      year: selectedYear,
      period: selectedPeriod,
    });
  };

  const toggleTeamExpand = (teamName: string) => {
    setExpandedTeams((prev) => ({
      ...prev,
      [teamName]: !prev[teamName],
    }));
  };

  if (!isAdmin && !isManager) {
    return (
      <p className="text-sm text-muted-foreground p-6">
        Access restricted to Administrators and Managers.
      </p>
    );
  }

  const customIndividualTargetsCount = filteredIndividuals.filter(
    (ind: any) => ind.has_custom_target,
  ).length;
  const configuredTeamTargetsCount = teamsToDisplay.filter((t: any) => t.has_custom_target).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title flex items-center gap-2">
            <Target className="h-7 w-7 text-primary" />
            Credit Target Management
          </h1>
          <p className="text-muted-foreground text-sm">
            Configure and track annual learning credit targets across teams and individual
            employees.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Year selector */}
          <Select
            value={String(selectedYear)}
            onValueChange={(val) => setSelectedYear(Number(val))}
          >
            <SelectTrigger className="w-28 bg-white dark:bg-slate-900 font-medium text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={String(currentYear - 1)}>{currentYear - 1}</SelectItem>
              <SelectItem value={String(currentYear)}>{currentYear} (Current)</SelectItem>
              <SelectItem value={String(currentYear + 1)}>{currentYear + 1}</SelectItem>
            </SelectContent>
          </Select>

          {/* Period / Quarter selector */}
          <Select value={selectedPeriod} onValueChange={(val) => setSelectedPeriod(val)}>
            <SelectTrigger className="w-36 bg-white dark:bg-slate-900 font-medium text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="annual">Annual (Full Year)</SelectItem>
              <SelectItem value="Q1">Q1 (Jan – Mar)</SelectItem>
              <SelectItem value="Q2">Q2 (Apr – Jun)</SelectItem>
              <SelectItem value="Q3">Q3 (Jul – Sep)</SelectItem>
              <SelectItem value="Q4">Q4 (Oct – Dec)</SelectItem>
            </SelectContent>
          </Select>

          {/* New target button */}
          <Button
            onClick={() =>
              setDialogState({
                open: true,
                scopeType: "team",
                scopeValue: selectableTeams[0] || "",
                credits: 50,
                year: selectedYear,
                period: selectedPeriod,
              })
            }
            className="gap-1.5 shadow-sm text-xs"
          >
            <Plus className="h-4 w-4" />
            Set Target
          </Button>
        </div>
      </div>

      {/* Top Stat Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Active Teams */}
        <Card className="border border-indigo-100 bg-indigo-50/30 dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                Active Teams
              </p>
              <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {overview?.teams?.length ?? 0}
              </span>
              <span className="text-xs text-muted-foreground ml-2">teams in organization</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Teams available for group-level targets
            </p>
          </CardContent>
        </Card>

        {/* Team Targets Configured */}
        <Card className="border border-blue-100 bg-blue-50/30 dark:border-blue-900/50 dark:bg-blue-950/30">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wider">
                Configured Team Targets
              </p>
              <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {configuredTeamTargetsCount}
              </span>
              <span className="text-xs text-muted-foreground ml-2">
                of {overview?.teams?.length ?? 0} teams set
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Custom targets assigned to teams</p>
          </CardContent>
        </Card>

        {/* Custom Individual Targets */}
        <Card className="border border-purple-100 bg-purple-50/30 dark:border-purple-900/50 dark:bg-purple-950/30">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-purple-700 dark:text-purple-300 uppercase tracking-wider">
                Custom Individuals
              </p>
              <User className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {customIndividualTargetsCount}
              </span>
              <span className="text-xs text-muted-foreground ml-2">custom targets assigned</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Overrides team target for specific members
            </p>
          </CardContent>
        </Card>

        {/* Total Credits Awarded */}
        <Card className="border border-emerald-100 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                Credits Earned ({selectedYear})
              </p>
              <Award className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {overview?.total_credits_awarded ?? 0}
              </span>
              <span className="text-xs text-muted-foreground ml-2">
                across {overview?.total_active_users ?? 0} active members
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Combined course & skill completions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="teams" className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 border">
          <TabsTrigger value="teams" className="gap-2">
            <Users className="h-4 w-4" />
            Team-wise Credit Targets ({overview?.teams?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="individuals" className="gap-2">
            <User className="h-4 w-4" />
            Individual-wise Credit Targets ({overview?.individuals?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="rules" className="gap-2">
            <Layers className="h-4 w-4" />
            Configured Rules ({targets?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="expiry" className="gap-2">
            <Clock className="h-4 w-4" />
            Credit Expiry
          </TabsTrigger>
        </TabsList>

        {/* =================================================================== */}
        {/* TAB 1: TEAM-WISE CREDIT TARGETS & PROGRESS                          */}
        {/* =================================================================== */}
        <TabsContent value="teams" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Team Credit Targets & Progress
              </h2>
              <p className="text-xs text-muted-foreground">
                Set custom credit targets per team and track cumulative progress made by team
                members.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => refetchOverview()}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  setDialogState({
                    open: true,
                    scopeType: "team",
                    scopeValue: selectableTeams[0] || "",
                    credits: 50,
                    year: selectedYear,
                    period: selectedPeriod,
                  })
                }
                className="gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Set Team Target
              </Button>
            </div>
          </div>

          {isOverviewLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Loading team targets...
            </p>
          ) : teamsToDisplay.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No teams found for your scope.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {teamsToDisplay.map((t: any) => {
                const isExpanded = !!expandedTeams[t.team_name];
                return (
                  <Card
                    key={t.team_name}
                    className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
                  >
                    <CardHeader className="bg-slate-50/60 dark:bg-slate-800/50 pb-3 border-b">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-base text-slate-900 dark:text-slate-100">
                              {t.team_name} Team
                            </CardTitle>
                            {t.has_custom_target ? (
                              <Badge className="bg-blue-600 text-white text-[10px]">
                                Custom Target
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground text-[10px]"
                              >
                                Auto Aggregate
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="text-xs mt-0.5">
                            {t.member_count} {t.member_count === 1 ? "member" : "members"} in team
                            {t.has_custom_target ? (
                              <span className="block text-[11px] text-muted-foreground mt-0.5">
                                Base: {t.base_target_credits} cr ({t.base_split} cr/member base)
                                {t.custom_count > 0
                                  ? ` + ${t.custom_count} custom (${t.sum_custom} cr) = ${t.target_credits} cr team total`
                                  : ""}
                              </span>
                            ) : (
                              <span className="block text-[11px] text-muted-foreground mt-0.5">
                                {t.sum_custom > 0
                                  ? `${t.sum_custom} cr from ${t.custom_count} individual targets`
                                  : "No team target set"}
                              </span>
                            )}
                          </CardDescription>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              openSetTeamTarget(
                                t.team_name,
                                t.base_target_credits || t.target_credits,
                                t.target_id,
                                t.has_custom_target,
                              )
                            }
                            className="h-8 gap-1 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {t.has_custom_target ? "Edit Target" : "Set Target"}
                          </Button>
                          {t.has_custom_target && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (
                                  confirm(
                                    `Remove custom credit target for team ${t.team_name}? It will revert to automatic aggregation.`,
                                  )
                                ) {
                                  if (t.target_id) {
                                    deleteMutation.mutate(t.target_id);
                                  } else {
                                    deleteByScopeMutation.mutate({
                                      scope_type: "team",
                                      scope_value: t.team_name,
                                    });
                                  }
                                }
                              }}
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                              title={`Remove custom target for team ${t.team_name}`}
                              disabled={deleteMutation.isPending || deleteByScopeMutation.isPending}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-4 space-y-4">
                      {/* Progress Bar & Stats */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Earned: {t.total_credits} / {t.target_credits} credits
                          </span>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {t.progress_pct}%
                          </span>
                        </div>
                        <Progress value={Math.min(100, t.progress_pct)} className="h-2.5" />
                      </div>

                      {/* Credit breakdown */}
                      <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5 border">
                          <span className="text-muted-foreground block text-[11px]">
                            Course Credits:
                          </span>
                          <span className="font-bold text-blue-700 dark:text-blue-400 text-sm">
                            {t.course_credits} cr
                          </span>
                        </div>
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5 border">
                          <span className="text-muted-foreground block text-[11px]">
                            Skill Credits:
                          </span>
                          <span className="font-bold text-amber-700 dark:text-amber-400 text-sm">
                            {t.skill_credits} cr
                          </span>
                        </div>
                      </div>

                      {/* Expandable Member List */}
                      <div className="border-t pt-3">
                        <button
                          type="button"
                          onClick={() => toggleTeamExpand(t.team_name)}
                          className="flex items-center justify-between w-full text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                        >
                          <span>View Team Members ({t.member_count})</span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                            {t.members.map((m: any) => (
                              <div
                                key={m.user_id}
                                className="flex items-center justify-between p-2 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 border text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                    {m.full_name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground capitalize">
                                    {m.role}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    {m.total_credits} / {m.target_credits} cr
                                  </span>
                                  <span className="block text-[10px] text-muted-foreground">
                                    {m.has_custom_target && m.base_split > 0
                                      ? `${m.base_split} base + ${m.custom_credits} custom`
                                      : m.has_custom_target
                                        ? `${m.custom_credits} custom`
                                        : `${m.base_split} team share`}{" "}
                                    ({m.progress_pct}%)
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* =================================================================== */}
        {/* TAB 2: INDIVIDUAL-WISE CREDIT TARGETS & PROGRESS                    */}
        {/* =================================================================== */}
        <TabsContent value="individuals" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Individual Employee Credit Targets
              </h2>
              <p className="text-xs text-muted-foreground">
                Assign custom credit targets to specific employees. Automatically overrides team
                targets.
              </p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Search employee, email..."
                  value={individualSearch}
                  onChange={(e) => setIndividualSearch(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>

              <Select
                value={individualTeamFilter}
                onValueChange={(val) => setIndividualTeamFilter(val)}
              >
                <SelectTrigger className="w-36 h-9 text-xs">
                  <SelectValue placeholder="All Teams" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Teams</SelectItem>
                  {(overview?.available_teams ?? []).map((t: string) => (
                    <SelectItem key={t} value={t}>
                      {t} Team
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={individualStatusFilter}
                onValueChange={(val) => setIndividualStatusFilter(val)}
              >
                <SelectTrigger className="w-32 h-9 text-xs">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="on_track">On Track</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="not_started">Not Started</SelectItem>
                </SelectContent>
              </Select>

              <Button
                size="sm"
                onClick={() =>
                  setDialogState({
                    open: true,
                    scopeType: "individual",
                    scopeValue: selectableUsers[0]?.id || "",
                    credits: 50,
                    year: selectedYear,
                    period: selectedPeriod,
                  })
                }
                className="gap-1.5 h-9 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Set Target
              </Button>
            </div>
          </div>

          {isOverviewLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Loading employees...</p>
          ) : filteredIndividuals.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No employees match the filter criteria.
              </CardContent>
            </Card>
          ) : (
            <div className="border rounded-xl bg-white dark:bg-slate-900 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b text-slate-600 dark:text-slate-400 text-left font-semibold">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Role / Team</th>
                    <th className="py-3 px-3">Target Allocation</th>
                    <th className="py-3 px-3">Course Credits</th>
                    <th className="py-3 px-3">Skill Credits</th>
                    <th className="py-3 px-3">Total Earned</th>
                    <th className="py-3 px-3">Progress</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredIndividuals.map((ind: any) => {
                    const statusBadge =
                      ind.status === "completed"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : ind.status === "on_track"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                          : ind.status === "in_progress"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";

                    return (
                      <tr
                        key={ind.user_id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition"
                      >
                        {/* Employee info */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-[10px]">
                              {ind.full_name
                                .split(" ")
                                .map((n: string) => n[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">
                                {ind.full_name}
                              </p>
                              <p className="text-[11px] text-muted-foreground">{ind.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Role / Team */}
                        <td className="py-3 px-3">
                          <div className="space-y-0.5">
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {ind.role}
                            </Badge>
                            <span className="block text-[11px] text-muted-foreground">
                              {ind.team ? `${ind.team} Team` : "No Team"}
                            </span>
                          </div>
                        </td>

                        {/* Target Allocation */}
                        <td className="py-3 px-3">
                          <div className="space-y-1">
                            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                              {ind.target_credits} cr
                            </span>
                            {ind.has_custom_target && ind.base_split > 0 ? (
                              <Badge className="bg-purple-600 text-white text-[9px] block w-fit">
                                {ind.base_split} base + {ind.custom_credits} custom
                              </Badge>
                            ) : ind.has_custom_target ? (
                              <Badge className="bg-purple-600 text-white text-[9px] block w-fit">
                                Custom ({ind.custom_credits} cr)
                              </Badge>
                            ) : ind.base_split > 0 ? (
                              <Badge variant="secondary" className="text-[9px] block w-fit">
                                Team Share ({ind.team} · {ind.base_split} cr)
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[9px] block w-fit text-muted-foreground"
                              >
                                No Target Set
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* Course Credits */}
                        <td className="py-3 px-3 font-semibold text-blue-700 dark:text-blue-400">
                          {ind.course_credits} cr
                          <span className="block text-[10px] text-muted-foreground font-normal">
                            {ind.completed_courses_count} completed
                          </span>
                        </td>

                        {/* Skill Credits */}
                        <td className="py-3 px-3 font-semibold text-amber-700 dark:text-amber-400">
                          {ind.skill_credits} cr
                          <span className="block text-[10px] text-muted-foreground font-normal">
                            {ind.achieved_skills_count} skills achieved
                          </span>
                        </td>

                        {/* Total Earned */}
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {ind.total_credits} / {ind.target_credits}
                          </span>
                        </td>

                        {/* Progress */}
                        <td className="py-3 px-3 min-w-[120px]">
                          <div className="space-y-1">
                            <span className="font-semibold text-[11px]">{ind.progress_pct}%</span>
                            <Progress value={Math.min(100, ind.progress_pct)} className="h-1.5" />
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${statusBadge}`}
                          >
                            {ind.status.replace("_", " ")}
                          </span>
                        </td>

                        {/* Action */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                openSetIndividualTarget(
                                  ind.user_id,
                                  ind.target_credits,
                                  ind.target_id,
                                  ind.has_custom_target,
                                )
                              }
                              className="h-7 text-xs font-semibold text-primary hover:bg-primary/10"
                            >
                              <Pencil className="h-3 w-3 mr-1" />
                              {ind.has_custom_target ? "Edit Target" : "Set Custom"}
                            </Button>
                            {ind.has_custom_target && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (
                                    confirm(
                                      `Remove custom credit target for ${ind.full_name}? The user will revert to their ${ind.team ? "team (" + ind.team + ")" : "team"} target.`,
                                    )
                                  ) {
                                    if (ind.target_id) {
                                      deleteMutation.mutate(ind.target_id);
                                    } else {
                                      deleteByScopeMutation.mutate({
                                        scope_type: "individual",
                                        scope_value: ind.user_id,
                                      });
                                    }
                                  }
                                }}
                                className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                                title={`Remove custom target for ${ind.full_name}`}
                                disabled={
                                  deleteMutation.isPending || deleteByScopeMutation.isPending
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* =================================================================== */}
        {/* TAB 3: CONFIGURED RULES & AUDIT TABLE                               */}
        {/* =================================================================== */}
        <TabsContent value="rules" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Configured Target Rules
              </h2>
              <p className="text-xs text-muted-foreground">
                All saved target records in the database. Deleting a rule resets members to their
                parent hierarchy target.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() =>
                setDialogState({
                  open: true,
                  scopeType: "team",
                  scopeValue: overview?.available_teams?.[0] || "",
                  credits: 50,
                  year: selectedYear,
                })
              }
              className="gap-1 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Target Rule
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b text-left text-slate-600 dark:text-slate-400 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Year</th>
                    <th className="py-3 px-3">Period</th>
                    <th className="py-3 px-3">Scope Type</th>
                    <th className="py-3 px-3">Assigned Entity / Label</th>
                    <th className="py-3 px-3">Target Credits</th>
                    <th className="py-3 px-3">Active Coverage</th>
                    <th className="py-3 px-3">Credits Earned</th>
                    <th className="py-3 px-3">Progress</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {isTargetsLoading ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground">
                        Loading target rules...
                      </td>
                    </tr>
                  ) : (targets ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground">
                        No targets configured for{" "}
                        {selectedPeriod === "annual" ? "Annual" : selectedPeriod} {selectedYear}{" "}
                        yet.
                      </td>
                    </tr>
                  ) : (
                    (targets ?? []).map((t: any) => (
                      <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {t.year}
                        </td>
                        <td className="py-3 px-3">
                          <Badge variant="outline" className="uppercase text-[10px] font-semibold">
                            {t.period || "annual"}
                          </Badge>
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant="secondary"
                            className="capitalize text-[10px] font-semibold"
                          >
                            {t.scope_type}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-slate-100">
                          {t.scope_label || t.scope_value}
                        </td>
                        <td className="py-3 px-3 font-bold text-primary text-sm">
                          {t.target_credits} cr
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                          {t.member_count} {t.member_count === 1 ? "member" : "members"}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                          {t.earned_credits ?? 0} cr
                        </td>
                        <td className="py-3 px-3 min-w-[100px]">
                          <div className="space-y-1">
                            <span className="font-semibold text-[11px]">
                              {t.progress_pct ?? 0}%
                            </span>
                            <Progress
                              value={Math.min(100, t.progress_pct ?? 0)}
                              className="h-1.5"
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (confirm("Delete this credit target rule?")) {
                                deleteMutation.mutate(t.id);
                              }
                            }}
                            className="h-7 text-destructive hover:bg-destructive/10"
                            title="Delete Target"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* =================================================================== */}
        {/* TAB 4: CREDIT EXPIRY                                                */}
        {/* =================================================================== */}
        <TabsContent value="expiry">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-600" />
                Credit Expiry Maintenance
              </CardTitle>
              <CardDescription>
                Credit awards expire after the configured <code>credit_expiry_years</code> policy
                period (default 3 years).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
                The scheduled background task sweeps and writes negative audit ledger entries for
                expired course completions. You can also trigger an immediate expiry cycle here.
              </p>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    const res = await apiFetch("/api/credits/expire", { method: "POST" });
                    toast.success(res.message || "Credit expiry sweep completed");
                    qc.invalidateQueries({ queryKey: ["credit-targets"] });
                    qc.invalidateQueries({ queryKey: ["credit-targets-overview"] });
                  } catch (e: any) {
                    toast.error(e.message || "Expiry sweep failed");
                  }
                }}
                className="gap-2 shrink-0"
              >
                <RefreshCw className="h-4 w-4" />
                Run Expiry Sweep Now
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ===================================================================== */}
      {/* TARGET CONFIGURATION DIALOG (TEAM & INDIVIDUAL)                       */}
      {/* ===================================================================== */}
      <Dialog
        open={dialogState.open}
        onOpenChange={(open) => !open && setDialogState((prev) => ({ ...prev, open: false }))}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Set Credit Target · {dialogState.year}
            </DialogTitle>
            <DialogDescription>
              Configure learning credit targets for a team or individual employee.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Scope Type */}
            <div>
              <Label className="text-xs font-semibold">Scope</Label>
              <Select
                value={dialogState.scopeType}
                onValueChange={(val: any) =>
                  setDialogState((prev) => ({
                    ...prev,
                    scopeType: val,
                    scopeValue:
                      val === "team" ? selectableTeams[0] || "" : selectableUsers[0]?.id || "",
                  }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="team">Team (Team-wide Target)</SelectItem>
                  <SelectItem value="individual">Individual Employee (Custom Target)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Scope Value: Team Selection */}
            {dialogState.scopeType === "team" && (
              <div>
                <Label className="text-xs font-semibold">Select Team *</Label>
                <Select
                  value={dialogState.scopeValue}
                  onValueChange={(val) => setDialogState((prev) => ({ ...prev, scopeValue: val }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Choose a team..." />
                  </SelectTrigger>
                  <SelectContent>
                    {selectableTeams.map((t: string) => (
                      <SelectItem key={t} value={t}>
                        {t} Team
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Scope Value: Individual Selection */}
            {dialogState.scopeType === "individual" && (
              <div>
                <Label className="text-xs font-semibold">Select Employee *</Label>
                <Select
                  value={dialogState.scopeValue}
                  onValueChange={(val) => setDialogState((prev) => ({ ...prev, scopeValue: val }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Choose an employee..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {selectableUsers.map((u: any) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.full_name} ({u.email}) · {u.role.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Period / Quarter */}
            <div>
              <Label className="text-xs font-semibold">Period / Quarter *</Label>
              <Select
                value={dialogState.period}
                onValueChange={(val) => setDialogState((prev) => ({ ...prev, period: val }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="annual">Annual (Full Year)</SelectItem>
                  <SelectItem value="Q1">Q1 (Jan – Mar)</SelectItem>
                  <SelectItem value="Q2">Q2 (Apr – Jun)</SelectItem>
                  <SelectItem value="Q3">Q3 (Jul – Sep)</SelectItem>
                  <SelectItem value="Q4">Q4 (Oct – Dec)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Credits Input */}
            <div>
              <Label className="text-xs font-semibold">Target Credits *</Label>
              <Input
                type="number"
                min={1}
                className="mt-1 font-semibold text-sm"
                value={dialogState.credits}
                onChange={(e) =>
                  setDialogState((prev) => ({ ...prev, credits: Number(e.target.value) }))
                }
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Credits earned from completed courses and achieved skills in this period apply
                towards this target.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2.5 pt-2">
              {dialogState.isEdit && (dialogState.targetId || dialogState.scopeValue) && (
                <Button
                  variant="destructive"
                  type="button"
                  onClick={() => {
                    if (confirm("Are you sure you want to remove this target?")) {
                      if (dialogState.targetId) {
                        deleteMutation.mutate(dialogState.targetId);
                      } else {
                        deleteByScopeMutation.mutate({
                          scope_type: dialogState.scopeType,
                          scope_value: dialogState.scopeValue,
                        });
                      }
                      setDialogState((prev) => ({ ...prev, open: false }));
                    }
                  }}
                  disabled={deleteMutation.isPending || deleteByScopeMutation.isPending}
                  className="gap-1"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              )}
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDialogState((prev) => ({ ...prev, open: false }))}
                disabled={upsertMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-primary"
                onClick={() => {
                  if (!dialogState.scopeValue.trim()) {
                    toast.error(
                      dialogState.scopeType === "team"
                        ? "Please select a team."
                        : "Please select an employee.",
                    );
                    return;
                  }
                  if (!dialogState.credits || dialogState.credits <= 0) {
                    toast.error("Target credits must be a positive number.");
                    return;
                  }

                  upsertMutation.mutate({
                    scope_type: dialogState.scopeType,
                    scope_value: dialogState.scopeValue.trim(),
                    year: dialogState.year,
                    period: dialogState.period,
                    target_credits: dialogState.credits,
                  });
                }}
                disabled={upsertMutation.isPending}
              >
                {upsertMutation.isPending ? "Saving..." : "Save Target"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
