import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import {
  Plus,
  Map,
  Trash2,
  ArrowUp,
  ArrowDown,
  UserPlus,
  Library,
  Search,
  Eye,
  X,
  BookOpen,
  Layers,
  CheckCircle2,
  MoreVertical,
  Pencil,
  Users,
  Clock,
  Award,
  Sparkles,
} from "lucide-react";
import { AssignedUsersDialog } from "@/components/AssignedUsersDialog";

export const Route = createFileRoute("/_authenticated/admin/pathways")({
  component: AdminPathways,
});

interface SelectedPathwayCourse {
  course_id: string;
  course_name?: string;
  fixed_credits?: number;
  duration_days?: number;
  skills?: any[];
  is_optional: boolean;
}

function AdminPathways() {
  const { isAdmin, isManager } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");

  // Controlled states for dialogs
  const [assignPathway, setAssignPathway] = useState<any | null>(null);
  const [assignedUsersPathway, setAssignedUsersPathway] = useState<any | null>(null);
  const [editPathway, setEditPathway] = useState<any | null>(null);

  const { data: pathways, isLoading } = useQuery({
    queryKey: ["admin-pathways"],
    queryFn: () => apiFetch<any[]>("/api/pathways"),
  });

  if (!isAdmin && !isManager) return <p className="text-sm text-muted-foreground">Authorized roles only.</p>;

  async function remove(id: string) {
    if (!confirm("Are you sure you want to delete this pathway?")) return;
    try {
      await apiFetch(`/api/pathways/${id}`, { method: "DELETE" });
      toast.success("Pathway deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-pathways"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to delete pathway");
    }
  }

  const filteredPathways = (pathways ?? []).filter((p: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.target_role?.toLowerCase().includes(q) ||
      p.target_department?.toLowerCase().includes(q) ||
      (p.covered_skills ?? []).some((s: string) => s.toLowerCase().includes(q)) ||
      (p.courses ?? []).some((c: any) => c.course?.name?.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-page-title">Learning Pathways</h1>
          <p className="text-muted-foreground">
            Structure courses into sequential learning pathways, view covered skills, and assign to employees or teams.
          </p>
        </div>
        {(isAdmin || isManager) && <NewPathwayDialog onCreated={() => qc.invalidateQueries({ queryKey: ["admin-pathways"] })} />}
      </div>

      {/* Search Bar */}
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by pathway, course, or skill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading learning pathways...</p>}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredPathways.map((p: any) => {
          const totalCredits = (p.courses ?? []).reduce((acc: number, c: any) => acc + (c.course?.fixed_credits || 0), 0);
          return (
            <Card key={p.id} className="flex flex-col justify-between hover:border-primary/40 hover:shadow-xs transition-all border rounded-xl">
              <CardHeader className="pb-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Map className="w-4 h-4 text-primary shrink-0" />
                    <h3 className="font-semibold text-base leading-snug line-clamp-1 text-foreground" title={p.name}>
                      {p.name}
                    </h3>
                  </div>
                  <Badge variant={p.is_published ? "default" : "secondary"} className="text-[10px] font-medium shrink-0">
                    {p.is_published ? "Published" : "Draft"}
                  </Badge>
                </div>
                <CardDescription className="line-clamp-2 min-h-[2rem] text-xs">
                  {p.description || "Structured sequential learning journey to build verified competencies."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3.5 pt-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <Badge variant="outline" className="font-medium text-foreground text-[11px]">
                    <BookOpen className="h-3 w-3 mr-1 inline" /> {p.courses?.length ?? 0} Courses
                  </Badge>
                  <Badge variant="outline" className="font-medium text-blue-600 dark:text-blue-400 text-[11px]">
                    <Sparkles className="h-3 w-3 mr-1 inline" /> {(p.covered_skills ?? []).length} Skills
                  </Badge>
                  <Badge variant="secondary" className="font-semibold text-primary text-[11px]">
                    <Award className="h-3 w-3 mr-1 inline" /> {totalCredits} Total Credits
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    <Clock className="h-3 w-3 mr-1 inline" /> {p.estimated_duration_days || 30} Days
                  </Badge>
                  {p.difficulty_level && (
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {p.difficulty_level}
                    </Badge>
                  )}
                </div>

                {/* Footer: View Pathway Button + More Actions Dropdown */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t">
                  <Button asChild size="sm" variant="default" className="flex-1 gap-1.5 text-xs h-8">
                    <Link to="/pathways/$pathwayId" params={{ pathwayId: p.id }}>
                      <Map className="h-3.5 w-3.5" /> View Pathway
                    </Link>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                        <MoreVertical className="h-4 w-4" />
                        <span className="sr-only">More actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => navigate({ to: "/pathways/$pathwayId", params: { pathwayId: p.id } })}>
                        <Eye className="mr-2 h-4 w-4" /> View Pathway
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setAssignPathway(p)}>
                        <UserPlus className="mr-2 h-4 w-4" /> Assign Pathway
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setAssignedUsersPathway(p)}>
                        <Users className="mr-2 h-4 w-4" /> Assigned Users
                      </DropdownMenuItem>
                      {(isAdmin || isManager) && (
                        <DropdownMenuItem onClick={() => setEditPathway(p)}>
                          <Pencil className="mr-2 h-4 w-4" /> Edit Pathway
                        </DropdownMenuItem>
                      )}
                      {isAdmin && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => remove(p.id)} className="text-destructive focus:text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete Pathway
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!isLoading && filteredPathways.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {search ? "No pathways match your search." : "No learning pathways created yet. Click 'New Pathway' to get started."}
          </CardContent>
        </Card>
      )}

      {/* Controlled Action Dialogs */}
      {assignPathway && (
        <AssignPathwayDialog
          pathway={assignPathway}
          open={!!assignPathway}
          onOpenChange={(v) => !v && setAssignPathway(null)}
          trigger={null}
        />
      )}
      {assignedUsersPathway && (
        <AssignedUsersDialog
          pathwayId={assignedUsersPathway.id}
          open={!!assignedUsersPathway}
          onOpenChange={(v) => !v && setAssignedUsersPathway(null)}
          trigger={null}
        />
      )}
      {editPathway && (
        <EditPathwayDialog
          pathway={editPathway}
          open={!!editPathway}
          onOpenChange={(v) => !v && setEditPathway(null)}
          trigger={null}
          onUpdated={() => qc.invalidateQueries({ queryKey: ["admin-pathways"] })}
        />
      )}
    </div>
  );
}

function ViewPathwayStructureDialog({ pathway }: { pathway: any }) {
  const [open, setOpen] = useState(false);
  const totalCredits = (pathway.courses ?? []).reduce((acc: number, c: any) => acc + (c.course?.fixed_credits || 0), 0);
  const totalDuration = (pathway.courses ?? []).reduce((acc: number, c: any) => acc + (c.course?.duration_days || 0), 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1">
          <Eye className="h-3.5 w-3.5" /> View Structure
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="text-lg flex items-center gap-2">
              <Map className="h-5 w-5 text-primary" />
              {pathway.name}
            </DialogTitle>
            <Badge variant={pathway.is_published ? "default" : "secondary"}>
              {pathway.is_published ? "Published" : "Draft"}
            </Badge>
          </div>
          <DialogDescription>{pathway.description || "Structured learning journey."}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Pathway Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-muted/30 border text-xs">
            <div>
              <span className="text-muted-foreground block">Curriculum Courses</span>
              <span className="font-semibold text-sm">{pathway.courses?.length || 0} Modules</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Skills Impacted</span>
              <span className="font-semibold text-sm text-primary">{(pathway.covered_skills ?? []).length} Skills</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Total Credits</span>
              <span className="font-semibold text-sm text-emerald-600 dark:text-emerald-400">{totalCredits} Credits</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Target Timeline</span>
              <span className="font-semibold text-sm">{pathway.estimated_duration_days} Days ({totalDuration} course days)</span>
            </div>
          </div>

          {/* Covered Skills */}
          <div className="rounded-xl border p-3.5 space-y-2 bg-card">
            <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
              <Library className="h-3.5 w-3.5 text-primary" />
              Comprehensive Skills Profile ({(pathway.covered_skills ?? []).length})
            </h4>
            {(pathway.covered_skills ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground italic">No skills currently mapped to this pathway's courses.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {pathway.covered_skills.map((sk: string) => (
                  <Badge key={sk} variant="secondary" className="text-xs">
                    {sk}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Sequential Structure Timeline */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
              <Layers className="h-3.5 w-3.5 text-primary" />
              Complete Learning Pathway Structure & Sequence
            </h4>

            {(pathway.courses ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-6 text-center border rounded-xl">
                No courses added to this pathway yet.
              </p>
            ) : (
              <div className="space-y-3 relative before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-muted before:z-0">
                {pathway.courses.map((pc: any, index: number) => {
                  const course = pc.course;
                  const skills = course?.skills || [];
                  const isEvidenceReq = course?.certificate_required !== false;

                  return (
                    <div key={pc.id || index} className="relative z-10 flex gap-3.5 rounded-xl border bg-card p-3.5 shadow-xs hover:border-primary/40 transition-colors">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-2xs">
                        {pc.sequence_order || index + 1}
                      </div>

                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h5 className="font-semibold text-sm flex items-center gap-2">
                              {course?.name || "Unknown Course"}
                              {pc.is_optional && (
                                <Badge variant="secondary" className="text-[10px] font-normal">Optional</Badge>
                              )}
                            </h5>
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {course?.description || "Course module in learning sequence"}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <Badge variant="outline" className="font-semibold text-primary text-xs">
                              {course?.fixed_credits || 0} Credits
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {course?.duration_days || 1} Days
                            </Badge>
                            {isEvidenceReq ? (
                              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                Evidence Required
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                                Direct Completion
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Associated Skills for this step */}
                        {skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-dashed">
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1 mr-1">
                              Skills Gained:
                            </span>
                            {skills.map((s: any) => (
                              <Badge key={s.id || s.skill_name} variant="secondary" className="text-[11px] bg-muted/60">
                                {s.skill_name} <span className="text-primary font-medium ml-1">(+{s.level_gain} Lvl)</span>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Course Sequencing & Mapping Manager for Pathways
 */
function CourseSequencer({
  selectedCourses,
  onChange,
}: {
  selectedCourses: SelectedPathwayCourse[];
  onChange: (courses: SelectedPathwayCourse[]) => void;
}) {
  const [courseSearch, setCourseSearch] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");

  const { data: allCourses } = useQuery({
    queryKey: ["admin-courses-all-picker"],
    queryFn: () => apiFetch<any[]>("/api/courses/all"),
  });

  const availableCourses = (allCourses ?? []).filter(
    (c: any) => !selectedCourses.some((sc) => sc.course_id === c.id)
  );

  const filteredAvailable = availableCourses.filter((c: any) =>
    !courseSearch.trim() || c.name.toLowerCase().includes(courseSearch.toLowerCase())
  );

  const handleAddCourse = () => {
    if (!selectedCourseId) return;
    const cObj = (allCourses ?? []).find((c: any) => c.id === selectedCourseId);
    if (!cObj) return;

    if (selectedCourses.some((sc) => sc.course_id === cObj.id)) {
      toast.error("This course is already in the pathway");
      return;
    }

    onChange([
      ...selectedCourses,
      {
        course_id: cObj.id,
        course_name: cObj.name,
        fixed_credits: cObj.fixed_credits,
        duration_days: cObj.duration_days,
        skills: cObj.skills || [],
        is_optional: false,
      },
    ]);
    setSelectedCourseId("");
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    const items = [...selectedCourses];
    const temp = items[index - 1];
    items[index - 1] = items[index];
    items[index] = temp;
    onChange(items);
  };

  const moveDown = (index: number) => {
    if (index === selectedCourses.length - 1) return;
    const items = [...selectedCourses];
    const temp = items[index + 1];
    items[index + 1] = items[index];
    items[index] = temp;
    onChange(items);
  };

  const toggleOptional = (index: number) => {
    const items = [...selectedCourses];
    items[index] = { ...items[index], is_optional: !items[index].is_optional };
    onChange(items);
  };

  const handleRemoveCourse = (index: number) => {
    onChange(selectedCourses.filter((_, i) => i !== index));
  };

  // Compute union of covered skills from selected courses
  const previewSkills = useMemo(() => {
    const seen = new Set<string>();
    selectedCourses.forEach((sc) => {
      (sc.skills ?? []).forEach((s: any) => {
        if (s.skill_name) seen.add(s.skill_name);
      });
    });
    return Array.from(seen);
  }, [selectedCourses]);

  return (
    <div className="rounded-xl border border-slate-200 bg-muted/20 p-4 space-y-3 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <Label className="font-semibold text-sm flex items-center gap-1.5">
          <Layers className="h-4 w-4 text-primary" />
          Mapped Curriculum Modules ({selectedCourses.length})
        </Label>
        <span className="text-xs text-muted-foreground">Order determines learner sequence</span>
      </div>

      {/* Add Course Selector */}
      <div className="flex gap-2 items-center">
        <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
          <SelectTrigger className="flex-1 bg-white dark:bg-slate-800">
            <SelectValue placeholder="Select course to add into sequence..." />
          </SelectTrigger>
          <SelectContent className="max-h-56">
            {availableCourses.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} ({c.fixed_credits} cr · {(c.skills ?? []).length} skills · {c.certificate_required !== false ? "Evidence Req" : "No Evidence"})
              </SelectItem>
            ))}
            {availableCourses.length === 0 && (
              <p className="p-2 text-xs text-muted-foreground text-center">
                All existing courses have already been added.
              </p>
            )}
          </SelectContent>
        </Select>

        <Button
          type="button"
          onClick={handleAddCourse}
          disabled={!selectedCourseId}
          size="sm"
          className="gap-1"
        >
          <Plus className="h-4 w-4" /> Add Step
        </Button>
      </div>

      {/* Ordered List with Move Up / Move Down */}
      {selectedCourses.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-3 text-center bg-white/60 dark:bg-slate-800/60 rounded-lg border border-dashed">
          No courses mapped to this pathway yet. Add courses above to build the sequence.
        </p>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pt-1">
          {selectedCourses.map((c, idx) => (
            <div
              key={c.course_id || idx}
              className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-800 border text-xs shadow-2xs"
            >
              <div className="flex items-center gap-2 truncate">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-white text-[10px] font-bold">
                  {idx + 1}
                </span>
                <span className="font-semibold truncate">{c.course_name || "Course"}</span>
                <span className="text-muted-foreground text-[11px] shrink-0">({c.fixed_credits || 0} cr)</span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleOptional(idx)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                    c.is_optional ? "bg-muted text-secondary-foreground" : "bg-primary/10 text-primary font-semibold"
                  }`}
                  title="Click to toggle required vs optional"
                >
                  {c.is_optional ? "Optional" : "Required"}
                </button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={idx === 0}
                  onClick={() => moveUp(idx)}
                  className="h-6 w-6 text-muted-foreground hover:text-foreground disabled:opacity-20"
                  title="Move Up in sequence"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={idx === selectedCourses.length - 1}
                  onClick={() => moveDown(idx)}
                  className="h-6 w-6 text-muted-foreground hover:text-foreground disabled:opacity-20"
                  title="Move Down in sequence"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveCourse(idx)}
                  className="h-6 w-6 text-muted-foreground hover:text-destructive"
                  title="Remove from pathway"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Preview of Covered Skills */}
      {previewSkills.length > 0 && (
        <div className="pt-2 border-t">
          <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1.5">
            <Library className="h-3.5 w-3.5 text-primary" />
            Skills automatically covered by these courses ({previewSkills.length}):
          </p>
          <div className="flex flex-wrap gap-1">
            {previewSkills.map((sk) => (
              <Badge key={sk} variant="secondary" className="text-[10px]">
                {sk}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NewPathwayDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    target_role: "",
    target_department: "",
    difficulty_level: "beginner",
    estimated_duration_days: 30,
    is_published: false,
  });

  const [selectedCourses, setSelectedCourses] = useState<SelectedPathwayCourse[]>([]);

  const create = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        courses: selectedCourses.map((c, idx) => ({
          course_id: c.course_id,
          sequence_order: idx + 1,
          is_optional: c.is_optional,
        })),
      };
      await apiFetch("/api/pathways", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      toast.success("Learning Pathway created successfully");
      setOpen(false);
      setSelectedCourses([]);
      onCreated();
    },
    onError: (e: any) => toast.error(e.message || "Failed to create pathway"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5"><Plus className="h-4 w-4" />New Pathway</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Learning Pathway</DialogTitle>
          <DialogDescription>Define a structured learning sequence and map courses from the catalog.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Pathway Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Full-Stack Engineer Pathway" />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Pathway objectives and target skills" />
            </div>

            <div>
              <Label>Target Role</Label>
              <Input value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })} placeholder="e.g. Software Engineer" />
            </div>
            <div>
              <Label>Target Department</Label>
              <Input value={form.target_department} onChange={(e) => setForm({ ...form, target_department: e.target.value })} placeholder="e.g. Engineering" />
            </div>

            <div>
              <Label>Difficulty Level</Label>
              <Select value={form.difficulty_level} onValueChange={(v) => setForm({ ...form, difficulty_level: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["beginner", "intermediate", "advanced", "expert"].map((l) => (
                    <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Estimated Duration (Days)</Label>
              <Input type="number" min={1} value={form.estimated_duration_days} onChange={(e) => setForm({ ...form, estimated_duration_days: +e.target.value })} />
            </div>
            <div className="flex items-center gap-2 col-span-2 pt-1">
              <input
                type="checkbox"
                id="is_published_new"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="is_published_new">Publish immediately (visible to learners in catalog)</Label>
            </div>
          </div>

          {/* Mapped Courses & Sequencing */}
          <CourseSequencer selectedCourses={selectedCourses} onChange={setSelectedCourses} />

          <Button onClick={() => create.mutate()} disabled={!form.name.trim() || create.isPending} className="w-full">
            {create.isPending ? "Creating..." : "Save Pathway"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditPathwayDialog({
  pathway,
  onUpdated,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: {
  pathway: any;
  onUpdated: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;
  const [form, setForm] = useState({
    name: pathway.name,
    description: pathway.description || "",
    target_role: pathway.target_role || "",
    target_department: pathway.target_department || "",
    difficulty_level: pathway.difficulty_level,
    estimated_duration_days: pathway.estimated_duration_days,
    is_published: pathway.is_published || false,
  });

  const [selectedCourses, setSelectedCourses] = useState<SelectedPathwayCourse[]>(() => {
    return (pathway.courses ?? []).map((c: any) => ({
      course_id: c.course_id,
      course_name: c.course?.name || "Course",
      fixed_credits: c.course?.fixed_credits || 0,
      duration_days: c.course?.duration_days || 1,
      skills: c.course?.skills || [],
      is_optional: c.is_optional || false,
    }));
  });

  const update = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        courses: selectedCourses.map((c, idx) => ({
          course_id: c.course_id,
          sequence_order: idx + 1,
          is_optional: c.is_optional,
        })),
      };
      await apiFetch(`/api/pathways/${pathway.id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      toast.success("Learning Pathway updated successfully");
      setOpen(false);
      onUpdated();
    },
    onError: (e: any) => toast.error(e.message || "Failed to update pathway"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">Edit</Button>
          </DialogTrigger>
        )
      )}
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Learning Pathway</DialogTitle>
          <DialogDescription>Modify curriculum sequence, courses, and pathway requirements.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Pathway Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div>
              <Label>Target Role</Label>
              <Input value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })} />
            </div>
            <div>
              <Label>Target Department</Label>
              <Input value={form.target_department} onChange={(e) => setForm({ ...form, target_department: e.target.value })} />
            </div>

            <div>
              <Label>Difficulty Level</Label>
              <Select value={form.difficulty_level} onValueChange={(v) => setForm({ ...form, difficulty_level: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["beginner", "intermediate", "advanced", "expert"].map((l) => (
                    <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Estimated Duration (Days)</Label>
              <Input type="number" min={1} value={form.estimated_duration_days} onChange={(e) => setForm({ ...form, estimated_duration_days: +e.target.value })} />
            </div>
            <div className="flex items-center gap-2 col-span-2 pt-1">
              <input
                type="checkbox"
                id="is_published_edit"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="is_published_edit">Published to learner catalog</Label>
            </div>
          </div>

          {/* Mapped Courses & Sequencing */}
          <CourseSequencer selectedCourses={selectedCourses} onChange={setSelectedCourses} />

          <Button onClick={() => update.mutate()} disabled={!form.name.trim() || update.isPending} className="w-full">
            {update.isPending ? "Updating..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AssignPathwayDialog({
  pathway,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: {
  pathway: any;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}) {
  const qc = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;
  const [mode, setMode] = useState<"user" | "team">("user");
  const [userId, setUserId] = useState("");
  const [team, setTeam] = useState("");
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + (pathway.estimated_duration_days || 30));
    return d.toISOString().slice(0, 10);
  });
  const [reason, setReason] = useState<string>("upskilling");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: users } = useQuery({
    queryKey: ["assignable-users-pathway"],
    enabled: open,
    queryFn: () => apiFetch<any[]>("/api/users"),
  });

  const teams = Array.from(new Set(((users ?? []) as any[]).flatMap((u) => [u.team, u.department]).filter(Boolean))) as string[];

  async function handleAssign() {
    setIsSubmitting(true);
    try {
      if (mode === "team") {
        if (!team) return;
        const res: any = await apiFetch("/api/assignments/team", {
          method: "POST",
          body: JSON.stringify({
            pathway_id: pathway.id,
            team,
            deadline,
            reason,
            source: "pathway",
          }),
        });
        toast.success(res.message || `Pathway assigned to team '${team}'`);
      } else {
        if (!userId) return;
        const res: any = await apiFetch(`/api/assignments/pathway/${pathway.id}`, {
          method: "POST",
          body: JSON.stringify({
            user_id: userId,
            deadline,
            reason,
          }),
        });
        toast.success(res.message || "Pathway assigned to user successfully!");
      }
      qc.invalidateQueries({ queryKey: ["admin-pathways"] });
      qc.invalidateQueries({ queryKey: ["admin-assignments-all"] });
      setOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to assign pathway");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button size="sm" variant="default" className="gap-1.5">
              <UserPlus className="h-3.5 w-3.5" /> Assign Pathway
            </Button>
          </DialogTrigger>
        )
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Learning Pathway</DialogTitle>
          <DialogDescription className="font-medium text-foreground">
            {pathway.name} ({(pathway.courses ?? []).length} modules)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-sm">
          <div>
            <Label>Assign Scope</Label>
            <Select value={mode} onValueChange={(v: any) => setMode(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Individual User</SelectItem>
                <SelectItem value="team">Team / Department</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {mode === "user" ? (
            <div>
              <Label>Select Employee / Intern</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger><SelectValue placeholder="Pick a learner..." /></SelectTrigger>
                <SelectContent className="max-h-56">
                  {(users ?? []).filter((u: any) => u.is_active).map((u: any) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name || u.email} ({u.roles?.join(", ")})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div>
              <Label>Select Team / Department</Label>
              <Select value={team} onValueChange={setTeam}>
                <SelectTrigger><SelectValue placeholder="Pick a team..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Active Users</SelectItem>
                  {teams.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                Assigns the pathway sequence to all active users in this team.
              </p>
            </div>
          )}

          <div>
            <Label>Target Completion Deadline</Label>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>

          <div>
            <Label>Assignment Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["mandatory_policy", "client_requirement", "compliance", "upskilling"].map((r) => (
                  <SelectItem key={r} value={r} className="capitalize">{r.replace("_", " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1">
            <p className="font-semibold text-foreground">Sequential Progression Rule:</p>
            <p className="text-muted-foreground">
              Step 1 will be unlocked immediately. Subsequent steps unlock automatically in order as each step is completed and approved.
            </p>
          </div>

          <Button
            onClick={handleAssign}
            disabled={(mode === "user" ? !userId : !team) || !deadline || isSubmitting}
            className="w-full"
          >
            {isSubmitting ? "Assigning..." : "Confirm Pathway Assignment"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
