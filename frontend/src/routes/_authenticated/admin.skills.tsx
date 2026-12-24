import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Plus,
  Library,
  Trash2,
  Target,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  Search,
  Eye,
  MoreVertical,
  Pencil,
  Award,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/skills")({
  component: AdminSkills,
});

function AdminSkills() {
  const { isAdmin, isManager } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [editSkill, setEditSkill] = useState<any | null>(null);

  const { data: skills, isLoading } = useQuery({
    queryKey: ["admin-skills"],
    queryFn: () => apiFetch<any[]>("/api/skills-catalog"),
  });

  if (!isAdmin && !isManager) return <p className="text-sm text-muted-foreground">Authorized roles only.</p>;

  async function remove(id: string) {
    if (!confirm("Are you sure you want to delete this skill?")) return;
    try {
      await apiFetch(`/api/skills-catalog/${id}`, { method: "DELETE" });
      toast.success("Skill deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-skills"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to delete skill");
    }
  }

  const filteredSkills = (skills ?? []).filter((s: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.family?.toLowerCase().includes(q) ||
      s.category?.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-page-title">Skills & Competency</h1>
          <p className="text-muted-foreground">Manage the skill catalog, view course mappings, and define role competency requirements.</p>
        </div>
        {(isAdmin || isManager) && <NewSkillDialog onCreated={() => qc.invalidateQueries({ queryKey: ["admin-skills"] })} />}
      </div>

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog"><Library className="mr-2 h-4 w-4" />Skill Catalog</TabsTrigger>
          <TabsTrigger value="matrix"><Target className="mr-2 h-4 w-4" />Competency Matrix</TabsTrigger>
          <TabsTrigger value="gap"><TrendingUp className="mr-2 h-4 w-4" />Team Gap Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="mt-6 space-y-6">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search skills by name, family, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {isLoading && <p className="text-sm text-muted-foreground">Loading skills...</p>}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredSkills.map((s: any) => (
              <Card key={s.id} className="flex flex-col justify-between hover:border-primary/40 hover:shadow-xs transition-all border rounded-xl">
                <CardHeader className="pb-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Library className="w-4 h-4 text-primary shrink-0" />
                      <h3 className="font-semibold text-base leading-snug line-clamp-1 text-foreground" title={s.name}>
                        {s.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {s.evidence_required !== false ? (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-medium">
                          Evidence Required
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-medium">
                          No Evidence
                        </Badge>
                      )}
                      {!s.is_active && <Badge variant="destructive" className="text-[10px]">Inactive</Badge>}
                    </div>
                  </div>
                  <CardDescription className="line-clamp-2 min-h-[2rem] text-xs">
                    {s.description || "Core competency defined in the skill catalog."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3.5 pt-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {(s.family || s.category) && (
                      <Badge variant="secondary" className="text-[11px] font-medium capitalize">
                        {s.family || s.category}
                      </Badge>
                    )}
                    {s.category && s.family && s.category !== s.family && (
                      <Badge variant="outline" className="text-[11px] capitalize">
                        {s.category}
                      </Badge>
                    )}
                    <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300 font-medium text-[11px]">
                      <Award className="h-3 w-3 mr-1 inline" /> {s.credits ?? 10} Credits
                    </Badge>
                    <Badge variant="outline" className="font-medium text-[11px]">
                      <BookOpen className="h-3 w-3 mr-1 inline" /> {s.course_count || 0} {s.course_count === 1 ? "Course" : "Courses"}
                    </Badge>
                  </div>

                  {/* Footer: View Skill Button + More Actions Dropdown */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t">
                    <Button asChild size="sm" variant="default" className="flex-1 gap-1.5 text-xs h-8">
                      <Link to="/skills/$skillId" params={{ skillId: s.id }}>
                        <Eye className="h-3.5 w-3.5" /> View Skill
                      </Link>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                          <MoreVertical className="h-4 w-4" />
                          <span className="sr-only">More actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => navigate({ to: "/skills/$skillId", params: { skillId: s.id } })}>
                          <Eye className="mr-2 h-4 w-4" /> View Skill
                        </DropdownMenuItem>
                        {(isAdmin || isManager) && (
                          <DropdownMenuItem onClick={() => setEditSkill(s)}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit Skill
                          </DropdownMenuItem>
                        )}
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => remove(s.id)} className="text-destructive focus:text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" /> Delete Skill
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {!isLoading && filteredSkills.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                {search ? "No skills match your search query." : "No skills defined in the catalog yet."}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="matrix" className="mt-6">
          <CompetencyMatrixTab />
        </TabsContent>

        <TabsContent value="gap" className="mt-6">
          <TeamGapTab />
        </TabsContent>
      </Tabs>

      {/* Controlled Edit Skill Dialog */}
      {editSkill && (
        <EditSkillDialog
          skill={editSkill}
          open={!!editSkill}
          onOpenChange={(open) => {
            if (!open) setEditSkill(null);
          }}
          trigger={null}
          onUpdated={() => {
            setEditSkill(null);
            qc.invalidateQueries({ queryKey: ["admin-skills"] });
          }}
        />
      )}
    </div>
  );
}

function ViewMappedCoursesDialog({ skill }: { skill: any }) {
  const [open, setOpen] = useState(false);
  const { data: courses, isLoading } = useQuery({
    queryKey: ["skill-courses", skill.id],
    enabled: open,
    queryFn: () => apiFetch<any[]>(`/api/skills-catalog/${skill.id}/courses`),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Courses ({skill.course_count || 0})</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            Courses Mapped to "{skill.name}"
          </DialogTitle>
          <DialogDescription>
            These courses in the course catalog impact and level up this skill upon approval.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading mapped courses...</p>
        ) : (courses ?? []).length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground border rounded-lg p-6 bg-muted/20">
            <p className="font-medium text-foreground mb-1">No courses mapped yet</p>
            <p>To map courses to this skill, open Manage Courses, edit a course, and select "{skill.name}" in the Mapped Skills section.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(courses ?? []).map((c: any) => (
              <div key={c.id} className="flex items-center justify-between p-3 border rounded-xl bg-card hover:bg-muted/30 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{c.name}</p>
                    <Badge variant={c.is_published ? "default" : "secondary"} className="text-[10px]">
                      {c.is_published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{c.course_category?.replace("_", " ")}</span>
                    <span>•</span>
                    <span className="capitalize">{c.course_type?.replace("_", " ")}</span>
                    <span>•</span>
                    <span>{c.fixed_credits} Credits</span>
                    <span>•</span>
                    <span>{c.duration_days} Days</span>
                  </div>
                </div>

                <div className="text-right">
                  <Badge variant="outline" className="bg-primary/5 border-primary/30 text-primary font-semibold">
                    +{c.level_gain} Level (wt: {c.weightage}×)
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const ROLES = ["admin", "manager", "employee", "intern"];
const LEVELS = [1, 2, 3, 4];

function CompetencyMatrixTab() {
  const qc = useQueryClient();
  const [filterRole, setFilterRole] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ role: "employee", skill_name: "", required_level: 2, weightage: 1.0 });

  const { data: matrix } = useQuery({
    queryKey: ["competency-matrix", filterRole],
    queryFn: () => apiFetch<any[]>(`/api/competency${filterRole !== "all" ? `?role=${filterRole}` : ""}`),
  });

  const { data: skills } = useQuery({
    queryKey: ["admin-skills"],
    queryFn: () => apiFetch<any[]>("/api/skills-catalog"),
  });

  const create = useMutation({
    mutationFn: () => apiFetch("/api/competency", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      toast.success("Competency requirement added");
      setOpen(false);
      setForm({ role: "employee", skill_name: "", required_level: 2, weightage: 1.0 });
      qc.invalidateQueries({ queryKey: ["competency-matrix"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/competency/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["competency-matrix"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label className="text-sm">Filter role:</Label>
          <Select value={filterRole} onValueChange={setFilterRole}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ROLES.map((r) => <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" />Add Requirement</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Role Competency Requirement</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Skill</Label>
                <Select value={form.skill_name} onValueChange={(v) => setForm({ ...form, skill_name: v })}>
                  <SelectTrigger><SelectValue placeholder="Pick from Skill Catalog" /></SelectTrigger>
                  <SelectContent>
                    {(skills ?? []).map((s: any) => (
                      <SelectItem key={s.id} value={s.name}>{s.name} ({s.family || "General"})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Required Level (1-4)</Label>
                  <Select value={String(form.required_level)} onValueChange={(v) => setForm({ ...form, required_level: Number(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {LEVELS.map((l) => <SelectItem key={l} value={String(l)}>Level {l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Weightage (1.0-5.0)</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="5.0"
                    value={form.weightage}
                    onChange={(e) => setForm({ ...form, weightage: parseFloat(e.target.value) || 1.0 })}
                  />
                </div>
              </div>
              <Button onClick={() => create.mutate()} disabled={!form.skill_name || create.isPending} className="w-full">
                {create.isPending ? "Saving..." : "Save Requirement"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Skill</th>
                <th className="px-4 py-3">Required Level</th>
                <th className="px-4 py-3">Weightage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(matrix ?? []).map((row: any) => (
                <tr key={row.id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium capitalize">{row.role}</td>
                  <td className="px-4 py-3">{row.skill_name}</td>
                  <td className="px-4 py-3">Level {row.required_level}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.weightage}×</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="icon" variant="ghost" onClick={() => remove.mutate(row.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
              {(matrix ?? []).length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No competency requirements configured for this role.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function TeamGapTab() {
  const [selectedUser, setSelectedUser] = useState<string>("");

  const { data: users } = useQuery({
    queryKey: ["gap-users"],
    queryFn: () => apiFetch<any[]>("/api/users"),
  });

  const { data: userGap, isLoading: gapLoading } = useQuery({
    queryKey: ["user-gap", selectedUser],
    enabled: !!selectedUser,
    queryFn: () => apiFetch<any>(`/api/competency/gap/${selectedUser}`),
  });

  function statusColor(status: string) {
    if (status === "exceeds") return "text-green-600 font-semibold";
    if (status === "meets") return "text-blue-600";
    if (status === "partial") return "text-amber-600";
    return "text-destructive font-semibold";
  }

  function statusIcon(status: string) {
    if (status === "exceeds" || status === "meets") return <CheckCircle2 className="h-4 w-4 text-green-600 inline mr-1" />;
    return <AlertCircle className="h-4 w-4 text-destructive inline mr-1" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Label>Select Employee:</Label>
        <Select value={selectedUser} onValueChange={setSelectedUser}>
          <SelectTrigger className="w-64"><SelectValue placeholder="Choose employee..." /></SelectTrigger>
          <SelectContent>
            {(users ?? []).map((u: any) => (
              <SelectItem key={u.id} value={u.id}>
                {u.full_name || u.email} ({u.roles?.join(", ") || "employee"})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {gapLoading && <p className="text-sm text-muted-foreground">Calculating competency gaps...</p>}

      {userGap && (
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle>{userGap.user_name}</CardTitle>
                <CardDescription>Role: <span className="capitalize font-medium">{userGap.role}</span></CardDescription>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold">{userGap.overall_readiness_pct}%</span>
                <p className="text-xs text-muted-foreground">Role Readiness</p>
              </div>
            </div>
            <Progress value={userGap.overall_readiness_pct} className="h-2 mt-2" />
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="border-b text-left text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="pb-2">Skill</th>
                  <th className="pb-2">Required</th>
                  <th className="pb-2">Current</th>
                  <th className="pb-2">Gap</th>
                  <th className="pb-2">Weight</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {userGap.items.map((item: any) => (
                  <tr key={item.skill_name} className="border-t">
                    <td className="py-2 font-medium">{item.skill_name}</td>
                    <td className="py-2">Level {item.required_level}</td>
                    <td className="py-2">{item.current_score.toFixed(1)}</td>
                    <td className={`py-2 font-semibold ${item.gap > 0 ? "text-destructive" : "text-green-600"}`}>
                      {item.gap > 0 ? `-${item.gap.toFixed(1)}` : "✓"}
                    </td>
                    <td className="py-2 text-muted-foreground">{item.weightage}×</td>
                    <td className="py-2">
                      <span className={`flex items-center gap-1 ${statusColor(item.status)}`}>
                        {statusIcon(item.status)}
                        <span className="capitalize">{item.status}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function NewSkillDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    family: "",
    category: "",
    description: "",
    credits: 10,
    evidence_required: true,
    proficiency_levels: ["beginner", "intermediate", "advanced", "expert"],
    is_active: true,
  });

  const create = useMutation({
    mutationFn: async () => {
      await apiFetch("/api/skills-catalog", { method: "POST", body: JSON.stringify(form) });
    },
    onSuccess: () => {
      toast.success("Skill added to catalog");
      setOpen(false);
      setForm({
        name: "",
        family: "",
        category: "",
        description: "",
        credits: 10,
        evidence_required: true,
        proficiency_levels: ["beginner", "intermediate", "advanced", "expert"],
        is_active: true,
      });
      onCreated();
    },
    onError: (e: any) => toast.error(e.message || "Failed to create skill"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5"><Plus className="h-4 w-4" />New Skill</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Skill to Catalog</DialogTitle>
          <DialogDescription>Define a reusable skill that can be mapped to multiple courses and competency profiles.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <Label>Skill Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Python, SQL, Machine Learning" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Family</Label>
              <Input value={form.family} onChange={(e) => setForm({ ...form, family: e.target.value })} placeholder="e.g. Technical, Soft" />
            </div>
            <div>
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Backend, Database" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Predefined Credits *</Label>
              <Input
                type="number"
                min={0}
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                placeholder="10"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief summary" />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1 border-t">
            <input
              type="checkbox"
              id="new_skill_evidence_required"
              checked={form.evidence_required}
              onChange={(e) => setForm({ ...form, evidence_required: e.target.checked })}
              className="rounded"
            />
            <Label htmlFor="new_skill_evidence_required" className="text-xs cursor-pointer">
              Evidence Required (Learners must submit verification evidence to complete this skill)
            </Label>
          </div>

          <Button onClick={() => create.mutate()} disabled={!form.name.trim() || create.isPending} className="w-full">
            {create.isPending ? "Creating..." : "Save to Catalog"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditSkillDialog({
  skill,
  onUpdated,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: {
  skill: any;
  onUpdated: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = (val: boolean) => {
    if (isControlled) {
      controlledOnOpenChange?.(val);
    } else {
      setInternalOpen(val);
    }
  };

  const [form, setForm] = useState({
    name: skill?.name || "",
    family: skill?.family || "",
    category: skill?.category || "",
    description: skill?.description || "",
    credits: skill?.credits ?? 10,
    evidence_required: skill?.evidence_required ?? true,
    is_active: skill?.is_active ?? true,
  });

  useEffect(() => {
    if (skill) {
      setForm({
        name: skill.name || "",
        family: skill.family || "",
        category: skill.category || "",
        description: skill.description || "",
        credits: skill.credits ?? 10,
        evidence_required: skill.evidence_required ?? true,
        is_active: skill.is_active ?? true,
      });
    }
  }, [skill]);

  const update = useMutation({
    mutationFn: async () => {
      if (!skill?.id) return;
      await apiFetch(`/api/skills-catalog/${skill.id}`, { method: "PATCH", body: JSON.stringify(form) });
    },
    onSuccess: () => {
      toast.success("Skill updated successfully");
      setOpen(false);
      onUpdated();
    },
    onError: (e: any) => toast.error(e.message || "Failed to update skill"),
  });

  if (!skill) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        <DialogTrigger asChild>
          {trigger || <Button size="sm" variant="outline">Edit</Button>}
        </DialogTrigger>
      )}
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Skill</DialogTitle>
          <DialogDescription>Modify catalog details for "{skill.name}".</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <Label>Skill Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Family</Label>
              <Input value={form.family} onChange={(e) => setForm({ ...form, family: e.target.value })} />
            </div>
            <div>
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Predefined Credits *</Label>
              <Input
                type="number"
                min={0}
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-1 border-t">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`evidence_required_${skill.id}`}
                checked={form.evidence_required}
                onChange={(e) => setForm({ ...form, evidence_required: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor={`evidence_required_${skill.id}`} className="text-xs cursor-pointer">
                Evidence Required (Submission mandatory for verification)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`is_active_${skill.id}`}
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor={`is_active_${skill.id}`} className="text-xs cursor-pointer">Active in catalog</Label>
            </div>
          </div>

          <Button onClick={() => update.mutate()} disabled={!form.name.trim() || update.isPending} className="w-full">
            {update.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
