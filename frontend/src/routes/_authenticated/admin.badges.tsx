import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader, EmptyState, LoadingRows } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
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
  Medal,
  Users,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Trophy,
  Target,
  BookOpen,
  Sparkles,
  Award,
  CheckCircle2,
  Shield,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/badges")({
  component: AdminBadges,
});

type BadgeTier = "bronze" | "silver" | "gold" | "platinum";
type CriteriaType = "credits" | "completions" | "skill";

interface BadgeItem {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  criteria_type: CriteriaType;
  criteria_value: number;
  tier: BadgeTier;
  is_active: boolean;
  award_count: number;
}

interface Recipient {
  user_badge_id: string;
  user_id: string;
  full_name: string;
  email: string;
  employee_code?: string;
  department?: string;
  team?: string;
  awarded_at?: string;
}

const TIER_CONFIG: Record<BadgeTier, { border: string; bg: string; text: string; label: string; ring: string }> = {
  bronze: {
    border: "border-amber-600/40",
    bg: "bg-amber-500/10",
    text: "text-amber-800 dark:text-amber-300",
    label: "Bronze",
    ring: "ring-amber-500/20",
  },
  silver: {
    border: "border-slate-400/50",
    bg: "bg-slate-400/10",
    text: "text-slate-700 dark:text-slate-300",
    label: "Silver",
    ring: "ring-slate-400/20",
  },
  gold: {
    border: "border-yellow-500/50",
    bg: "bg-yellow-500/15",
    text: "text-yellow-800 dark:text-yellow-300",
    label: "Gold",
    ring: "ring-yellow-500/25",
  },
  platinum: {
    border: "border-indigo-500/50",
    bg: "bg-indigo-500/15",
    text: "text-indigo-800 dark:text-indigo-300",
    label: "Platinum",
    ring: "ring-indigo-500/25",
  },
};

const COMMON_EMOJIS = ["🏅", "🥉", "🥈", "🥇", "💎", "🚀", "⭐", "🌟", "🔥", "🎯", "🏆", "💡", "🎓", "🛡️", "👑"];

