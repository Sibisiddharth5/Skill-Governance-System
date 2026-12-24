import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader, EmptyState, LoadingRows } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Laptop,
  Monitor,
  Package,
  Plus,
  ArrowRightLeft,
  Undo2,
  Wrench,
  CheckCircle2,
  Clock,
  AlertTriangle,
  History,
  UsersRound,
  FileText,
  Check,
  Send,
  Building,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/$role/assets")({
  component: RoleAssetManagement,
});

interface AssetItem {
  id: string;
  asset_tag: string;
  name: string;
  category_id: string;
  category_name?: string;
  brand: string | null;
  model: string | null;
  serial_number: string;
  purchase_date: string | null;
  warranty_expiry: string | null;
  condition: "new" | "excellent" | "good" | "fair" | "poor" | "damaged";
  status: string;
  assigned_to: string | null;
  assigned_at: string | null;
  assignee_name?: string;
  assignee_email?: string;
  department: string | null;
  team: string | null;
  notes: string | null;
}

interface AssetRequestItem {
  id: string;
  request_number: string;
  user_id: string;
  submitted_by: string;
  request_type: "new_asset" | "laptop_exchange" | "replacement" | "return" | "repair_damage";
  category_id: string | null;
  category_name?: string;
  asset_id: string | null;
  asset_name?: string;
  asset_tag?: string;
  replacement_asset_id?: string;
  replacement_asset_name?: string;
  replacement_asset_tag?: string;
  reason: string;
  priority: string;
  status: "pending" | "manager_approved" | "approved" | "rejected" | "allocated" | "acknowledged" | "completed" | "cancelled";
  admin_notes: string | null;
  rejection_reason: string | null;
  manager_recommendation: string | null;
  created_at: string;
  user_name?: string;
  user_email?: string;
  user_department?: string;
  user_team?: string;
}

