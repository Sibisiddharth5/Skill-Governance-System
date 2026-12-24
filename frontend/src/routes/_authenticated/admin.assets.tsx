import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader, EmptyState, LoadingRows } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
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
  Package,
  Target,
  Users,
  Wrench,
  AlertTriangle,
  Clock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRightLeft,
  Undo2,
  History,
  Trash2,
  Pencil,
  Laptop,
  Check,
  Shield,
  FileText,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/assets")({
  component: AdminAssetManagement,
});

interface AssetStats {
  total_assets: number;
  unassigned_assets: number;
  assigned_assets: number;
  in_service_assets: number;
  maintenance_assets: number;
  damaged_assets: number;
  overdue_assets: number;
  warranty_expiring_assets: number;
  pending_requests: number;
  pending_exchanges: number;
  pending_returns: number;
}

interface AssetCategoryItem {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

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
  purchase_cost: number | null;
  warranty_expiry: string | null;
  condition: "new" | "excellent" | "good" | "fair" | "poor" | "damaged";
  status: "available" | "assigned" | "in_service" | "maintenance" | "damaged" | "lost" | "retired";
  assigned_to: string | null;
  assigned_at: string | null;
  assignee_name?: string;
  assignee_email?: string;
  department: string | null;
  team: string | null;
  vendor: string | null;
  invoice_number: string | null;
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

interface AuditLogItem {
  id: string;
  asset_id: string;
  action: string;
  actor_name: string | null;
  details: string | null;
  created_at: string;
}

function AdminAssetManagement() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState("assets");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Modals state
  const [newAssetModalOpen, setNewAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AssetItem | null>(null);
  const [assigningAsset, setAssigningAsset] = useState<AssetItem | null>(null);
  const [statusModalAsset, setStatusModalAsset] = useState<AssetItem | null>(null);
  const [detailAssetId, setDetailAssetId] = useState<string | null>(null);
  const [deleteAssetId, setDeleteAssetId] = useState<string | null>(null);

  // Request workflow modals
  const [approvingRequest, setApprovingRequest] = useState<AssetRequestItem | null>(null);
  const [rejectingRequest, setRejectingRequest] = useState<AssetRequestItem | null>(null);
  const [exchangeRequest, setExchangeRequest] = useState<AssetRequestItem | null>(null);
  const [returnRequest, setReturnRequest] = useState<AssetRequestItem | null>(null);

  // Category management modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  // Queries
  const { data: stats } = useQuery<AssetStats>({
    queryKey: ["asset-stats"],
    queryFn: () => apiFetch<AssetStats>("/api/assets/stats"),
  });

  const { data: categories } = useQuery<AssetCategoryItem[]>({
    queryKey: ["asset-categories"],
    queryFn: () => apiFetch<AssetCategoryItem[]>("/api/assets/categories"),
  });

  const { data: assets, isLoading: loadingAssets } = useQuery<AssetItem[]>({
    queryKey: ["assets", categoryFilter, statusFilter, searchTerm],
    queryFn: () => {
      const params = new URLSearchParams();
      if (categoryFilter !== "all") params.append("category_id", categoryFilter);
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (searchTerm) params.append("search", searchTerm);
      return apiFetch<AssetItem[]>(`/api/assets?${params.toString()}`);
    },
  });

  const { data: requests, isLoading: loadingRequests } = useQuery<AssetRequestItem[]>({
    queryKey: ["asset-requests"],
    queryFn: () => apiFetch<AssetRequestItem[]>("/api/assets/requests"),
  });

  const { data: availableAssets } = useQuery<AssetItem[]>({
    queryKey: ["available-assets"],
    queryFn: () => apiFetch<AssetItem[]>("/api/assets/available"),
  });

  const { data: usersList } = useQuery<any[]>({
    queryKey: ["all-users-simple"],
    queryFn: () => apiFetch<any[]>("/api/users"),
  });

  const { data: auditLogs, isLoading: loadingAudit } = useQuery<AuditLogItem[]>({
    queryKey: ["asset-audit-logs"],
    queryFn: () => apiFetch<AuditLogItem[]>("/api/assets/audit-logs"),
    enabled: activeTab === "audit",
  });

  const { data: assetDetail, isLoading: loadingDetail } = useQuery<any>({
    queryKey: ["asset-detail", detailAssetId],
    enabled: !!detailAssetId,
    queryFn: () => apiFetch<any>(`/api/assets/${detailAssetId}`),
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiFetch(`/api/assets/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Asset deleted successfully");
      setDeleteAssetId(null);
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["asset-stats"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to delete asset"),
  });

  if (!isAdmin) return <p className="p-6 text-sm text-muted-foreground">Admins only.</p>;

  const pendingCount = (requests ?? []).filter(
    (r) => r.status === "pending" || r.status === "manager_approved"
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Title & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Asset Management
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track, assign, and manage organizational assets.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCategoryModalOpen(true)}
            className="h-9 px-3 text-xs"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Category
          </Button>
          <Button
            size="sm"
            onClick={() => setNewAssetModalOpen(true)}
            className="h-9 px-3.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> New Asset
          </Button>
        </div>
      </div>

      {/* KPI Cards (Matches screenshot layout) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">{stats?.total_assets ?? 0}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Total</p>
            </div>
          </CardContent>
        </Card>

        {/* Unassigned */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">{stats?.unassigned_assets ?? 0}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Unassigned</p>
            </div>
          </CardContent>
        </Card>

        {/* Assigned */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">{stats?.assigned_assets ?? 0}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Assigned</p>
            </div>
          </CardContent>
        </Card>

        {/* In Service */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Wrench className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">{stats?.in_service_assets ?? 0}</p>
              <p className="text-[11px] text-muted-foreground font-medium">In Service</p>
            </div>
          </CardContent>
        </Card>

        {/* Overdue */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight text-rose-600">{stats?.overdue_assets ?? 0}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Overdue</p>
            </div>
          </CardContent>
        </Card>

        {/* Warranty Expiring */}
        <Card className="border bg-card shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight">{stats?.warranty_expiring_assets ?? 0}</p>
              <p className="text-[11px] text-muted-foreground font-medium">Warranty expiring</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-transparent border-b rounded-none w-full justify-start p-0 h-auto gap-6">
          <TabsTrigger
            value="assets"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent px-2 pb-3 font-semibold text-xs"
          >
            Assets ({(assets ?? []).length})
          </TabsTrigger>
          <TabsTrigger
            value="requests"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent px-2 pb-3 font-semibold text-xs relative"
          >
            Requests
            {pendingCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600 text-white font-bold">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="audit"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent px-2 pb-3 font-semibold text-xs"
          >
            Asset History & Audit
          </TabsTrigger>
        </TabsList>

        {/* ======================================================== */}
        {/* TAB 1: ASSETS LIST (MATCHING SCREENSHOT) */}
        {/* ======================================================== */}
        <TabsContent value="assets" className="space-y-4 pt-1">
          {/* Search & Filter Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search assets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36 h-9 text-xs">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="available">Unassigned / Available</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_service">In Service</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="damaged">Damaged</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="retired">Retired</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40 h-9 text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {(categories ?? []).map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Asset Table */}
          {loadingAssets && <LoadingRows rows={3} />}

          {!loadingAssets && (assets ?? []).length === 0 && (
            <EmptyState
              icon={Package}
              title="No assets found"
              description="No assets match your search or filter parameters. Click 'New Asset' to add one."
            />
          )}

          {!loadingAssets && (assets ?? []).length > 0 && (
            <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="text-[11px] font-semibold text-muted-foreground">
                    <TableHead className="w-[100px]">Tag</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Warranty</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(assets ?? []).map((ast) => (
                    <TableRow key={ast.id} className="text-xs hover:bg-muted/30">
                      <TableCell className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {ast.asset_tag}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => setDetailAssetId(ast.id)}
                          className="font-semibold text-left text-slate-900 dark:text-slate-100 hover:text-blue-600 hover:underline"
                        >
                          {ast.name}
                        </button>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          SN: {ast.serial_number} {ast.brand ? `· ${ast.brand}` : ""}
                        </p>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-medium">
                        {ast.category_name || "—"}
                      </TableCell>
                      <TableCell>
                        <ConditionBadge condition={ast.condition} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={ast.status} />
                      </TableCell>
                      <TableCell>
                        {ast.assigned_to ? (
                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-200 leading-tight">
                              {ast.assignee_name || "Assigned"}
                            </p>
                            <p className="text-[10px] text-muted-foreground">{ast.assignee_email}</p>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-medium text-[11px]">
                        {ast.warranty_expiry
                          ? new Date(ast.warranty_expiry).toLocaleDateString(undefined, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {ast.status === "available" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs font-semibold hover:bg-blue-50 hover:text-blue-700"
                              onClick={() => setAssigningAsset(ast)}
                            >
                              Assign
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs"
                              onClick={() => setAssigningAsset(ast)}
                            >
                              Reassign
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => setEditingAsset(ast)}
                          >
                            Edit
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => setDetailAssetId(ast.id)}
                            title="Asset History"
                          >
                            <History className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            onClick={() => setDeleteAssetId(ast.id)}
                            title="Delete Asset"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* TAB 2: REQUESTS WORKFLOW (APPROVALS & EXCHANGES) */}
        {/* ======================================================== */}
        <TabsContent value="requests" className="space-y-4 pt-1">
          {loadingRequests && <LoadingRows rows={3} />}

          {!loadingRequests && (requests ?? []).length === 0 && (
            <EmptyState
              icon={CheckCircle2}
              title="No asset requests"
              description="No employee or intern requests are currently waiting for admin review."
            />
          )}

          {!loadingRequests && (requests ?? []).length > 0 && (
            <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="text-[11px] font-semibold text-muted-foreground">
                    <TableHead>Request No.</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Employee</TableHead>
                    <TableHead>Details / Asset</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(requests ?? []).map((req) => (
                    <TableRow key={req.id} className="text-xs hover:bg-muted/30">
                      <TableCell className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {req.request_number}
                      </TableCell>
                      <TableCell>
                        <RequestTypeBadge type={req.request_type} />
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{req.user_name}</p>
                        <p className="text-[11px] text-muted-foreground">{req.user_email}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {req.user_department || "No Dept"} · {req.user_team || "No Team"}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-[180px]">
                        {req.request_type === "new_asset" && (
                          <span className="font-medium">Category: {req.category_name || "Any"}</span>
                        )}
                        {req.request_type === "laptop_exchange" && (
                          <div>
                            <span className="text-[11px] text-muted-foreground">Exchange current:</span>
                            <p className="font-semibold">{req.asset_name || "Laptop"} ({req.asset_tag || "—"})</p>
                          </div>
                        )}
                        {req.request_type === "return" && (
                          <div>
                            <span className="text-[11px] text-muted-foreground">Return asset:</span>
                            <p className="font-semibold">{req.asset_name} ({req.asset_tag})</p>
                          </div>
                        )}
                        {req.request_type === "repair_damage" && (
                          <div>
                            <span className="text-[11px] text-muted-foreground">Faulty asset:</span>
                            <p className="font-semibold">{req.asset_name} ({req.asset_tag})</p>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <p className="line-clamp-2 text-muted-foreground text-[11px]">{req.reason}</p>
                        {req.manager_recommendation && (
                          <p className="mt-1 text-[10px] text-blue-600 bg-blue-50/60 p-1 rounded border border-blue-200">
                            <strong>Mgr:</strong> {req.manager_recommendation}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <RequestStatusBadge status={req.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* New Asset Approval */}
                          {req.request_type === "new_asset" &&
                            (req.status === "pending" || req.status === "manager_approved") && (
                              <Button
                                size="sm"
                                className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                                onClick={() => setApprovingRequest(req)}
                              >
                                Allocate
                              </Button>
                            )}

                          {/* Laptop Exchange Processing */}
                          {req.request_type === "laptop_exchange" &&
                            (req.status === "pending" || req.status === "manager_approved") && (
                              <Button
                                size="sm"
                                className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium"
                                onClick={() => setExchangeRequest(req)}
                              >
                                Process Exchange
                              </Button>
                            )}

                          {/* Return Processing */}
                          {req.request_type === "return" &&
                            (req.status === "pending" || req.status === "manager_approved") && (
                              <Button
                                size="sm"
                                className="h-7 px-2.5 text-xs bg-purple-600 hover:bg-purple-700 text-white font-medium"
                                onClick={() => setReturnRequest(req)}
                              >
                                Accept Return
                              </Button>
                            )}

                          {/* Reject Option */}
                          {(req.status === "pending" || req.status === "manager_approved") && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-rose-600 hover:bg-rose-50"
                              onClick={() => setRejectingRequest(req)}
                            >
                              Reject
                            </Button>
                          )}

                          {req.status === "allocated" && (
                            <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300">
                              Awaiting receipt
                            </Badge>
                          )}

                          {req.status === "completed" && (
                            <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-300">
                              Completed
                            </Badge>
                          )}

                          {req.status === "rejected" && (
                            <Badge variant="outline" className="text-[10px] text-rose-600 border-rose-300">
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* TAB 3: ASSET AUDIT LOGS */}
        {/* ======================================================== */}
        <TabsContent value="audit" className="space-y-4 pt-1">
          {loadingAudit && <LoadingRows rows={4} />}

          {!loadingAudit && (auditLogs ?? []).length === 0 && (
            <EmptyState
              icon={History}
              title="No audit entries"
              description="Asset events, reassignments, exchanges, and returns will be permanently recorded here."
            />
          )}

          {!loadingAudit && (auditLogs ?? []).length > 0 && (
            <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="text-[11px] font-semibold text-muted-foreground">
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(auditLogs ?? []).map((log) => (
                    <TableRow key={log.id} className="text-xs hover:bg-muted/30">
                      <TableCell className="font-mono text-muted-foreground text-[11px] whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-[10px] uppercase font-bold tracking-wider">
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium text-slate-800 dark:text-slate-200">
                        {log.actor_name || "System"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {log.details || "No details provided"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ======================================================== */}
      {/* DIALOGS */}
      {/* ======================================================== */}

      {/* 1. New Asset / Edit Asset Modal */}
      {(newAssetModalOpen || !!editingAsset) && (
        <AssetFormDialog
          key={editingAsset ? `edit-${editingAsset.id}` : "new-asset"}
          open={newAssetModalOpen || !!editingAsset}
          initialAsset={editingAsset}
          categories={categories ?? []}
          users={usersList ?? []}
          onClose={() => {
            setNewAssetModalOpen(false);
            setEditingAsset(null);
          }}
          onSaved={() => {
            setNewAssetModalOpen(false);
            setEditingAsset(null);
            qc.invalidateQueries({ queryKey: ["assets"] });
            qc.invalidateQueries({ queryKey: ["asset-stats"] });
            qc.invalidateQueries({ queryKey: ["available-assets"] });
          }}
        />
      )}

      {/* 2. Assign / Reassign Modal */}
      {assigningAsset && (
        <AssignAssetDialog
          asset={assigningAsset}
          users={usersList ?? []}
          open={!!assigningAsset}
          onClose={() => setAssigningAsset(null)}
          onAssigned={() => {
            setAssigningAsset(null);
            qc.invalidateQueries({ queryKey: ["assets"] });
            qc.invalidateQueries({ queryKey: ["asset-stats"] });
            qc.invalidateQueries({ queryKey: ["available-assets"] });
          }}
        />
      )}

      {/* 3. Approve New Asset Request Dialog */}
      {approvingRequest && (
        <ApproveRequestDialog
          request={approvingRequest}
          availableAssets={availableAssets ?? []}
          open={!!approvingRequest}
          onClose={() => setApprovingRequest(null)}
          onApproved={() => {
            setApprovingRequest(null);
            qc.invalidateQueries({ queryKey: ["asset-requests"] });
            qc.invalidateQueries({ queryKey: ["assets"] });
            qc.invalidateQueries({ queryKey: ["asset-stats"] });
          }}
        />
      )}

      {/* 4. Process Laptop Exchange Dialog */}
      {exchangeRequest && (
        <ProcessExchangeDialog
          request={exchangeRequest}
          availableAssets={(availableAssets ?? []).filter((a) =>
            a.category_name?.toLowerCase().includes("laptop") || !exchangeRequest.category_name
          )}
          open={!!exchangeRequest}
          onClose={() => setExchangeRequest(null)}
          onCompleted={() => {
            setExchangeRequest(null);
            qc.invalidateQueries({ queryKey: ["asset-requests"] });
            qc.invalidateQueries({ queryKey: ["assets"] });
            qc.invalidateQueries({ queryKey: ["asset-stats"] });
          }}
        />
      )}

      {/* 5. Process Return Dialog */}
      {returnRequest && (
        <ProcessReturnDialog
          request={returnRequest}
          open={!!returnRequest}
          onClose={() => setReturnRequest(null)}
          onCompleted={() => {
            setReturnRequest(null);
            qc.invalidateQueries({ queryKey: ["asset-requests"] });
            qc.invalidateQueries({ queryKey: ["assets"] });
            qc.invalidateQueries({ queryKey: ["asset-stats"] });
          }}
        />
      )}

      {/* 6. Reject Request Dialog */}
      {rejectingRequest && (
        <RejectRequestDialog
          request={rejectingRequest}
          open={!!rejectingRequest}
          onClose={() => setRejectingRequest(null)}
          onRejected={() => {
            setRejectingRequest(null);
            qc.invalidateQueries({ queryKey: ["asset-requests"] });
            qc.invalidateQueries({ queryKey: ["asset-stats"] });
          }}
        />
      )}

      {/* 7. Category Management Dialog */}
      {categoryModalOpen && (
        <CategoryManagementDialog
          categories={categories ?? []}
          open={categoryModalOpen}
          onClose={() => setCategoryModalOpen(false)}
          onUpdated={() => {
            qc.invalidateQueries({ queryKey: ["asset-categories"] });
          }}
        />
      )}

      {/* 8. Asset Detail / History Modal */}
      {detailAssetId && (
        <Dialog open={!!detailAssetId} onOpenChange={(v) => { if (!v) setDetailAssetId(null); }}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Laptop className="h-5 w-5 text-blue-600" />
                <span>{assetDetail?.name} ({assetDetail?.asset_tag})</span>
              </DialogTitle>
            </DialogHeader>

            {loadingDetail ? (
              <LoadingRows rows={4} />
            ) : assetDetail ? (
              <div className="space-y-5 pt-2 text-xs">
                {/* Meta Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border bg-muted/20">
                  <div>
                    <span className="text-muted-foreground">Serial Number:</span>
                    <p className="font-mono font-bold mt-0.5">{assetDetail.serial_number}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Category:</span>
                    <p className="font-semibold mt-0.5">{assetDetail.category_name}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Status / Condition:</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <StatusBadge status={assetDetail.status} />
                      <ConditionBadge condition={assetDetail.condition} />
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Currently Assigned To:</span>
                    <p className="font-semibold mt-0.5">
                      {assetDetail.assignee_name ? `${assetDetail.assignee_name} (${assetDetail.assignee_email})` : "Unassigned"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Warranty Expiry:</span>
                    <p className="font-semibold mt-0.5">{assetDetail.warranty_expiry || "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Department / Team:</span>
                    <p className="font-semibold mt-0.5">{assetDetail.department || "—"} {assetDetail.team ? `· ${assetDetail.team}` : ""}</p>
                  </div>
                </div>

                {/* Assignment History */}
                <div>
                  <h4 className="font-bold text-sm mb-2 flex items-center gap-1.5">
                    <History className="h-4 w-4 text-primary" /> Assignment History
                  </h4>
                  {(assetDetail.assignments_history ?? []).length === 0 ? (
                    <p className="text-muted-foreground italic">No past assignments on record.</p>
                  ) : (
                    <div className="rounded-lg border overflow-hidden">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow className="text-[10px]">
                            <TableHead>Employee</TableHead>
                            <TableHead>Assigned At</TableHead>
                            <TableHead>Returned At</TableHead>
                            <TableHead>Condition</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {assetDetail.assignments_history.map((asg: any) => (
                            <TableRow key={asg.id} className="text-[11px]">
                              <TableCell className="font-medium">{asg.user_name} ({asg.user_email})</TableCell>
                              <TableCell>{new Date(asg.assigned_at).toLocaleDateString()}</TableCell>
                              <TableCell>{asg.returned_at ? new Date(asg.returned_at).toLocaleDateString() : "Active"}</TableCell>
                              <TableCell>{asg.return_condition || "—"}</TableCell>
                              <TableCell><Badge variant="outline" className="text-[9px] uppercase">{asg.status}</Badge></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>

                {/* Audit Logs */}
                <div>
                  <h4 className="font-bold text-sm mb-2 flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-primary" /> Recent Audit Entries
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {(assetDetail.audit_logs ?? []).map((log: any) => (
                      <div key={log.id} className="p-2 rounded-lg border bg-muted/10 text-[11px] flex items-start justify-between gap-2">
                        <div>
                          <Badge variant="outline" className="text-[9px] uppercase font-bold mr-1.5">{log.action}</Badge>
                          <span>{log.details}</span>
                        </div>
                        <span className="text-muted-foreground font-mono text-[10px] shrink-0">
                          {new Date(log.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <DialogFooter className="pt-3 border-t">
              <Button variant="outline" size="sm" onClick={() => setDetailAssetId(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* 9. Delete Confirmation Dialog */}
      <Dialog open={!!deleteAssetId} onOpenChange={(v) => { if (!v) setDeleteAssetId(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Asset</DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Are you sure you want to delete this asset? Only unassigned assets can be deleted. This action cannot be undone.
            </p>
          </DialogHeader>
          <DialogFooter className="pt-4 gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteAssetId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => deleteAssetId && deleteMutation.mutate(deleteAssetId)}
            >
              {deleteMutation.isPending ? "Deleting…" : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// -------------------------------------------------------------
// HELPER PILLS
// -------------------------------------------------------------
function ConditionBadge({ condition }: { condition: string }) {
  if (condition === "new" || condition === "excellent") {
    return (
      <Badge variant="outline" className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300">
        {condition}
      </Badge>
    );
  }
  if (condition === "good") {
    return (
      <Badge variant="outline" className="text-[10px] font-semibold bg-green-50 text-green-700 border-green-300 dark:bg-green-950/40 dark:text-green-300">
        good
      </Badge>
    );
  }
  if (condition === "fair") {
    // Yellow/amber matching screenshot
    return (
      <Badge variant="outline" className="text-[10px] font-semibold bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300">
        Fair
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] font-semibold bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300">
      {condition}
    </Badge>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "available") {
    return (
      <Badge variant="outline" className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 border-slate-300">
        Unassigned
      </Badge>
    );
  }
  if (status === "assigned") {
    return (
      <Badge variant="outline" className="text-[10px] font-semibold bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300">
        Assigned
      </Badge>
    );
  }
  if (status === "in_service") {
    return (
      <Badge variant="outline" className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-300">
        In Service
      </Badge>
    );
  }
  if (status === "maintenance") {
    return (
      <Badge variant="outline" className="text-[10px] font-semibold bg-orange-50 text-orange-700 border-orange-300">
        Maintenance
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] font-semibold bg-rose-50 text-rose-700 border-rose-300">
      {status}
    </Badge>
  );
}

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
    return <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-300 font-semibold">Allocated</Badge>;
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
// SUB-DIALOG 1: CREATE / EDIT ASSET
// -------------------------------------------------------------
interface AssetFormDialogProps {
  open: boolean;
  initialAsset: AssetItem | null;
  categories: AssetCategoryItem[];
  users: any[];
  onClose: () => void;
  onSaved: () => void;
}

function AssetFormDialog({ open, initialAsset, categories, users, onClose, onSaved }: AssetFormDialogProps) {
  const isEditing = !!initialAsset;

  const [assetTag, setAssetTag] = useState(initialAsset?.asset_tag || "");
  const [name, setName] = useState(initialAsset?.name || "");
  const [categoryId, setCategoryId] = useState(initialAsset?.category_id || (categories[0]?.id || ""));
  const [brand, setBrand] = useState(initialAsset?.brand || "");
  const [model, setModel] = useState(initialAsset?.model || "");
  const [serialNumber, setSerialNumber] = useState(initialAsset?.serial_number || "");
  const [purchaseDate, setPurchaseDate] = useState(initialAsset?.purchase_date || "");
  const [purchaseCost, setPurchaseCost] = useState(initialAsset?.purchase_cost?.toString() || "");
  const [warrantyExpiry, setWarrantyExpiry] = useState(initialAsset?.warranty_expiry || "");
  const [condition, setCondition] = useState<any>(initialAsset?.condition || "good");
  const [statusVal, setStatusVal] = useState<any>(initialAsset?.status || "available");
  const [assignedTo, setAssignedTo] = useState(initialAsset?.assigned_to || "");
  const [department, setDepartment] = useState(initialAsset?.department || "");
  const [team, setTeam] = useState(initialAsset?.team || "");
  const [vendor, setVendor] = useState(initialAsset?.vendor || "");
  const [invoiceNumber, setInvoiceNumber] = useState(initialAsset?.invoice_number || "");
  const [notes, setNotes] = useState(initialAsset?.notes || "");

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: any = {
        asset_tag: assetTag.trim(),
        name: name.trim(),
        category_id: categoryId,
        brand: brand.trim() || undefined,
        model: model.trim() || undefined,
        serial_number: serialNumber.trim(),
        purchase_date: purchaseDate || undefined,
        purchase_cost: purchaseCost ? Number(purchaseCost) : undefined,
        warranty_expiry: warrantyExpiry || undefined,
        condition,
        status: statusVal,
        department: department.trim() || undefined,
        team: team.trim() || undefined,
        vendor: vendor.trim() || undefined,
        invoice_number: invoiceNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      if (!payload.asset_tag) throw new Error("Asset Tag is required (e.g. AST-0001)");
      if (!payload.name) throw new Error("Asset Name is required (e.g. Lenovo ThinkPad)");
      if (!payload.serial_number) throw new Error("Serial Number is required");
      if (!payload.category_id) throw new Error("Category is required");

      if (isEditing) {
        return apiFetch(`/api/assets/${initialAsset.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        payload.assigned_to = assignedTo || undefined;
        return apiFetch("/api/assets", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
    },
    onSuccess: () => {
      toast.success(isEditing ? "Asset updated successfully" : "New asset added to inventory");
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to save asset"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit Asset: ${initialAsset.asset_tag}` : "Add New Company Asset"}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Provide asset specifications, serial number, warranty, and initial assignment.
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Asset Tag *</Label>
              <Input
                placeholder="e.g. AST-0001"
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value)}
                className="mt-1 font-mono uppercase"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Category *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Asset Name / Model Description *</Label>
            <Input
              placeholder="e.g. Lenovo ThinkPad - Ultra 5"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs font-semibold">Brand</Label>
              <Input
                placeholder="e.g. Lenovo, Dell, Apple"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Model</Label>
              <Input
                placeholder="e.g. Ultra 5 / T14"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Serial Number *</Label>
              <Input
                placeholder="Unique Hardware SN"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="mt-1 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Physical Condition</Label>
              <Select value={condition} onValueChange={setCondition}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New (Brand New)</SelectItem>
                  <SelectItem value="excellent">Excellent</SelectItem>
                  <SelectItem value="good">Good (Normal Wear)</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="poor">Poor</SelectItem>
                  <SelectItem value="damaged">Damaged / Faulty</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold">Inventory Status</Label>
              <Select value={statusVal} onValueChange={setStatusVal}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Unassigned / Available</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="in_service">In Service</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="damaged">Damaged</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                  <SelectItem value="retired">Retired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Purchase Date</Label>
              <Input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Warranty Expiry Date</Label>
              <Input
                type="date"
                value={warrantyExpiry}
                onChange={(e) => setWarrantyExpiry(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Vendor / Supplier</Label>
              <Input
                placeholder="e.g. Lenovo Direct / CDW"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Invoice / PO Number</Label>
              <Input
                placeholder="e.g. INV-90281"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {!isEditing && (
            <div>
              <Label className="text-xs font-semibold">Initial Assignment (Optional)</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Leave unassigned or select employee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No assignment (Keep Unassigned)</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name || u.email} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label className="text-xs font-semibold">Remarks & Notes</Label>
            <Textarea
              placeholder="Additional hardware specs (RAM, SSD), accessories included, location..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 min-h-[50px] text-xs"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            {saveMutation.isPending ? "Saving…" : isEditing ? "Save Changes" : "Create Asset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// SUB-DIALOG 2: ASSIGN / REASSIGN
// -------------------------------------------------------------
function AssignAssetDialog({
  asset,
  users,
  open,
  onClose,
  onAssigned,
}: {
  asset: AssetItem;
  users: any[];
  open: boolean;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const [userId, setUserId] = useState(asset.assigned_to || "");
  const [notes, setNotes] = useState("");

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!userId || userId === "none") throw new Error("Please select an employee");
      return apiFetch(`/api/assets/${asset.id}/assign`, {
        method: "POST",
        body: JSON.stringify({ user_id: userId, notes: notes.trim() || undefined }),
      });
    },
    onSuccess: () => {
      toast.success(`Asset ${asset.asset_tag} assigned successfully`);
      onAssigned();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to assign asset"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Asset: {asset.asset_tag}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            {asset.name} (SN: {asset.serial_number})
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {asset.assigned_to && (
            <div className="p-2.5 rounded-lg border bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300">
              <p className="font-semibold">Reassignment Notice</p>
              <p className="mt-0.5">
                This asset is currently assigned to <strong>{asset.assignee_name || asset.assignee_email}</strong>. Reassigning will close their assignment and allocate it to the new employee.
              </p>
            </div>
          )}

          <div>
            <Label className="text-xs font-semibold">Select Employee / Intern *</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Choose employee" />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name || u.email} ({u.department || "No Dept"} · {u.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold">Assignment Notes</Label>
            <Textarea
              placeholder="e.g. Onboarding hardware provision, upgrade handover..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={assignMutation.isPending}
            onClick={() => assignMutation.mutate()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            {assignMutation.isPending ? "Assigning…" : "Confirm Assignment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// SUB-DIALOG 3: APPROVE NEW ASSET REQUEST
// -------------------------------------------------------------
function ApproveRequestDialog({
  request,
  availableAssets,
  open,
  onClose,
  onApproved,
}: {
  request: AssetRequestItem;
  availableAssets: AssetItem[];
  open: boolean;
  onClose: () => void;
  onApproved: () => void;
}) {
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAssetId) throw new Error("Please select an available asset to allocate");
      return apiFetch(`/api/assets/requests/${request.id}/approve`, {
        method: "POST",
        body: JSON.stringify({
          allocated_asset_id: selectedAssetId,
          admin_notes: adminNotes.trim() || undefined,
        }),
      });
    },
    onSuccess: () => {
      toast.success("Request approved and asset allocated!");
      onApproved();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to approve request"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Approve Request: {request.request_number}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Allocate an available asset to {request.user_name} ({request.user_email}).
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          <div className="p-3 rounded-lg border bg-muted/30">
            <p className="text-muted-foreground">Reason for Request:</p>
            <p className="font-medium mt-0.5">{request.reason}</p>
          </div>

          <div>
            <Label className="text-xs font-semibold">Select Available Asset *</Label>
            <Select value={selectedAssetId} onValueChange={setSelectedAssetId}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Choose an available asset" />
              </SelectTrigger>
              <SelectContent>
                {availableAssets.length === 0 ? (
                  <SelectItem value="none" disabled>No available assets in inventory</SelectItem>
                ) : (
                  availableAssets.map((ast) => (
                    <SelectItem key={ast.id} value={ast.id}>
                      {ast.asset_tag} — {ast.name} ({ast.category_name})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold">Admin Remarks</Label>
            <Textarea
              placeholder="Instructions for employee pickup or desk delivery..."
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={approveMutation.isPending || availableAssets.length === 0}
            onClick={() => approveMutation.mutate()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
          >
            {approveMutation.isPending ? "Allocating…" : "Approve & Allocate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// SUB-DIALOG 4: PROCESS LAPTOP EXCHANGE
// -------------------------------------------------------------
function ProcessExchangeDialog({
  request,
  availableAssets,
  open,
  onClose,
  onCompleted,
}: {
  request: AssetRequestItem;
  availableAssets: AssetItem[];
  open: boolean;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const [replacementId, setReplacementId] = useState("");
  const [oldCondition, setOldCondition] = useState<any>("good");
  const [oldNotes, setOldNotes] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const exchangeMutation = useMutation({
    mutationFn: async () => {
      if (!replacementId) throw new Error("Please select a replacement laptop");
      return apiFetch(`/api/assets/requests/${request.id}/process-exchange`, {
        method: "POST",
        body: JSON.stringify({
          replacement_asset_id: replacementId,
          old_asset_return_condition: oldCondition,
          old_asset_notes: oldNotes.trim() || undefined,
          admin_notes: adminNotes.trim() || undefined,
        }),
      });
    },
    onSuccess: () => {
      toast.success("Laptop exchange processed successfully!");
      onCompleted();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to process exchange"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Process Laptop Exchange: {request.request_number}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Employee: <strong>{request.user_name}</strong> · Returning: <strong>{request.asset_name} ({request.asset_tag})</strong>
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          <div className="p-3 rounded-xl border bg-muted/30">
            <p className="text-muted-foreground font-semibold">Exchange Reason:</p>
            <p className="mt-0.5">{request.reason}</p>
          </div>

          <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/30">
            <h4 className="font-semibold text-amber-900 dark:text-amber-300">Step 1: Old Laptop Return Inspection</h4>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <div>
                <Label className="text-xs font-semibold">Physical Condition of Returned Laptop *</Label>
                <Select value={oldCondition} onValueChange={setOldCondition}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="excellent">Excellent</SelectItem>
                    <SelectItem value="good">Good (Normal wear)</SelectItem>
                    <SelectItem value="fair">Fair (Minor scratches)</SelectItem>
                    <SelectItem value="poor">Poor (Heavy wear)</SelectItem>
                    <SelectItem value="damaged">Damaged / Faulty (Needs Maintenance)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-semibold">Return Condition Notes</Label>
                <Input
                  placeholder="e.g. Battery health 75%, keys worn"
                  value={oldNotes}
                  onChange={(e) => setOldNotes(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/30">
            <h4 className="font-semibold text-blue-900 dark:text-blue-300">Step 2: Allocate Replacement Laptop</h4>
            <div className="mt-2">
              <Label className="text-xs font-semibold">Select Replacement Laptop *</Label>
              <Select value={replacementId} onValueChange={setReplacementId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choose replacement laptop from inventory" />
                </SelectTrigger>
                <SelectContent>
                  {availableAssets.length === 0 ? (
                    <SelectItem value="none" disabled>No available laptops in inventory</SelectItem>
                  ) : (
                    availableAssets.map((ast) => (
                      <SelectItem key={ast.id} value={ast.id}>
                        {ast.asset_tag} — {ast.name} ({ast.condition})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Admin Remarks</Label>
            <Textarea
              placeholder="Handover notes, charger serial exchanged..."
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={exchangeMutation.isPending || availableAssets.length === 0}
            onClick={() => exchangeMutation.mutate()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            {exchangeMutation.isPending ? "Processing…" : "Complete Exchange"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// SUB-DIALOG 5: PROCESS ASSET RETURN
// -------------------------------------------------------------
function ProcessReturnDialog({
  request,
  open,
  onClose,
  onCompleted,
}: {
  request: AssetRequestItem;
  open: boolean;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const [returnCondition, setReturnCondition] = useState<any>("good");
  const [nextStatus, setNextStatus] = useState<any>("available");
  const [returnNotes, setReturnNotes] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const returnMutation = useMutation({
    mutationFn: async () => {
      return apiFetch(`/api/assets/requests/${request.id}/process-return`, {
        method: "POST",
        body: JSON.stringify({
          return_condition: returnCondition,
          next_status: nextStatus,
          return_notes: returnNotes.trim() || undefined,
          admin_notes: adminNotes.trim() || undefined,
        }),
      });
    },
    onSuccess: () => {
      toast.success("Asset return processed successfully!");
      onCompleted();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to process return"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Process Asset Return: {request.request_number}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Asset: <strong>{request.asset_name} ({request.asset_tag})</strong> from {request.user_name}
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          <div>
            <Label className="text-xs font-semibold">Inspected Return Condition *</Label>
            <Select value={returnCondition} onValueChange={(v) => {
              setReturnCondition(v);
              if (v === "damaged" || v === "poor") {
                setNextStatus("maintenance");
              } else {
                setNextStatus("available");
              }
            }}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="excellent">Excellent</SelectItem>
                <SelectItem value="good">Good (Normal wear)</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
                <SelectItem value="poor">Poor</SelectItem>
                <SelectItem value="damaged">Damaged / Faulty</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold">Next Inventory Status *</Label>
            <Select value={nextStatus} onValueChange={setNextStatus}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available (Ready for Reassignment)</SelectItem>
                <SelectItem value="maintenance">Maintenance / Repair</SelectItem>
                <SelectItem value="damaged">Damaged (Hold)</SelectItem>
                <SelectItem value="retired">Retired / Decommissioned</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold">Inspection Remarks</Label>
            <Input
              placeholder="e.g. Returned with original charger, screen clean"
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={returnMutation.isPending}
            onClick={() => returnMutation.mutate()}
            className="bg-purple-600 hover:bg-purple-700 text-white font-medium"
          >
            {returnMutation.isPending ? "Processing…" : "Accept & Complete Return"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// SUB-DIALOG 6: REJECT REQUEST
// -------------------------------------------------------------
function RejectRequestDialog({
  request,
  open,
  onClose,
  onRejected,
}: {
  request: AssetRequestItem;
  open: boolean;
  onClose: () => void;
  onRejected: () => void;
}) {
  const [reason, setReason] = useState("");

  const rejectMutation = useMutation({
    mutationFn: async () => {
      if (!reason.trim()) throw new Error("Rejection reason is required");
      return apiFetch(`/api/assets/requests/${request.id}/reject`, {
        method: "POST",
        body: JSON.stringify({ rejection_reason: reason.trim() }),
      });
    },
    onSuccess: () => {
      toast.success("Request rejected");
      onRejected();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to reject request"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Reject Request: {request.request_number}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Provide a mandatory rejection rationale for {request.user_name}.
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          <div>
            <Label className="text-xs font-semibold">Reason for Rejection *</Label>
            <Textarea
              placeholder="Explain why this request is not approved at this time..."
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
            variant="destructive"
            size="sm"
            disabled={rejectMutation.isPending}
            onClick={() => rejectMutation.mutate()}
          >
            {rejectMutation.isPending ? "Rejecting…" : "Confirm Rejection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// SUB-DIALOG 7: CATEGORY MANAGEMENT
// -------------------------------------------------------------
function CategoryManagementDialog({
  categories,
  open,
  onClose,
  onUpdated,
}: {
  categories: AssetCategoryItem[];
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const createCat = useMutation({
    mutationFn: async () => {
      if (!newCatName.trim()) throw new Error("Category name is required");
      return apiFetch("/api/assets/categories", {
        method: "POST",
        body: JSON.stringify({ name: newCatName.trim(), description: newCatDesc.trim() || undefined }),
      });
    },
    onSuccess: () => {
      toast.success("Category created");
      setNewCatName("");
      setNewCatDesc("");
      onUpdated();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create category"),
  });

  const deleteCat = useMutation({
    mutationFn: async (id: string) => apiFetch(`/api/assets/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Category deleted");
      onUpdated();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to delete category"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Asset Categories</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Manage device classifications (Laptops, Desktops, Monitors, Accessories).
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {/* Add Category Form */}
          <div className="p-3 rounded-xl border bg-muted/20 space-y-2">
            <h4 className="font-semibold text-xs">Add New Category</h4>
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Category Name (e.g. Tablet)"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="h-8 text-xs"
              />
              <Input
                placeholder="Description (Optional)"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
            <Button
              size="sm"
              disabled={createCat.isPending}
              onClick={() => createCat.mutate()}
              className="h-7 px-3 text-xs"
            >
              <Plus className="mr-1 h-3 w-3" /> Add Category
            </Button>
          </div>

          {/* Existing Categories Table */}
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="text-[10px]">
                  <TableHead>Category Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.id} className="text-xs">
                    <TableCell className="font-semibold">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.description || "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-rose-600"
                        onClick={() => deleteCat.mutate(c.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t">
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