function AdminBadges() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();

  const [tierFilter, setTierFilter] = useState<string>("all");
  const [criteriaFilter, setCriteriaFilter] = useState<string>("all");

  // Dialog state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<BadgeItem | null>(null);
  const [deletingBadgeId, setDeletingBadgeId] = useState<string | null>(null);
  const [recipientsBadge, setRecipientsBadge] = useState<BadgeItem | null>(null);

  // Queries
  const { data: badges, isLoading } = useQuery<BadgeItem[]>({
    queryKey: ["admin-badges"],
    enabled: isAdmin,
    queryFn: () => apiFetch<BadgeItem[]>("/api/admin/badges"),
  });

  const { data: recipients, isLoading: loadingRecipients } = useQuery<Recipient[]>({
    queryKey: ["badge-recipients", recipientsBadge?.id],
    enabled: !!recipientsBadge?.id,
    queryFn: () => apiFetch<Recipient[]>(`/api/admin/badges/${recipientsBadge!.id}/recipients`),
  });

  // Toggle active
  const toggle = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiFetch(`/api/admin/badges/${id}`, { method: "PATCH", body: JSON.stringify({ is_active }) }),
    onSuccess: () => {
      toast.success("Badge status updated");
      qc.invalidateQueries({ queryKey: ["admin-badges"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Sync all badges across org
  const syncBadges = useMutation({
    mutationFn: async () => apiFetch<any>("/api/admin/badges/sync", { method: "POST" }),
    onSuccess: (data) => {
      toast.success(data.message || "Badge evaluation sweep completed", {
        description: `${data.awarded_count || 0} badges newly awarded across ${data.users_affected || 0} employees.`,
      });
      qc.invalidateQueries({ queryKey: ["admin-badges"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to sync badges"),
  });

  // Delete badge
  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      apiFetch(`/api/admin/badges/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Badge permanently deleted");
      setDeletingBadgeId(null);
      qc.invalidateQueries({ queryKey: ["admin-badges"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!isAdmin) return <p className="text-sm text-muted-foreground p-6">Admins only.</p>;

  const badgeList = badges ?? [];
  const totalBadges = badgeList.length;
  const activeBadges = badgeList.filter((b) => b.is_active).length;
  const totalAwarded = badgeList.reduce((acc, b) => acc + (b.award_count || 0), 0);
  const platinumGoldCount = badgeList.filter((b) => b.tier === "platinum" || b.tier === "gold").length;

  const filteredBadges = badgeList.filter((b) => {
    if (tierFilter !== "all" && b.tier !== tierFilter) return false;
    if (criteriaFilter !== "all" && b.criteria_type !== criteriaFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Badges & Rewards"
          description="Design, customize, and manage credit-based achievement levels and auto-awarded badges."
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncBadges.mutate()}
            disabled={syncBadges.isPending}
            title="Re-evaluate all criteria for all employees right now"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${syncBadges.isPending ? "animate-spin" : ""}`} />
            Sync All Badges
          </Button>
          <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Badge
          </Button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border bg-card">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Badges</p>
              <h3 className="text-2xl font-bold mt-1">{totalBadges}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{activeBadges} active</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Trophy className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border bg-card">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Awards Granted</p>
              <h3 className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">{totalAwarded}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Across organization</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border bg-card">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Credit-Based Badges</p>
              <h3 className="text-2xl font-bold mt-1 text-blue-600 dark:text-blue-400">
                {badgeList.filter((b) => b.criteria_type === "credits").length}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Course + Skill credits</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Target className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border bg-card">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Elite Tiers</p>
              <h3 className="text-2xl font-bold mt-1 text-indigo-600 dark:text-indigo-400">{platinumGoldCount}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Gold & Platinum levels</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant={tierFilter === "all" ? "default" : "outline"}
            size="sm"
            className="h-8 text-xs"
            onClick={() => setTierFilter("all")}
          >
            All Tiers ({totalBadges})
          </Button>
          {(["platinum", "gold", "silver", "bronze"] as BadgeTier[]).map((tier) => {
            const count = badgeList.filter((b) => b.tier === tier).length;
            return (
              <Button
                key={tier}
                variant={tierFilter === tier ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs capitalize"
                onClick={() => setTierFilter(tier)}
              >
                {tier} ({count})
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground font-medium">Criteria:</Label>
          <Select value={criteriaFilter} onValueChange={setCriteriaFilter}>
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Criteria</SelectItem>
              <SelectItem value="credits">Credits Earned</SelectItem>
              <SelectItem value="completions">Courses Completed</SelectItem>
              <SelectItem value="skill">Skills Acquired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading && <LoadingRows rows={4} />}

      {!isLoading && filteredBadges.length === 0 && (
        <EmptyState
          icon={Medal}
          title="No badges match the selected filters"
          description="Create a new badge or adjust your filter selection above."
        />
      )}

      {/* Badges Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredBadges.map((b) => {
          const tierCfg = TIER_CONFIG[b.tier] || TIER_CONFIG.bronze;
          return (
            <Card
              key={b.id}
              className={`border transition-all duration-200 hover:shadow-md ${tierCfg.border} ${b.is_active ? "bg-card" : "bg-muted/40 opacity-75"}`}
            >
              <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
                <div>
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-sm border ${tierCfg.border} ${tierCfg.bg}`}
                      >
                        {b.icon || "🏅"}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-sm line-clamp-1">{b.name}</h4>
                        </div>
                        <Badge
                          variant="outline"
                          className={`mt-1 text-[10px] font-semibold tracking-wide uppercase px-2 py-0.2 ${tierCfg.border} ${tierCfg.bg} ${tierCfg.text}`}
                        >
                          {tierCfg.label} Tier
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5" title={b.is_active ? "Active" : "Inactive"}>
                      <Switch
                        id={`badge-${b.id}`}
                        checked={!!b.is_active}
                        onCheckedChange={(v) => toggle.mutate({ id: b.id, is_active: v })}
                        disabled={toggle.isPending}
                        className="scale-90"
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <p className="mt-3 text-xs text-muted-foreground line-clamp-2 min-h-[32px]">
                    {b.description || "No description provided."}
                  </p>

                  {/* Criteria Badge */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {b.criteria_type === "credits" && (
                      <Badge variant="secondary" className="text-[11px] font-medium bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                        <Target className="mr-1 h-3 w-3" />
                        Requires {b.criteria_value} Credits
                      </Badge>
                    )}
                    {b.criteria_type === "completions" && (
                      <Badge variant="secondary" className="text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                        <BookOpen className="mr-1 h-3 w-3" />
                        Requires {b.criteria_value} Completions
                      </Badge>
                    )}
                    {b.criteria_type === "skill" && (
                      <Badge variant="secondary" className="text-[11px] font-medium bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                        <Sparkles className="mr-1 h-3 w-3" />
                        Requires {b.criteria_value} Skills
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs font-medium hover:text-foreground flex items-center gap-1.5"
                    onClick={() => setRecipientsBadge(b)}
                  >
                    <Users className="h-3.5 w-3.5 text-primary" />
                    <span className="font-semibold text-foreground">{b.award_count}</span> awarded
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-xs"
                      onClick={() => setEditingBadge(b)}
                    >
                      <Pencil className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-destructive hover:bg-destructive/10"
                      onClick={() => setDeletingBadgeId(b.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Create / Edit Badge Dialog */}
      {(createDialogOpen || !!editingBadge) && (
        <BadgeFormDialog
          key={editingBadge ? `edit-${editingBadge.id}` : "create-new-badge"}
          open={createDialogOpen || !!editingBadge}
          initialBadge={editingBadge}
          onClose={() => {
            setCreateDialogOpen(false);
            setEditingBadge(null);
          }}
          onSaved={() => {
            setCreateDialogOpen(false);
            setEditingBadge(null);
            qc.invalidateQueries({ queryKey: ["admin-badges"] });
          }}
        />
      )}

      {/* Recipients Dialog */}
      <Dialog open={!!recipientsBadge} onOpenChange={(v) => { if (!v) setRecipientsBadge(null); }}>
        <DialogContent className="max-w-xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <span className="text-xl">{recipientsBadge?.icon || "🏅"}</span>
              <span>{recipientsBadge?.name} — Recipients</span>
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Employees who have unlocked this badge based on criteria requirements.
            </p>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto mt-2">
            {loadingRecipients ? (
              <LoadingRows rows={3} />
            ) : (recipients ?? []).length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No employees have earned this badge yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Employee</TableHead>
                    <TableHead className="text-xs">Department / Team</TableHead>
                    <TableHead className="text-xs">Date Earned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(recipients ?? []).map((r) => (
                    <TableRow key={r.user_badge_id}>
                      <TableCell className="py-2.5">
                        <p className="text-xs font-medium text-foreground">{r.full_name}</p>
                        <p className="text-[11px] text-muted-foreground">{r.email}</p>
                      </TableCell>
                      <TableCell className="py-2.5 text-xs text-muted-foreground">
                        {r.department || "—"} {r.team ? `· ${r.team}` : ""}
                      </TableCell>
                      <TableCell className="py-2.5 text-xs text-muted-foreground">
                        {r.awarded_at ? new Date(r.awarded_at).toLocaleDateString() : "Auto-awarded"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>

          <DialogFooter className="pt-3 border-t">
            <Button variant="outline" size="sm" onClick={() => setRecipientsBadge(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingBadgeId} onOpenChange={(v) => { if (!v) setDeletingBadgeId(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Badge</DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Are you sure you want to permanently delete this badge? This will also remove the badge from all employees who have earned it.
            </p>
          </DialogHeader>
          <DialogFooter className="pt-4 gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeletingBadgeId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => deletingBadgeId && deleteMutation.mutate(deletingBadgeId)}
            >
              {deleteMutation.isPending ? "Deleting…" : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ------------------------------------------------------------------
// Create / Edit Badge Dialog Component
// ------------------------------------------------------------------
interface BadgeFormDialogProps {
  open: boolean;
  initialBadge: BadgeItem | null;
  onClose: () => void;
  onSaved: () => void;
}

function BadgeFormDialog({ open, initialBadge, onClose, onSaved }: BadgeFormDialogProps) {
  const isEditing = !!initialBadge;

  const [name, setName] = useState(initialBadge?.name || "");
  const [description, setDescription] = useState(initialBadge?.description || "");
  const [icon, setIcon] = useState(initialBadge?.icon || "🏅");
  const [tier, setTier] = useState<BadgeTier>(initialBadge?.tier || "bronze");
  const [criteriaType, setCriteriaType] = useState<CriteriaType>(initialBadge?.criteria_type || "credits");
  const [criteriaValue, setCriteriaValue] = useState<number>(initialBadge?.criteria_value ?? 10);
  const [isActive, setIsActive] = useState<boolean>(initialBadge?.is_active ?? true);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        icon: icon.trim() || "🏅",
        tier,
        criteria_type: criteriaType,
        criteria_value: Number(criteriaValue),
        is_active: isActive,
      };

      if (!payload.name) throw new Error("Badge name is required");
      if (payload.criteria_value < 0) throw new Error("Threshold value cannot be negative");

      if (isEditing) {
        return apiFetch(`/api/admin/badges/${initialBadge.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        return apiFetch("/api/admin/badges", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
    },
    onSuccess: () => {
      toast.success(isEditing ? "Badge customized successfully" : "New badge created and synced");
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to save badge"),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Customize Badge" : "Create New Badge"}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Configure criteria, tiers, and auto-award thresholds for employee milestones.
          </p>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Badge Name */}
          <div>
            <Label className="text-xs font-semibold">Badge Name *</Label>
            <Input
              placeholder="e.g. Bronze Achiever, Master Scholar"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>

          {/* Description */}
          <div>
            <Label className="text-xs font-semibold">Description</Label>
            <Textarea
              placeholder="Explain what milestone must be achieved to unlock this badge..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 min-h-[60px] text-xs"
            />
          </div>

          {/* Icon / Emoji Selection */}
          <div>
            <Label className="text-xs font-semibold">Badge Icon / Emoji</Label>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-xl">
                {icon || "🏅"}
              </div>
              <Input
                placeholder="Enter emoji or icon code"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-24 text-center font-mono"
              />
              <div className="flex flex-wrap items-center gap-1 pl-2 border-l">
                {COMMON_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={`h-7 w-7 rounded-md text-sm hover:bg-muted transition-colors ${icon === emoji ? "bg-muted ring-2 ring-primary" : ""}`}
                    onClick={() => setIcon(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Tier */}
            <div>
              <Label className="text-xs font-semibold">Badge Tier *</Label>
              <Select value={tier} onValueChange={(v) => setTier(v as BadgeTier)}>
                <SelectTrigger className="mt-1 capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bronze">🥉 Bronze Tier</SelectItem>
                  <SelectItem value="silver">🥈 Silver Tier</SelectItem>
                  <SelectItem value="gold">🥇 Gold Tier</SelectItem>
                  <SelectItem value="platinum">💎 Platinum Tier</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Criteria Type */}
            <div>
              <Label className="text-xs font-semibold">Award Criteria *</Label>
              <Select value={criteriaType} onValueChange={(v) => setCriteriaType(v as CriteriaType)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="credits">Credits Earned</SelectItem>
                  <SelectItem value="completions">Courses Completed</SelectItem>
                  <SelectItem value="skill">Skills Acquired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Threshold Value */}
          <div>
            <Label className="text-xs font-semibold">
              {criteriaType === "credits" && "Credit Threshold * (Course + Skill Credits)"}
              {criteriaType === "completions" && "Completed Courses Threshold *"}
              {criteriaType === "skill" && "Verified Skills Count Threshold *"}
            </Label>
            <Input
              type="number"
              min={0}
              placeholder="e.g. 10, 25, 50, 100"
              value={criteriaValue}
              onChange={(e) => setCriteriaValue(parseInt(e.target.value) || 0)}
              className="mt-1"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Employees who accumulate {criteriaValue} {criteriaType === "credits" ? "total credits" : criteriaType === "completions" ? "completed courses" : "verified skills"} will automatically receive this badge.
            </p>
          </div>

          {/* Active Status */}
          <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
            <div>
              <Label className="text-xs font-semibold">Active Status</Label>
              <p className="text-[11px] text-muted-foreground">
                When active, the system continuously evaluates and auto-awards this badge.
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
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
          >
            {saveMutation.isPending ? "Saving…" : isEditing ? "Save Changes" : "Create Badge"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
