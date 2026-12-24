import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Map, BookOpen, GraduationCap, Upload, Sparkles, Clock, Search, Layers } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { apiFetch as fetchApi } from "@/lib/api";

export const Route = createFileRoute("/_authenticated/$role/courses")({
  component: Courses,
});

function Courses() {
  const [search, setSearch] = useState("");
  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ["courses-catalog"],
    queryFn: async () => {
      return apiFetch<any[]>("/api/courses");
    },
  });
  const { data: pathways, isLoading: loadingPathways } = useQuery({
    queryKey: ["learning-pathways"],
    queryFn: async () => apiFetch<any[]>("/api/pathways"),
  });

  const filteredCourses = (courses ?? []).filter((c: any) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase()) ||
    c.course_category?.toLowerCase().includes(search.toLowerCase()) ||
    c.skills?.some((s: any) => s.skill_name.toLowerCase().includes(search.toLowerCase()))
  );

  const filteredPathways = (pathways ?? []).filter((p: any) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase()) ||
    p.covered_skills?.some((sk: string) => sk.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-page-title">Course & Pathway Catalog</h1>
          <p className="text-muted-foreground">Discover structured pathways and individual courses to level up your competencies.</p>
        </div>
        <div className="flex items-center gap-2">
          <PastLearningDialog />
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by title, description, or skill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Tabs defaultValue="pathways">
        <TabsList>
          <TabsTrigger value="pathways">
            <Map className="mr-2 h-4 w-4" />
            Learning Pathways ({filteredPathways.length})
          </TabsTrigger>
          <TabsTrigger value="courses">
            <BookOpen className="mr-2 h-4 w-4" />
            All Courses ({filteredCourses.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pathways" className="mt-4">
          {loadingPathways && <p className="text-sm text-muted-foreground">Loading pathways…</p>}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPathways.map((p: any) => {
              const totalCredits = (p.courses ?? []).reduce((acc: number, c: any) => acc + (c.course?.fixed_credits || 0), 0);
              return (
                <Card key={p.id} className="border-primary/20 bg-gradient-to-b from-card to-primary/[0.02] flex flex-col justify-between shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base font-semibold leading-snug">{p.name}</CardTitle>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge variant="outline" className="capitalize">
                          {p.difficulty_level}
                        </Badge>
                        <Badge variant={p.is_published ? "default" : "secondary"} className="text-xs">
                          {p.is_published ? "Published" : "Draft"}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="line-clamp-2 text-xs">{p.description || "Structured learning journey."}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3.5 text-sm pt-0 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <Badge variant="outline" className="font-semibold text-primary">{p.courses?.length ?? 0} Courses</Badge>
                        <Badge variant="outline" className="font-semibold text-blue-600 dark:text-blue-400">{(p.covered_skills ?? []).length} Skills</Badge>
                        <Badge variant="outline" className="font-semibold text-emerald-600 dark:text-emerald-400">{totalCredits} Total Credits</Badge>
                        {p.estimated_duration_days && (
                          <Badge variant="secondary" className="text-[11px]">
                            <Clock className="mr-1 h-3 w-3" />
                            {p.estimated_duration_days} Days
                          </Badge>
                        )}
                        {p.target_role && <Badge variant="outline" className="text-[11px]">{p.target_role}</Badge>}
                        {p.target_department && <Badge variant="outline" className="text-[11px]">{p.target_department}</Badge>}
                      </div>

                      {/* Covered skills from mapped courses */}
                      {p.covered_skills && p.covered_skills.length > 0 && (
                        <div className="rounded-md border border-primary/10 bg-primary/5 p-2 text-xs space-y-1">
                          <span className="font-semibold text-primary flex items-center gap-1 text-[11px]">
                            <Sparkles className="h-3 w-3" /> Skills Covered ({p.covered_skills.length}):
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {p.covered_skills.map((sk: string) => (
                              <Badge key={sk} variant="outline" className="text-[10px] py-0 bg-background/80">
                                {sk}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="font-medium text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5 text-primary" /> Ordered Curriculum ({p.courses?.length ?? 0} modules)
                        </p>
                        <div className="space-y-1.5 text-xs max-h-40 overflow-y-auto">
                          {p.courses?.map((c: any) => {
                            const course = c.course;
                            const isEvidenceReq = course?.certificate_required !== false;
                            const skills = course?.skills || [];
                            return (
                              <div key={c.id || c.course_id} className="rounded border bg-muted/20 p-1.5 space-y-1">
                                <div className="flex items-center justify-between gap-1 text-muted-foreground">
                                  <div className="flex items-center gap-2 truncate">
                                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                                      {c.sequence_order}
                                    </span>
                                    <span className="truncate font-medium text-foreground">{course?.name || "Course"}</span>
                                    {c.is_optional && <span className="text-[10px] text-muted-foreground/70">(Optional)</span>}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="text-[10px] font-semibold text-primary">{course?.fixed_credits || 0} cr</span>
                                    {isEvidenceReq ? (
                                      <Badge variant="outline" className="text-[9px] px-1 py-0 bg-blue-50 text-blue-700 border-blue-200">Evidence Req</Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-[9px] px-1 py-0 bg-emerald-50 text-emerald-700 border-emerald-200">No Evidence</Badge>
                                    )}
                                  </div>
                                </div>
                                {skills.length > 0 && (
                                  <div className="flex flex-wrap gap-1 ml-6">
                                    {skills.map((sk: any) => (
                                      <span key={sk.id || sk.skill_name} className="text-[9px] bg-background px-1 py-0.2 rounded border text-muted-foreground">
                                        {sk.skill_name} (+{sk.level_gain} Lvl)
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {!loadingPathways && filteredPathways.length === 0 && (
              <div className="col-span-full py-8 text-center text-sm text-muted-foreground">
                No learning pathways found matching your criteria.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="courses" className="mt-4">
          {loadingCourses && <p className="text-sm text-muted-foreground">Loading courses…</p>}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((c: any) => (
              <Card key={c.id} className="flex flex-col justify-between shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base font-semibold leading-snug">{c.name}</CardTitle>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant={c.is_published ? "default" : "secondary"} className="shrink-0 text-xs">
                        {c.is_published ? "Published" : "Draft"}
                      </Badge>
                      {c.certificate_required !== false ? (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                          Evidence Required
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
                          No Evidence
                        </Badge>
                      )}
                    </div>
                  </div>
                  <CardDescription className="line-clamp-2 text-xs">{c.description || "—"}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm pt-0 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="capitalize text-xs">{c.course_category.replace("_", " ")}</Badge>
                      <Badge variant="outline" className="capitalize text-xs">{c.course_type.replace("_", " ")}</Badge>
                      <Badge variant="secondary" className="text-xs font-semibold text-primary">{c.fixed_credits} credits</Badge>
                      <Badge variant="outline" className="text-xs">{c.duration_days} days</Badge>
                      {c.is_client_required && <Badge variant="destructive" className="text-xs">Client Required</Badge>}
                    </div>

                    {/* Mapped Skills with Level Gain */}
                    {c.skills && c.skills.length > 0 && (
                      <div className="rounded-md border p-2 bg-muted/30 text-xs space-y-1">
                        <span className="font-semibold text-muted-foreground flex items-center gap-1 text-[11px]">
                          <Sparkles className="h-3 w-3 text-primary" /> Mapped Skills ({c.skills.length}):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {c.skills.map((sk: any) => (
                            <Badge key={sk.skill_name} variant="outline" className="text-[10px] py-0 bg-background">
                              {sk.skill_name} (+{sk.level_gain} Lvl)
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mapped Learning Pathways */}
                    {c.pathways && c.pathways.length > 0 && (
                      <div className="rounded-md border border-blue-200/60 bg-blue-50/30 p-2 text-xs space-y-1">
                        <span className="font-semibold text-muted-foreground flex items-center gap-1 text-[11px]">
                          <Map className="h-3 w-3 text-primary" /> In Learning Pathways ({c.pathways.length}):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {c.pathways.map((pw: any) => (
                            <Badge key={pw.id} variant="secondary" className="text-[10px]">
                              {pw.name} (Step {pw.sequence_order})
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {c.provider_name && (
                    <p className="text-[11px] text-muted-foreground border-t pt-2">
                      Provider: <span className="font-medium text-foreground">{c.provider_name}</span>
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
            {!loadingCourses && filteredCourses.length === 0 && (
              <div className="col-span-full py-8 text-center text-sm text-muted-foreground">
                No courses found matching your criteria.
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PastLearningDialog() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!file) return;
    if (file.size > 1024 * 1024) { toast.error("File must be ≤ 1 MB"); return; }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) { toast.error("Only PDF / JPG / PNG"); return; }
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      await fetchApi("/api/evidence", { method: "POST", body: fd });
      toast.success("Prior learning submitted for review");
      setOpen(false); setFile(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to submit");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline"><Upload className="mr-2 h-4 w-4" />Submit prior learning</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Submit prior learning</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Share evidence of learning completed outside assigned courses. It will be reviewed by your manager or admin.</p>
        <div className="space-y-3">
          <div>
            <Label>Certificate / evidence file (PDF, JPG, PNG — ≤ 1 MB)</Label>
            <Input type="file" accept=".pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <Button onClick={submit} disabled={busy || !file} className="w-full">
            {busy ? "Submitting…" : "Submit for review"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