function RoleAssetManagement() {
  const { role, isManager, isAdmin, user } = useAuth();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState("my-assets");

  // Dialog states
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestType, setRequestType] = useState<"new_asset" | "laptop_exchange" | "return" | "repair_damage">("new_asset");
  const [selectedAssetForAction, setSelectedAssetForAction] = useState<AssetItem | null>(null);

  // Manager endorsement dialog
  const [managerEndorseRequest, setManagerEndorseRequest] = useState<AssetRequestItem | null>(null);

  // Queries
  const { data: myAssets, isLoading: loadingMyAssets } = useQuery<AssetItem[]>({
    queryKey: ["my-assets"],
    queryFn: () => apiFetch<AssetItem[]>("/api/assets/my"),
  });

  const { data: teamAssets, isLoading: loadingTeamAssets } = useQuery<AssetItem[]>({
    queryKey: ["team-assets"],
    queryFn: () => apiFetch<AssetItem[]>("/api/assets/team"),
    enabled: isManager || isAdmin,
  });

  const { data: myRequests, isLoading: loadingRequests } = useQuery<AssetRequestItem[]>({
    queryKey: ["role-asset-requests"],
    queryFn: () => apiFetch<AssetRequestItem[]>("/api/assets/requests"),
  });

  const { data: categories } = useQuery<any[]>({
    queryKey: ["asset-categories"],
    queryFn: () => apiFetch<any[]>("/api/assets/categories"),
  });

  const { data: teamMembers } = useQuery<any[]>({
    queryKey: ["manager-team-members"],
    queryFn: () => apiFetch<any[]>("/api/reports/team"),
    enabled: isManager || isAdmin,
  });

  // Acknowledge Receipt Mutation
  const ackMutation = useMutation({
    mutationFn: async (reqId: string) =>
      apiFetch(`/api/assets/requests/${reqId}/acknowledge`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Receipt confirmed! Asset is now marked as received.");
      qc.invalidateQueries({ queryKey: ["role-asset-requests"] });
      qc.invalidateQueries({ queryKey: ["my-assets"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to confirm receipt"),
  });

  const myAssetList = myAssets ?? [];
  const requestList = myRequests ?? [];
  const pendingRequestsCount = requestList.filter(
    (r) => r.status === "pending" || r.status === "manager_approved" || r.status === "allocated"
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Laptop className="h-6 w-6 text-blue-600" />
            <span>Asset Management</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            View your assigned hardware, submit requests, and track laptop exchanges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {myAssetList.some((a) => a.category_name?.toLowerCase().includes("laptop") || a.name.toLowerCase().includes("laptop")) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const laptop = myAssetList.find(
                  (a) => a.category_name?.toLowerCase().includes("laptop") || a.name.toLowerCase().includes("laptop")
                );
                setSelectedAssetForAction(laptop || myAssetList[0]);
                setRequestType("laptop_exchange");
                setRequestModalOpen(true);
              }}
              className="h-8 text-xs font-medium"
            >
              <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5 text-blue-600" /> Laptop Exchange
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => {
              setSelectedAssetForAction(null);
              setRequestType("new_asset");
              setRequestModalOpen(true);
            }}
            className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Request Asset
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center shrink-0">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">{myAssetList.length}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Assigned to Me</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight text-amber-600">{pendingRequestsCount}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Pending Requests</p>
            </div>
          </CardContent>
        </Card>

        {isManager && (
          <Card className="border bg-card shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center shrink-0">
                <UsersRound className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xl font-bold leading-tight text-emerald-600">{(teamAssets ?? []).length}</p>
                <p className="text-[11px] text-muted-foreground font-medium">Team Assets</p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">
                {requestList.filter((r) => r.status === "completed").length}
              </p>
              <p className="text-[11px] text-muted-foreground font-medium">Completed Milestones</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-transparent border-b rounded-none w-full justify-start p-0 h-auto gap-6">
          <TabsTrigger
            value="my-assets"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent px-2 pb-3 font-semibold text-xs"
          >
            My Assigned Assets ({myAssetList.length})
          </TabsTrigger>
          <TabsTrigger
            value="requests"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent px-2 pb-3 font-semibold text-xs relative"
          >
            My Requests
            {pendingRequestsCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600 text-white font-bold">
                {pendingRequestsCount}
              </span>
            )}
          </TabsTrigger>
          {isManager && (
            <TabsTrigger
              value="team"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent px-2 pb-3 font-semibold text-xs"
            >
              Team Assets ({(teamAssets ?? []).length})
            </TabsTrigger>
          )}
        </TabsList>

        {/* ======================================================== */}
        {/* TAB 1: MY ASSIGNED ASSETS */}
        {/* ======================================================== */}
        <TabsContent value="my-assets" className="space-y-4 pt-1">
          {loadingMyAssets && <LoadingRows rows={3} />}

          {!loadingMyAssets && myAssetList.length === 0 && (
            <EmptyState
              icon={Laptop}
              title="No assets assigned yet"
              description="You do not currently have any company assets assigned to your profile. Click 'Request Asset' to request a laptop, desktop, monitor, or accessories."
            />
          )}

          {!loadingMyAssets && myAssetList.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myAssetList.map((ast) => (
                <Card key={ast.id} className="border shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center shrink-0">
                            {ast.category_name?.toLowerCase().includes("monitor") ? (
                              <Monitor className="h-5 w-5" />
                            ) : (
                              <Laptop className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm leading-tight">{ast.name}</h4>
                            <p className="font-mono text-[11px] font-bold text-muted-foreground mt-0.5">
                              {ast.asset_tag}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[10px] uppercase font-bold text-emerald-600 border-emerald-300">
                          Active
                        </Badge>
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground pt-2 border-t">
                        <div className="flex justify-between">
                          <span>Serial Number:</span>
                          <span className="font-mono font-medium text-foreground">{ast.serial_number}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Category:</span>
                          <span className="font-medium text-foreground">{ast.category_name || "Hardware"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Assigned Date:</span>
                          <span className="font-medium text-foreground">
                            {ast.assigned_at ? new Date(ast.assigned_at).toLocaleDateString() : "—"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Condition:</span>
                          <span className="capitalize font-medium text-foreground">{ast.condition}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick actions for this asset */}
                    <div className="pt-3 border-t flex flex-wrap items-center gap-1.5">
                      {(ast.category_name?.toLowerCase().includes("laptop") || ast.name.toLowerCase().includes("laptop")) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-xs font-semibold hover:bg-blue-50 text-blue-700"
                          onClick={() => {
                            setSelectedAssetForAction(ast);
                            setRequestType("laptop_exchange");
                            setRequestModalOpen(true);
                          }}
                        >
                          <ArrowRightLeft className="mr-1 h-3 w-3" /> Exchange
                        </Button>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5 text-xs hover:bg-amber-50 text-amber-700"
                        onClick={() => {
                          setSelectedAssetForAction(ast);
                          setRequestType("repair_damage");
                          setRequestModalOpen(true);
                        }}
                      >
                        <Wrench className="mr-1 h-3 w-3" /> Report Issue
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-purple-700 hover:bg-purple-50"
                        onClick={() => {
                          setSelectedAssetForAction(ast);
                          setRequestType("return");
                          setRequestModalOpen(true);
                        }}
                      >
                        <Undo2 className="mr-1 h-3 w-3" /> Return
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* TAB 2: MY REQUESTS & TRACKING */}
        {/* ======================================================== */}
        <TabsContent value="requests" className="space-y-4 pt-1">
          {loadingRequests && <LoadingRows rows={3} />}

          {!loadingRequests && requestList.length === 0 && (
            <EmptyState
              icon={FileText}
              title="No requests submitted"
              description="When you request an asset, laptop exchange, or return, its real-time approval status will appear here."
            />
          )}

          {!loadingRequests && requestList.length > 0 && (
            <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="text-[11px] font-semibold text-muted-foreground">
                    <TableHead>Request No.</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Requested Item / Details</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Submitted On</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requestList.map((req) => (
                    <TableRow key={req.id} className="text-xs hover:bg-muted/30">
                      <TableCell className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {req.request_number}
                      </TableCell>
                      <TableCell>
                        <RequestTypeBadge type={req.request_type} />
                      </TableCell>
                      <TableCell>
                        {req.request_type === "new_asset" && (
                          <span className="font-medium">{req.category_name || "Hardware Asset"}</span>
                        )}
                        {req.request_type === "laptop_exchange" && (
                          <div>
                            <span className="text-[10px] text-muted-foreground">Old: {req.asset_name} ({req.asset_tag})</span>
                            {req.replacement_asset_name && (
                              <p className="text-blue-600 font-semibold mt-0.5">
                                Replacement: {req.replacement_asset_name} ({req.replacement_asset_tag})
                              </p>
                            )}
                          </div>
                        )}
                        {req.request_type === "return" && (
                          <span className="font-medium">Returning {req.asset_name} ({req.asset_tag})</span>
                        )}
                        {req.request_type === "repair_damage" && (
                          <span className="font-medium">Fault in {req.asset_name} ({req.asset_tag})</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <p className="line-clamp-2 text-muted-foreground text-[11px]">{req.reason}</p>
                        {req.rejection_reason && (
                          <p className="text-rose-600 font-semibold mt-1 text-[10px] bg-rose-50 p-1 rounded border border-rose-200">
                            Rejection Reason: {req.rejection_reason}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-[11px] whitespace-nowrap">
                        {new Date(req.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <RequestStatusBadge status={req.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {/* Acknowledge receipt if allocated */}
                        {req.status === "allocated" && req.user_id === user?.id && (
                          <Button
                            size="sm"
                            className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm"
                            disabled={ackMutation.isPending}
                            onClick={() => ackMutation.mutate(req.id)}
                          >
                            <Check className="mr-1 h-3 w-3" /> Acknowledge Receipt
                          </Button>
                        )}

                        {req.status === "completed" && (
                          <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-300">
                            Fulfilled
                          </Badge>
                        )}

                        {req.status === "pending" && (
                          <span className="text-muted-foreground text-[11px] italic">In review</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* TAB 3: TEAM ASSETS (MANAGERS ONLY) */}
        {/* ======================================================== */}
        {isManager && (
          <TabsContent value="team" className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Assets currently allocated to employees reporting directly to you.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedAssetForAction(null);
                  setRequestType("new_asset");
                  setRequestModalOpen(true);
                }}
                className="h-8 text-xs font-semibold"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5 text-blue-600" /> Request for Team Member
              </Button>
            </div>

            {loadingTeamAssets && <LoadingRows rows={3} />}

            {!loadingTeamAssets && (teamAssets ?? []).length === 0 && (
              <EmptyState
                icon={UsersRound}
                title="No team assets found"
                description="Your direct reports do not currently have any assigned company assets."
              />
            )}

            {!loadingTeamAssets && (teamAssets ?? []).length > 0 && (
              <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow className="text-[11px] font-semibold text-muted-foreground">
                      <TableHead>Tag</TableHead>
                      <TableHead>Device Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Assigned Team Member</TableHead>
                      <TableHead>Condition</TableHead>
                      <TableHead>Assigned Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(teamAssets ?? []).map((ast) => (
                      <TableRow key={ast.id} className="text-xs hover:bg-muted/30">
                        <TableCell className="font-mono font-bold">{ast.asset_tag}</TableCell>
                        <TableCell>
                          <p className="font-semibold">{ast.name}</p>
                          <p className="text-[11px] text-muted-foreground font-mono">SN: {ast.serial_number}</p>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{ast.category_name || "Hardware"}</TableCell>
                        <TableCell>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{ast.assignee_name}</p>
                          <p className="text-[11px] text-muted-foreground">{ast.assignee_email}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {ast.condition}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-[11px]">
                          {ast.assigned_at ? new Date(ast.assigned_at).toLocaleDateString() : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>

      {/* ======================================================== */}
      {/* DIALOG: CREATE ASSET / EXCHANGE / RETURN / REPAIR REQUEST */}
      {/* ======================================================== */}
      {requestModalOpen && (
        <CreateRequestDialog
          open={requestModalOpen}
          initialType={requestType}
          initialAsset={selectedAssetForAction}
          myAssets={myAssetList}
          categories={categories ?? []}
          teamMembers={isManager ? (teamMembers ?? []) : []}
          onClose={() => setRequestModalOpen(false)}
          onCreated={() => {
            setRequestModalOpen(false);
            qc.invalidateQueries({ queryKey: ["role-asset-requests"] });
          }}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// HELPER BADGES
// -------------------------------------------------------------
function RequestTypeBadge({ type }: { type: string }) {
  if (type === "laptop_exchange") {
    return (
      <Badge variant="outline" className="text-[10px] font-bold bg-blue-50 text-blue-700 border-blue-300 flex items-center gap-1 w-fit">
        <ArrowRightLeft className="h-3 w-3" /> Laptop Exchange
      </Badge>
    );
  }
  if (type === "return") {
    return (
      <Badge variant="outline" className="text-[10px] font-bold bg-purple-50 text-purple-700 border-purple-300 flex items-center gap-1 w-fit">
        <Undo2 className="h-3 w-3" /> Return
      </Badge>
    );
  }
  if (type === "repair_damage") {
    return (
      <Badge variant="outline" className="text-[10px] font-bold bg-amber-50 text-amber-700 border-amber-300 flex items-center gap-1 w-fit">
        <Wrench className="h-3 w-3" /> Repair / Damage
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] font-bold bg-slate-100 text-slate-800 border-slate-300 flex items-center gap-1 w-fit">
      <Plus className="h-3 w-3" /> New Asset
    </Badge>
  );
}

function RequestStatusBadge({ status }: { status: string }) {
  if (status === "pending") {
    return <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300 font-semibold">Pending Admin</Badge>;
  }
  if (status === "manager_approved") {
    return <Badge variant="outline" className="text-[10px] text-blue-600 border-blue-300 font-semibold">Manager Endorsed</Badge>;
  }
  if (status === "allocated") {
    return <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-300 font-semibold animate-pulse">Allocated (Action Req.)</Badge>;
  }
  if (status === "completed") {
    return <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-300 font-semibold">Completed</Badge>;
  }
  if (status === "rejected") {
    return <Badge variant="outline" className="text-[10px] text-rose-600 border-rose-300 font-semibold">Rejected</Badge>;
  }
  return <Badge variant="outline" className="text-[10px] font-semibold">{status}</Badge>;
}

// -------------------------------------------------------------
// CREATE ASSET REQUEST MODAL
// -------------------------------------------------------------
interface CreateRequestDialogProps {
  open: boolean;
  initialType: "new_asset" | "laptop_exchange" | "return" | "repair_damage";
  initialAsset: AssetItem | null;
  myAssets: AssetItem[];
  categories: any[];
  teamMembers: any[];
  onClose: () => void;
  onCreated: () => void;
}

function CreateRequestDialog({
  open,
  initialType,
  initialAsset,
  myAssets,
  categories,
  teamMembers,
  onClose,
  onCreated,
}: CreateRequestDialogProps) {
  const [reqType, setReqType] = useState<any>(initialType);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [assetId, setAssetId] = useState(initialAsset?.id || myAssets[0]?.id || "");
  const [targetUserId, setTargetUserId] = useState("self");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState("medium");

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!reason.trim()) throw new Error("Please describe the reason for this request");

      const payload: any = {
        request_type: reqType,
        reason: reason.trim(),
        priority,
      };

      if (reqType === "new_asset") {
        if (!categoryId) throw new Error("Please select an asset category");
        payload.category_id = categoryId;
      } else {
        if (!assetId) throw new Error("Please select the target asset");
        payload.asset_id = assetId;
      }

      if (targetUserId !== "self") {
        payload.target_user_id = targetUserId;
      }

      return apiFetch("/api/assets/requests", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      toast.success("Asset request submitted to Admin successfully!");
      onCreated();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to submit request"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {reqType === "laptop_exchange"
              ? "Request Laptop Exchange / Replacement"
              : reqType === "return"
              ? "Request Asset Return"
              : reqType === "repair_damage"
              ? "Report Asset Issue or Damage"
              : "Request Company Asset"}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            All requests are submitted to the Admin team for review and allocation.
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {/* Request Type Selector */}
          <div>
            <Label className="text-xs font-semibold">Request Type</Label>
            <Select value={reqType} onValueChange={setReqType}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new_asset">New Hardware Allocation</SelectItem>
                <SelectItem value="laptop_exchange">Laptop Exchange / Upgrade</SelectItem>
                <SelectItem value="repair_damage">Report Damage or Fault</SelectItem>
                <SelectItem value="return">Asset Return</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Submitting for Team Member (Managers) */}
          {teamMembers.length > 0 && (
            <div>
              <Label className="text-xs font-semibold">Submit On Behalf Of</Label>
              <Select value={targetUserId} onValueChange={setTargetUserId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="self">Myself</SelectItem>
                  {teamMembers.map((tm) => (
                    <SelectItem key={tm.id} value={tm.id}>
                      {tm.full_name || tm.email} ({tm.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Category for New Asset */}
          {reqType === "new_asset" && (
            <div>
              <Label className="text-xs font-semibold">Requested Category *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select device category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Existing Asset for Exchange, Return, or Repair */}
          {reqType !== "new_asset" && (
            <div>
              <Label className="text-xs font-semibold">
                {reqType === "laptop_exchange"
                  ? "Select Laptop to Exchange *"
                  : reqType === "return"
                  ? "Select Asset to Return *"
                  : "Select Damaged Asset *"}
              </Label>
              <Select value={assetId} onValueChange={setAssetId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choose from your assigned devices" />
                </SelectTrigger>
                <SelectContent>
                  {myAssets.length === 0 ? (
                    <SelectItem value="none" disabled>No assets currently assigned to you</SelectItem>
                  ) : (
                    myAssets.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.asset_tag} — {a.name} (SN: {a.serial_number})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Priority */}
          <div>
            <Label className="text-xs font-semibold">Urgency / Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low (General)</SelectItem>
                <SelectItem value="medium">Medium (Standard)</SelectItem>
                <SelectItem value="high">High (Work impacted)</SelectItem>
                <SelectItem value="urgent">Urgent (Blocker / Hardware breakdown)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reason */}
          <div>
            <Label className="text-xs font-semibold">
              {reqType === "laptop_exchange"
                ? "Replacement Justification * (Performance issues, battery degradation, upgrade requirement)"
                : reqType === "repair_damage"
                ? "Describe Damage / Technical Fault *"
                : reqType === "return"
                ? "Return Reason * (Project completion, role transition, excess hardware)"
                : "Business Reason / Justification *"}
            </Label>
            <Textarea
              placeholder="Provide specific details so Admin can approve and allocate the right hardware..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 text-xs min-h-[70px]"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={submitMutation.isPending}
            onClick={() => submitMutation.mutate()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            {submitMutation.isPending ? "Submitting…" : "Submit Request to Admin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
