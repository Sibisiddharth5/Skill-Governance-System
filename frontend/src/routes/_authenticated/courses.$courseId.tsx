import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Award,
  ShieldCheck,
  Building,
  ExternalLink,
  Users,
  CheckCircle2,
  Trash2,
  UserPlus,
  Pencil,
  Library,
  Map,
  DollarSign,
  AlertCircle,
  FileCheck,
} from "lucide-react";
import { toast } from "sonner";
import { AssignDialog, EditCourseDialog } from "./admin.courses";

export const Route = createFileRoute("/_authenticated/courses/$courseId")({
  component: CourseDetailsPage,
});

const STATUS_STYLE: Record<string, string> = {
  approved: "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300 border-green-200",
  submitted: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200",
  in_progress: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200",
  assigned: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200",
  rejected: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200",
  overdue: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200",
};

function CourseDetailsPage() {
  const { courseId } = Route.useParams();
  const { isAdmin, isManager, role } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [assignOpen, setAssignOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // Fetch course details
  const { data: course, isLoading, error } = useQuery({
    queryKey: ["course-detail", courseId],
    queryFn: () => apiFetch<any>(`/api/courses/${courseId}`),
  });

  // Fetch all assignments to list assigned users for this course
  const { data: allAssignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["admin-assignments-all"],
    queryFn: () => apiFetch<any[]>("/api/assignments/all"),
    enabled: isAdmin || isManager,
  });

  const courseAssignments = (allAssignments ?? []).filter((a: any) => a.course_id === courseId);

  const unassignMutation = useMutation({
    mutationFn: (assignmentId: string) =>
      apiFetch(`/api/assignments/${assignmentId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("User unassigned successfully");
      qc.invalidateQueries({ queryKey: ["admin-assignments-all"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to unassign user"),
  });

  const publishMutation = useMutation({
    mutationFn: () => apiFetch(`/api/courses/${courseId}/publish`, { method: "PATCH" }),
    onSuccess: () => {
      toast.success("Course published! Credits are now locked.");
      qc.invalidateQueries({ queryKey: ["course-detail", courseId] });
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to publish course"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch(`/api/courses/${courseId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Course deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      navigate({ to: (isAdmin || isManager) ? "/admin/courses" : `/${role}/courses` as any });
    },
    onError: (e: any) => toast.error(e.message || "Failed to delete course"),
  });

  if (isLoading) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="h-40 bg-muted/50 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="space-y-4 py-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
        <h2 className="text-lg font-semibold">Course not found</h2>
        <p className="text-sm text-muted-foreground">The requested course could not be loaded or may have been deleted.</p>
        <Button asChild variant="outline">
          <Link to={(isAdmin || isManager) ? "/admin/courses" : `/${role}/courses` as any}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Courses
          </Link>
        </Button>
      </div>
    );
  }

  const isEvidenceRequired = course.certificate_required !== false;
  const backRoute = (isAdmin || isManager) ? "/admin/courses" : `/${role}/courses`;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button asChild variant="ghost" size="sm" className="h-8 px-2 -ml-2 text-muted-foreground hover:text-foreground">
            <Link to={backRoute as any}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Courses
            </Link>
          </Button>
          <span>/</span>
          <span className="font-medium text-foreground truncate max-w-xs sm:max-w-md">{course.name}</span>
        </div>

        {/* Action Buttons for Admin & Manager */}
        {(isAdmin || isManager) && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="default" onClick={() => setAssignOpen(true)} className="gap-1.5 shadow-xs">
              <UserPlus className="h-4 w-4" />
              Assign Course
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)} className="gap-1.5">
              <Pencil className="h-4 w-4" />
              Edit Course
            </Button>
            {!course.is_published && isAdmin && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => publishMutation.mutate()}
                disabled={publishMutation.isPending}
                className="gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Publish
              </Button>
            )}
            {isAdmin && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  if (confirm(`Are you sure you want to delete "${course.name}"? This action cannot be undone.`)) {
                    deleteMutation.mutate();
                  }
                }}
                disabled={deleteMutation.isPending}
                title="Delete Course"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Header Banner */}
      <Card className="border-border/60 shadow-sm bg-gradient-to-r from-card via-card to-primary/5">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={course.is_published ? "default" : "secondary"} className="text-xs font-medium">
                  {course.is_published ? "Published" : "Draft"}
                </Badge>
                {isEvidenceRequired ? (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 text-xs font-medium">
                    <FileCheck className="h-3 w-3 mr-1 inline" />
                    Evidence Required
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 text-xs font-medium">
                    No Evidence Required
                  </Badge>
                )}
                <Badge variant="outline" className="capitalize text-xs">
                  {course.course_category?.replace("_", " ")}
                </Badge>
                <Badge variant="outline" className="capitalize text-xs">
                  {course.course_type?.replace("_", " ")}
                </Badge>
                {course.is_client_required && (
                  <Badge variant="destructive" className="text-xs">
                    Client Required
                  </Badge>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <BookOpen className="h-6 w-6 text-primary shrink-0" />
                  {course.name}
                </h1>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  {course.description || "No description provided for this course."}
                </p>
              </div>
            </div>

            {/* Quick Metrics Badge Card */}
            <div className="flex flex-wrap md:flex-col gap-2 shrink-0 md:min-w-[180px] bg-background/80 backdrop-blur-xs p-3.5 rounded-xl border">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-primary" /> Credits:
                </span>
                <span className="font-bold text-sm text-primary">{course.fixed_credits || 0} Credits</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Duration:
                </span>
                <span className="font-semibold text-foreground">{course.duration_days || 1} Days</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Library className="h-3.5 w-3.5 text-muted-foreground" /> Mapped Skills:
                </span>
                <span className="font-semibold text-foreground">{(course.skills ?? []).length}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Map className="h-3.5 w-3.5 text-muted-foreground" /> Pathways:
                </span>
                <span className="font-semibold text-foreground">{(course.pathways ?? []).length}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabbed Interface */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="overview" className="gap-1.5">
            <BookOpen className="h-4 w-4" /> Overview & Mappings
          </TabsTrigger>
          {(isAdmin || isManager) && (
            <TabsTrigger value="learners" className="gap-1.5">
              <Users className="h-4 w-4" /> Assigned Learners ({courseAssignments.length})
            </TabsTrigger>
          )}
        </TabsList>

        {/* Tab 1: Overview & Mappings */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Course Specifications Card */}
            <Card>
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Course Specifications & Requirements
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Category</span>
                    <p className="font-medium capitalize">{course.course_category?.replace("_", " ") || "Internal"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Type</span>
                    <p className="font-medium capitalize">{course.course_type?.replace("_", " ") || "Optional"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Target Duration</span>
                    <p className="font-medium">{course.duration_days} days to complete</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Fixed Credits</span>
                    <p className="font-medium text-primary">{course.fixed_credits} credits upon completion</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Evidence Requirement</span>
                    <p className="font-medium">
                      {isEvidenceRequired ? "Mandatory Verification Upload" : "No Evidence (Direct Completion)"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Applicable Year</span>
                    <p className="font-medium">{course.applicable_year || new Date().getFullYear()}</p>
                  </div>
                </div>

                {course.provider_name && (
                  <div className="pt-2 border-t space-y-1">
                    <span className="text-xs text-muted-foreground">Certification Provider</span>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{course.provider_name}</p>
                      {course.provider_link && (
                        <a
                          href={course.provider_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center text-xs"
                        >
                          Visit Provider <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {course.is_client_required && (
                  <div className="pt-2 border-t space-y-1">
                    <span className="text-xs text-destructive font-medium">Client Requirement Details</span>
                    <p className="text-sm">Client: <span className="font-medium">{course.client_name || "General Client"}</span></p>
                  </div>
                )}

                {isAdmin && course.fees && (
                  <div className="pt-2 border-t space-y-1 bg-muted/20 p-2.5 rounded-lg">
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5 text-emerald-600" /> Financials (Admin Confidential)
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div>Fee Amount: <span className="font-medium">{course.fees.currency} {course.fees.course_fee_amount || 0}</span></div>
                      <div>Status: <span className="font-medium capitalize">{course.fees.purchase_status}</span></div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Associated Pathways Card */}
            <Card>
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Map className="h-4 w-4 text-primary" /> Associated Learning Pathways ({(course.pathways ?? []).length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Learning journeys that feature this course as a curriculum module.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {(course.pathways ?? []).length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    <Map className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    <p>Not part of any learning pathway yet.</p>
                    <p className="text-xs mt-1">This is an independent course that can be assigned standalone.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {course.pathways.map((p: any) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <div className="space-y-0.5 min-w-0 pr-3">
                          <Link
                            to="/pathways/$pathwayId"
                            params={{ pathwayId: p.id }}
                            className="font-medium text-sm text-primary hover:underline truncate block"
                          >
                            {p.name}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            Sequence: Step {p.sequence_order} {p.is_optional ? "· Optional" : "· Mandatory"}
                          </span>
                        </div>
                        <Button asChild size="sm" variant="outline" className="h-7 text-xs shrink-0">
                          <Link to="/pathways/$pathwayId" params={{ pathwayId: p.id }}>
                            View Pathway
                          </Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Mapped Skills Section */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Library className="h-4 w-4 text-primary" /> Mapped Skills & Competencies ({(course.skills ?? []).length})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Skills awarded to learners upon verified completion and approval of this course.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {(course.skills ?? []).length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  <Library className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p>No skills mapped to this course yet.</p>
                  {(isAdmin || isManager) && (
                    <Button size="sm" variant="outline" className="mt-2" onClick={() => setEditOpen(true)}>
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Map Skills
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {course.skills.map((s: any) => (
                    <div
                      key={s.id || s.skill_name}
                      className="p-3.5 rounded-xl border bg-card hover:border-primary/40 transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          {s.skill_id ? (
                            <Link
                              to="/skills/$skillId"
                              params={{ skillId: s.skill_id }}
                              className="font-semibold text-sm text-foreground hover:text-primary transition-colors truncate block"
                            >
                              {s.skill_name}
                            </Link>
                          ) : (
                            <p className="font-semibold text-sm text-foreground truncate">{s.skill_name}</p>
                          )}
                          <span className="text-[11px] text-muted-foreground">Catalog Skill</span>
                        </div>
                        <Badge variant="secondary" className="bg-primary/10 text-primary text-xs shrink-0 font-medium">
                          +{s.level_gain || 1} Level
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t">
                        <span>Weightage: {s.weightage || 1.0}x</span>
                        {s.skill_id && (
                          <Link
                            to="/skills/$skillId"
                            params={{ skillId: s.skill_id }}
                            className="text-primary hover:underline text-[11px]"
                          >
                            View Skill &rarr;
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Assigned Learners */}
        {(isAdmin || isManager) && (
          <TabsContent value="learners" className="space-y-4">
            <Card>
              <CardHeader className="pb-3 border-b">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" /> Assigned Learners ({courseAssignments.length})
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Employees enrolled in this course and their real-time progress.
                    </CardDescription>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setAssignOpen(true)} className="gap-1.5 shrink-0">
                    <UserPlus className="h-3.5 w-3.5" /> Assign Additional Learners
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {loadingAssignments ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">Loading assigned users...</p>
                ) : courseAssignments.length === 0 ? (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    <Users className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    <p className="font-medium text-foreground">No learners assigned yet</p>
                    <p className="text-xs mt-1">Assign this course to individuals or teams to start tracking their progress.</p>
                    <Button size="sm" variant="default" className="mt-3" onClick={() => setAssignOpen(true)}>
                      <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign Course
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-xs font-semibold text-muted-foreground">
                          <th className="py-2.5 pr-4">Learner</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 pr-4">Deadline</th>
                          <th className="py-2.5 pr-4">Completed Date</th>
                          <th className="py-2.5 pr-4">Assigned By</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courseAssignments.map((a: any) => (
                          <tr key={a.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                            <td className="py-3 pr-4">
                              <p className="font-medium text-foreground">{a.user_name || "Unknown"}</p>
                              <p className="text-xs text-muted-foreground">{a.user_email || "—"}</p>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge className={`${STATUS_STYLE[a.status] ?? ""} capitalize`} variant="outline">
                                {a.status?.replace("_", " ")}
                              </Badge>
                            </td>
                            <td className="py-3 pr-4 text-xs">
                              {a.deadline ? new Date(a.deadline).toLocaleDateString() : "No deadline"}
                            </td>
                            <td className="py-3 pr-4 text-xs text-muted-foreground">
                              {a.completed_at ? new Date(a.completed_at).toLocaleDateString() : "—"}
                            </td>
                            <td className="py-3 pr-4 text-xs text-muted-foreground">
                              {a.assigner_name || "System"}
                            </td>
                            <td className="py-3 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                                title={`Unassign ${a.user_name || "user"}`}
                                onClick={() => {
                                  if (confirm(`Are you sure you want to unassign ${a.user_name || "this user"} from this course?`)) {
                                    unassignMutation.mutate(a.id);
                                  }
                                }}
                                disabled={unassignMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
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
      <AssignDialog
        courseId={course.id}
        courseName={course.name}
        open={assignOpen}
        onOpenChange={setAssignOpen}
        trigger={null}
      />
      <EditCourseDialog
        course={course}
        open={editOpen}
        onOpenChange={setEditOpen}
        trigger={null}
        onUpdated={() => {
          qc.invalidateQueries({ queryKey: ["course-detail", courseId] });
          qc.invalidateQueries({ queryKey: ["admin-courses"] });
        }}
      />
    </div>
  );
}
