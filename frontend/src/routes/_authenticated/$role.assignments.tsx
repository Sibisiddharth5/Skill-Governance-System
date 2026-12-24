import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { toast } from "sonner";
import { Upload, Play, AlertCircle, CheckCircle2, Clock, XCircle, Lock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/$role/assignments")({
  component: MyAssignments,
});

const STATUS_COLORS: Record<string, any> = {
  assigned: "secondary",
  in_progress: "default",
  submitted: "default",
  approved: "default",
  rejected: "destructive",
  overdue: "destructive",
};

const STATUS_ICONS: Record<string, any> = {
  assigned: Clock,
  in_progress: Play,
  submitted: Upload,
  approved: CheckCircle2,
  rejected: XCircle,
  overdue: AlertCircle,
};

function MyAssignments() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["my-assignments", user?.id],
    enabled: !!user,
    queryFn: () => apiFetch<any[]>("/api/assignments/mine"),
  });

  const markInProgress = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/assignments/${id}`, { method: "PATCH", body: JSON.stringify({ status: "in_progress" }) }),
    onSuccess: () => {
      toast.success("Marked as in progress");
      qc.invalidateQueries({ queryKey: ["my-assignments"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const directComplete = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/assignments/${id}/complete`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Course marked as completed! Credits awarded.");
      qc.invalidateQueries({ queryKey: ["my-assignments"] });
      qc.invalidateQueries({ queryKey: ["my-skills"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to complete course"),
  });

  const filtered = (data ?? []).filter((a: any) => filter === "all" || a.status === filter);

  const counts = (data ?? []).reduce((acc: any, a: any) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-page-title">My Assignments</h1>
          <p className="text-muted-foreground">Track deadlines and submit evidence for approval.</p>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All ({data?.length ?? 0})</SelectItem>
            {["assigned", "in_progress", "submitted", "approved", "rejected", "overdue"].map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")} ({counts[s] ?? 0})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {[
          { key: "assigned", label: "Assigned", color: "text-muted-foreground" },
          { key: "in_progress", label: "In Progress", color: "text-blue-500" },
          { key: "submitted", label: "Submitted", color: "text-amber-500" },
          { key: "approved", label: "Approved", color: "text-green-600" },
          { key: "rejected", label: "Rejected", color: "text-destructive" },
          { key: "overdue", label: "Overdue", color: "text-destructive" },
        ].map(({ key, label, color }) => (
          <button key={key} onClick={() => setFilter(filter === key ? "all" : key)}
            className={`rounded-lg border p-3 text-center transition hover:border-primary ${filter === key ? "border-primary bg-primary/5" : ""}`}>
            <p className={`text-2xl font-bold ${color}`}>{counts[key] ?? 0}</p>
            <p className="text-[10px] text-muted-foreground">{label}</p>
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

      <div className="grid gap-4">
        {filtered.map((a: any) => {
          const isOverdue = a.status !== "approved" && new Date(a.deadline) < new Date();
          const effectiveStatus = isOverdue && a.status !== "approved" && a.status !== "submitted" ? "overdue" : a.status;
          const StatusIcon = STATUS_ICONS[effectiveStatus] ?? Clock;
          const canStart = a.status === "assigned";
          const canUpload = !["approved"].includes(a.status);
          const wasRejected = a.status === "rejected";

          const isLocked = a.is_locked === true;
          return (
            <Card key={a.id} className={isLocked ? "opacity-70 border-muted" : isOverdue && a.status !== "approved" ? "border-destructive/40" : ""}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="text-base flex items-center gap-2">
                      {isLocked && <Lock className="h-4 w-4 text-muted-foreground shrink-0" />}
                      {a.course?.name ?? "—"}
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground capitalize">
                      {a.course?.course_category?.replace("_", " ")} · {a.reason?.replace(/_/g, " ")} · assigned by {a.assigner_name ?? "admin"}
                      {a.pathway_id && <span className="ml-2 text-blue-500">· Step {a.pathway_sequence}</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <Badge variant="outline">{a.course?.fixed_credits ?? 0} credits</Badge>
                    {a.course?.certificate_required !== false ? (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                        Evidence Required
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
                        No Evidence Req
                      </Badge>
                    )}
                    {isLocked
                      ? <Badge variant="secondary" className="gap-1"><Lock className="h-3 w-3" />Locked</Badge>
                      : <Badge variant={STATUS_COLORS[effectiveStatus] ?? "secondary"} className="capitalize gap-1">
                          <StatusIcon className="h-3 w-3" />
                          {effectiveStatus.replace("_", " ")}
                        </Badge>
                    }
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLocked && (
                  <div className="rounded-md border border-muted bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                    Complete the previous step in this learning pathway to unlock.
                  </div>
                )}
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                  <span>Deadline: <span className={`font-medium ${isOverdue ? "text-destructive" : "text-foreground"}`}>{a.deadline}</span></span>
                  {a.completed_at && <span>Completed: <span className="font-medium text-foreground">{new Date(a.completed_at).toLocaleDateString()}</span></span>}
                  {a.notes && <span>Notes: <span className="text-foreground">{a.notes}</span></span>}
                </div>

                {wasRejected && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                    <strong>Rejected.</strong> Please re-upload with corrected evidence.
                  </div>
                )}

                {!isLocked && a.status !== "approved" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {canStart && (
                      <Button size="sm" variant="outline" onClick={() => markInProgress.mutate(a.id)}
                        disabled={markInProgress.isPending}>
                        <Play className="mr-2 h-4 w-4" /> Start
                      </Button>
                    )}

                    {/* Direct completion button when evidence is not required */}
                    {a.course?.certificate_required === false && (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                        onClick={() => directComplete.mutate(a.id)}
                        disabled={directComplete.isPending}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {directComplete.isPending ? "Completing..." : "Mark as Complete"}
                      </Button>
                    )}

                    {/* Evidence upload: mandatory if certificate_required, optional if not */}
                    {canUpload && (
                      <UploadEvidence
                        assignmentId={a.id}
                        label={
                          wasRejected
                            ? "Re-upload required evidence"
                            : a.course?.certificate_required !== false
                            ? "Upload Evidence & Submit"
                            : "Attach optional evidence"
                        }
                      />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
        {!isLoading && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground">No assignments match this filter.</p>
        )}
      </div>
    </div>
  );
}

function UploadEvidence({ assignmentId, label }: { assignmentId: string; label: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [credentialUrl, setCredentialUrl] = useState("");
  const [issued, setIssued] = useState("");
  const [expiry, setExpiry] = useState("");
  const [certId, setCertId] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!file || !user) return;
    if (file.size > 1024 * 1024) { toast.error("File must be ≤ 1 MB"); return; }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) { toast.error("Only PDF / JPG / PNG"); return; }
    setBusy(true);
    const formData = new FormData();
    formData.append("assignment_id", assignmentId);
    if (credentialUrl) formData.append("credential_url", credentialUrl);
    if (issued) formData.append("issued_date", issued);
    if (expiry) formData.append("expiry_date", expiry);
    if (certId) formData.append("certificate_id", certId);
    formData.append("file", file);
    try {
      await apiFetch("/api/evidence", { method: "POST", body: formData });
      toast.success("Evidence submitted for review");
      setOpen(false);
      setFile(null); setCredentialUrl(""); setIssued(""); setExpiry(""); setCertId("");
      qc.invalidateQueries({ queryKey: ["my-assignments"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to submit evidence");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Upload className="mr-2 h-4 w-4" />{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Upload evidence</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>File (PDF/JPG/PNG, ≤ 1 MB) *</Label><Input type="file" accept=".pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
          <div><Label>Credential URL (optional)</Label><Input value={credentialUrl} onChange={(e) => setCredentialUrl(e.target.value)} placeholder="https://…" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Issued date</Label><Input type="date" value={issued} onChange={(e) => setIssued(e.target.value)} /></div>
            <div><Label>Expiry date</Label><Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></div>
          </div>
          <div><Label>Certificate / Credential ID</Label><Input value={certId} onChange={(e) => setCertId(e.target.value)} placeholder="Optional" /></div>
          <Button onClick={submit} disabled={busy || !file} className="w-full">{busy ? "Uploading…" : "Submit for approval"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
