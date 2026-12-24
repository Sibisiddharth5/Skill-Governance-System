import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, Clock, AlertCircle, Upload, GraduationCap } from "lucide-react";

export const Route = createFileRoute("/_authenticated/intern")({
  component: InternPage,
});

function InternPage() {
  const { user, roles, role, isIntern } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["intern-assignments", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<any[]>("/api/assignments/mine"),
  });

  if (!isIntern) {
    return (
      <div className="space-y-4">
        <h1 className="text-page-title">Onboarding</h1>
        <p className="text-sm text-muted-foreground">This page is tailored for interns. You are logged in as: <span className="capitalize font-medium">{roles.join(", ")}</span>.</p>
      </div>
    );
  }

  const mandatory = (data ?? []).filter((a: any) =>
    a.reason === "mandatory_policy" || a.course?.course_type === "mandatory"
  );
  const recommended = (data ?? []).filter((a: any) =>
    a.course?.course_type === "recommended" && !mandatory.find((m: any) => m.id === a.id)
  );
  const optional = (data ?? []).filter((a: any) =>
    !mandatory.find((m: any) => m.id === a.id) && !recommended.find((r: any) => r.id === a.id)
  );

  const mandatoryDone = mandatory.filter((a: any) => a.status === "approved").length;
  const pct = mandatory.length ? Math.round((mandatoryDone / mandatory.length) * 100) : 0;
  const allMandatoryDone = mandatoryDone === mandatory.length && mandatory.length > 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Intern Onboarding</h1>
        <p className="text-muted-foreground">Complete your mandatory training to unlock project work.</p>
      </div>

      {/* Hero status */}
      <div className={`rounded-2xl border p-6 ${allMandatoryDone ? "border-green-200 bg-green-50/50" : "border-primary/20 bg-primary/5"}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Onboarding progress</p>
            <p className="text-4xl font-bold mt-1">{mandatoryDone}<span className="text-2xl text-muted-foreground">/{mandatory.length}</span></p>
            <p className="text-sm text-muted-foreground mt-1">mandatory courses completed</p>
          </div>
          {allMandatoryDone ? (
            <div className="flex flex-col items-center gap-2">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
              <Badge variant="default" className="bg-green-600">Onboarding Complete!</Badge>
            </div>
          ) : (
            <div className="text-right">
              <p className="text-3xl font-bold text-primary">{pct}%</p>
              <p className="text-xs text-muted-foreground">{mandatory.length - mandatoryDone} remaining</p>
            </div>
          )}
        </div>
        <Progress value={pct} className="mt-4 h-3" />
      </div>

      {/* Mandatory checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            Mandatory Training Checklist
          </CardTitle>
          <CardDescription>Must be completed before project assignment</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!isLoading && mandatory.length === 0 && (
            <p className="text-sm text-muted-foreground">No mandatory courses assigned yet. Ask your manager.</p>
          )}
          {mandatory.map((a: any) => {
            const isDone = a.status === "approved";
            const isOverdue = !isDone && new Date(a.deadline) < new Date();
            const isPending = a.status === "submitted";
            return (
              <div key={a.id} className={`flex items-center justify-between rounded-lg border p-3 transition hover:bg-muted/30 ${isOverdue ? "border-destructive/40" : ""}`}>
                <div className="flex items-center gap-3">
                  {isDone
                    ? <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                    : isPending
                    ? <Clock className="h-5 w-5 text-amber-500 shrink-0" />
                    : isOverdue
                    ? <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                    : <Circle className="h-5 w-5 text-muted-foreground shrink-0" />}
                  <div>
                    <p className="text-sm font-medium">{a.course?.name ?? "—"}</p>
                    <p className={`text-xs ${isOverdue ? "text-destructive" : "text-muted-foreground"}`}>
                      Due {a.deadline} · {a.course?.fixed_credits ?? 0} credits
                      {isOverdue && " · OVERDUE"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={isDone ? "default" : isOverdue ? "destructive" : "secondary"} className="capitalize">
                    {a.status.replace("_", " ")}
                  </Badge>
                  {!isDone && (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/$role/assignments" params={{ role: role || "intern" }}><Upload className="mr-1 h-3 w-3" />Upload</Link>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Recommended */}
      {recommended.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommended Courses</CardTitle>
            <CardDescription>Not mandatory but strongly advised for your role</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {recommended.map((a: any) => {
              const isDone = a.status === "approved";
              return (
                <div key={a.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    {isDone ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                    <div>
                      <p className="text-sm font-medium">{a.course?.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">Due {a.deadline} · {a.course?.fixed_credits ?? 0} credits</p>
                    </div>
                  </div>
                  <Badge variant={isDone ? "default" : "secondary"} className="capitalize">{a.status.replace("_", " ")}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* All remaining */}
      {optional.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Other Assignments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {optional.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{a.course?.name ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">Due {a.deadline} · {a.reason?.replace(/_/g, " ")}</p>
                </div>
                <Badge variant="secondary" className="capitalize">{a.status.replace("_", " ")}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Tip box */}
      {!allMandatoryDone && mandatory.length > 0 && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Next step</p>
          <p className="mt-1">
            Complete your mandatory training by uploading evidence for each course.
            Head to <Link to="/$role/assignments" params={{ role: role || "intern" }} className="text-primary underline">My Assignments</Link> to get started.
          </p>
        </div>
      )}
    </div>
  );
}
