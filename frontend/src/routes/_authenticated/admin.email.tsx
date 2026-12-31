import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useState } from "react";
import { toast } from "sonner";
import {
  Mail,
  Send,
  Calendar,
  Clock,
  Settings,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Eye,
  Plus,
  Trash2,
  Edit3,
  Filter,
  Search,
  Play,
  Zap,
  BarChart3,
  Users,
  ExternalLink,
  MousePointerClick,
  FileText,
  ShieldCheck,
  SendHorizontal
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/email")({
  component: EmailManagementDashboard,
});

const STATUS_COLORS: Record<string, any> = {
  sent: "default",
  delivered: "default",
  opened: "secondary",
  clicked: "secondary",
  scheduled: "outline",
  sending: "secondary",
  draft: "secondary",
  failed: "destructive",
  bounced: "destructive",
  queued: "secondary",
  retry: "secondary",
  cancelled: "secondary",
};

const STATUS_ICONS: Record<string, any> = {
  sent: CheckCircle2,
  delivered: CheckCircle2,
  opened: Eye,
  clicked: MousePointerClick,
  scheduled: Calendar,
  sending: RefreshCw,
  draft: Clock,
  failed: XCircle,
  bounced: AlertCircle,
  queued: Clock,
  retry: RefreshCw,
  cancelled: XCircle,
};

