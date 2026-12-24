import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import {
  Check,
  X,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  RefreshCw,
  Search,
  Filter,
  History,
  Award,
  FileText,
  User,
  Calendar,
  AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/approvals")({
  component: Approvals,
});

function Approvals() {
  const { user, isAdmin, isManager } = useAuth();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState("pending");
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");

  // Reject dialog state
  const [rejectDialog, setRejectDialog] = useState<{
    open: boolean;
    evidence: any | null;
    reason: string;
  }>({
    open: false,
    evidence: null,
    reason: "",
  });

  // Query stats
  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ["evidence-stats"],
    enabled: isAdmin || isManager,
    queryFn: async () => {
      return apiFetch<{
        pending_count: number;
        approved_count: number;
        rejected_count: number;
        total_reviewed: number;
        total_credits_awarded: number;
      }>("/api/evidence/stats");
    },
  });

  // Query pending evidence
  const {
    data: pendingData,
    isLoading: isPendingLoading,
    refetch: refetchPending,
  } = useQuery({
    queryKey: ["pending-evidence"],
    enabled: isAdmin || isManager,
    queryFn: async () => {
      return apiFetch<any[]>("/api/evidence/pending");
    },
  });

  // Query history evidence
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ["evidence-history"],
    enabled: isAdmin || isManager,
    queryFn: async () => {
      return apiFetch<any[]>("/api/evidence/history");
    },
  });

  if (!isAdmin && !isManager) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        <ShieldCheck className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
        <p className="font-semibold text-slate-800">Access Restricted</p>
        <p>This verification portal is accessible only to Managers and Administrators.</p>
      </div>
    );
  }

  function handleRefreshAll() {
    refetchStats();
    refetchPending();
    refetchHistory();
    toast.info("Approvals data refreshed");
  }

  function viewFile(evidenceId: string) {
    const token = localStorage.getItem("sgs_token");
    const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
    window.open(`${baseUrl}/api/evidence/${evidenceId}/file?token=${token}`, "_blank");
  }

  async function approve(ev: any) {
    try {
      await apiFetch(`/api/evidence/${ev.id}/approve`, { method: "PATCH" });
      const credits = ev.assignment?.course?.fixed_credits ?? 0;
      toast.success(`Approved — ${credits} credits awarded to ${ev.user_name || "user"}`);
      qc.invalidateQueries({ queryKey: ["pending-evidence"] });
      qc.invalidateQueries({ queryKey: ["evidence-history"] });
      qc.invalidateQueries({ queryKey: ["evidence-stats"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to approve evidence");
    }
  }

  async function confirmReject() {
    if (!rejectDialog.evidence) return;
    if (!rejectDialog.reason.trim()) {
      toast.error("Please provide a rejection reason for feedback");
      return;
    }

    try {
      await apiFetch(`/api/evidence/${rejectDialog.evidence.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejection_reason: rejectDialog.reason.trim() }),
      });
      toast.success("Submission rejected with feedback sent to learner");
      setRejectDialog({ open: false, evidence: null, reason: "" });
      qc.invalidateQueries({ queryKey: ["pending-evidence"] });
      qc.invalidateQueries({ queryKey: ["evidence-history"] });
      qc.invalidateQueries({ queryKey: ["evidence-stats"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to reject evidence");
    }
  }

  // Filtered history
  const filteredHistory = useMemo(() => {
    const list = historyData ?? [];
    return list.filter((item: any) => {
      // Status filter
      if (historyStatusFilter !== "all" && item.status !== historyStatusFilter) {
        return false;
      }
      // Text search
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        const matchCourse = item.assignment?.course?.name?.toLowerCase().includes(q);
        const matchUser =
          item.user_name?.toLowerCase().includes(q) ||
          item.user_email?.toLowerCase().includes(q);
        const matchReviewer =
          item.reviewer_name?.toLowerCase().includes(q) ||
          item.reviewer_email?.toLowerCase().includes(q);
        const matchFile = item.file_name?.toLowerCase().includes(q);
        return matchCourse || matchUser || matchReviewer || matchFile;
      }
      return true;
    });
  }, [historyData, historySearch, historyStatusFilter]);

  const pendingList = pendingData ?? [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-primary" />
            Verification & Approval Center
          </h1>
          <p className="text-muted-foreground text-sm">
            Review submitted course evidence, grant learning credits, and audit verified completion history.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefreshAll}
          className="gap-1.5 self-start sm:self-auto text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Top Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Pending Review */}
        <Card className="border-amber-200 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                Pending Verification
              </span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats?.pending_count ?? pendingList.length}
              </span>
              <span className="text-xs text-muted-foreground">awaiting review</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Requires reviewer approval</p>
          </CardContent>
        </Card>

        {/* Approved Submissions */}
        <Card className="border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
                Approved Activities
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats?.approved_count ?? 0}
              </span>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                +{stats?.total_credits_awarded ?? 0} credits
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Verified and credited</p>
          </CardContent>
        </Card>

        {/* Rejected Submissions */}
        <Card className="border-rose-200 bg-rose-50/40 dark:border-rose-900/40 dark:bg-rose-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-800 dark:text-rose-400 uppercase tracking-wider">
                Rejected / Returned
              </span>
              <XCircle className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats?.rejected_count ?? 0}
              </span>
              <span className="text-xs text-muted-foreground">sent for revision</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Feedback provided to submitter</p>
          </CardContent>
        </Card>

        {/* Total Processed */}
        <Card className="border-blue-200 bg-blue-50/40 dark:border-blue-900/40 dark:bg-blue-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-800 dark:text-blue-400 uppercase tracking-wider">
                Total Activities Logged
              </span>
              <History className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats?.total_reviewed ?? 0}
              </span>
              <span className="text-xs text-muted-foreground">in audit trail</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">All historical reviews</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-100 dark:bg-slate-800 p-1">
          <TabsTrigger value="pending" className="gap-2 text-xs font-medium">
            <Clock className="h-3.5 w-3.5" />
            Pending Approvals
            {pendingList.length > 0 && (
              <Badge className="bg-amber-500 hover:bg-amber-500 text-white text-[10px] px-1.5 py-0 rounded-full">
                {pendingList.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2 text-xs font-medium">
            <History className="h-3.5 w-3.5" />
            Approval History & Reviewers
            {(historyData?.length ?? 0) > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 rounded-full">
                {historyData?.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* =================================================================== */}
        {/* TAB 1: PENDING APPROVALS                                           */}
        {/* =================================================================== */}
        <TabsContent value="pending" className="space-y-4">
          {isPendingLoading ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                Loading pending submissions...
              </CardContent>
            </Card>
          ) : pendingList.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mb-3">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-base">
                  All Caught Up!
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  There are no pending submissions awaiting review. Check the Approval History tab to view past activities.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingList.map((ev: any) => (
                <PendingCard
                  key={ev.id}
                  ev={ev}
                  onView={viewFile}
                  onApprove={approve}
                  onOpenReject={() =>
                    setRejectDialog({
                      open: true,
                      evidence: ev,
                      reason: "",
                    })
                  }
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* =================================================================== */}
        {/* TAB 2: APPROVAL HISTORY & AUDIT TRAIL                              */}
        {/* =================================================================== */}
        <TabsContent value="history" className="space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-3 border-b bg-slate-50/50 dark:bg-slate-900/30">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" />
                    Review Activity History
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Complete historical log of all verification decisions and who approved or rejected each activity.
                  </CardDescription>
                </div>

                {/* Filter and search controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                    <Input
                      placeholder="Search activity, submitter, reviewer..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="pl-8 h-8 text-xs bg-white dark:bg-slate-950"
                    />
                  </div>

                  <Select
                    value={historyStatusFilter}
                    onValueChange={(val) => setHistoryStatusFilter(val)}
                  >
                    <SelectTrigger className="w-36 h-8 text-xs bg-white dark:bg-slate-950">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="approved">Approved Only</SelectItem>
                      <SelectItem value="rejected">Rejected Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {isHistoryLoading ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                  Loading activity history...
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No historical approval records found matching your filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="text-xs">
                    <TableHeader className="bg-slate-50 dark:bg-slate-900/50">
                      <TableRow>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Activity / Course
                        </TableHead>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Submitter
                        </TableHead>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Submitted On
                        </TableHead>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Status
                        </TableHead>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Reviewed By (Approver)
                        </TableHead>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Reviewed On
                        </TableHead>
                        <TableHead className="font-semibold text-slate-700 dark:text-slate-300">
                          Outcome / Notes
                        </TableHead>
                        <TableHead className="text-right font-semibold text-slate-700 dark:text-slate-300">
                          Evidence
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredHistory.map((item: any) => {
                        const course = item.assignment?.course;
                        const isApproved = item.status === "approved";
                        const isReviewerMe = user?.id && item.reviewed_by === user.id;

                        return (
                          <TableRow key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                            {/* Course / Activity */}
                            <TableCell className="font-medium max-w-[220px]">
                              <p className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                {course?.name || "Independent Learning Evidence"}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <Badge variant="outline" className="text-[9px] px-1 py-0 capitalize">
                                  {course?.course_type || "Course"}
                                </Badge>
                                <span className="text-[10px] text-muted-foreground">
                                  {course?.fixed_credits ? `${course.fixed_credits} cr value` : "—"}
                                </span>
                              </div>
                            </TableCell>

                            {/* Submitter */}
                            <TableCell>
                              <div>
                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                  {item.user_name || item.user_email}
                                </p>
                                <p className="text-[11px] text-muted-foreground">{item.user_email}</p>
                                {(item.user_team || item.user_department) && (
                                  <span className="text-[10px] text-muted-foreground/80 block">
                                    {item.user_team ? `${item.user_team} Team` : item.user_department}
                                  </span>
                                )}
                              </div>
                            </TableCell>

                            {/* Submitted At */}
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {new Date(item.submitted_at).toLocaleDateString()}
                              <span className="block text-[10px] text-muted-foreground/70">
                                {new Date(item.submitted_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </TableCell>

                            {/* Status */}
                            <TableCell>
                              {isApproved ? (
                                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[10px] gap-1 font-semibold">
                                  <Check className="h-3 w-3" /> Approved
                                </Badge>
                              ) : (
                                <Badge variant="destructive" className="text-[10px] gap-1 font-semibold">
                                  <X className="h-3 w-3" /> Rejected
                                </Badge>
                              )}
                            </TableCell>

                            {/* Reviewed By (Who Approved / Rejected) */}
                            <TableCell>
                              {item.reviewer_name ? (
                                <div>
                                  <div className="flex items-center gap-1">
                                    <p className="font-bold text-slate-900 dark:text-slate-100">
                                      {item.reviewer_name}
                                    </p>
                                    {isReviewerMe && (
                                      <Badge
                                        variant="secondary"
                                        className="text-[9px] px-1 py-0 bg-blue-100 text-blue-700 border-blue-200"
                                      >
                                        You
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-[10.5px] text-muted-foreground font-mono">
                                    {item.reviewer_email || "Reviewer"}
                                  </p>
                                </div>
                              ) : item.reviewed_by ? (
                                <span className="font-mono text-[11px] text-slate-700">
                                  ID: {item.reviewed_by.slice(0, 8)}...
                                </span>
                              ) : (
                                <span className="text-muted-foreground italic">System / Auto</span>
                              )}
                            </TableCell>

                            {/* Reviewed Date */}
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {item.reviewed_at ? (
                                <>
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {new Date(item.reviewed_at).toLocaleDateString()}
                                  </span>
                                  <span className="block text-[10px] text-muted-foreground/70">
                                    {new Date(item.reviewed_at).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </>
                              ) : (
                                "—"
                              )}
                            </TableCell>

                            {/* Outcome / Notes */}
                            <TableCell className="max-w-[200px]">
                              {isApproved ? (
                                <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 text-[10.5px] font-semibold">
                                  <Award className="h-3 w-3 mr-1 text-emerald-600 inline" />
                                  +{item.credits_awarded || course?.fixed_credits || 0} Credits Awarded
                                </Badge>
                              ) : (
                                <div className="rounded bg-rose-50 dark:bg-rose-950/30 p-1.5 text-[11px] text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50">
                                  <span className="font-semibold block">Reason:</span>
                                  <span className="line-clamp-2">
                                    {item.rejection_reason || "No specific feedback provided"}
                                  </span>
                                </div>
                              )}
                            </TableCell>

                            {/* View Evidence File */}
                            <TableCell className="text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => viewFile(item.id)}
                                  className="h-7 text-xs font-semibold gap-1 text-primary hover:bg-primary/10"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  View
                                </Button>
                                {item.credential_url && (
                                  <a
                                    href={item.credential_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1 rounded text-primary hover:bg-slate-100 dark:hover:bg-slate-800"
                                    title="Open Credential Verification Link"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Reject Feedback Dialog */}
      <Dialog
        open={rejectDialog.open}
        onOpenChange={(open) => {
          if (!open) setRejectDialog({ open: false, evidence: null, reason: "" });
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertCircle className="h-5 w-5" />
              Reject Submission & Request Revision
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <p className="text-muted-foreground">
              Please explain why this evidence cannot be approved. This constructive feedback will be emailed to the learner so they can resubmit valid proof.
            </p>

            {rejectDialog.evidence && (
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 space-y-1 border">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {rejectDialog.evidence.assignment?.course?.name || "Course Evidence"}
                </p>
                <p className="text-muted-foreground text-[11px]">
                  Submitter: {rejectDialog.evidence.user_name} ({rejectDialog.evidence.user_email})
                </p>
              </div>
            )}

            <div>
              <Label className="text-xs font-semibold">Feedback / Reason for Rejection *</Label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="e.g., Certificate name does not match learner name, or completion score is below 80%."
                value={rejectDialog.reason}
                onChange={(e) =>
                  setRejectDialog((prev) => ({ ...prev, reason: e.target.value }))
                }
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRejectDialog({ open: false, evidence: null, reason: "" })}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirmReject}
              className="gap-1.5"
            >
              <X className="h-3.5 w-3.5" />
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PendingCard({
  ev,
  onView,
  onApprove,
  onOpenReject,
}: {
  ev: any;
  onView: (id: string) => void;
  onApprove: (ev: any) => void;
  onOpenReject: () => void;
}) {
  const course = ev.assignment?.course;
  const courseName = course?.name ?? "Course Evidence";
  const courseCredits = course?.fixed_credits ?? 0;

  return (
    <Card className="border shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors">
      <CardHeader className="pb-3 border-b bg-slate-50/50 dark:bg-slate-900/20">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                {course?.course_type || "Internal Course"}
              </Badge>
              {courseCredits > 0 && (
                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[10px] font-bold">
                  +{courseCredits} Credits
                </Badge>
              )}
            </div>
            <CardTitle className="text-base text-slate-900 dark:text-slate-100">
              {courseName}
            </CardTitle>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-3 pb-4 space-y-3 text-xs flex-1 flex flex-col justify-between">
        {/* Submitter info */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">
              {(ev.user_name || "U")[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {ev.user_name || "Learner"}
              </p>
              <p className="text-[11px] text-muted-foreground">{ev.user_email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1">
            <span>Submitted: {new Date(ev.submitted_at).toLocaleDateString()}</span>
            {ev.issued_date && <span>Issued: {ev.issued_date}</span>}
          </div>
        </div>

        {/* File and credentials */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onView(ev.id)}
            className="h-7 text-xs gap-1.5"
          >
            <FileText className="h-3.5 w-3.5 text-primary" />
            View {ev.file_name}
          </Button>

          {ev.credential_url && (
            <a
              href={ev.credential_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary underline hover:text-primary/80 font-medium ml-1"
            >
              <ExternalLink className="h-3 w-3" />
              Verify Link
            </a>
          )}
        </div>

        {/* Approve / Reject Actions */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button
            size="sm"
            onClick={() => onApprove(ev)}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-8 text-xs font-semibold shadow-sm"
          >
            <Check className="h-3.5 w-3.5" />
            Approve (+{courseCredits} cr)
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={onOpenReject}
            className="gap-1.5 h-8 text-xs font-semibold"
          >
            <X className="h-3.5 w-3.5" />
            Reject
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
