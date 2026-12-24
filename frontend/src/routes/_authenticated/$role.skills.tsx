import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/$role/skills")({
  component: SkillsPage,
});

type SkillRow = {
  user_id: string;
  skill_name: string;
  score: number;
  skill_family: string | null;
  skill_category: string | null;
  evidence_count: number;
  last_earned_at: string | null;
};

const RAG_COLOR = (pct: number) => {
  if (pct >= 80) return "text-green-600 bg-green-50 border-green-200";
  if (pct >= 40) return "text-amber-600 bg-amber-50 border-amber-200";
  return "text-red-600 bg-red-50 border-red-200";
};

const RAG_LABEL = (pct: number) => {
  if (pct >= 80) return "Green";
  if (pct >= 40) return "Amber";
  return "Red";
};

function SkillsPage() {
  const { user, isAdmin, isManager } = useAuth();
  const [familyFilter, setFamilyFilter] = useState("all");

  const { data: skills, isLoading } = useQuery({
    queryKey: ["my-skills", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<SkillRow[]>("/api/reports/skills"),
  });

  const { data: teamSkills } = useQuery({
    queryKey: ["team-skills"],
    enabled: isAdmin || isManager,
    queryFn: () => apiFetch<SkillRow[]>("/api/reports/team-skills"),
  });

  const { data: gap } = useQuery({
    queryKey: ["my-gap", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<any>(`/api/competency/gap/${user!.id}`),
  });

  const families = Array.from(new Set((skills ?? []).map((s) => s.skill_family).filter(Boolean)));
  const filtered = familyFilter === "all" ? (skills ?? []) : (skills ?? []).filter((s) => s.skill_family === familyFilter);
  const max = Math.max(1, ...filtered.map((s) => Number(s.score)));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Competency Matrix</h1>
        <p className="text-muted-foreground">Skills earned through approved evidence with RAG status.</p>
      </div>

      {/* My Skills */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>My Skills</CardTitle>
            <CardDescription>Based on approved evidence across all courses</CardDescription>
          </div>
          {families.length > 0 && (
            <Select value={familyFilter} onValueChange={setFamilyFilter}>
              <SelectTrigger className="w-44"><SelectValue placeholder="All families" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All families</SelectItem>
                {families.map((f) => <SelectItem key={f!} value={f!}>{f}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!isLoading && filtered.length === 0 && (
            <p className="text-sm text-muted-foreground">No skills earned yet. Complete a course to start building your profile.</p>
          )}
          {filtered.map((s) => {
            const pct = Math.round((Number(s.score) / max) * 100);
            return (
              <div key={s.skill_name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{s.skill_name}</span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${RAG_COLOR(pct)}`}>
                      {RAG_LABEL(pct)}
                    </span>
                  </div>
                  <span className="text-muted-foreground">
                    Score {Number(s.score).toFixed(1)} · {s.evidence_count} evidence
                  </span>
                </div>
                <Progress value={pct} className="h-2" />
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {s.skill_family && <Badge variant="outline">{s.skill_family}</Badge>}
                  {s.skill_category && <Badge variant="outline">{s.skill_category}</Badge>}
                  {s.last_earned_at && (
                    <span className="text-muted-foreground">Last earned {new Date(s.last_earned_at).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Required skills vs current — readiness */}
      {gap && (gap.items?.length ?? 0) > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Required Skills &amp; Readiness</CardTitle>
              <CardDescription>Competency requirements for your role vs current level</CardDescription>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">{Math.round(gap.overall_readiness_pct ?? 0)}%</p>
              <p className="text-xs text-muted-foreground">overall readiness</p>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {gap.items.map((it: any) => {
                const met = it.gap <= 0;
                const pct = Math.min(100, Math.round(((it.current_score ?? 0) / Math.max(1, it.required_level)) * 100));
                return (
                  <div key={it.skill_name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{it.skill_name}</span>
                        <Badge variant={met ? "default" : "outline"} className={met ? "bg-green-600" : ""}>
                          {met ? "Met" : it.status === "missing" ? "Missing" : "Partial"}
                        </Badge>
                        {it.weightage > 1 && <Badge variant="secondary">weight {it.weightage}</Badge>}
                      </div>
                      <span className="text-muted-foreground">
                        Level {Number(it.current_score ?? 0).toFixed(1)} / {it.required_level}
                      </span>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gap Summary */}
      {!isLoading && filtered.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Skill Gap Summary</CardTitle>
            <CardDescription>RAG distribution of your current competencies</CardDescription>
          </CardHeader>
          <CardContent>
            <GapSummary skills={filtered} max={max} />
          </CardContent>
        </Card>
      )}

      {/* Org / Team Coverage — admin/manager only */}
      {(isAdmin || isManager) && (
        <Card>
          <CardHeader>
            <CardTitle>Organization Coverage Heatmap</CardTitle>
            <CardDescription>Skill distribution across the {isAdmin ? "organization" : "team"}</CardDescription>
          </CardHeader>
          <CardContent>
            <SkillCoverage rows={teamSkills ?? []} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function GapSummary({ skills, max }: { skills: SkillRow[]; max: number }) {
  const green = skills.filter((s) => (Number(s.score) / max) * 100 >= 80).length;
  const amber = skills.filter((s) => { const p = (Number(s.score) / max) * 100; return p >= 40 && p < 80; }).length;
  const red = skills.filter((s) => (Number(s.score) / max) * 100 < 40).length;
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-center">
        <p className="text-3xl font-bold text-green-600">{green}</p>
        <p className="text-sm font-medium text-green-700">Strong</p>
        <p className="text-xs text-green-600">≥80% of max score</p>
      </div>
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center">
        <p className="text-3xl font-bold text-amber-600">{amber}</p>
        <p className="text-sm font-medium text-amber-700">Developing</p>
        <p className="text-xs text-amber-600">40–79% of max score</p>
      </div>
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
        <p className="text-3xl font-bold text-red-600">{red}</p>
        <p className="text-sm font-medium text-red-700">Gap</p>
        <p className="text-xs text-red-600">&lt;40% of max score</p>
      </div>
    </div>
  );
}

function SkillCoverage({ rows }: { rows: SkillRow[] }) {
  const map = new Map<string, { holders: number; total: number; family: string | null }>();
  rows.forEach((r) => {
    const cur = map.get(r.skill_name) ?? { holders: 0, total: 0, family: r.skill_family };
    cur.holders += 1;
    cur.total += Number(r.score);
    map.set(r.skill_name, cur);
  });
  const list = Array.from(map.entries()).sort((a, b) => b[1].holders - a[1].holders);
  if (list.length === 0) return <p className="text-sm text-muted-foreground">No team data yet.</p>;
  const maxHolders = Math.max(1, ...list.map(([, v]) => v.holders));
  return (
    <div className="space-y-3">
      {list.map(([name, v]) => {
        const pct = Math.round((v.holders / maxHolders) * 100);
        return (
          <div key={name} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium">{name}</span>
                {v.family && <Badge variant="outline" className="text-xs">{v.family}</Badge>}
              </div>
              <span className="text-muted-foreground">{v.holders} holder{v.holders !== 1 ? "s" : ""} · avg {(v.total / v.holders).toFixed(1)}</span>
            </div>
            <Progress value={pct} className="h-2" />
          </div>
        );
      })}
    </div>
  );
}
