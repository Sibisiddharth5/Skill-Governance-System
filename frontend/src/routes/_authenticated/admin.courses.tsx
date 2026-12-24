import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  UserPlus,
  Trash2,
  Library,
  Search,
  Eye,
  X,
  BookOpen,
  Check,
  Award,
  Map,
  Clock,
  MoreVertical,
  Pencil,
  Users,
  FileCheck,
} from "lucide-react";
import { AssignedUsersDialog } from "@/components/AssignedUsersDialog";

export const Route = createFileRoute("/_authenticated/admin/courses")({
  component: AdminCourses,
});

export interface MappedSkill {
  skill_id?: string;
  skill_name: string;
  level_gain: number;
  weightage: number;
}

function AdminCourses() {
  const { isAdmin, isManager } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Controlled states for dialogs
  const [assignCourse, setAssignCourse] = useState<any | null>(null);
  const [assignedUsersCourse, setAssignedUsersCourse] = useState<any | null>(null);
  const [editCourse, setEditCourse] = useState<any | null>(null);

  const { data: courses, isLoading } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: async () => {
      return apiFetch<any[]>("/api/courses/all");
    },
  });

  if (!isAdmin && !isManager) return <p className="text-sm text-muted-foreground">Authorized roles only.</p>;

  async function publish(id: string) {
    try {
      await apiFetch(`/api/courses/${id}/publish`, { method: "PATCH" });
      toast.success("Published — credits are now locked");
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to publish");
    }
  }

  async function remove(id: string) {
    if (!confirm("Are you sure you want to delete this course?")) return;
    try {
      await apiFetch(`/api/courses/${id}`, { method: "DELETE" });
      toast.success("Course deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to delete course");
    }
  }

  const filteredCourses = (courses ?? []).filter((c: any) => {
    const matchesSearch =
      !search.trim() ||
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase()) ||
      c.provider_name?.toLowerCase().includes(search.toLowerCase()) ||
      (c.skills ?? []).some((s: any) => s.skill_name?.toLowerCase().includes(search.toLowerCase())) ||
      (c.pathways ?? []).some((p: any) => p.name?.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory =
      categoryFilter === "all" || c.course_category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-page-title">Manage Courses</h1>
          <p className="text-muted-foreground">Create internal courses & external certifications, map skills from the catalog, and lock credits on publish.</p>
        </div>
        {(isAdmin || isManager) && <NewCourseDialog onCreated={() => qc.invalidateQueries({ queryKey: ["admin-courses"] })} />}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, provider, skill, pathway..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="internal">Internal Courses</SelectItem>
            <SelectItem value="external_certification">External Certifications</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading courses...</p>}

      {/* Redesigned Course Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredCourses.map((c: any) => {
          const isEvidenceReq = c.certificate_required !== false;
          return (
            <Card key={c.id} className="flex flex-col justify-between hover:border-primary/40 hover:shadow-xs transition-all border rounded-xl">
              <CardHeader className="pb-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-base leading-snug line-clamp-1 text-foreground" title={c.name}>
                    {c.name}
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant={c.is_published ? "default" : "secondary"} className="text-[10px] font-medium">
                      {c.is_published ? "Published" : "Draft"}
                    </Badge>
                    {isEvidenceReq ? (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 text-[10px] font-medium">
                        Evidence Req
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 text-[10px] font-medium">
                        No Evidence
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2rem]">
                  {c.description || "Course details, competency milestones, and verification requirements."}
                </p>
              </CardHeader>

              <CardContent className="space-y-3.5 pt-0">
                {/* Essential metadata pills */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <Badge variant="outline" className="capitalize text-[11px]">
                    {c.course_type?.replace("_", " ") || "Optional"}
                  </Badge>
                  <Badge variant="secondary" className="font-semibold text-primary text-[11px]">
                    {c.fixed_credits || 0} Credits
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    <Clock className="h-3 w-3 mr-1 inline" />
                    {c.duration_days || 1} Days
                  </Badge>
                  {c.course_category === "external_certification" && (
                    <Badge variant="outline" className="text-[11px]">
                      External
                    </Badge>
                  )}
                  {c.is_client_required && (
                    <Badge variant="destructive" className="text-[11px]">
                      Client Required
                    </Badge>
                  )}
                </div>

                {/* Footer: View Details + More Actions Menu */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t">
                  <Button asChild size="sm" variant="default" className="flex-1 gap-1.5 text-xs h-8">
                    <Link to="/courses/$courseId" params={{ courseId: c.id }}>
                      <Eye className="h-3.5 w-3.5" /> View Details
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
                      <DropdownMenuItem onClick={() => navigate({ to: "/courses/$courseId", params: { courseId: c.id } })}>
                        <Eye className="mr-2 h-4 w-4" /> View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setAssignCourse(c)}>
                        <UserPlus className="mr-2 h-4 w-4" /> Assign Course
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setAssignedUsersCourse(c)}>
                        <Users className="mr-2 h-4 w-4" /> Assigned Users
                      </DropdownMenuItem>
                      {(isAdmin || isManager) && (
                        <DropdownMenuItem onClick={() => setEditCourse(c)}>
                          <Pencil className="mr-2 h-4 w-4" /> Edit Course
                        </DropdownMenuItem>
                      )}
                      {!c.is_published && isAdmin && (
                        <DropdownMenuItem onClick={() => publish(c.id)}>
                          <Check className="mr-2 h-4 w-4" /> Publish
                        </DropdownMenuItem>
                      )}
                      {isAdmin && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => remove(c.id)} className="text-destructive focus:text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete Course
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

      {!isLoading && filteredCourses.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {search ? "No courses match your filter criteria." : "No courses created yet. Click 'New Course' to add one."}
          </CardContent>
        </Card>
      )}

      {/* Controlled Action Dialogs */}
      {assignCourse && (
        <AssignDialog
          courseId={assignCourse.id}
          courseName={assignCourse.name}
          open={!!assignCourse}
          onOpenChange={(v) => !v && setAssignCourse(null)}
          trigger={null}
        />
      )}
      {assignedUsersCourse && (
        <AssignedUsersDialog
          courseId={assignedUsersCourse.id}
          open={!!assignedUsersCourse}
          onOpenChange={(v) => !v && setAssignedUsersCourse(null)}
          trigger={null}
        />
      )}
      {editCourse && (
        <EditCourseDialog
          course={editCourse}
          open={!!editCourse}
          onOpenChange={(v) => !v && setEditCourse(null)}
          trigger={null}
          onUpdated={() => qc.invalidateQueries({ queryKey: ["admin-courses"] })}
        />
      )}
    </div>
  );
}

