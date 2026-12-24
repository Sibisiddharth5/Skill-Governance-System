import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Map, Lock, CheckCircle2, Sparkles, ArrowRight, Clock, BookOpen, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/$role/pathways")({
  component: MyPathways,
});

const STEP_STYLE: Record<string, string> = {
  approved: "bg-green-100 text-green-700 border-green-300",
  submitted: "bg-blue-100 text-blue-700 border-blue-300",
  in_progress: "bg-amber-100 text-amber-700 border-amber-300",
  assigned: "bg-slate-100 text-slate-700 border-slate-300",
  rejected: "bg-red-100 text-red-700 border-red-300",
  overdue: "bg-red-100 text-red-700 border-red-300",
  locked: "bg-slate-100 text-slate-400 border-dashed border-slate-300",
  not_assigned: "bg-slate-100 text-slate-400",
};

function MyPathways() {
  const { role } = useAuth();
  const { data: pathways, isLoading } = useQuery({
    queryKey: ["my-pathways"],
    queryFn: () => apiFetch<any[]>("/api/pathways/mine"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page-title">My Learning Pathways</h1>
        <p className="text-muted-foreground">
          Your structured learning journeys. Complete prerequisites sequentially to unlock subsequent steps and earn verified skills.
        </p>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading your pathways…</p>}
      {!isLoading && (pathways ?? []).length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground space-y-3">
            <Map className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="font-medium text-base text-foreground">No pathways assigned yet</p>
            <p>Once your manager or administrator assigns a learning pathway, it will appear here with your sequential courses.</p>
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link to={`/${role}/courses` as any}>Browse Course Catalog</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {(pathways ?? []).map((p) => (
        <Card key={p.id} className="overflow-hidden border-primary/20 shadow-sm">
          <CardHeader className="bg-muted/20 border-b pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Map className="h-5 w-5 text-primary shrink-0" />
                  <CardTitle className="text-lg">{p.name}</CardTitle>
                </div>
                <CardDescription className="text-sm">{p.description || "Structured learning pathway."}</CardDescription>
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  {p.difficulty_level && (
                    <Badge variant="outline" className="capitalize">
                      {p.difficulty_level} Level
                    </Badge>
                  )}
                  {p.estimated_duration_days && (
                    <Badge variant="outline">
                      <Clock className="mr-1 h-3 w-3" />
                      {p.estimated_duration_days} Days
                    </Badge>
                  )}
                  {p.target_role && <Badge variant="outline">{p.target_role}</Badge>}
                  {p.target_department && <Badge variant="outline">{p.target_department}</Badge>}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                {p.completed ? (
                  <Badge className="bg-green-600 hover:bg-green-700 text-white font-medium px-3 py-1">
                    <CheckCircle2 className="mr-1.5 h-4 w-4" /> Completed
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="font-semibold text-sm px-3 py-1">
                    {p.progress_pct}% Complete
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {p.steps?.filter((s: any) => s.status === "approved").length} of {p.steps?.length} courses finished
                  {p.total_credits ? ` (${p.earned_credits || 0} / ${p.total_credits} credits)` : ""}
                </span>
              </div>
            </div>

            {/* Covered Skills pill section */}
            {p.covered_skills && p.covered_skills.length > 0 && (
              <div className="mt-3 pt-3 border-t flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-muted-foreground flex items-center gap-1 mr-1">
                  <Sparkles className="h-3.5 w-3.5 text-primary" /> Skills You Gain:
                </span>
                {p.covered_skills.map((skillName: string) => (
                  <Badge key={skillName} variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                    {skillName}
                  </Badge>
                ))}
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1.5 font-medium">
                <span>Pathway Progress {p.total_credits ? `(${p.earned_credits || 0} / ${p.total_credits} Credits Earned)` : ""}</span>
                <span>{p.progress_pct}%</span>
              </div>
              <Progress value={p.progress_pct} className="h-2.5" />
            </div>

            <div className="space-y-2.5 pt-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sequential Course Steps
              </h4>
              {p.steps.map((st: any) => {
                const isLocked = st.status === "locked";
                const isApproved = st.status === "approved";
                const isPending = st.status === "submitted";
                const canWork = !isLocked && !isApproved;

                return (
                  <div
                    key={st.course_id}
                    className={`flex flex-col gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                      isLocked ? "bg-muted/30 opacity-75 border-dashed" : isApproved ? "bg-green-50/40 border-green-200" : "bg-card hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isApproved
                            ? "bg-green-600 text-white"
                            : isLocked
                            ? "bg-muted text-muted-foreground"
                            : "bg-primary text-primary-foreground"
                        }`}
                      >
                        {isApproved ? <CheckCircle2 className="h-4 w-4" /> : st.sequence}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm leading-tight text-foreground truncate">{st.course_name}</p>
                          {st.is_optional && <Badge variant="outline" className="text-[10px] py-0">Optional</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {st.credits} Credits
                          {st.deadline ? ` · Due ${new Date(st.deadline).toLocaleDateString()}` : ""}
                        </p>
                        {/* Mapped Skills for this Step */}
                        {st.skills && st.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {st.skills.map((sk: string) => (
                              <Badge key={sk} variant="outline" className="text-[10px] py-0 bg-background/50">
                                {sk}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-10 sm:pl-0">
                      <Badge className={`${STEP_STYLE[st.status] ?? ""} capitalize`} variant="outline">
                        {isLocked && <Lock className="mr-1 h-3 w-3 inline" />}
                        {isApproved && <CheckCircle2 className="mr-1 h-3 w-3 inline" />}
                        {st.status.replace(/_/g, " ")}
                      </Badge>

                      {canWork && (
                        <Button asChild size="sm" variant={isPending ? "outline" : "default"} className="h-8 text-xs">
                          <Link to={`/${role}/assignments` as any}>
                            {isPending ? "View Submission" : "Work on Course"}
                            <ArrowRight className="ml-1 h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                      {isLocked && (
                        <span className="text-xs text-muted-foreground italic flex items-center gap-1">
                          <Lock className="h-3 w-3" /> Prerequisites pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
