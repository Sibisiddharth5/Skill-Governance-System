import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { UserPlus, RefreshCw, Search, Upload, Download, Trash2, Pencil, Shield, Users, Info } from "lucide-react";
import { OrganizationChart } from "@/components/org-chart/OrganizationChart";
import type { OrgUser } from "@/lib/orgChartStore";

type Role = "admin" | "manager" | "employee" | "intern";

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  employee_code?: string;
  department?: string;
  team?: string;
  role_title?: string;
  roles: Role[];
  reporting_manager_id?: string;
  manager_name?: string;
  collaborating_employee_id?: string;
  collaborator_name?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: AdminUsers,
});

function AdminUsers() {
  const { user: currentUser, isAdmin } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"directory" | "orgchart">("directory");
  const [isReassigning, setIsReassigning] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  const { data, isLoading } = useQuery<UserProfile[]>({
    queryKey: ["admin-users"],
    queryFn: () => apiFetch<UserProfile[]>("/api/users"),
  });

  const { data: orgChart } = useQuery({
    queryKey: ["org-chart"],
    queryFn: () => apiFetch<any[]>("/api/org-chart/hierarchy"),
    enabled: isAdmin,
  });

  if (!isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;

  const filtered = (data ?? []).filter((u) =>
    !search ||
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.department?.toLowerCase().includes(search.toLowerCase()) ||
    u.employee_code?.toLowerCase().includes(search.toLowerCase())
  );

  async function toggleActive(id: string, currentlyActive: boolean) {
    try {
      await apiFetch(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify({ is_active: !currentlyActive }) });
      toast.success(currentlyActive ? "User deactivated" : "User activated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["org-chart"] });
    } catch (e: any) { toast.error(e.message); }
  }

  async function convertInternToEmployee(userId: string) {
    if (!confirm("Convert this intern to employee? Their intern credits will be reset via a RESET ledger entry.")) return;
    try {
      await apiFetch(`/api/admin/intern-convert/${userId}`, { method: "POST" });
      toast.success("Intern converted to employee. Credits reset.");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["org-chart"] });
    } catch (e: any) { toast.error(e.message || "Failed to convert intern"); }
  }

  async function deleteUser(id: string) {
    if (!confirm("Are you sure you want to permanently delete this user? This action cannot be undone.")) return;
    try {
      await apiFetch(`/api/users/${id}`, { method: "DELETE" });
      toast.success("User deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["org-chart"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete user");
    }
  }

  async function handleReassign(employeeId: string, oldManagerId: string, newManagerId: string) {
    try {
      setIsReassigning(true);
      await apiFetch("/api/org-chart/reassign", {
        method: "PUT",
        body: JSON.stringify({ employeeId, oldManagerId, newManagerId }),
      });
      toast.success("Successfully reassigned manager");
      qc.invalidateQueries({ queryKey: ["org-chart"] });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to reassign");
    } finally {
      setIsReassigning(false);
    }
  }

  const handleEditFromChart = (orgUser: OrgUser) => {
    const existing = (data ?? []).find((u) => u.id === orgUser.id);
    if (existing) {
      setEditingUser(existing);
    } else {
      setEditingUser({
        id: orgUser.id,
        email: orgUser.email,
        full_name: orgUser.full_name,
        employee_code: orgUser.employee_code,
        department: orgUser.department,
        team: orgUser.team,
        role_title: orgUser.role_title,
        roles: (orgUser.roles as Role[]) || ["employee"],
        reporting_manager_id: orgUser.reporting_manager_id,
        manager_name: orgUser.manager_name,
        collaborating_employee_id: orgUser.collaborating_employee_id,
        collaborator_name: orgUser.collaborator_name,
        is_active: orgUser.is_active,
        created_at: "",
        updated_at: "",
      });
    }
  };

  const roleBadgeColor: Record<Role, string> = {
    admin: "bg-blue-600 text-white hover:bg-blue-700",
    manager: "bg-green-600 text-white hover:bg-green-700",
    employee: "bg-slate-700 text-white hover:bg-slate-800",
    intern: "bg-orange-500 text-white hover:bg-orange-600",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-page-title">Users & Organization</h1>
          <p className="text-muted-foreground">Manage roles, reporting hierarchy, and access control.</p>
        </div>
        <div className="flex gap-2">
          <BulkImportDialog onImported={() => { qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["org-chart"] }); }} />
          <CreateUserDialog onCreated={() => { qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["org-chart"] }); }} />
        </div>
      </div>

      {activeTab === "directory" && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search by name, email, department…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      )}

      <div className="mt-4 border-b">
        <div className="flex space-x-4">
          <button onClick={() => setActiveTab("directory")} className={`pb-2 font-medium border-b-2 ${activeTab === "directory" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}>User Directory</button>
          <button onClick={() => setActiveTab("orgchart")} className={`pb-2 font-medium border-b-2 ${activeTab === "orgchart" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}>Organization Chart</button>
        </div>
      </div>

      {activeTab === "directory" ? (
        <Card>
          <CardHeader>
            <CardTitle>All Users ({filtered.length})</CardTitle>
            <CardDescription>Role-based reporting hierarchy: Admin → Manager → Employee / Intern</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">Loading users from database…</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No users found.</div>
            ) : (
              <div className="divide-y">
                {filtered.map((u) => {
                  const primaryRole: Role = u.roles?.[0] || "employee";
                  const isIntern = primaryRole === "intern";
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/40 transition">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900 dark:text-white">{u.full_name || u.email}</p>
                          {isSelf && <Badge variant="secondary" className="text-[10px]">You</Badge>}
                          {!u.is_active && <Badge variant="destructive" className="text-[10px]">Inactive</Badge>}
                          {u.employee_code && (
                            <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                              {u.employee_code}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                        <p className="text-xs text-muted-foreground">
                          {u.department || "No Dept"} · {u.team || "No Team"} · {u.role_title || "No Title"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-muted-foreground">
                          {primaryRole === "admin" ? (
                            <span className="text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1">
                              <Shield className="h-3 w-3" /> Top-level Admin · No supervisor
                            </span>
                          ) : (
                            <span>
                              Reports to: <strong className="font-medium text-slate-800 dark:text-slate-200">{u.manager_name || "None (Needs assignment)"}</strong>
                            </span>
                          )}

                          {isIntern && u.collaborator_name && (
                            <span className="border-l pl-2 text-orange-600 dark:text-orange-400">
                              Collaborates with: <strong className="font-medium">{u.collaborator_name}</strong>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {(u.roles ?? []).map((r) => (
                          <Badge key={r} className={`capitalize text-xs font-semibold px-2.5 py-0.5 ${roleBadgeColor[r] || "bg-slate-600 text-white"}`}>
                            {r}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Edit User Button */}
                        <Button variant="outline" size="sm" onClick={() => setEditingUser(u)} className="h-8 px-2.5">
                          <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                        </Button>

                        {/* Intern conversion */}
                        {isIntern && (
                          <Button variant="outline" size="sm" onClick={() => convertInternToEmployee(u.id)} className="h-8">
                            <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Convert to Employee
                          </Button>
                        )}

                        {/* Activate/deactivate */}
                        <Button
                          variant={u.is_active ? "outline" : "secondary"}
                          size="sm"
                          disabled={isSelf}
                          title={isSelf ? "You cannot deactivate your own account" : undefined}
                          onClick={() => toggleActive(u.id, u.is_active)}
                          className="h-8 disabled:opacity-40"
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </Button>

                        {/* Delete */}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isSelf}
                          title={isSelf ? "You cannot delete your own account" : undefined}
                          onClick={() => deleteUser(u.id)}
                          className="h-8 text-destructive hover:bg-destructive/10 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="flex flex-col border-0 shadow-none bg-transparent">
          <CardContent className="p-0 flex-1">
            {orgChart ? (
              <OrganizationChart 
                orgData={orgChart} 
                onReassign={handleReassign}
                onConvertIntern={convertInternToEmployee}
                onDeleteUser={deleteUser}
                onEditUser={handleEditFromChart}
                isReassigning={isReassigning}
              />
            ) : (
              <div className="flex items-center justify-center p-12 text-muted-foreground">Loading organization data...</div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit User Dialog */}
      {editingUser && (
        <EditUserDialog
          user={editingUser}
          open={!!editingUser}
          isSelf={editingUser.id === currentUser?.id}
          onOpenChange={(v) => { if (!v) setEditingUser(null); }}
          onUpdated={() => {
            setEditingUser(null);
            qc.invalidateQueries({ queryKey: ["admin-users"] });
            qc.invalidateQueries({ queryKey: ["org-chart"] });
          }}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// Dynamic Create User Dialog
// -------------------------------------------------------------
function CreateUserDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("employee");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [department, setDepartment] = useState("");
  const [team, setTeam] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [reportingManagerId, setReportingManagerId] = useState("");
  const [collaboratingEmployeeId, setCollaboratingEmployeeId] = useState("");

  // Dynamically query eligible supervisors based on selected role
  const { data: eligibleSupervisors, isLoading: loadingSupervisors } = useQuery<any[]>({
    queryKey: ["eligible-supervisors", role],
    queryFn: () => apiFetch<any[]>(`/api/users/eligible-supervisors?for_role=${role}`),
    enabled: open && role !== "admin",
  });

  // Dynamically query eligible collaborators when intern role is selected
  const { data: eligibleCollaborators, isLoading: loadingCollaborators } = useQuery<any[]>({
    queryKey: ["eligible-collaborators"],
    queryFn: () => apiFetch<any[]>("/api/users/eligible-collaborators"),
    enabled: open && role === "intern",
  });

  // Dynamic role change handler: clear invalid supervisor & collaborator selections immediately
  function handleRoleChange(newRole: Role) {
    setRole(newRole);
    setReportingManagerId("");
    setCollaboratingEmployeeId("");
  }

  const create = useMutation({
    mutationFn: async () => {
      // Validate reporting hierarchy on frontend before sending
      if (role === "manager" && !reportingManagerId) {
        throw new Error("A Manager must report to an active Admin.");
      }
      if ((role === "employee" || role === "intern") && !reportingManagerId) {
        throw new Error(`${role === "employee" ? "An Employee" : "An Intern"} must report to an active Manager.`);
      }

      await apiFetch<UserProfile>("/api/users", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          employee_code: employeeCode.trim() || undefined,
          department: department.trim() || undefined,
          team: team.trim() || undefined,
          role_title: roleTitle.trim() || undefined,
          reporting_manager_id: role === "admin" ? undefined : (reportingManagerId || undefined),
          collaborating_employee_id: role === "intern" ? (collaboratingEmployeeId || undefined) : undefined,
        }),
      });
    },
    onSuccess: () => {
      toast.success("User created successfully");
      setOpen(false);
      resetForm();
      onCreated();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create user"),
  });

  function resetForm() {
    setRole("employee");
    setFullName("");
    setEmail("");
    setPassword("");
    setEmployeeCode("");
    setDepartment("");
    setTeam("");
    setRoleTitle("");
    setReportingManagerId("");
    setCollaboratingEmployeeId("");
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button><UserPlus className="mr-2 h-4 w-4" />Create user</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-lg">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <p className="text-xs text-muted-foreground">Fill in details and assign role-based reporting relationships.</p>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Role Selection */}
          <div>
            <Label className="text-xs font-semibold">User Role *</Label>
            <Select value={role} onValueChange={(v) => handleRoleChange(v as Role)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin (No manager, top-level access)</SelectItem>
                <SelectItem value="manager">Manager (Reports to Admin)</SelectItem>
                <SelectItem value="employee">Employee (Reports to Manager)</SelectItem>
                <SelectItem value="intern">Intern (Reports to Manager + Optional Collaborator)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Full name *</Label>
              <Input
                placeholder="e.g. John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Email *</Label>
              <Input
                type="email"
                placeholder="e.g. john@kambaa.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Password *</Label>
              <Input
                type="password"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Employee code</Label>
              <Input
                placeholder="e.g. EMP-101"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs font-semibold">Department</Label>
              <Input
                placeholder="e.g. Tech"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Team</Label>
              <Input
                placeholder="e.g. Frontend"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Designation / Title</Label>
              <Input
                placeholder="e.g. Senior Software Engineer"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Dynamic Hierarchy Fields */}
          {role === "admin" && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300 flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Admin Role:</strong> Admin users operate at the top level of the organization and do not report to anyone. The reporting manager field is automatically set to NULL.
              </span>
            </div>
          )}

          {role === "manager" && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
              <Label className="text-xs font-semibold">
                Reporting To (Admin) *
              </Label>
              <p className="text-[11px] text-muted-foreground pb-1">
                Managers must report directly to an active Admin user.
              </p>
              <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                <SelectTrigger>
                  <SelectValue placeholder={loadingSupervisors ? "Loading active admins…" : "Select Admin"} />
                </SelectTrigger>
                <SelectContent>
                  {(eligibleSupervisors ?? []).length === 0 ? (
                    <SelectItem value="none" disabled>No active Admins available</SelectItem>
                  ) : (
                    (eligibleSupervisors ?? []).map((admin) => (
                      <SelectItem key={admin.id} value={admin.id}>
                        {admin.full_name || admin.email} ({admin.email})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {role === "employee" && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
              <Label className="text-xs font-semibold">
                Reporting To (Manager) *
              </Label>
              <p className="text-[11px] text-muted-foreground pb-1">
                Employees must report directly to an active Manager.
              </p>
              <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                <SelectTrigger>
                  <SelectValue placeholder={loadingSupervisors ? "Loading active managers…" : "Select Manager"} />
                </SelectTrigger>
                <SelectContent>
                  {(eligibleSupervisors ?? []).length === 0 ? (
                    <SelectItem value="none" disabled>No active Managers available</SelectItem>
                  ) : (
                    (eligibleSupervisors ?? []).map((mgr) => (
                      <SelectItem key={mgr.id} value={mgr.id}>
                        {mgr.full_name || mgr.email} ({mgr.department || "Manager"})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {role === "intern" && (
            <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50/40 p-3.5 dark:border-orange-950 dark:bg-orange-950/20">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Reporting To (Manager) *
                </Label>
                <p className="text-[11px] text-muted-foreground pb-1">
                  Interns must report directly to an assigned Manager.
                </p>
                <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                  <SelectTrigger>
                    <SelectValue placeholder={loadingSupervisors ? "Loading active managers…" : "Select Manager"} />
                  </SelectTrigger>
                  <SelectContent>
                    {(eligibleSupervisors ?? []).length === 0 ? (
                      <SelectItem value="none" disabled>No active Managers available</SelectItem>
                    ) : (
                      (eligibleSupervisors ?? []).map((mgr) => (
                        <SelectItem key={mgr.id} value={mgr.id}>
                          {mgr.full_name || mgr.email} ({mgr.department || "Manager"})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-orange-200 dark:border-orange-900/60">
                <Label className="text-xs font-semibold">
                  Collaborating Employee (Optional)
                </Label>
                <p className="text-[11px] text-muted-foreground pb-1">
                  Interns can optionally collaborate with an Employee while continuing to report to their Manager.
                </p>
                <Select
                  value={collaboratingEmployeeId}
                  onValueChange={(v) => setCollaboratingEmployeeId(v === "none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingCollaborators ? "Loading employees…" : "Select Collaborator (Optional)"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (No collaborator)</SelectItem>
                    {(eligibleCollaborators ?? []).map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.full_name || emp.email} ({emp.department || "Employee"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <Button
            onClick={() => create.mutate()}
            disabled={
              !email ||
              !fullName ||
              !password ||
              (role !== "admin" && !reportingManagerId) ||
              create.isPending
            }
            className="w-full mt-2"
          >
            {create.isPending ? "Creating User…" : "Create User"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// Dynamic Edit User Dialog
// -------------------------------------------------------------
function EditUserDialog({
  user,
  open,
  onOpenChange,
  onUpdated,
  isSelf,
}: {
  user: UserProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
  isSelf?: boolean;
}) {
  const initialRole = (user.roles?.[0] as Role) || "employee";
  const [role, setRole] = useState<Role>(initialRole);
  const [fullName, setFullName] = useState(user.full_name || "");
  const [employeeCode, setEmployeeCode] = useState(user.employee_code || "");
  const [department, setDepartment] = useState(user.department || "");
  const [team, setTeam] = useState(user.team || "");
  const [roleTitle, setRoleTitle] = useState(user.role_title || "");
  const [reportingManagerId, setReportingManagerId] = useState(user.reporting_manager_id || "");
  const [collaboratingEmployeeId, setCollaboratingEmployeeId] = useState(user.collaborating_employee_id || "");
  const [isActive, setIsActive] = useState(user.is_active);

  // Sync state if user prop changes
  useEffect(() => {
    const r = (user.roles?.[0] as Role) || "employee";
    setRole(r);
    setFullName(user.full_name || "");
    setEmployeeCode(user.employee_code || "");
    setDepartment(user.department || "");
    setTeam(user.team || "");
    setRoleTitle(user.role_title || "");
    setReportingManagerId(user.reporting_manager_id || "");
    setCollaboratingEmployeeId(user.collaborating_employee_id || "");
    setIsActive(user.is_active);
  }, [user]);

  // Dynamically query eligible supervisors based on selected role (excluding self)
  const { data: eligibleSupervisors, isLoading: loadingSupervisors } = useQuery<any[]>({
    queryKey: ["eligible-supervisors", role, user.id],
    queryFn: () => apiFetch<any[]>(`/api/users/eligible-supervisors?for_role=${role}&exclude_user_id=${user.id}`),
    enabled: open && role !== "admin",
  });

  // Dynamically query eligible collaborators when intern role is selected (excluding self)
  const { data: eligibleCollaborators, isLoading: loadingCollaborators } = useQuery<any[]>({
    queryKey: ["eligible-collaborators", user.id],
    queryFn: () => apiFetch<any[]>(`/api/users/eligible-collaborators?exclude_user_id=${user.id}`),
    enabled: open && role === "intern",
  });

  function handleRoleChange(newRole: Role) {
    setRole(newRole);
    // If switching role, reset manager and collaborator if invalid
    if (newRole === "admin") {
      setReportingManagerId("");
      setCollaboratingEmployeeId("");
    } else {
      setReportingManagerId("");
      setCollaboratingEmployeeId("");
    }
  }

  const update = useMutation({
    mutationFn: async () => {
      if (role === "manager" && !reportingManagerId) {
        throw new Error("A Manager must report to an active Admin.");
      }
      if ((role === "employee" || role === "intern") && !reportingManagerId) {
        throw new Error(`${role === "employee" ? "An Employee" : "An Intern"} must report to an active Manager.`);
      }

      await apiFetch<UserProfile>(`/api/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName.trim(),
          role,
          employee_code: employeeCode.trim() || null,
          department: department.trim() || null,
          team: team.trim() || null,
          role_title: roleTitle.trim() || null,
          reporting_manager_id: role === "admin" ? null : (reportingManagerId || null),
          collaborating_employee_id: role === "intern" ? (collaboratingEmployeeId || null) : null,
          is_active: isActive,
        }),
      });
    },
    onSuccess: () => {
      toast.success("User updated successfully");
      onUpdated();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update user"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit User: {user.full_name || user.email}</DialogTitle>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Role Selection */}
          <div>
            <Label className="text-xs font-semibold">User Role *</Label>
            <Select value={role} onValueChange={(v) => handleRoleChange(v as Role)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin (No manager, top-level access)</SelectItem>
                <SelectItem value="manager">Manager (Reports to Admin)</SelectItem>
                <SelectItem value="employee">Employee (Reports to Manager)</SelectItem>
                <SelectItem value="intern">Intern (Reports to Manager + Optional Collaborator)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Full name *</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Employee code</Label>
              <Input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs font-semibold">Department</Label>
              <Input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Team</Label>
              <Input
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Designation / Title</Label>
              <Input
                placeholder="e.g. Lead Engineer"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Dynamic Hierarchy Fields */}
          {role === "admin" && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300 flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Admin Role:</strong> Admins operate at the top level and have no reporting manager.
              </span>
            </div>
          )}

          {role === "manager" && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
              <Label className="text-xs font-semibold">
                Reporting To (Admin) *
              </Label>
              <p className="text-[11px] text-muted-foreground pb-1">
                Managers must report directly to an active Admin user.
              </p>
              <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                <SelectTrigger>
                  <SelectValue placeholder={loadingSupervisors ? "Loading active admins…" : "Select Admin"} />
                </SelectTrigger>
                <SelectContent>
                  {(eligibleSupervisors ?? []).length === 0 ? (
                    <SelectItem value="none" disabled>No active Admins available</SelectItem>
                  ) : (
                    (eligibleSupervisors ?? []).map((admin) => (
                      <SelectItem key={admin.id} value={admin.id}>
                        {admin.full_name || admin.email} ({admin.email})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {role === "employee" && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
              <Label className="text-xs font-semibold">
                Reporting To (Manager) *
              </Label>
              <p className="text-[11px] text-muted-foreground pb-1">
                Employees must report directly to an active Manager.
              </p>
              <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                <SelectTrigger>
                  <SelectValue placeholder={loadingSupervisors ? "Loading active managers…" : "Select Manager"} />
                </SelectTrigger>
                <SelectContent>
                  {(eligibleSupervisors ?? []).length === 0 ? (
                    <SelectItem value="none" disabled>No active Managers available</SelectItem>
                  ) : (
                    (eligibleSupervisors ?? []).map((mgr) => (
                      <SelectItem key={mgr.id} value={mgr.id}>
                        {mgr.full_name || mgr.email} ({mgr.department || "Manager"})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {role === "intern" && (
            <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50/40 p-3.5 dark:border-orange-950 dark:bg-orange-950/20">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Reporting To (Manager) *
                </Label>
                <p className="text-[11px] text-muted-foreground pb-1">
                  Interns must report directly to an assigned Manager.
                </p>
                <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                  <SelectTrigger>
                    <SelectValue placeholder={loadingSupervisors ? "Loading active managers…" : "Select Manager"} />
                  </SelectTrigger>
                  <SelectContent>
                    {(eligibleSupervisors ?? []).length === 0 ? (
                      <SelectItem value="none" disabled>No active Managers available</SelectItem>
                    ) : (
                      (eligibleSupervisors ?? []).map((mgr) => (
                        <SelectItem key={mgr.id} value={mgr.id}>
                          {mgr.full_name || mgr.email} ({mgr.department || "Manager"})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-orange-200 dark:border-orange-900/60">
                <Label className="text-xs font-semibold">
                  Collaborating Employee (Optional)
                </Label>
                <p className="text-[11px] text-muted-foreground pb-1">
                  Interns can optionally collaborate with an Employee while continuing to report to their Manager.
                </p>
                <Select
                  value={collaboratingEmployeeId}
                  onValueChange={(v) => setCollaboratingEmployeeId(v === "none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingCollaborators ? "Loading employees…" : "Select Collaborator (Optional)"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (No collaborator)</SelectItem>
                    {(eligibleCollaborators ?? []).map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.full_name || emp.email} ({emp.department || "Employee"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Status selector */}
          <div className="flex items-center justify-between rounded-xl border p-3">
            <div>
              <p className="text-xs font-semibold">Account Status</p>
              <p className="text-[11px] text-muted-foreground">
                {isSelf ? "You cannot deactivate your own account." : "Active accounts can log in and participate."}
              </p>
            </div>
            <Button
              variant={isActive ? "outline" : "secondary"}
              size="sm"
              type="button"
              disabled={isSelf}
              title={isSelf ? "You cannot deactivate your own account" : undefined}
              onClick={() => setIsActive(!isActive)}
            >
              {isActive ? "Active" : "Inactive"}
            </Button>
          </div>

          <Button
            onClick={() => update.mutate()}
            disabled={
              !fullName ||
              (role !== "admin" && !reportingManagerId) ||
              update.isPending
            }
            className="w-full mt-2"
          >
            {update.isPending ? "Saving Changes…" : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------
// Bulk Import Dialog
// -------------------------------------------------------------
type ImportError = { row: number; email: string; error: string };

function BulkImportDialog({ onImported }: { onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [importErrors, setImportErrors] = useState<ImportError[]>([]);
  const [importResult, setImportResult] = useState<{ created: number; updated: number } | null>(null);

  async function submit() {
    if (!file) return;
    setBusy(true);
    setImportErrors([]);
    setImportResult(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await apiFetch<any>("/api/bulk/import-users", {
        method: "POST",
        body: formData,
      });
      setImportResult({ created: res.created ?? 0, updated: res.updated ?? 0 });
      if (res.errors?.length) {
        setImportErrors(res.errors);
        toast.warning(`Import partially completed — ${res.errors.length} row(s) failed`);
      } else {
        toast.success(res.message || "Import successful");
        setOpen(false);
        setFile(null);
      }
      onImported();
    } catch (e: any) {
      toast.error(e.message || "Failed to import");
    } finally {
      setBusy(false);
    }
  }

  function downloadTemplate() {
    const csv = "email,full_name,password,role,employee_code,department,team,role_title\njohn@example.com,John Doe,Welcome@123,employee,E123,Engineering,Frontend,Developer";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "user_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadErrors() {
    const header = "row,email,error";
    const rows = importErrors.map((e) => `${e.row},"${e.email}","${e.error.replace(/"/g, '""')}"`);
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "import_errors.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleOpenChange(v: boolean) {
    setOpen(v);
    if (!v) { setFile(null); setImportErrors([]); setImportResult(null); }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild><Button variant="outline"><Upload className="mr-2 h-4 w-4" />Bulk Import</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Import Users (CSV)</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Upload a CSV file to create or update users. Existing emails will be updated. Rows with errors are skipped — successfully processed rows are always saved.
          </p>
          <Button variant="link" className="p-0 h-auto" onClick={downloadTemplate}>
            <Download className="mr-2 h-3 w-3" /> Download CSV template
          </Button>
          <div>
            <Label>CSV File *</Label>
            <Input type="file" accept=".csv" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setImportErrors([]); setImportResult(null); }} />
          </div>
          <Button onClick={submit} disabled={busy || !file} className="w-full">
            {busy ? "Importing..." : "Upload & Import"}
          </Button>

          {importResult && (
            <p className="text-sm text-green-600 font-medium">
              Created: {importResult.created} · Updated: {importResult.updated}
            </p>
          )}

          {importErrors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-destructive">{importErrors.length} row(s) failed:</p>
                <Button variant="outline" size="sm" onClick={downloadErrors}>
                  <Download className="mr-1 h-3 w-3" /> Download error CSV
                </Button>
              </div>
              <div className="max-h-48 overflow-y-auto rounded border text-xs divide-y">
                {importErrors.map((e) => (
                  <div key={e.row} className="px-3 py-2">
                    <span className="font-mono text-muted-foreground">Row {e.row}</span>
                    {e.email && <span className="ml-2 text-muted-foreground">{e.email}</span>}
                    <span className="ml-2 text-destructive">{e.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
