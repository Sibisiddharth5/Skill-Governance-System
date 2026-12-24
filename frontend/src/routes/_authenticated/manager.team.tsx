import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Download, AlertTriangle, CheckCircle2, Clock, Map as MapIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/manager/team")({
  component: TeamPage,
});

function downloadCSV(rows: any[], filename: string) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function TeamPage() {
  const { user, isManager } = useAuth();
  const qc = useQueryClient();
  const year = new Date().getFullYear();

  const { data: team } = useQuery({
    queryKey: ["my-team", user?.id],
    enabled: !!user && isManager,
    queryFn: () => apiFetch<any[]>("/api/reports/team"),
  });

  const memberIds = useMemo(() => (team ?? []).map((m) => m.id), [team]);

  const { data: assignments } = useQuery({
    queryKey: ["team-assignments", memberIds],
    enabled: memberIds.length > 0,
    queryFn: () => apiFetch<any[]>("/api/assignments/all"),
  });

  const { data: ledger } = useQuery({
    queryKey: ["team-ledger", memberIds],
    enabled: memberIds.length > 0,
    queryFn: () => apiFetch<any[]>("/api/credits/all"),
  });

  const { data: targets } = useQuery({
    queryKey: ["credit-targets"],
    enabled: isManager,
    queryFn: () => apiFetch<any[]>("/api/admin/targets"),
  });

  if (!isManager) return <p className="text-sm text-muted-foreground">Managers only.</p>;

  const teamAssignments = (assignments ?? []).filter((a: any) => memberIds.includes(a.user_id));
  const teamLedger = (ledger ?? []).filter((c: any) => memberIds.includes(c.user_id) && c.year === year);
  const globalTarget = (targets ?? []).find((t: any) => t.scope_type === "global")?.target_credits ?? 40;

  const earnedByUser = new Map<string, number>();
  teamLedger.forEach((l: any) => earnedByUser.set(l.user_id, (earnedByUser.get(l.user_id) ?? 0) + l.credits));

  const openByUser = new Map<string, number>();
  const overdueByUser = new Map<string, number>();
  const today = new Date().toISOString().slice(0, 10);
  teamAssignments.forEach((a: any) => {
    if (!["approved"].includes(a.status)) openByUser.set(a.user_id, (openByUser.get(a.user_id) ?? 0) + 1);
    if (a.status !== "approved" && a.deadline < today) overdueByUser.set(a.user_id, (overdueByUser.get(a.user_id) ?? 0) + 1);
  });

  const defaulters = (team ?? []).filter((m: any) => (earnedByUser.get(m.id) ?? 0) === 0);
  const overdueAssignments = teamAssignments.filter((a: any) => a.status !== "approved" && a.deadline < today);

  const completionPct = teamAssignments.length
    ? Math.round((teamAssignments.filter((a: any) => a.status === "approved").length / teamAssignments.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-page-title">My Team</h1>
          <p className="text-muted-foreground">Members reporting to you — nominate for courses, track compliance.</p>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <KPI label="Team members" value={team?.length ?? 0} icon={CheckCircle2} color="text-primary" />
        <KPI label="Completion %" value={`${completionPct}%`} icon={CheckCircle2} color="text-green-600" />
        <KPI label="Overdue tasks" value={overdueAssignments.length} icon={AlertTriangle} color={overdueAssignments.length > 0 ? "text-destructive" : "text-muted-foreground"} />
        <KPI label="Defaulters" value={defaulters.length} icon={Clock} color={defaulters.length > 0 ? "text-amber-500" : "text-muted-foreground"} />
      </div>

      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members">Members ({team?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="overdue">
            Overdue
            {overdueAssignments.length > 0 && <Badge variant="destructive" className="ml-2">{overdueAssignments.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="defaulters">
            Defaulters {defaulters.length > 0 && <Badge variant="outline" className="ml-2">{defaulters.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
        </TabsList>

        {/* Members */}
        <TabsContent value="members" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Team Members</CardTitle>
              <div className="flex items-center gap-2">
                <AssignPathwayTeamDialog onDone={() => qc.invalidateQueries({ queryKey: ["team-assignments", memberIds] })} />
                <Button variant="outline" size="sm"
                  onClick={() => downloadCSV((team ?? []).map((m: any) => ({ name: m.full_name, email: m.email, department: m.department, team: m.team, credits: earnedByUser.get(m.id) ?? 0, open: openByUser.get(m.id) ?? 0, overdue: overdueByUser.get(m.id) ?? 0 })), "team_report.csv")}>
                  <Download className="mr-2 h-4 w-4" />Export
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {(team ?? []).length === 0 && <p className="text-sm text-muted-foreground">No one reports to you yet.</p>}
              {(team ?? []).map((m: any) => {
                const earned = earnedByUser.get(m.id) ?? 0;
                const indTarget = (targets ?? []).find(
                  (t: any) => (t.scope_type === "individual" || t.scope_type === "user") && t.scope_value === m.id
                )?.target_credits;
                const teamTarget = m.team ? (targets ?? []).find(
                  (t: any) => t.scope_type === "team" && t.scope_value === m.team
                )?.target_credits : undefined;
                const memberTarget = indTarget !== undefined ? indTarget : (teamTarget !== undefined ? teamTarget : globalTarget);
                const pct = Math.min(100, (earned / Math.max(1, memberTarget)) * 100);
                return (
                  <div key={m.id} className="rounded-md border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{m.full_name || m.email}</p>
                        <p className="text-xs text-muted-foreground">{m.role_title ?? "—"} · {m.department ?? "—"} · {m.team ?? "—"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{earned}/{memberTarget} credits</Badge>
                        {(overdueByUser.get(m.id) ?? 0) > 0 && <Badge variant="destructive">{overdueByUser.get(m.id)} overdue</Badge>}
                        <Badge variant="secondary">{openByUser.get(m.id) ?? 0} open</Badge>
                        <NominateDialog memberId={m.id} memberName={m.full_name || m.email}
                          onDone={() => qc.invalidateQueries({ queryKey: ["team-assignments", memberIds] })} />
                        <AssignPathwayMemberDialog memberId={m.id} memberName={m.full_name || m.email}
                          onDone={() => qc.invalidateQueries({ queryKey: ["team-assignments", memberIds] })} />
                      </div>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Overdue */}
        <TabsContent value="overdue" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" />Overdue Assignments</CardTitle>
              <CardDescription>Team assignments past deadline and not yet approved</CardDescription>
            </CardHeader>
            <CardContent>
              {overdueAssignments.length === 0
                ? <p className="text-sm text-muted-foreground">No overdue assignments.</p>
                : (
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                      <tr><th className="pb-2">Employee</th><th className="pb-2">Course</th><th className="pb-2">Deadline</th><th className="pb-2">Status</th><th className="pb-2">Days Late</th></tr>
                    </thead>
                    <tbody>
                      {overdueAssignments.map((a: any) => {
                        const daysLate = Math.ceil((Date.now() - new Date(a.deadline).getTime()) / 864e5);
                        return (
                          <tr key={a.id} className="border-t">
                            <td className="py-2">{a.user_name ?? a.user_email ?? "—"}</td>
                            <td className="py-2">{a.course?.name ?? "—"}</td>
                            <td className="py-2 text-destructive">{a.deadline}</td>
                            <td className="py-2 capitalize"><Badge variant="destructive">{a.status.replace("_", " ")}</Badge></td>
                            <td className="py-2 text-destructive font-medium">{daysLate}d</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Defaulters */}
        <TabsContent value="defaulters" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Defaulters List</CardTitle>
              <CardDescription>Team members with 0 credits this year</CardDescription>
            </CardHeader>
            <CardContent>
              {defaulters.length === 0
                ? <p className="text-sm text-muted-foreground">Everyone has earned credits this year!</p>
                : (
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                      <tr><th className="pb-2">Name</th><th className="pb-2">Department</th><th className="pb-2">Open Tasks</th></tr>
                    </thead>
                    <tbody>
                      {defaulters.map((m: any) => (
                        <tr key={m.id} className="border-t">
                          <td className="py-2 font-medium">{m.full_name || m.email}</td>
                          <td className="py-2 text-muted-foreground">{m.department ?? "—"}</td>
                          <td className="py-2"><Badge variant="secondary">{openByUser.get(m.id) ?? 0} open</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance */}
        <TabsContent value="compliance" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Team Compliance Summary</CardTitle>
              <CardDescription>SLA and completion metrics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Metric label="Total tasks" value={teamAssignments.length} />
                <Metric label="Completed" value={teamAssignments.filter((a: any) => a.status === "approved").length} color="text-green-600" />
                <Metric label="Pending submission" value={teamAssignments.filter((a: any) => ["assigned", "in_progress"].includes(a.status)).length} />
                <Metric label="Overdue" value={overdueAssignments.length} color="text-destructive" />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">Team completion rate</span>
                  <span className="text-muted-foreground">{completionPct}%</span>
                </div>
                <Progress value={completionPct} className="h-3" />
              </div>
              <div>
                <p className="mb-3 text-sm font-medium">Per-member SLA status</p>
                <div className="space-y-2">
                  {(team ?? []).map((m: any) => {
                    const total = teamAssignments.filter((a: any) => a.user_id === m.id).length;
                    const done = teamAssignments.filter((a: any) => a.user_id === m.id && a.status === "approved").length;
                    const overdue = overdueByUser.get(m.id) ?? 0;
                    const pct = total ? Math.round((done / total) * 100) : 0;
                    return (
                      <div key={m.id} className="flex items-center gap-3">
                        <span className="w-32 truncate text-sm">{m.full_name || m.email}</span>
                        <Progress value={pct} className="h-2 flex-1" />
                        <span className="text-xs text-muted-foreground w-16">{done}/{total}</span>
                        {overdue > 0 && <Badge variant="destructive" className="text-[10px]">{overdue} late</Badge>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function KPI({ label, value, icon: Icon, color }: { label: string; value: any; icon: any; color: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <Icon className={`h-5 w-5 ${color}`} />
        <p className="mt-3 text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value, color = "" }: { label: string; value: number; color?: string }) {
  return (
    <div className="rounded-lg border p-3 text-center">
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function NominateDialog({ memberId, memberName, onDone }: { memberId: string; memberName: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");

  const { data: courses } = useQuery({
    queryKey: ["catalog-min"],
    enabled: open,
    queryFn: () => apiFetch<any[]>("/api/courses"),
  });

  const nominate = useMutation({
    mutationFn: () =>
      apiFetch("/api/assignments", {
        method: "POST",
        body: JSON.stringify({ user_id: memberId, course_id: courseId, deadline, notes, reason: "upskilling", source: "manager" }),
      }),
    onSuccess: () => { toast.success("Nomination sent"); setOpen(false); setCourseId(""); setDeadline(""); setNotes(""); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm">Nominate</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nominate {memberName}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Course</Label>
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger>
              <SelectContent>{(courses ?? []).map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Deadline</Label><Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
          <div><Label>Notes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <Button onClick={() => nominate.mutate()} disabled={!courseId || !deadline || nominate.isPending} className="w-full">Send nomination</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AssignPathwayMemberDialog({ memberId, memberName, onDone }: { memberId: string; memberName: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [pathwayId, setPathwayId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [reason, setReason] = useState("skill_growth");

  const { data: pathways } = useQuery({
    queryKey: ["learning-pathways-min"],
    enabled: open,
    queryFn: () => apiFetch<any[]>("/api/pathways"),
  });

  const assignPathway = useMutation({
    mutationFn: () =>
      apiFetch(`/api/assignments/pathway/${pathwayId}`, {
        method: "POST",
        body: JSON.stringify({ user_id: memberId, deadline, reason }),
      }),
    onSuccess: () => {
      toast.success("Learning pathway assigned");
      setOpen(false);
      setPathwayId("");
      setDeadline("");
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1">
          <MapIcon className="h-3.5 w-3.5" /> Pathway
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Pathway to {memberName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Learning Pathway</Label>
            <Select value={pathwayId} onValueChange={setPathwayId}>
              <SelectTrigger><SelectValue placeholder="Select a pathway" /></SelectTrigger>
              <SelectContent>
                {(pathways ?? []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.courses?.length ?? 0} courses)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Completion Deadline</Label>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div>
            <Label>Assignment Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="skill_growth">Skill Growth</SelectItem>
                <SelectItem value="upskilling">Upskilling</SelectItem>
                <SelectItem value="client_requirement">Client Requirement</SelectItem>
                <SelectItem value="mandatory_policy">Mandatory Policy</SelectItem>
                <SelectItem value="compliance">Compliance</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => assignPathway.mutate()}
            disabled={!pathwayId || !deadline || assignPathway.isPending}
            className="w-full"
          >
            {assignPathway.isPending ? "Assigning…" : "Assign Pathway"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AssignPathwayTeamDialog({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [pathwayId, setPathwayId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [reason, setReason] = useState("skill_growth");

  const { data: pathways } = useQuery({
    queryKey: ["learning-pathways-min"],
    enabled: open,
    queryFn: () => apiFetch<any[]>("/api/pathways"),
  });

  const assignTeam = useMutation({
    mutationFn: () =>
      apiFetch("/api/assignments/team", {
        method: "POST",
        body: JSON.stringify({
          team: "all",
          pathway_id: pathwayId,
          deadline,
          reason,
          source: "manager",
        }),
      }),
    onSuccess: (data: any) => {
      toast.success(data.message || "Assigned pathway to team");
      setOpen(false);
      setPathwayId("");
      setDeadline("");
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="default" className="gap-1">
          <MapIcon className="h-3.5 w-3.5" /> Assign Pathway to Team
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Pathway to Entire Team</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          This will assign every course in the selected pathway in sequential order to all eligible direct and indirect reports.
        </p>
        <div className="space-y-4">
          <div>
            <Label>Learning Pathway</Label>
            <Select value={pathwayId} onValueChange={setPathwayId}>
              <SelectTrigger><SelectValue placeholder="Select a pathway" /></SelectTrigger>
              <SelectContent>
                {(pathways ?? []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.courses?.length ?? 0} courses)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Deadline</Label>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div>
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="skill_growth">Skill Growth</SelectItem>
                <SelectItem value="upskilling">Upskilling</SelectItem>
                <SelectItem value="client_requirement">Client Requirement</SelectItem>
                <SelectItem value="mandatory_policy">Mandatory Policy</SelectItem>
                <SelectItem value="compliance">Compliance</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => assignTeam.mutate()}
            disabled={!pathwayId || !deadline || assignTeam.isPending}
            className="w-full"
          >
            {assignTeam.isPending ? "Assigning…" : "Assign to Team"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
