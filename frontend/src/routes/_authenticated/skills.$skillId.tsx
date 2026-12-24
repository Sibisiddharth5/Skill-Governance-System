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
  Library,
  BookOpen,
  Map,
  Award,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Pencil,
  AlertCircle,
  FileCheck,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { EditSkillDialog } from "./admin.skills";

export const Route = createFileRoute("/_authenticated/skills/$skillId")({
  component: SkillDetailsPage,
});

const PROFICIENCY_DESCRIPTIONS: Record<string, string> = {
  beginner: "Foundational conceptual knowledge and assisted execution of core tasks.",
  intermediate: "Independent application of concepts in standard business scenarios.",
  advanced: "Mastery and optimization of complex workflows and technical challenges.",
  expert: "Strategic leadership, system architecture, and mentoring other practitioners.",
};

function SkillDetailsPage() {
  const { skillId } = Route.useParams();
  const { isAdmin, isManager, role } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);

  // Fetch skill details
  const { data: skill, isLoading, error } = useQuery({
    queryKey: ["skill-detail", skillId],
    queryFn: () => apiFetch<any>(`/api/skills-catalog/${skillId}`),
  });

  // Fetch mapped courses for this skill
  const { data: mappedCourses, isLoading: loadingCourses } = useQuery({
    queryKey: ["skill-courses", skillId],
    queryFn: () => apiFetch<any[]>(`/api/skills-catalog/${skillId}/courses`),
  });

  // Fetch all pathways to detect which ones contain courses mapped to this skill
  const { data: allPathways } = useQuery({
    queryKey: ["all-pathways-for-skill"],
    queryFn: () => apiFetch<any[]>("/api/pathways"),
  });

  const courses = mappedCourses ?? [];
  const courseIdSet = new Set(courses.map((c) => c.id));

  // Find associated pathways
  const associatedPathways = (allPathways ?? []).filter((p: any) =>
    (p.courses ?? []).some((pc: any) => courseIdSet.has(pc.course_id)) ||
    (p.covered_skills ?? []).some((sk: string) => sk.toLowerCase() === (skill?.name || "").toLowerCase())
  );

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch(`/api/skills-catalog/${skillId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Skill deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-skills"] });
      navigate({ to: (isAdmin || isManager) ? "/admin/skills" : `/${role}/skills` as any });
    },
    onError: (e: any) => toast.error(e.message || "Failed to delete skill"),
  });

  if (isLoading) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="h-44 bg-muted/50 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (error || !skill) {
    return (
      <div className="space-y-4 py-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
        <h2 className="text-lg font-semibold">Skill not found</h2>
        <p className="text-sm text-muted-foreground">The requested skill could not be loaded or may have been deleted.</p>
        <Button asChild variant="outline">
          <Link to={(isAdmin || isManager) ? "/admin/skills" : `/${role}/skills` as any}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Skills
          </Link>
        </Button>
      </div>
    );
  }

  const isEvidenceRequired = skill.evidence_required !== false;
  const backRoute = (isAdmin || isManager) ? "/admin/skills" : `/${role}/skills`;
  const levels = Array.isArray(skill.proficiency_levels) && skill.proficiency_levels.length > 0
    ? skill.proficiency_levels
    : ["beginner", "intermediate", "advanced", "expert"];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button asChild variant="ghost" size="sm" className="h-8 px-2 -ml-2 text-muted-foreground hover:text-foreground">
            <Link to={backRoute as any}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Skill Catalog
            </Link>
          </Button>
          <span>/</span>
          <span className="font-medium text-foreground truncate max-w-xs sm:max-w-md">{skill.name}</span>
        </div>

        {/* Action Buttons for Admin & Manager */}
        {(isAdmin || isManager) && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)} className="gap-1.5">
              <Pencil className="h-4 w-4" />
              Edit Skill
            </Button>
            {isAdmin && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  if (confirm(`Are you sure you want to delete skill "${skill.name}"? This action cannot be undone.`)) {
                    deleteMutation.mutate();
                  }
                }}
                disabled={deleteMutation.isPending}
                title="Delete Skill"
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
                <Badge variant={skill.is_active ? "default" : "secondary"} className="text-xs font-medium">
                  {skill.is_active ? "Active in Catalog" : "Inactive"}
                </Badge>
                {isEvidenceRequired ? (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 text-xs font-medium">
                    <FileCheck className="h-3 w-3 mr-1 inline" /> Evidence Required
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 text-xs font-medium">
                    No Evidence Required
                  </Badge>
                )}
                {skill.family && (
                  <Badge variant="outline" className="capitalize text-xs">
                    Family: {skill.family}
                  </Badge>
                )}
                {skill.category && (
                  <Badge variant="outline" className="capitalize text-xs">
                    Category: {skill.category}
                  </Badge>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Library className="h-6 w-6 text-primary shrink-0" />
                  {skill.name}
                </h1>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  {skill.description || "Reusable enterprise competency defining capability requirements and milestone verification."}
                </p>
              </div>
            </div>

            {/* Quick Metrics Widget */}
            <div className="flex flex-wrap md:flex-col gap-2 shrink-0 md:min-w-[190px] bg-background/80 backdrop-blur-xs p-3.5 rounded-xl border">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-primary" /> Credit Value:
                </span>
                <span className="font-bold text-sm text-primary">{skill.credits || 10} Credits</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-muted-foreground" /> Mapped Courses:
                </span>
                <span className="font-semibold text-foreground">{courses.length}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Map className="h-3.5 w-3.5 text-muted-foreground" /> Pathways:
                </span>
                <span className="font-semibold text-foreground">{associatedPathways.length}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" /> Verification:
                </span>
                <span className="font-semibold text-foreground">
                  {isEvidenceRequired ? "Mandatory" : "Optional"}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs */}
      <Tabs defaultValue="courses" className="space-y-4">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="courses" className="gap-1.5">
            <BookOpen className="h-4 w-4" /> Mapped Courses ({courses.length})
          </TabsTrigger>
          <TabsTrigger value="pathways" className="gap-1.5">
            <Map className="h-4 w-4" /> Associated Pathways ({associatedPathways.length})
          </TabsTrigger>
          <TabsTrigger value="proficiency" className="gap-1.5">
            <Sparkles className="h-4 w-4" /> Proficiency Progression
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Mapped Courses */}
        <TabsContent value="courses" className="space-y-4">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> Courses That Award This Skill ({courses.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Completing any of the following courses contributes toward mastering this skill. Click any course to view full details.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {loadingCourses ? (
                <p className="text-sm text-muted-foreground py-6 text-center">Loading courses...</p>
              ) : courses.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <BookOpen className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p className="font-medium text-foreground">No courses mapped to this skill yet</p>
                  <p className="text-xs mt-1">To link this skill to a course, edit the course in Manage Courses and add this skill.</p>
                  <Button asChild size="sm" variant="outline" className="mt-3">
                    <Link to={(isAdmin || isManager) ? "/admin/courses" : `/${role}/courses` as any}>
                      Browse Course Catalog
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {courses.map((c) => {
                    const isCertReq = c.certificate_required !== false;
                    return (
                      <div
                        key={c.id}
                        className="p-4 rounded-xl border bg-card hover:border-primary/40 hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to="/courses/$courseId"
                              params={{ courseId: c.id }}
                              className="font-semibold text-base text-foreground hover:text-primary transition-colors flex items-center gap-1 group"
                            >
                              <span className="truncate">{c.name}</span>
                              <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                            </Link>
                            <Badge variant={c.is_published ? "default" : "secondary"} className="text-[10px] shrink-0">
                              {c.is_published ? "Published" : "Draft"}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap gap-1.5 text-xs">
                            <Badge variant="outline" className="capitalize text-[11px]">
                              {c.course_category?.replace("_", " ")}
                            </Badge>
                            <Badge variant="outline" className="capitalize text-[11px]">
                              {c.course_type?.replace("_", " ")}
                            </Badge>
                            <Badge variant="secondary" className="font-semibold text-primary text-[11px]">
                              {c.fixed_credits} Credits
                            </Badge>
                            <Badge variant="outline" className="text-[11px]">
                              {c.duration_days} Days
                            </Badge>
                          </div>
                        </div>

                        {/* Skill Gain Info & CTA */}
                        <div className="pt-2 border-t flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-primary/10 text-primary font-medium text-[11px]">
                              +{c.level_gain || 1} Level Gain
                            </Badge>
                            <span className="text-muted-foreground text-[11px]">Weightage: {c.weightage || 1.0}x</span>
                          </div>
                          <Button asChild size="sm" variant="ghost" className="h-7 text-xs text-primary hover:text-primary/80">
                            <Link to="/courses/$courseId" params={{ courseId: c.id }}>
                              View Course <ArrowRight className="h-3 w-3 ml-1" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Associated Pathways */}
        <TabsContent value="pathways" className="space-y-4">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Map className="h-4 w-4 text-primary" /> Learning Pathways Featuring This Skill ({associatedPathways.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Comprehensive learning journeys that incorporate courses teaching this skill. Click any pathway to inspect its curriculum.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {associatedPathways.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <Map className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p className="font-medium text-foreground">Not part of any learning pathway yet</p>
                  <p className="text-xs mt-1">This skill can be incorporated into a pathway by adding its mapped courses.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {associatedPathways.map((p: any) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl border bg-card hover:border-primary/40 hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to="/pathways/$pathwayId"
                            params={{ pathwayId: p.id }}
                            className="font-semibold text-base text-foreground hover:text-primary transition-colors flex items-center gap-1 group"
                          >
                            <span className="truncate">{p.name}</span>
                            <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </Link>
                          <Badge variant={p.is_published ? "default" : "secondary"} className="text-[10px] shrink-0">
                            {p.is_published ? "Published" : "Draft"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {p.description || "Structured learning pathway."}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <Badge variant="outline">{p.courses?.length ?? 0} Courses</Badge>
                        <Badge variant="outline">{(p.covered_skills ?? []).length} Skills</Badge>
                        <Badge variant="secondary" className="font-semibold text-primary">
                          {p.total_credits || 0} Credits
                        </Badge>
                        <Badge variant="outline" className="capitalize">{p.difficulty_level || "Beginner"}</Badge>
                      </div>

                      <div className="pt-2 border-t flex justify-end">
                        <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                          <Link to="/pathways/$pathwayId" params={{ pathwayId: p.id }}>
                            Inspect Pathway Roadmap <ArrowRight className="h-3.5 w-3.5 ml-1" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Proficiency Progression */}
        <TabsContent value="proficiency" className="space-y-4">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> Proficiency Level Progression & Competency Rubric
              </CardTitle>
              <CardDescription className="text-xs">
                Graduated milestones that learners advance through as they complete approved coursework and apply skills in projects.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {levels.map((lvl: string, idx: number) => {
                  const normalized = lvl.toLowerCase();
                  const desc = PROFICIENCY_DESCRIPTIONS[normalized] || "Verified competency milestone within the enterprise skill taxonomy.";
                  return (
                    <div
                      key={lvl}
                      className="p-4 rounded-xl border bg-muted/10 relative flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary flex items-center justify-center h-6 w-6 rounded-full bg-primary/10">
                            {idx + 1}
                          </span>
                          <Badge variant="outline" className="capitalize font-semibold text-xs">
                            {lvl}
                          </Badge>
                        </div>
                        <h4 className="font-semibold text-sm capitalize">{lvl} Milestone</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                      </div>

                      <div className="pt-2 border-t text-[11px] text-muted-foreground flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>Verified via approved coursework</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Controlled Edit Dialog */}
      <EditSkillDialog
        skill={skill}
        open={editOpen}
        onOpenChange={setEditOpen}
        trigger={null}
        onUpdated={() => {
          qc.invalidateQueries({ queryKey: ["skill-detail", skillId] });
          qc.invalidateQueries({ queryKey: ["admin-skills"] });
        }}
      />
    </div>
  );
}