function EmailManagementDashboard() {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState("campaigns");

  if (!isAdmin) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">Admin access required to view Email Management.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Mail className="h-6 w-6 text-primary" />
            Email Management System
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage campaigns, create reusable HTML templates, schedule automated delivery, configure SMTP, and track opens & clicks.
          </p>
        </div>
      </div>

      {/* Overview Stats */}
      <EmailOverviewStats />

      {/* Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 h-auto p-1 bg-muted/60">
          <TabsTrigger value="campaigns" className="flex items-center gap-2 py-2">
            <Send className="h-4 w-4" />
            <span>Campaigns</span>
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2 py-2">
            <FileText className="h-4 w-4" />
            <span>Templates</span>
          </TabsTrigger>
          <TabsTrigger value="automations" className="flex items-center gap-2 py-2">
            <Zap className="h-4 w-4" />
            <span>Automations</span>
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2 py-2">
            <BarChart3 className="h-4 w-4" />
            <span>Logs & Tracking</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2 py-2">
            <Settings className="h-4 w-4" />
            <span>SMTP Settings</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns">
          <CampaignsTab onNavigateToTemplates={() => setActiveTab("templates")} />
        </TabsContent>

        <TabsContent value="templates">
          <TemplatesTab />
        </TabsContent>

        <TabsContent value="automations">
          <AutomationsTab />
        </TabsContent>

        <TabsContent value="logs">
          <LogsTab />
        </TabsContent>

        <TabsContent value="settings">
          <SmtpSettingsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============================================================================
// 1. OVERVIEW STATS
// ============================================================================

function EmailOverviewStats() {
  const { data: stats } = useQuery({
    queryKey: ["email-stats"],
    queryFn: () => apiFetch<any>("/api/email/logs/stats"),
    refetchInterval: 30000,
  });

  const cards = [
    {
      title: "Total Emails",
      value: stats?.total ?? 0,
      sub: `${stats?.delivered ?? 0} delivered`,
      icon: Mail,
      color: "text-blue-600 bg-blue-50 border-blue-200",
    },
    {
      title: "Open Rate",
      value: stats?.total ? `${Math.round(((stats?.opened ?? 0) / Math.max(stats?.delivered ?? 1, 1)) * 100)}%` : "0%",
      sub: `${stats?.opened ?? 0} opens tracked`,
      icon: Eye,
      color: "text-purple-600 bg-purple-50 border-purple-200",
    },
    {
      title: "Click Rate",
      value: stats?.total ? `${Math.round(((stats?.clicked ?? 0) / Math.max(stats?.delivered ?? 1, 1)) * 100)}%` : "0%",
      sub: `${stats?.clicked ?? 0} link clicks`,
      icon: MousePointerClick,
      color: "text-indigo-600 bg-indigo-50 border-indigo-200",
    },
    {
      title: "Active Campaigns",
      value: stats?.total_campaigns ?? 0,
      sub: `${stats?.total_templates ?? 0} templates available`,
      icon: SendHorizontal,
      color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Card key={c.title} className="relative overflow-hidden">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">{c.title}</p>
                <p className="text-2xl font-bold mt-1">{c.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{c.sub}</p>
              </div>
              <div className={`p-2.5 rounded-lg border ${c.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ============================================================================
// 2. CAMPAIGNS TAB
// ============================================================================

function CampaignsTab({ onNavigateToTemplates }: { onNavigateToTemplates: () => void }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedCampaignForView, setSelectedCampaignForView] = useState<any>(null);

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["email-campaigns", filter],
    queryFn: () => {
      const p = filter !== "all" ? `?status_filter=${filter}` : "";
      return apiFetch<any[]>(`/api/email/campaigns${p}`);
    },
  });

  const sendMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/email/campaigns/${id}/send`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Campaign dispatch started");
      qc.invalidateQueries({ queryKey: ["email-campaigns"] });
      qc.invalidateQueries({ queryKey: ["email-stats"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/email/campaigns/${id}/cancel`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Campaign cancelled");
      qc.invalidateQueries({ queryKey: ["email-campaigns"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/email/campaigns/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Campaign deleted");
      qc.invalidateQueries({ queryKey: ["email-campaigns"] });
      qc.invalidateQueries({ queryKey: ["email-stats"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const filteredCampaigns = (campaigns ?? []).filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search campaigns..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="sending">Sending</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button onClick={() => setIsCreateOpen(true)} className="w-full sm:w-auto gap-2">
          <Plus className="h-4 w-4" />
          Create Campaign
        </Button>
      </div>

      {/* Campaigns List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Outbound Campaigns</CardTitle>
          <CardDescription>
            Scheduled and dispatched marketing, announcements, and training notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading campaigns...</div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Send className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium text-foreground">No Campaigns Found</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Create a targeted email campaign to announce new learning tracks, updates, or policies to your team.
              </p>
              <Button onClick={() => setIsCreateOpen(true)} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                New Campaign
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-y text-left">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Campaign</th>
                    <th className="py-2.5 px-4 font-medium">Target Audience</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-4 font-medium">Recipients</th>
                    <th className="py-2.5 px-4 font-medium">Delivered / Opened</th>
                    <th className="py-2.5 px-4 font-medium">Schedule / Sent</th>
                    <th className="py-2.5 px-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredCampaigns.map((c) => {
                    const StatusIcon = STATUS_ICONS[c.status] ?? Clock;
                    return (
                      <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-foreground text-sm">{c.name}</p>
                          <p className="text-muted-foreground text-xs truncate max-w-xs">{c.subject}</p>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline" className="capitalize text-xs font-normal">
                            {c.recipient_type === "all" ? "All Users" : `${c.recipient_type}`}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={STATUS_COLORS[c.status] ?? "secondary"} className="gap-1 capitalize">
                            <StatusIcon className="h-3 w-3" />
                            {c.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-medium">{c.total_recipients || "—"}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-green-600">{c.delivered_count} sent</span>
                            <span className="text-muted-foreground">·</span>
                            <span className="text-purple-600">{c.opened_count} opened</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {c.sent_at
                            ? new Date(c.sent_at).toLocaleString()
                            : c.scheduled_at
                            ? `Scheduled: ${new Date(c.scheduled_at).toLocaleString()}`
                            : "Draft"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              title="View Campaign Details & Logs"
                              onClick={() => setSelectedCampaignForView(c)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {c.status === "scheduled" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                onClick={() => cancelMutation.mutate(c.id)}
                                disabled={cancelMutation.isPending}
                              >
                                Cancel
                              </Button>
                            )}
                            {(c.status === "draft" || c.status === "scheduled") && (
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 text-xs gap-1"
                                onClick={() => sendMutation.mutate(c.id)}
                                disabled={sendMutation.isPending}
                              >
                                <Play className="h-3 w-3" /> Send
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                              title="Delete Campaign"
                              onClick={() => {
                                if (confirm(`Delete campaign "${c.name}"?`)) {
                                  deleteMutation.mutate(c.id);
                                }
                              }}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Campaign Modal */}
      {isCreateOpen && (
        <CreateCampaignDialog
          open={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onNavigateToTemplates={onNavigateToTemplates}
        />
      )}

      {/* View Campaign Details Modal */}
      {selectedCampaignForView && (
        <ViewCampaignDialog
          campaign={selectedCampaignForView}
          onClose={() => setSelectedCampaignForView(null)}
        />
      )}
    </div>
  );
}

