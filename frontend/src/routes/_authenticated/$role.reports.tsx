import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { Download, AlertTriangle, Printer, Flame } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export const Route = createFileRoute("/_authenticated/$role/reports")({
  component: ReportsPage,
});

function downloadCSV(rows: any[], filename: string) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

async function downloadServerExport(type: string, format: string = "csv") {
  const token = localStorage.getItem("sgs_token");
  const res = await fetch(`/api/reports/export?type=${type}&format=${format}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) { alert("Export failed"); return; }
  const blob = await res.blob();
  const ext = format === "xlsx" ? "xlsx" : "csv";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${type}_export.${ext}`; a.click();
  URL.revokeObjectURL(url);
}

function ReportsPage() {
  const { user, isAdmin, isManager } = useAuth();
  const year = new Date().getFullYear();
  const isPrivileged = isAdmin || isManager;

  const { data: stats } = useQuery({
    queryKey: ["dash-stats", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch("/api/reports/dashboard-stats"),
  });

  const { data: ledger } = useQuery({
    queryKey: ["ledger-report", isPrivileged],
    enabled: !!user,
    queryFn: () => isPrivileged ? apiFetch<any[]>("/api/credits/all") : apiFetch<any[]>("/api/credits/mine"),
  });

  const { data: targets } = useQuery({
    queryKey: ["credit-targets"],
    enabled: isPrivileged,
    queryFn: () => apiFetch<any[]>("/api/admin/targets"),
  });

  const { data: profiles } = useQuery({
    queryKey: ["all-users"],
    enabled: isPrivileged,
    queryFn: () => apiFetch<any[]>("/api/users"),
  });

  const { data: allAssignments } = useQuery({
    queryKey: ["all-assignments-report"],
    enabled: isPrivileged,
    queryFn: () => apiFetch<any[]>("/api/assignments/all"),
  });

  // Admin-only: full assignment detail with course fees for External Cert Report
  const { data: adminReportAssignments } = useQuery({
    queryKey: ["admin-report-assignments"],
    enabled: isAdmin,
    queryFn: () => apiFetch<any[]>("/api/assignments/admin-report"),
  });

  const { data: mySkills } = useQuery({
    queryKey: ["my-skills-report", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<any[]>("/api/reports/skills"),
  });

  const credits = stats?.credits ?? 0;
  const target = stats?.target ?? 40;
  const globalTarget = (targets ?? []).find((t: any) => t.scope_type === "global")?.target_credits ?? target;

  // Per-user credit totals
  const earnedByUser = new Map<string, number>();
  (ledger ?? []).forEach((row: any) => {
    earnedByUser.set(row.user_id, (earnedByUser.get(row.user_id) ?? 0) + row.credits);
  });

  // Department rollup
  const rollupByDept = new Map<string, { total: number; users: number; target: number }>();
  (profiles ?? []).forEach((p: any) => {
    const key = p.department ?? "—";
    const cur = rollupByDept.get(key) ?? { total: 0, users: 0, target: 0 };
    cur.total += earnedByUser.get(p.id) ?? 0;
    cur.users += 1;
    rollupByDept.set(key, cur);
  });
  (targets ?? []).filter((t: any) => t.scope_type === "department").forEach((t: any) => {
    const cur = rollupByDept.get(t.scope_value ?? "—");
    if (cur) cur.target = t.target_credits;
  });

  // Defaulters: users with 0 credits or overdue assignments
  const defaulters = (profiles ?? []).filter((p: any) => (earnedByUser.get(p.id) ?? 0) === 0);

  // External cert assignments — use admin-report (includes fees) for admin, allAssignments otherwise
  const extCertSource = isAdmin ? (adminReportAssignments ?? []) : (allAssignments ?? []);
  const extCertAssignments = extCertSource.filter((a: any) =>
    a.course?.course_category === "external_certification"
  );

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-page-title">Reports · {year}</h1>
          <p className="text-muted-foreground">Credit achievement, skill gaps, compliance and external certifications.</p>
        </div>
        <div className="flex gap-2 print:hidden">
          {(isAdmin || isManager) && (
            <>
              <Button variant="outline" size="sm" onClick={() => downloadServerExport("assignments", "csv")}>
                <Download className="mr-2 h-4 w-4" />Assignments CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => downloadServerExport("skills", "csv")}>
                <Download className="mr-2 h-4 w-4" />Skills CSV
              </Button>
            </>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> Print PDF
          </Button>
        </div>
      </div>

      <Tabs defaultValue="personal">
        <TabsList className="flex-wrap print:hidden">
          <TabsTrigger value="personal">My Progress</TabsTrigger>
          {isPrivileged && <TabsTrigger value="analytics">Analytics</TabsTrigger>}
          {isPrivileged && <TabsTrigger value="dept">Department Rollup</TabsTrigger>}
          {isPrivileged && <TabsTrigger value="defaulters">Defaulters</TabsTrigger>}
          {isAdmin && <TabsTrigger value="extcert">External Cert Report</TabsTrigger>}
        </TabsList>

        {/* Personal */}
        <TabsContent value="personal" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>My Credit Progress · {year}</CardTitle>
              <CardDescription>Credits earned vs annual target</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-end justify-between">
                <span className="text-4xl font-bold">{credits}</span>
                <span className="text-sm text-muted-foreground">of {globalTarget} credits</span>
              </div>
              {globalTarget > 0 && <Progress value={Math.min(100, (credits / globalTarget) * 100)} className="h-3" />}
              <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold">{stats?.total ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Total assignments</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold text-green-600">{stats?.completed ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold text-destructive">{stats?.overdue ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Overdue</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold flex items-center justify-center gap-1">
                    {(stats?.streak ?? 0) > 0 && <Flame className="h-5 w-5 text-orange-500" />}
                    {stats?.streak ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Week streak</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Skill Growth Profile</CardTitle>
                <CardDescription>Skills earned through approved evidence</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(mySkills ?? [], `skills_${year}.csv`)}>
                <Download className="mr-2 h-4 w-4" />Export
              </Button>
            </CardHeader>
            <CardContent>
              {(mySkills ?? []).length === 0
                ? <p className="text-sm text-muted-foreground">No skills recorded yet.</p>
                : <SkillTable skills={mySkills ?? []} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Credit Ledger</CardTitle>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(ledger ?? [], `credits_${year}.csv`)}>
                <Download className="mr-2 h-4 w-4" />Export
              </Button>
            </CardHeader>
            <CardContent>
              <LedgerTable rows={ledger ?? []} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics */}
        {isPrivileged && (
          <TabsContent value="analytics" className="mt-6 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Credits by Department</CardTitle>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Array.from(rollupByDept.entries()).map(([k, v]) => ({ name: k, credits: v.total, target: v.target || globalTarget }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="credits" fill="#4f46e5" name="Earned Credits" />
                      <Bar dataKey="target" fill="#94a3b8" name="Target" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Completion Status</CardTitle>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={[
                        { name: "Completed", value: stats?.completed ?? 0 },
                        { name: "In Progress", value: (stats?.total ?? 0) - (stats?.completed ?? 0) - (stats?.overdue ?? 0) },
                        { name: "Overdue", value: stats?.overdue ?? 0 },
                      ]} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                        <Cell fill="#10b981" />
                        <Cell fill="#6366f1" />
                        <Cell fill="#ef4444" />
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        {/* Department rollup */}
        {isPrivileged && (
          <TabsContent value="dept" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Department Rollup</CardTitle>
                  <CardDescription>Credit achievement by department</CardDescription>
                </div>
                <Button variant="outline" size="sm"
                  onClick={() => downloadCSV(Array.from(rollupByDept.entries()).map(([d, v]) => ({ department: d, users: v.users, earned: v.total, avg: v.users ? (v.total / v.users).toFixed(1) : 0, target: v.target || globalTarget })), "dept_report.csv")}>
                  <Download className="mr-2 h-4 w-4" />Export
                </Button>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground">
                    <tr>
                      <th className="pb-2">Department</th>
                      <th className="pb-2">Users</th>
                      <th className="pb-2">Earned</th>
                      <th className="pb-2">Avg/User</th>
                      <th className="pb-2">Target</th>
                      <th className="pb-2">Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from(rollupByDept.entries()).map(([dept, v]) => {
                      const t = v.target || globalTarget;
                      const avg = v.users ? v.total / v.users : 0;
                      const pct = t ? Math.min(100, (avg / t) * 100) : 0;
                      return (
                        <tr key={dept} className="border-t">
                          <td className="py-2 font-medium">{dept}</td>
                          <td className="py-2">{v.users}</td>
                          <td className="py-2">{v.total}</td>
                          <td className="py-2">{v.users ? (v.total / v.users).toFixed(1) : "0"}</td>
                          <td className="py-2">{t || "—"}</td>
                          <td className="py-2 w-32"><Progress value={pct} className="h-2" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Defaulters */}
        {isPrivileged && (
          <TabsContent value="defaulters" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    Chronic Defaulters
                  </CardTitle>
                  <CardDescription>Users with 0 credits earned this year</CardDescription>
                </div>
                <Button variant="outline" size="sm"
                  onClick={() => downloadCSV(defaulters.map((p: any) => ({ name: p.full_name, email: p.email, department: p.department, team: p.team, credits: 0 })), "defaulters.csv")}>
                  <Download className="mr-2 h-4 w-4" />Export
                </Button>
              </CardHeader>
              <CardContent>
                {defaulters.length === 0
                  ? <p className="text-sm text-muted-foreground">No defaulters — everyone has earned at least 1 credit!</p>
                  : (
                    <table className="w-full text-sm">
                      <thead className="text-left text-muted-foreground">
                        <tr><th className="pb-2">Name</th><th className="pb-2">Department</th><th className="pb-2">Team</th><th className="pb-2">Status</th></tr>
                      </thead>
                      <tbody>
                        {defaulters.map((p: any) => (
                          <tr key={p.id} className="border-t">
                            <td className="py-2 font-medium">{p.full_name || p.email}</td>
                            <td className="py-2 text-muted-foreground">{p.department ?? "—"}</td>
                            <td className="py-2 text-muted-foreground">{p.team ?? "—"}</td>
                            <td className="py-2"><Badge variant="destructive">0 credits</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* External Cert Report — Admin only */}
        {isAdmin && (
          <TabsContent value="extcert" className="mt-6">
            <ExtCertReport assignments={extCertAssignments} profiles={profiles ?? []} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function ExtCertReport({ assignments, profiles }: { assignments: any[]; profiles: any[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const rows = assignments
    .filter((a: any) => {
      const p = profileMap.get(a.user_id);
      const name = p?.full_name ?? "";
      const courseName = a.course?.name ?? "";
      const matchSearch = !search || name.toLowerCase().includes(search.toLowerCase()) || courseName.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || a.status === statusFilter;
      return matchSearch && matchStatus;
    });

  function exportRows() {
    const out = rows.map((a: any) => {
      const p = profileMap.get(a.user_id);
      return {
        employee_name: p?.full_name ?? "",
        employee_code: p?.employee_code ?? "",
        department: p?.department ?? "",
        team: p?.team ?? "",
        course_name: a.course?.name ?? "",
        provider: a.course?.provider_name ?? "",
        client_required: a.course?.is_client_required ? "Yes" : "No",
        client_name: a.course?.client_name ?? "",
        project_code: a.course?.project_code ?? "",
        assignment_date: a.created_at?.slice(0, 10) ?? "",
        deadline: a.deadline,
        status: a.status,
        completed_at: a.completed_at?.slice(0, 10) ?? "",
        credits_awarded: a.status === "approved" ? (a.course?.fixed_credits ?? 0) : 0,
        course_fee: a.course?.fees?.course_fee_amount ?? "",
        currency: a.course?.fees?.currency ?? "INR",
        purchase_status: a.course?.fees?.purchase_status ?? "",
        vendor_invoice_ref: a.course?.fees?.vendor_invoice_ref ?? "",
        payment_ref: a.course?.fees?.payment_ref ?? "",
      };
    });
    const headers = Object.keys(out[0] ?? {});
    const csv = [headers.join(","), ...out.map((r) => headers.map((h) => JSON.stringify((r as any)[h] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "ext_cert_report.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>External Certifications — Status & Cost</CardTitle>
          <CardDescription>Admin-only: includes fee, purchase status, and client data</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={exportRows} disabled={rows.length === 0}>
          <Download className="mr-2 h-4 w-4" />Export CSV
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <Input placeholder="Search name or course…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border bg-background px-3 py-2 text-sm">
            <option value="all">All statuses</option>
            {["assigned", "in_progress", "submitted", "approved", "rejected", "overdue"].map((s) => (
              <option key={s} value={s} className="capitalize">{s.replace("_", " ")}</option>
            ))}
          </select>
        </div>
        {rows.length === 0
          ? <p className="text-sm text-muted-foreground">No external certifications found.</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs whitespace-nowrap">
                <thead className="text-left text-muted-foreground bg-muted/30">
                  <tr>
                    {["Employee", "Course", "Provider", "Client Req", "Deadline", "Status", "Completed", "Credits", "Fee (INR)", "Purchase Status", "Invoice Ref"].map((h) => (
                      <th key={h} className="px-3 py-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a: any) => {
                    const p = profileMap.get(a.user_id);
                    return (
                      <tr key={a.id} className="border-t hover:bg-muted/20">
                        <td className="px-3 py-2">{p?.full_name ?? p?.email ?? "—"}</td>
                        <td className="px-3 py-2 max-w-[200px] truncate">{a.course?.name ?? "—"}</td>
                        <td className="px-3 py-2">{a.course?.provider_name ?? "—"}</td>
                        <td className="px-3 py-2">{a.course?.is_client_required ? <Badge variant="outline" className="text-[10px]">Client</Badge> : "—"}</td>
                        <td className="px-3 py-2">{a.deadline}</td>
                        <td className="px-3 py-2 capitalize">
                          <Badge variant={a.status === "approved" ? "default" : a.status === "overdue" || a.status === "rejected" ? "destructive" : "secondary"}>
                            {a.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-3 py-2">{a.completed_at ? new Date(a.completed_at).toLocaleDateString() : "—"}</td>
                        <td className="px-3 py-2">{a.status === "approved" ? a.course?.fixed_credits ?? 0 : "—"}</td>
                        <td className="px-3 py-2">{a.course?.fees?.course_fee_amount ?? "—"}</td>
                        <td className="px-3 py-2 capitalize">{a.course?.fees?.purchase_status?.replace(/_/g, " ") ?? "—"}</td>
                        <td className="px-3 py-2">{a.course?.fees?.vendor_invoice_ref ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </CardContent>
    </Card>
  );
}

function SkillTable({ skills }: { skills: any[] }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-muted-foreground">
        <tr><th className="pb-2">Skill</th><th className="pb-2">Family</th><th className="pb-2">Score</th><th className="pb-2">Evidence</th><th className="pb-2">Last Earned</th></tr>
      </thead>
      <tbody>
        {skills.map((s) => (
          <tr key={s.skill_name} className="border-t">
            <td className="py-2 font-medium">{s.skill_name}</td>
            <td className="py-2 text-muted-foreground">{s.skill_family ?? "—"}</td>
            <td className="py-2">{Number(s.score).toFixed(1)}</td>
            <td className="py-2">{s.evidence_count}</td>
            <td className="py-2 text-muted-foreground">{s.last_earned_at ? new Date(s.last_earned_at).toLocaleDateString() : "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LedgerTable({ rows }: { rows: any[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No ledger entries yet.</p>;
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-muted-foreground">
        <tr><th className="pb-2">Date</th><th className="pb-2">Course</th><th className="pb-2">Type</th><th className="pb-2">Credits</th><th className="pb-2">Note</th></tr>
      </thead>
      <tbody>
        {rows.map((r: any) => (
          <tr key={r.id} className="border-t">
            <td className="py-2 text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</td>
            <td className="py-2">{r.course?.name ?? "—"}</td>
            <td className="py-2 capitalize">{r.txn_type}</td>
            <td className={`py-2 font-semibold ${r.credits >= 0 ? "text-green-600" : "text-destructive"}`}>
              {r.credits >= 0 ? "+" : ""}{r.credits}
            </td>
            <td className="py-2 text-muted-foreground text-xs">{r.note ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