/**
 * Reusable Skill Selector component for Course Create and Edit forms.
 * Allows searching and selecting multiple skills from the Skill Catalog,
 * configuring level gain and weightage, and prevents duplicate mappings.
 */
function SkillSelectorSection({
  mappedSkills,
  onChange,
}: {
  mappedSkills: MappedSkill[];
  onChange: (skills: MappedSkill[]) => void;
}) {
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [levelGain, setLevelGain] = useState(1);
  const [weightage, setWeightage] = useState(1.0);

  const { data: catalogSkills } = useQuery({
    queryKey: ["skills-catalog-picker"],
    queryFn: () => apiFetch<any[]>("/api/skills-catalog"),
  });

  const availableSkills = (catalogSkills ?? []).filter(
    (s: any) => s.is_active && !mappedSkills.some((ms) => ms.skill_name.toLowerCase() === s.name.toLowerCase())
  );

  const handleAddSkill = () => {
    if (!selectedSkillId) return;
    const skillObj = (catalogSkills ?? []).find((s: any) => s.id === selectedSkillId);
    if (!skillObj) return;

    if (mappedSkills.some((ms) => ms.skill_name.toLowerCase() === skillObj.name.toLowerCase())) {
      toast.error("This skill is already mapped to this course");
      return;
    }

    onChange([
      ...mappedSkills,
      {
        skill_id: skillObj.id,
        skill_name: skillObj.name,
        level_gain: Math.max(1, levelGain || 1),
        weightage: Math.max(0.1, weightage || 1.0),
      },
    ]);

    setSelectedSkillId("");
    setLevelGain(1);
    setWeightage(1.0);
  };

  const handleRemoveSkill = (index: number) => {
    onChange(mappedSkills.filter((_, i) => i !== index));
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-muted/20 p-4 space-y-3 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <Label className="font-semibold text-sm flex items-center gap-1.5">
          <Library className="h-4 w-4 text-primary" />
          Mapped Skills ({mappedSkills.length})
        </Label>
        <span className="text-xs text-muted-foreground">Select from Skill Catalog</span>
      </div>

      {/* Add Skill Controls */}
      <div className="flex flex-col sm:flex-row gap-2 items-end">
        <div className="flex-1 w-full">
          <Label className="text-xs mb-1 block text-muted-foreground">Select Skill</Label>
          <Select value={selectedSkillId} onValueChange={setSelectedSkillId}>
            <SelectTrigger className="bg-white dark:bg-slate-800">
              <SelectValue placeholder="Choose a skill..." />
            </SelectTrigger>
            <SelectContent className="max-h-56">
              {availableSkills.map((s: any) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} {s.family ? `(${s.family})` : ""}
                </SelectItem>
              ))}
              {availableSkills.length === 0 && (
                <p className="p-2 text-xs text-muted-foreground text-center">
                  {(catalogSkills ?? []).length === 0 ? "No skills in catalog. Create skills first." : "All available skills already mapped."}
                </p>
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="w-24">
          <Label className="text-xs mb-1 block text-muted-foreground">+Level</Label>
          <Input
            type="number"
            min={1}
            max={5}
            value={levelGain}
            onChange={(e) => setLevelGain(+e.target.value)}
            className="bg-white dark:bg-slate-800"
          />
        </div>

        <div className="w-24">
          <Label className="text-xs mb-1 block text-muted-foreground">Weight (×)</Label>
          <Input
            type="number"
            step="0.1"
            min="0.1"
            max="5.0"
            value={weightage}
            onChange={(e) => setWeightage(+e.target.value)}
            className="bg-white dark:bg-slate-800"
          />
        </div>

        <Button
          type="button"
          onClick={handleAddSkill}
          disabled={!selectedSkillId}
          size="sm"
          className="gap-1 h-9"
        >
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>

      {/* Current Mapped Skills List */}
      {mappedSkills.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-2 text-center bg-white/60 dark:bg-slate-800/60 rounded-lg border border-dashed">
          No skills mapped to this course yet. Pick a skill above and click Add.
        </p>
      ) : (
        <div className="space-y-1.5 pt-1 max-h-44 overflow-y-auto">
          {mappedSkills.map((ms, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-800 border text-xs"
            >
              <div className="flex items-center gap-2 font-medium">
                <span className="w-5 text-muted-foreground">{idx + 1}.</span>
                <span>{ms.skill_name}</span>
                <Badge variant="outline" className="text-[10px] font-normal">
                  +{ms.level_gain} Level
                </Badge>
                <Badge variant="outline" className="text-[10px] font-normal">
                  {ms.weightage}× Weight
                </Badge>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleRemoveSkill(idx)}
                className="h-6 w-6 text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CourseDetailsDialog({ course }: { course: any }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1">
          <Eye className="h-3.5 w-3.5" /> Details
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="text-lg">{course.name}</DialogTitle>
            <Badge variant={course.is_published ? "default" : "secondary"}>
              {course.is_published ? "Published" : "Draft"}
            </Badge>
          </div>
          <DialogDescription>{course.description || "No description provided."}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-muted/30 border text-xs">
            <div>
              <span className="text-muted-foreground block">Category</span>
              <span className="font-semibold capitalize">{course.course_category?.replace("_", " ")}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Type</span>
              <span className="font-semibold capitalize">{course.course_type?.replace("_", " ")}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Fixed Credits</span>
              <span className="font-semibold text-primary">{course.fixed_credits} Credits</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Duration</span>
              <span className="font-semibold">{course.duration_days} Days</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Evidence Requirement</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {course.certificate_required !== false ? "Mandatory Evidence Submission" : "No Evidence Required (Direct)"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Provider</span>
              <span className="font-semibold">{course.provider_name || "Internal (Kambaa)"}</span>
            </div>
          </div>

          {/* Mapped Learning Pathways View */}
          <div className="rounded-xl border p-4 space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Map className="h-4 w-4 text-primary" />
              Learning Pathways Including this Course ({(course.pathways ?? []).length})
            </h4>
            {(course.pathways ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground italic">This course is not currently part of any structured learning pathway.</p>
            ) : (
              <div className="space-y-1.5 pt-1">
                {course.pathways.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded-lg border bg-muted/20 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                        {p.sequence_order}
                      </span>
                      <span className="font-medium">{p.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.is_optional && <Badge variant="secondary" className="text-[10px]">Optional</Badge>}
                      <Badge variant={p.is_published ? "default" : "secondary"} className="text-[10px]">
                        {p.is_published ? "Published" : "Draft"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mapped Skills Full View */}
          <div className="rounded-xl border p-4 space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Library className="h-4 w-4 text-primary" />
              Skills Impacted by this Course ({(course.skills ?? []).length})
            </h4>
            {(course.skills ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground italic">No skills currently mapped to this course.</p>
            ) : (
              <div className="space-y-2 pt-1">
                {course.skills.map((s: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs">
                    <div>
                      <p className="font-semibold text-sm">{s.skill_name}</p>
                      <p className="text-[11px] text-muted-foreground">Increases learner skill capability score</p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="secondary">+{s.level_gain} Level Gain</Badge>
                      <Badge variant="outline">{s.weightage}× Weightage</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Confidential Fee (Admins only) */}
          {course.fees && (
            <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-xs space-y-2">
              <p className="font-semibold text-warning-foreground">Confidential Course Fee (Admin Only)</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground block">Fee Amount:</span>
                  <span className="font-medium">{course.fees.course_fee_amount ? `${course.fees.currency || "INR"} ${course.fees.course_fee_amount}` : "Not required"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Purchase Status:</span>
                  <span className="font-medium capitalize">{course.fees.purchase_status?.replace("_", " ")}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NewCourseDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    course_category: "internal" as "internal" | "external_certification",
    course_type: "optional" as "mandatory" | "role_mandatory" | "recommended" | "optional",
    fixed_credits: 1,
    duration_days: 1,
    certificate_required: true,
    provider_name: "",
    is_client_required: false,
    client_name: "",
    fee_amount: "",
    purchase_status: "not_required" as "not_required" | "requested" | "approved" | "purchased" | "reimbursed",
  });

  const [mappedSkills, setMappedSkills] = useState<MappedSkill[]>([]);

  async function submit() {
    try {
      const coursePayload: any = {
        name: form.name,
        description: form.description,
        course_category: form.course_category,
        course_type: form.course_type,
        fixed_credits: form.fixed_credits,
        duration_days: form.duration_days,
        certificate_required: form.certificate_required,
        provider_name: form.provider_name || null,
        is_client_required: form.is_client_required,
        client_name: form.client_name || null,
        applicable_year: new Date().getFullYear(),
        skills: mappedSkills.map((s) => ({
          skill_id: s.skill_id,
          skill_name: s.skill_name,
          level_gain: s.level_gain,
          weightage: s.weightage,
        })),
      };

      if (form.course_category === "external_certification" && form.fee_amount) {
        coursePayload.fees = {
          course_fee_amount: parseFloat(form.fee_amount),
          purchase_status: form.purchase_status,
          course_fee_paid_by_company: true,
        };
      }

      await apiFetch("/api/courses", {
        method: "POST",
        body: JSON.stringify(coursePayload),
      });

      toast.success("Course created with mapped skills!");
      setOpen(false);
      setMappedSkills([]);
      onCreated();
    } catch (error: any) {
      toast.error(error.message || "Failed to create course");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5"><Plus className="h-4 w-4" />New Course</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Course / Certification</DialogTitle>
          <DialogDescription>Add a new course and map skills from the skill catalog.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div>
            <Label>Course Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Modern React & TypeScript" />
          </div>

          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Course curriculum overview" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={form.course_category} onValueChange={(v: any) => setForm({ ...form, course_category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">Internal Course</SelectItem>
                  <SelectItem value="external_certification">External Certification</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Type</Label>
              <Select value={form.course_type} onValueChange={(v: any) => setForm({ ...form, course_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mandatory">Mandatory</SelectItem>
                  <SelectItem value="role_mandatory">Role-mandatory</SelectItem>
                  <SelectItem value="recommended">Recommended</SelectItem>
                  <SelectItem value="optional">Optional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Fixed Credits (Locks on publish)</Label>
              <Input type="number" min={0} value={form.fixed_credits} onChange={(e) => setForm({ ...form, fixed_credits: +e.target.value })} />
            </div>

            <div>
              <Label>Duration (Days)</Label>
              <Input type="number" min={1} value={form.duration_days} onChange={(e) => setForm({ ...form, duration_days: +e.target.value })} />
            </div>
          </div>

          {/* Evidence Requirement Switch */}
          <div className="flex items-center justify-between rounded-xl border p-3 bg-muted/20">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Evidence Required</Label>
              <p className="text-xs text-muted-foreground">Learners must upload certificate/evidence before course completion and approval</p>
            </div>
            <Switch checked={form.certificate_required} onCheckedChange={(v) => setForm({ ...form, certificate_required: v })} />
          </div>

          {/* Mapped Skills Section */}
          <SkillSelectorSection mappedSkills={mappedSkills} onChange={setMappedSkills} />

          {form.course_category === "external_certification" && (
            <div className="space-y-3 rounded-xl border p-3 bg-muted/10">
              <Label className="font-semibold block">External Certification Details</Label>
              <div>
                <Label className="text-xs">Provider</Label>
                <Input value={form.provider_name} onChange={(e) => setForm({ ...form, provider_name: e.target.value })} placeholder="e.g. AWS, Coursera, Microsoft" />
              </div>

              <div className="flex items-center gap-2">
                <Switch checked={form.is_client_required} onCheckedChange={(v) => setForm({ ...form, is_client_required: v })} />
                <Label className="text-xs">Client-required certification</Label>
              </div>

              {form.is_client_required && (
                <div>
                  <Label className="text-xs">Client Name</Label>
                  <Input value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
                </div>
              )}

              <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 space-y-2">
                <p className="text-xs font-medium text-warning-foreground">Confidential — Admin only</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Fee Amount (INR)</Label>
                    <Input type="number" value={form.fee_amount} onChange={(e) => setForm({ ...form, fee_amount: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Purchase Status</Label>
                    <Select value={form.purchase_status} onValueChange={(v: any) => setForm({ ...form, purchase_status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["not_required", "requested", "approved", "purchased", "reimbursed"].map((s) => (
                          <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          )}

          <Button onClick={submit} disabled={!form.name.trim()} className="w-full">
            Save Course
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditCourseDialog({
  course,
  onUpdated,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: {
  course: any;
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
    name: course.name,
    description: course.description || "",
    course_category: course.course_category,
    course_type: course.course_type,
    fixed_credits: course.fixed_credits,
    duration_days: course.duration_days,
    certificate_required: course.certificate_required ?? true,
    provider_name: course.provider_name || "",
    is_client_required: course.is_client_required || false,
    client_name: course.client_name || "",
    fee_amount: course.fees?.course_fee_amount?.toString() || "",
    purchase_status: course.fees?.purchase_status || "not_required",
  });

  const [mappedSkills, setMappedSkills] = useState<MappedSkill[]>(() => {
    return (course.skills ?? []).map((s: any) => ({
      skill_id: s.skill_id,
      skill_name: s.skill_name,
      level_gain: s.level_gain || 1,
      weightage: Number(s.weightage) || 1.0,
    }));
  });

  async function submit() {
    try {
      const coursePayload: any = {
        name: form.name,
        description: form.description,
        course_category: form.course_category,
        course_type: form.course_type,
        fixed_credits: form.fixed_credits,
        duration_days: form.duration_days,
        certificate_required: form.certificate_required,
        provider_name: form.provider_name || null,
        is_client_required: form.is_client_required,
        client_name: form.client_name || null,
        applicable_year: course.applicable_year,
        skills: mappedSkills.map((s) => ({
          skill_id: s.skill_id,
          skill_name: s.skill_name,
          level_gain: s.level_gain,
          weightage: s.weightage,
        })),
      };

      if (form.course_category === "external_certification" && form.fee_amount) {
        coursePayload.fees = {
          course_fee_amount: parseFloat(form.fee_amount),
          purchase_status: form.purchase_status,
          course_fee_paid_by_company: true,
        };
      }

      await apiFetch(`/api/courses/${course.id}`, {
        method: "PATCH",
        body: JSON.stringify(coursePayload),
      });

      toast.success("Course and mapped skills updated");
      setOpen(false);
      onUpdated();
    } catch (error: any) {
      toast.error(error.message || "Failed to update course");
    }
  }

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
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>Modify course details and update mapped skills.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div>
            <Label>Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>

          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={form.course_category} onValueChange={(v: any) => setForm({ ...form, course_category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">Internal</SelectItem>
                  <SelectItem value="external_certification">External certification</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Type</Label>
              <Select value={form.course_type} onValueChange={(v: any) => setForm({ ...form, course_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mandatory">Mandatory</SelectItem>
                  <SelectItem value="role_mandatory">Role-mandatory</SelectItem>
                  <SelectItem value="recommended">Recommended</SelectItem>
                  <SelectItem value="optional">Optional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Fixed credits {course.is_published && "(Locked)"}</Label>
              <Input
                type="number"
                min={0}
                disabled={course.is_published}
                value={form.fixed_credits}
                onChange={(e) => setForm({ ...form, fixed_credits: +e.target.value })}
              />
            </div>

            <div>
              <Label>Duration (days)</Label>
              <Input type="number" min={1} value={form.duration_days} onChange={(e) => setForm({ ...form, duration_days: +e.target.value })} />
            </div>
          </div>

          {/* Evidence Requirement Switch */}
          <div className="flex items-center justify-between rounded-xl border p-3 bg-muted/20">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Evidence Required</Label>
              <p className="text-xs text-muted-foreground">Learners must upload certificate/evidence before course completion and approval</p>
            </div>
            <Switch checked={form.certificate_required} onCheckedChange={(v) => setForm({ ...form, certificate_required: v })} />
          </div>

          {/* Mapped Skills Section */}
          <SkillSelectorSection mappedSkills={mappedSkills} onChange={setMappedSkills} />

          {form.course_category === "external_certification" && (
            <div className="space-y-3 rounded-xl border p-3 bg-muted/10">
              <div>
                <Label>Provider</Label>
                <Input value={form.provider_name} onChange={(e) => setForm({ ...form, provider_name: e.target.value })} />
              </div>

              <div className="flex items-center gap-3">
                <Switch checked={form.is_client_required} onCheckedChange={(v) => setForm({ ...form, is_client_required: v })} />
                <Label>Client-required</Label>
              </div>

              {form.is_client_required && (
                <div>
                  <Label>Client name</Label>
                  <Input value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
                </div>
              )}

              <div className="rounded-md border border-warning/30 bg-warning/5 p-3 space-y-2">
                <p className="text-xs font-medium text-warning-foreground">Confidential — admins only</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Fee amount (INR)</Label>
                    <Input type="number" value={form.fee_amount} onChange={(e) => setForm({ ...form, fee_amount: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Purchase status</Label>
                    <Select value={form.purchase_status} onValueChange={(v: any) => setForm({ ...form, purchase_status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["not_required", "requested", "approved", "purchased", "reimbursed"].map((s) => (
                          <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          )}

          <Button onClick={submit} className="w-full">Save Changes</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AssignDialog({
  courseId,
  courseName,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: {
  courseId: string;
  courseName?: string;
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
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 30 * 86400e3).toISOString().slice(0, 10));
  const [reason, setReason] = useState<"mandatory_policy" | "client_requirement" | "compliance" | "upskilling">("upskilling");

  const { data: users } = useQuery({
    queryKey: ["assignable-users"],
    enabled: open,
    queryFn: async () => {
      return apiFetch<any[]>("/api/users");
    },
  });

  const teams = Array.from(new Set(((users ?? []) as any[]).flatMap((u) => [u.team, u.department]).filter(Boolean))) as string[];

  async function assign() {
    try {
      if (mode === "team") {
        if (!team) return;
        const res: any = await apiFetch("/api/assignments/team", {
          method: "POST",
          body: JSON.stringify({
            course_id: courseId,
            team,
            deadline,
            reason,
            source: "admin",
          }),
        });
        toast.success(res.message || "Team assigned");
      } else {
        if (!userId) return;
        await apiFetch("/api/assignments", {
          method: "POST",
          body: JSON.stringify({
            course_id: courseId,
            user_id: userId,
            deadline,
            reason,
            source: "admin",
          }),
        });
        toast.success("Assigned successfully");
      }
      qc.invalidateQueries({ queryKey: ["admin-assignments-all"] });
      setOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to assign");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button size="sm" variant="outline"><UserPlus className="mr-1.5 h-4 w-4" />Assign</Button>
          </DialogTrigger>
        )
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Course</DialogTitle>
          {courseName && <DialogDescription className="font-medium text-foreground">{courseName}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-3 pt-2">
          <div>
            <Label>Assign to</Label>
            <Select value={mode} onValueChange={(v: any) => setMode(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Individual user</SelectItem>
                <SelectItem value="team">Whole team / department</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {mode === "user" ? (
            <div>
              <Label>Employee</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger><SelectValue placeholder="Pick a user" /></SelectTrigger>
                <SelectContent>
                  {(users ?? []).filter((u: any) => u.is_active).map((u: any) => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name || u.email} ({u.roles?.join(", ")})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div>
              <Label>Team</Label>
              <Select value={team} onValueChange={setTeam}>
                <SelectTrigger><SelectValue placeholder="Pick a team" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All active users</SelectItem>
                  {teams.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">Assigns to every active user in the team.</p>
            </div>
          )}
          <div>
            <Label>Deadline</Label>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div>
            <Label>Reason</Label>
            <Select value={reason} onValueChange={(v: any) => setReason(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["mandatory_policy", "client_requirement", "compliance", "upskilling"].map((r) => (
                  <SelectItem key={r} value={r} className="capitalize">{r.replace("_", " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={assign} disabled={mode === "user" ? !userId : !team} className="w-full">
            Confirm Assignment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