function CreateCampaignDialog({
  open,
  onClose,
  onNavigateToTemplates,
}: {
  open: boolean;
  onClose: () => void;
  onNavigateToTemplates: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [templateId, setTemplateId] = useState<string>("none");
  const [bodyHtml, setBodyHtml] = useState("");
  const [recipientType, setRecipientType] = useState<string>("all");
  const [targetRole, setTargetRole] = useState<string>("employee");
  const [customEmails, setCustomEmails] = useState<string>("");
  const [scheduleChoice, setScheduleChoice] = useState<"now" | "later">("now");
  const [scheduledAt, setScheduledAt] = useState<string>("");

  const { data: templates } = useQuery({
    queryKey: ["email-templates"],
    queryFn: () => apiFetch<any[]>("/api/email/templates"),
  });

  const handleTemplateSelect = (tId: string) => {
    setTemplateId(tId);
    if (tId === "none") return;
    const found = (templates ?? []).find((t) => t.id === tId);
    if (found) {
      if (!subject) setSubject(found.subject);
      setBodyHtml(found.body_html);
    }
  };

  const createMutation = useMutation({
    mutationFn: () => {
      let recipient_filter: any = null;
      if (recipientType === "role") {
        recipient_filter = JSON.stringify({ role: targetRole });
      } else if (recipientType === "custom") {
        const list = customEmails
          .split(/[\n,]+/)
          .map((e) => e.trim())
          .filter(Boolean);
        recipient_filter = JSON.stringify(list);
      }

      return apiFetch("/api/email/campaigns", {
        method: "POST",
        body: JSON.stringify({
          name,
          subject,
          body_html: bodyHtml,
          template_id: templateId !== "none" ? templateId : null,
          recipient_type: recipientType,
          recipient_filter,
          scheduled_at: scheduleChoice === "later" && scheduledAt ? new Date(scheduledAt).toISOString() : null,
          send_now: scheduleChoice === "now",
        }),
      });
    },
    onSuccess: () => {
      toast.success(scheduleChoice === "now" ? "Campaign initiated" : "Campaign scheduled successfully");
      qc.invalidateQueries({ queryKey: ["email-campaigns"] });
      qc.invalidateQueries({ queryKey: ["email-stats"] });
      onClose();
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-primary" />
            Create Email Campaign
          </DialogTitle>
          <DialogDescription>
            Configure campaign targeting, select or customize a template, and dispatch immediately or schedule for later.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Campaign Name *</Label>
              <Input
                placeholder="e.g. Q4 Cloud Certification Kickoff"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <Label>Base Template</Label>
              <Select value={templateId} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select template..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- Blank Template --</SelectItem>
                  {(templates ?? []).map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} ({t.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Email Subject *</Label>
            <Input
              placeholder="e.g. Announcement: {{course_name}} registration is open"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <Label>Email Content (HTML) *</Label>
              <span className="text-xs text-muted-foreground">Supports placeholders like {"{{user_name}}"}</span>
            </div>
            <Textarea
              rows={8}
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              placeholder="<p>Hello {{user_name}},</p><p>We have an exciting announcement...</p>"
              className="font-mono text-xs"
            />
          </div>

          {/* Recipient Targeting */}
          <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
            <Label className="font-semibold text-xs uppercase text-muted-foreground">Target Audience</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                type="button"
                variant={recipientType === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setRecipientType("all")}
              >
                All Employees
              </Button>
              <Button
                type="button"
                variant={recipientType === "role" ? "default" : "outline"}
                size="sm"
                onClick={() => setRecipientType("role")}
              >
                By Role
              </Button>
              <Button
                type="button"
                variant={recipientType === "custom" ? "default" : "outline"}
                size="sm"
                onClick={() => setRecipientType("custom")}
              >
                Custom Emails
              </Button>
            </div>

            {recipientType === "role" && (
              <div className="pt-2">
                <Label>Select Role</Label>
                <Select value={targetRole} onValueChange={setTargetRole}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employee">Employees</SelectItem>
                    <SelectItem value="manager">Managers</SelectItem>
                    <SelectItem value="intern">Interns</SelectItem>
                    <SelectItem value="admin">Admins</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {recipientType === "custom" && (
              <div className="pt-2">
                <Label>Email Addresses (comma or line separated)</Label>
                <Textarea
                  placeholder="alex@example.com, sara@example.com"
                  rows={2}
                  value={customEmails}
                  onChange={(e) => setCustomEmails(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Scheduling Options */}
          <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
            <Label className="font-semibold text-xs uppercase text-muted-foreground">Delivery Schedule</Label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="radio"
                  name="scheduleChoice"
                  checked={scheduleChoice === "now"}
                  onChange={() => setScheduleChoice("now")}
                />
                Send Immediately
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="radio"
                  name="scheduleChoice"
                  checked={scheduleChoice === "later"}
                  onChange={() => setScheduleChoice("later")}
                />
                Schedule for Future Date
              </label>
            </div>

            {scheduleChoice === "later" && (
              <div className="pt-2">
                <Label>Schedule Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!name || !subject || !bodyHtml || createMutation.isPending}
            className="gap-2"
          >
            {createMutation.isPending
              ? "Processing..."
              : scheduleChoice === "now"
              ? "Launch Campaign"
              : "Schedule Campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ViewCampaignDialog({ campaign, onClose }: { campaign: any; onClose: () => void }) {
  const { data: details, isLoading } = useQuery({
    queryKey: ["email-campaign-detail", campaign.id],
    queryFn: () => apiFetch<any>(`/api/email/campaigns/${campaign.id}`),
  });

  return (
    <Dialog open={true} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg">{campaign.name}</DialogTitle>
            <Badge variant={STATUS_COLORS[campaign.status] ?? "secondary"} className="capitalize">
              {campaign.status}
            </Badge>
          </div>
          <DialogDescription>Subject: {campaign.subject}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* Engagement Funnel Cards */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="border rounded-lg p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground">Recipients</p>
              <p className="text-xl font-bold mt-1">{campaign.total_recipients}</p>
            </div>
            <div className="border rounded-lg p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground">Delivered</p>
              <p className="text-xl font-bold mt-1 text-green-600">{campaign.delivered_count}</p>
            </div>
            <div className="border rounded-lg p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground">Opened</p>
              <p className="text-xl font-bold mt-1 text-purple-600">{campaign.opened_count}</p>
            </div>
            <div className="border rounded-lg p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground">Clicks</p>
              <p className="text-xl font-bold mt-1 text-indigo-600">{campaign.clicked_count}</p>
            </div>
          </div>

          {/* Delivery Log */}
          <div>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Recipient Delivery Logs</h4>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading delivery logs...</p>
            ) : (details?.logs ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground border rounded p-4 text-center">
                No delivery logs recorded yet for this campaign.
              </p>
            ) : (
              <div className="border rounded-lg overflow-x-auto max-h-60">
                <table className="w-full text-xs">
                  <thead className="bg-muted text-left text-muted-foreground sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Recipient</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Sent At</th>
                      <th className="py-2 px-3">Opened At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(details?.logs ?? []).map((l: any) => (
                      <tr key={l.id}>
                        <td className="py-2 px-3 font-medium">{l.recipient_email}</td>
                        <td className="py-2 px-3">
                          <Badge variant={STATUS_COLORS[l.status] ?? "secondary"} className="capitalize text-[10px]">
                            {l.status}
                          </Badge>
                        </td>
                        <td className="py-2 px-3 text-muted-foreground">
                          {l.sent_at ? new Date(l.sent_at).toLocaleTimeString() : "—"}
                        </td>
                        <td className="py-2 px-3 text-muted-foreground">
                          {l.opened_at ? new Date(l.opened_at).toLocaleTimeString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// 3. TEMPLATES TAB
// ============================================================================

function TemplatesTab() {
  const qc = useQueryClient();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [previewTemplate, setPreviewTemplate] = useState<any>(null);

  const { data: templates, isLoading } = useQuery({
    queryKey: ["email-templates", categoryFilter],
    queryFn: () => {
      const p = categoryFilter !== "all" ? `?category=${categoryFilter}` : "";
      return apiFetch<any[]>(`/api/email/templates${p}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/email/templates/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Template deleted");
      qc.invalidateQueries({ queryKey: ["email-templates"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const categories = [
    { key: "all", label: "All Categories" },
    { key: "onboarding", label: "Onboarding" },
    { key: "course", label: "Courses" },
    { key: "reminder", label: "Reminders" },
    { key: "achievement", label: "Achievements & Badges" },
    { key: "general", label: "General" },
  ];

  return (
    <div className="space-y-4">
      {/* Top Filter and Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <Button
              key={c.key}
              variant={categoryFilter === c.key ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter(c.key)}
              className="text-xs h-8"
            >
              {c.label}
            </Button>
          ))}
        </div>

        <Button
          onClick={() => {
            setEditingTemplate(null);
            setIsEditorOpen(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Template
        </Button>
      </div>

      {/* Templates Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-sm text-muted-foreground">Loading templates...</div>
      ) : (templates ?? []).length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
          <h3 className="font-medium text-foreground">No templates in this category</h3>
          <Button
            size="sm"
            onClick={() => {
              setEditingTemplate(null);
              setIsEditorOpen(true);
            }}
          >
            Create New Template
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(templates ?? []).map((t) => {
            let vars: string[] = [];
            try {
              if (t.variables_json) vars = JSON.parse(t.variables_json);
            } catch (_) {}

            return (
              <Card key={t.id} className="flex flex-col justify-between hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {t.category}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(t.updated_at || t.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="text-base font-semibold mt-2">{t.name}</CardTitle>
                  <CardDescription className="line-clamp-1 text-xs">{t.subject}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-0">
                  {/* Variables */}
                  {vars.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {vars.map((v) => (
                        <span key={v} className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-mono text-muted-foreground">
                          {"{{" + v + "}}"}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between border-t pt-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 gap-1 text-xs"
                      onClick={() => setPreviewTemplate(t)}
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        title="Edit Template"
                        onClick={() => {
                          setEditingTemplate(t);
                          setIsEditorOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                        title="Delete Template"
                        onClick={() => {
                          if (confirm(`Delete template "${t.name}"?`)) {
                            deleteMutation.mutate(t.id);
                          }
                        }}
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
      )}

      {/* Template Editor Modal */}
      {isEditorOpen && (
        <TemplateEditorDialog
          open={isEditorOpen}
          template={editingTemplate}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingTemplate(null);
          }}
        />
      )}

      {/* Template Preview Modal */}
      {previewTemplate && (
        <TemplatePreviewDialog
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
        />
      )}
    </div>
  );
}

function TemplateEditorDialog({
  open,
  template,
  onClose,
}: {
  open: boolean;
  template?: any;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(template?.name ?? "");
  const [category, setCategory] = useState(template?.category ?? "general");
  const [subject, setSubject] = useState(template?.subject ?? "");
  const [bodyHtml, setBodyHtml] = useState(template?.body_html ?? "");

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name,
        category,
        subject,
        body_html: bodyHtml,
      };
      if (template?.id) {
        return apiFetch(`/api/email/templates/${template.id}`, { method: "PUT", body: JSON.stringify(payload) });
      }
      return apiFetch("/api/email/templates", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      toast.success(template ? "Template updated" : "Template created successfully");
      qc.invalidateQueries({ queryKey: ["email-templates"] });
      onClose();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const insertVariable = (varName: string) => {
    setBodyHtml((prev: string) => prev + ` {{${varName}}} `);
  };

  const sampleChips = ["user_name", "user_email", "course_name", "deadline", "credits", "badge_name", "login_url"];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{template ? "Edit Email Template" : "Create Reusable Template"}</DialogTitle>
          <DialogDescription>
            Design HTML templates with dynamic personalization tags for automated notifications.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Template Name *</Label>
              <Input
                placeholder="e.g. Quarterly Training Welcome"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="onboarding">Onboarding</SelectItem>
                  <SelectItem value="course">Courses</SelectItem>
                  <SelectItem value="reminder">Reminders</SelectItem>
                  <SelectItem value="achievement">Achievements</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Email Subject *</Label>
            <Input
              placeholder="e.g. Action Required: {{course_name}} assigned to you"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label>HTML Body *</Label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground mr-1">Insert tag:</span>
                {sampleChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => insertVariable(chip)}
                    className="text-[10px] bg-muted hover:bg-muted/80 text-foreground px-1.5 py-0.5 rounded font-mono"
                  >
                    +{chip}
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              rows={12}
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              placeholder="<!DOCTYPE html><html><body>...</body></html>"
              className="font-mono text-xs"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={!name || !subject || !bodyHtml || saveMutation.isPending}
          >
            {saveMutation.isPending ? "Saving..." : template ? "Update Template" : "Save Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TemplatePreviewDialog({ template, onClose }: { template: any; onClose: () => void }) {
  const { data: preview, isLoading } = useQuery({
    queryKey: ["email-template-preview", template.id],
    queryFn: () =>
      apiFetch<any>("/api/email/templates/preview", {
        method: "POST",
        body: JSON.stringify({
          subject: template.subject,
          body_html: template.body_html,
        }),
      }),
  });

  return (
    <Dialog open={true} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            Template Preview
          </DialogTitle>
          <DialogDescription className="font-semibold text-foreground">
            Subject: {preview?.rendered_subject || template.subject}
          </DialogDescription>
        </DialogHeader>

        <div className="border rounded-lg p-4 bg-muted/10 min-h-[300px]">
          {isLoading ? (
            <p className="text-sm text-muted-foreground text-center py-10">Rendering email preview...</p>
          ) : (
            <div
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: preview?.rendered_body_html || template.body_html }}
            />
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Close Preview</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// 4. AUTOMATIONS TAB
// ============================================================================

function AutomationsTab() {
  const qc = useQueryClient();

  const { data: automations, isLoading } = useQuery({
    queryKey: ["email-automations"],
    queryFn: () => apiFetch<any[]>("/api/email/automations"),
  });

  const { data: templates } = useQuery({
    queryKey: ["email-templates"],
    queryFn: () => apiFetch<any[]>("/api/email/templates"),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active, template_id }: { id: string; is_active?: boolean; template_id?: string }) =>
      apiFetch(`/api/email/automations/${id}`, {
        method: "PUT",
        body: JSON.stringify({ is_active, template_id }),
      }),
    onSuccess: () => {
      toast.success("Automation trigger updated");
      qc.invalidateQueries({ queryKey: ["email-automations"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            System Event Automations
          </CardTitle>
          <CardDescription>
            Configure automated outbound emails triggered by platform events like assignment allocation, reminders, approvals, and badge achievements.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading automations...</div>
          ) : (
            <div className="divide-y">
              {(automations ?? []).map((auto) => (
                <div key={auto.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-foreground">{auto.name}</p>
                      <Badge variant={auto.is_active ? "default" : "secondary"} className="text-[10px]">
                        {auto.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{auto.description}</p>
                    <p className="text-[11px] font-mono text-muted-foreground">Trigger: {auto.event_trigger}</p>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="w-48">
                      <Select
                        value={auto.template_id || "default"}
                        onValueChange={(val) =>
                          toggleMutation.mutate({
                            id: auto.id,
                            template_id: val === "default" ? null : val,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="System Default" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">System Default</SelectItem>
                          {(templates ?? []).map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Switch
                      checked={auto.is_active}
                      onCheckedChange={(checked) =>
                        toggleMutation.mutate({ id: auto.id, is_active: checked })
                      }
                      disabled={toggleMutation.isPending}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// 5. EMAIL LOGS & TRACKING TAB
// ============================================================================

function LogsTab() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [viewingLog, setViewingLog] = useState<any>(null);

  const { data: logs, isLoading } = useQuery({
    queryKey: ["email-logs", statusFilter, search],
    queryFn: () => {
      const p = new URLSearchParams();
      if (statusFilter !== "all") p.set("status", statusFilter);
      if (search) p.set("search", search);
      p.set("limit", "150");
      return apiFetch<any[]>(`/api/email/logs?${p}`);
    },
    refetchInterval: 20000,
  });

  const retry = useMutation({
    mutationFn: (logId: string) => apiFetch(`/api/email/logs/${logId}/retry`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Queued for retry");
      qc.invalidateQueries({ queryKey: ["email-logs"] });
      qc.invalidateQueries({ queryKey: ["email-stats"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search recipient or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="opened">Opened</SelectItem>
              <SelectItem value="clicked">Clicked</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="queued">Queued</SelectItem>
              <SelectItem value="retry">Retry</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => qc.invalidateQueries({ queryKey: ["email-logs"] })}
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Logs
        </Button>
      </div>

      {/* Logs Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading email logs...</div>
          ) : (logs ?? []).length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground">No email logs found matching criteria.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-y text-left">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Timestamp</th>
                    <th className="py-2.5 px-3 font-medium">Recipient</th>
                    <th className="py-2.5 px-3 font-medium">Subject</th>
                    <th className="py-2.5 px-3 font-medium">Event Source</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium">Tracking</th>
                    <th className="py-2.5 px-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(logs ?? []).map((l) => {
                    const StatusIcon = STATUS_ICONS[l.status] ?? Clock;
                    return (
                      <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                          {new Date(l.created_at).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-medium">{l.recipient_email}</td>
                        <td className="py-2.5 px-3 max-w-[220px] truncate" title={l.subject}>
                          {l.subject}
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                          {l.event_type?.replace(/_/g, " ")}
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge variant={STATUS_COLORS[l.status] ?? "secondary"} className="gap-1 capitalize text-[10px]">
                            <StatusIcon className="h-3 w-3" />
                            {l.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {l.opened_at ? (
                            <span className="text-purple-600 flex items-center gap-1 font-medium text-[11px]">
                              <Eye className="h-3 w-3" /> Opened
                            </span>
                          ) : l.status === "sent" ? (
                            <span className="text-muted-foreground text-[11px]">Delivered</span>
                          ) : (
                            <span className="text-muted-foreground text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs gap-1"
                              onClick={() => setViewingLog(l)}
                            >
                              <Eye className="h-3 w-3" /> View
                            </Button>
                            {l.status === "failed" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs"
                                onClick={() => retry.mutate(l.id)}
                                disabled={retry.isPending}
                              >
                                <RefreshCw className="mr-1 h-3 w-3" /> Retry
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Email Content Modal */}
      {viewingLog && (
        <Dialog open={true} onOpenChange={(v) => !v && setViewingLog(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold">{viewingLog.subject}</DialogTitle>
              <DialogDescription>
                Sent to: {viewingLog.recipient_email} · Status: {viewingLog.status}
              </DialogDescription>
            </DialogHeader>

            {viewingLog.error_message && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive text-xs p-3 rounded-lg">
                <strong>Error Details:</strong> {viewingLog.error_message}
              </div>
            )}

            <div className="border rounded-lg p-4 bg-muted/10 min-h-[250px]">
              {viewingLog.body_html ? (
                <div
                  className="prose prose-sm max-w-none text-xs"
                  dangerouslySetInnerHTML={{ __html: viewingLog.body_html }}
                />
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">
                  No HTML body saved for this legacy record.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button onClick={() => setViewingLog(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// ============================================================================
// 6. SMTP SETTINGS TAB
// ============================================================================

function SmtpSettingsTab() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});
  const [testEmail, setTestEmail] = useState("");
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  const { data: settings, isLoading } = useQuery({
    queryKey: ["smtp-settings"],
    queryFn: () => apiFetch<any>("/api/email/settings"),
  });

  const update = useMutation({
    mutationFn: () => apiFetch("/api/email/settings", { method: "PATCH", body: JSON.stringify(form) }),
    onSuccess: () => {
      toast.success("SMTP configuration updated successfully");
      qc.invalidateQueries({ queryKey: ["smtp-settings"] });
      setForm({});
    },
    onError: (e: any) => toast.error(e.message),
  });

  const testSmtp = useMutation({
    mutationFn: () =>
      apiFetch("/api/email/settings/test", {
        method: "POST",
        body: JSON.stringify({
          test_email: testEmail,
          ...form,
        }),
      }),
    onSuccess: (data: any) => {
      setTestResult({ success: true, message: data.message });
      toast.success("SMTP test passed! Email sent.");
    },
    onError: (e: any) => {
      setTestResult({ success: false, error: e.message });
      toast.error("SMTP test failed. See diagnostics below.");
    },
  });

  const val = (key: string) => form[key] ?? settings?.[key] ?? "";

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* SMTP Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            SMTP Server Credentials
          </CardTitle>
          <CardDescription>
            Configure your company's outbound mail server. Supports Gmail, SendGrid, Amazon SES, or custom corporate SMTP.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Label>SMTP Host</Label>
              <Input
                value={val("smtp_host")}
                onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
                placeholder="smtp.example.com"
              />
            </div>
            <div>
              <Label>Port</Label>
              <Input
                value={val("smtp_port")}
                onChange={(e) => setForm({ ...form, smtp_port: e.target.value })}
                placeholder="587"
              />
            </div>
          </div>

          <div>
            <Label>SMTP Username / Email</Label>
            <Input
              value={val("smtp_user")}
              onChange={(e) => setForm({ ...form, smtp_user: e.target.value })}
              placeholder="notifications@company.com"
            />
          </div>

          <div>
            <Label>SMTP Password / App Password</Label>
            <Input
              type="password"
              value={val("smtp_pass")}
              onChange={(e) => setForm({ ...form, smtp_pass: e.target.value })}
              placeholder="•••••••• (leave blank to keep current)"
            />
          </div>

          <div>
            <Label>From Name</Label>
            <Input
              value={val("email_from_name")}
              onChange={(e) => setForm({ ...form, email_from_name: e.target.value })}
              placeholder="Skill Governance System"
            />
          </div>

          <div>
            <Label>From Email Address</Label>
            <Input
              type="email"
              value={val("email_from")}
              onChange={(e) => setForm({ ...form, email_from: e.target.value })}
              placeholder="noreply@yourdomain.com (must be verified in SES)"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Required for Amazon SES — the SMTP username is not an email address. Must be a verified SES identity.
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Switch
              id="smtp_tls"
              checked={val("smtp_tls") === "true"}
              onCheckedChange={(checked) => setForm({ ...form, smtp_tls: checked ? "true" : "false" })}
            />
            <Label htmlFor="smtp_tls" className="cursor-pointer">
              Enable STARTTLS Encryption (Recommended for port 587)
            </Label>
          </div>

          <Button
            onClick={() => update.mutate()}
            disabled={update.isPending || Object.keys(form).length === 0}
            className="w-full mt-4"
          >
            {update.isPending ? "Saving..." : "Save SMTP Settings"}
          </Button>
        </CardContent>
      </Card>

      {/* SMTP Test & Diagnostic Box */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Connection Diagnostics & Test Email
          </CardTitle>
          <CardDescription>
            Perform an end-to-end SMTP handshake and send a test email to verify credentials and server reachability.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Send Test Email To</Label>
            <Input
              type="email"
              placeholder="your-email@company.com"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
            />
          </div>

          <Button
            variant="outline"
            onClick={() => testSmtp.mutate()}
            disabled={!testEmail || testSmtp.isPending}
            className="w-full gap-2"
          >
            {testSmtp.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {testSmtp.isPending ? "Connecting to SMTP..." : "Test Connection & Send Test Email"}
          </Button>

          {testResult && (
            <div
              className={`p-4 rounded-lg border text-xs space-y-1 ${
                testResult.success
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-destructive/10 border-destructive/20 text-destructive"
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-sm">
                {testResult.success ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Connection Successful
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-destructive" />
                    Connection Failed
                  </>
                )}
              </div>
              <p className="mt-1">{testResult.success ? testResult.message : testResult.error}</p>
            </div>
          )}

          <div className="border-t pt-4 text-xs text-muted-foreground space-y-2">
            <p className="font-semibold text-foreground">Common Provider Configurations:</p>
            <ul className="list-disc list-inside space-y-1 pl-1">
              <li><strong>Gmail:</strong> Host `smtp.gmail.com`, Port `587`, TLS enabled, use a Google App Password.</li>
              <li><strong>SendGrid:</strong> Host `smtp.sendgrid.net`, Port `587`, User `apikey`, Password `[Your API Key]`.</li>
              <li><strong>Amazon SES:</strong> Host `email-smtp.[region].amazonaws.com`, Port `587`, TLS enabled.</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
