import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  Map,
  BookOpen,
  Clock,
  Award,
  Sparkles,
  Library,
  Users,
  CheckCircle2,
  Trash2,
  UserPlus,
  Pencil,
  AlertCircle,
  Lock,
  ArrowRight,
  FileCheck,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { AssignPathwayDialog, EditPathwayDialog } from "./admin.pathways";

export const Route = createFileRoute("/_authenticated/pathways/$pathwayId")({
  component: PathwayDetailsPage,
});

const STATUS_STYLE: Record<string, string> = {
  approved: "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300 border-green-200",
  submitted: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200",
  in_progress: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200",
  assigned: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200",
  rejected: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200",
  overdue: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200",
  locked: "bg-muted text-muted-foreground border-dashed",
};

function PathwayDetailsPage() {
  const { pathwayId } = Route.useParams();
  const { isAdmin, isManager, role } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [assignOpen, setAssignOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // Fetch pathway details
  const { data: pathway, isLoading, error } = useQuery({
    queryKey: ["pathway-detail", pathwayId],
    queryFn: () => apiFetch<any>(`/api/pathways/${pathwayId}`),
  });

  // Fetch all assignments to track assigned learners for this pathway
  const { data: allAssignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["admin-assignments-all"],
    queryFn: () => apiFetch<any[]>("/api/assignments/all"),
    enabled: isAdmin || isManager,
  });

  // Group pathway assignments by user
  const pathwayAssignments = (allAssignments ?? []).filter((a: any) => a.pathway_id === pathwayId);
  const userProgressMap: Record<string, { user_name: string; user_email: string; steps_done: number; total_steps: number; latest_status: string }> = {};

  const totalCourseSteps = pathway?.courses?.length || 0;
  for (const a of pathwayAssignments) {
    if (!userProgressMap[a.user_id]) {
      userProgressMap[a.user_id] = {
        user_name: a.user_name || "Unknown",
        user_email: a.user_email || "—",
        steps_done: 0,
        total_steps: totalCourseSteps,
        latest_status: a.status,
      };
    }
    if (a.status === "approved") {
      userProgressMap[a.user_id].steps_done += 1;
    }
  }

  const assignedLearners = Object.entries(userProgressMap).map(([userId, data]) => ({
    userId,
    ...data,
    pct: data.total_steps > 0 ? Math.round((data.steps_done / data.total_steps) * 100) : 0,
  }));

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch(`/api/pathways/${pathwayId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Pathway deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-pathways"] });
      navigate({ to: (isAdmin || isManager) ? "/admin/pathways" : `/${role}/pathways` as any });
    },
    onError: (e: any) => toast.error(e.message || "Failed to delete pathway"),
  });

  if (isLoading) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="h-44 bg-muted/50 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (error || !pathway) {
    return (
      <div className="space-y-4 py-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
        <h2 className="text-lg font-semibold">Learning Pathway not found</h2>
        <p className="text-sm text-muted-foreground">The requested pathway could not be found or may have been deleted.</p>
        <Button asChild variant="outline">
          <Link to={(isAdmin || isManager) ? "/admin/pathways" : `/${role}/pathways` as any}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Pathways
          </Link>
        </Button>
      </div>
    );
  }

  const backRoute = (isAdmin || isManager) ? "/admin/pathways" : `/${role}/pathways`;
  const courses = pathway.courses || [];
  const coveredSkills = pathway.covered_skills || [];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button asChild variant="ghost" size="sm" className="h-8 px-2 -ml-2 text-muted-foreground hover:text-foreground">
            <Link to={backRoute as any}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Learning Pathways
            </Link>
          </Button>
          <span>/</span>
          <span className="font-medium text-foreground truncate max-w-xs sm:max-w-md">{pathway.name}</span>
        </div>

        {/* Action Buttons for Admin & Manager */}
        {(isAdmin || isManager) && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="default" onClick={() => setAssignOpen(true)} className="gap-1.5 shadow-xs">
              <UserPlus className="h-4 w-4" />
              Assign Pathway
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)} className="gap-1.5">
              <Pencil className="h-4 w-4" />
              Edit Pathway
            </Button>
            {isAdmin && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  if (confirm(`Are you sure you want to delete "${pathway.name}"? This action cannot be undone.`)) {
                    deleteMutation.mutate();
                  }
                }}
                disabled={deleteMutation.isPending}
                title="Delete Pathway"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Header Card */}
      <Card className="border-border/60 shadow-sm bg-gradient-to-r from-card via-card to-primary/5">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={pathway.is_published ? "default" : "secondary"} className="text-xs font-medium">
                  {pathway.is_published ? "Published" : "Draft"}
                </Badge>
                <Badge variant="outline" className="capitalize text-xs">
                  {pathway.difficulty_level || "Beginner"} Level
                </Badge>
                {pathway.target_role && (
                  <Badge variant="outline" className="text-xs">
                    Role: {pathway.target_role}
                  </Badge>
                )}
                {pathway.target_department && (
                  <Badge variant="outline" className="text-xs">
                    Dept: {pathway.target_department}
                  </Badge>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Map className="h-6 w-6 text-primary shrink-0" />
                  {pathway.name}
                </h1>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  {pathway.description || "A structured sequential learning roadmap designed to build verified competencies."}
                </p>
              </div>
            </div>

            {/* Metrics Widget */}
            <div className="flex flex-wrap md:flex-col gap-2 shrink-0 md:min-w-[200px] bg-background/80 backdrop-blur-xs p-3.5 rounded-xl border">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-primary" /> Total Credits:
                </span>
                <span className="font-bold text-sm text-primary">{pathway.total_credits || 0} Credits</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-muted-foreground" /> Courses:
                </span>
                <span className="font-semibold text-foreground">{courses.length} Modules</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-muted-foreground" /> Skills Covered:
                </span>
                <span className="font-semibold text-foreground">{coveredSkills.length} Skills</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Target Duration:
                </span>
                <span className="font-semibold text-foreground">{pathway.estimated_duration_days || 30} Days</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs */}
      <Tabs defaultValue="roadmap" className="space-y-4">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="roadmap" className="gap-1.5">
            <Map className="h-4 w-4" /> Sequential Learning Roadmap ({courses.length})
          </TabsTrigger>
          <TabsTrigger value="skills" className="gap-1.5">
            <Sparkles className="h-4 w-4" /> Covered Skills ({coveredSkills.length})
          </TabsTrigger>
          {(isAdmin || isManager) && (
            <TabsTrigger value="learners" className="gap-1.5">
              <Users className="h-4 w-4" /> Assigned Learners ({assignedLearners.length})
            </TabsTrigger>
          )}
        </TabsList>

        {/* Tab 1: Sequential Learning Roadmap */}
        <TabsContent value="roadmap" className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Map className="h-4 w-4 text-primary" /> Sequential Curriculum Roadmap
              </CardTitle>
              <CardDescription className="text-xs">
                Learners progress sequentially through each course milestone. Click any course to view its comprehensive syllabus.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {courses.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <BookOpen className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p>No courses mapped to this pathway yet.</p>
                  {(isAdmin || isManager) && (
                    <Button size="sm" variant="outline" className="mt-2" onClick={() => setEditOpen(true)}>
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit Pathway to Add Courses
                    </Button>
                  )}
                </div>
              ) : (
                <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-primary/20">
                  {courses.map((pc: any, idx: number) => {
                    const c = pc.course;
                    const isEvidenceReq = c?.certificate_required !== false;
                    const skills = c?.skills || [];
                    const isLast = idx === courses.length - 1;

                    return (
                      <div key={pc.id || pc.course_id} className="relative group">
                        {/* Sequence Node Dot */}
                        <div className="absolute -left-6 sm:-left-8 top-3.5 flex h-6 w-6 sm:h-7 sm:w-7 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs ring-4 ring-background shadow-xs">
                          {pc.sequence_order || idx + 1}
                        </div>

                        {/* Interactive Course Step Card */}
                        <div className="rounded-xl border bg-card p-4 hover:border-primary/50 hover:shadow-xs transition-all space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Link
                                  to="/courses/$courseId"
                                  params={{ courseId: pc.course_id }}
                                  className="text-base font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                                >
                                  {c?.name || "Unknown Course"}
                                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </Link>
                                {pc.is_optional && (
                                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                    Optional Step
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {c?.description || "Course milestone in this learning journey."}
                              </p>
                            </div>

                            {/* Badges on right */}
                            <div className="flex flex-wrap items-center sm:flex-col sm:items-end gap-1.5 shrink-0">
                              <div className="flex items-center gap-1.5">
                                <Badge variant="secondary" className="font-semibold text-primary text-xs">
                                  {c?.fixed_credits || 0} Credits
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  <Clock className="h-3 w-3 mr-1 inline" />
                                  {c?.duration_days || 7} Days
                                </Badge>
                              </div>
                              {isEvidenceReq ? (
                                <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200">
                                  <FileCheck className="h-3 w-3 mr-1 inline" /> Evidence Required
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200">
                                  Direct Completion
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Skills Gained in this Step */}
                          {skills.length > 0 && (
                            <div className="pt-2 border-t flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1 mr-1">
                                <Sparkles className="h-3 w-3 text-primary" /> Skills Gained:
                              </span>
                              {skills.map((s: any) => (
                                <Link
                                  key={s.id || s.skill_name}
                                  to={s.skill_id ? "/skills/$skillId" : ("#" as any)}
                                  params={s.skill_id ? { skillId: s.skill_id } : undefined}
                                  className="inline-flex items-center gap-1 text-[11px] bg-muted/60 hover:bg-primary/10 hover:text-primary transition-colors px-2 py-0.5 rounded-md border text-foreground"
                                >
                                  {s.skill_name} <span className="text-[10px] text-muted-foreground">+{s.level_gain || 1} Lvl</span>
                                </Link>
                              ))}
                            </div>
                          )}

                          {/* Link to view course details */}
                          <div className="pt-1 flex justify-end">
                            <Button asChild size="sm" variant="ghost" className="h-7 text-xs text-primary hover:text-primary/80">
                              <Link to="/courses/$courseId" params={{ courseId: pc.course_id }}>
                                View Full Syllabus <ArrowRight className="h-3.5 w-3.5 ml-1" />
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Covered Skills */}
        <TabsContent value="skills" className="space-y-4">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> All Skills Covered ({coveredSkills.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Comprehensive skill inventory verified across all courses in this pathway.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {coveredSkills.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No skills covered in this pathway yet. Map skills to courses in Manage Courses.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {coveredSkills.map((skillName: string) => (
                    <div
                      key={skillName}
                      className="p-3.5 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Library className="h-4 w-4 text-primary shrink-0" />
                        <span className="font-medium text-sm text-foreground truncate">{skillName}</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 bg-background">
                        Verified Skill
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Assigned Learners */}
        {(isAdmin || isManager) && (
          <TabsContent value="learners" className="space-y-4">
            <Card>
              <CardHeader className="pb-3 border-b">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" /> Enrolled Learners ({assignedLearners.length})
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Employees currently assigned to this pathway and their milestone progress.
                    </CardDescription>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setAssignOpen(true)} className="gap-1.5 shrink-0">
                    <UserPlus className="h-3.5 w-3.5" /> Enroll Additional Learners
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {loadingAssignments ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">Loading assigned users...</p>
                ) : assignedLearners.length === 0 ? (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    <Users className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    <p className="font-medium text-foreground">No learners enrolled yet</p>
                    <p className="text-xs mt-1">Assign this pathway to teams or individuals to track their step-by-step progress.</p>
                    <Button size="sm" variant="default" className="mt-3" onClick={() => setAssignOpen(true)}>
                      <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign Pathway
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-xs font-semibold text-muted-foreground">
                          <th className="py-2.5 pr-4">Learner</th>
                          <th className="py-2.5 pr-4">Milestone Progress</th>
                          <th className="py-2.5 pr-4">Completed Steps</th>
                          <th className="py-2.5 pr-4">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignedLearners.map((u) => (
                          <tr key={u.userId} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                            <td className="py-3 pr-4">
                              <p className="font-medium text-foreground">{u.user_name}</p>
                              <p className="text-xs text-muted-foreground">{u.user_email}</p>
                            </td>
                            <td className="py-3 pr-4 min-w-[160px]">
                              <div className="space-y-1">
                                <div className="flex justify-between text-xs text-muted-foreground">
                                  <span>{u.pct}%</span>
                                  <span>{u.steps_done} / {u.total_steps}</span>
                                </div>
                                <Progress value={u.pct} className="h-2" />
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs">
                              {u.steps_done} of {u.total_steps} courses finished
                            </td>
                            <td className="py-3 pr-4">
                              {u.pct === 100 ? (
                                <Badge className="bg-green-600 text-white font-medium text-xs">
                                  <CheckCircle2 className="h-3 w-3 mr-1 inline" /> Completed
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="capitalize text-xs">
                                  In Progress
                                </Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Controlled Assign & Edit Dialogs */}
      <AssignPathwayDialog
        pathway={pathway}
        open={assignOpen}
        onOpenChange={setAssignOpen}
        trigger={null}
      />
      <EditPathwayDialog
        pathway={pathway}
        open={editOpen}
        onOpenChange={setEditOpen}
        trigger={null}
        onUpdated={() => {
          qc.invalidateQueries({ queryKey: ["pathway-detail", pathwayId] });
          qc.invalidateQueries({ queryKey: ["admin-pathways"] });
        }}
      />
    </div>
  );
}
