import { X, Mail, Calendar, Building, Users, Award, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { OrgUser } from "@/lib/orgChartStore";

interface EmployeeDetailsDrawerProps {
  user: OrgUser | null;
  isOpen: boolean;
  onClose: () => void;
  allUsers: OrgUser[];
  onEdit?: (user: OrgUser) => void;
}

const roleColorMap: Record<string, string> = {
  admin: "bg-blue-600 text-white",
  manager: "bg-green-600 text-white",
  employee: "bg-gray-600 text-white",
  intern: "bg-orange-500 text-white",
};

export function EmployeeDetailsDrawer({
  user,
  isOpen,
  onClose,
  allUsers,
  onEdit,
}: EmployeeDetailsDrawerProps) {
  if (!user) return null;

  const flatUsers = flattenUsers(allUsers);
  const directReports = flatUsers.filter((u) => u.reporting_manager_id === user.id);
  const manager = flatUsers.find((u) => u.id === user.reporting_manager_id) || (user.manager_name ? { full_name: user.manager_name } : null);
  const collaborator = flatUsers.find((u) => u.id === user.collaborating_employee_id) || (user.collaborator_name ? { full_name: user.collaborator_name } : null);

  const primaryRole = user.roles.includes("admin")
    ? "admin"
    : user.roles.includes("manager")
    ? "manager"
    : user.roles.includes("employee")
    ? "employee"
    : "intern";

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full bg-white shadow-2xl z-50 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ width: 450 }}
      >
        {/* Header */}
        <div
          className="p-6"
          style={{
            background:
              primaryRole === "admin"
                ? "linear-gradient(135deg, #1e40af, #3b82f6)"
                : primaryRole === "manager"
                ? "linear-gradient(135deg, #15803d, #22c55e)"
                : primaryRole === "intern"
                ? "linear-gradient(135deg, #c2410c, #f97316)"
                : "linear-gradient(135deg, #374151, #6b7280)",
          }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center border-2 border-white/30 shrink-0">
                <span className="text-white text-xl font-bold">
                  {user.full_name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="text-white text-lg font-bold truncate">{user.full_name}</h2>
                <p className="text-white/85 text-xs font-medium truncate">
                  {user.role_title ? `${user.role_title} · ` : ""}{user.employee_code || "—"}
                </p>
                <div className="flex gap-1 mt-1">
                  {user.roles.map((r) => (
                    <Badge
                      key={r}
                      className={`text-[10px] capitalize ${roleColorMap[r] || "bg-gray-500 text-white"}`}
                    >
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onEdit(user);
                  }}
                  className="text-white hover:bg-white/20 border border-white/25 text-xs px-2.5 h-8"
                  title="Edit Employee"
                >
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-white hover:bg-white/20 h-8 w-8 p-0"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto" style={{ height: "calc(100% - 130px)" }}>
          {/* Quick Edit Action Banner */}
          {onEdit && (
            <div className="px-6 py-3 bg-slate-50 border-b flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-800">Quick Actions</p>
                <p className="text-[11px] text-muted-foreground">Modify role, title, department or manager</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(user)}
                className="h-8 text-xs font-medium"
              >
                <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit Employee
              </Button>
            </div>
          )}

          {/* Personal Details */}
          <div className="p-6 border-b">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              Personal Details
            </h3>
            <div className="space-y-3">
              <DetailRow icon={<Award className="h-4 w-4" />} label="Employee ID" value={user.employee_code || "—"} />
              <DetailRow icon={<Mail className="h-4 w-4" />} label="Email" value={user.email} />
              <DetailRow icon={<Calendar className="h-4 w-4" />} label="Status" value={user.is_active ? "Active" : "Inactive"} />
            </div>
          </div>

          {/* Organization Details */}
          <div className="p-6 border-b">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              Organization Details
            </h3>
            <div className="space-y-3">
              <DetailRow icon={<Award className="h-4 w-4" />} label="Role" value={primaryRole} capitalize />
              <DetailRow icon={<Building className="h-4 w-4" />} label="Designation" value={user.role_title || "—"} />
              <DetailRow icon={<Building className="h-4 w-4" />} label="Department" value={user.department || "—"} />
              <DetailRow icon={<Users className="h-4 w-4" />} label="Team" value={user.team || "—"} />
              {manager && (
                <DetailRow icon={<Users className="h-4 w-4" />} label="Manager" value={manager.full_name} />
              )}
              {collaborator && (
                <DetailRow icon={<Users className="h-4 w-4" />} label="Collaborator" value={collaborator.full_name} />
              )}
            </div>
          </div>

          {/* Direct Reports */}
          {directReports.length > 0 && (
            <div className="p-6 border-b">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                Direct Reports ({directReports.length})
              </h3>
              <div className="space-y-2">
                {directReports.map((report) => (
                  <div
                    key={report.id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition"
                  >
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600">
                      {report.full_name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{report.full_name}</p>
                      <p className="text-xs text-gray-500">{report.role_title || report.department || "—"}</p>
                    </div>
                    <Badge
                      className={`text-[10px] capitalize ${roleColorMap[report.roles.includes("manager") ? "manager" : report.roles.includes("intern") ? "intern" : "employee"] || "bg-gray-500 text-white"}`}
                    >
                      {report.roles[0]}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reporting Chain */}
          <div className="p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              Reporting Chain
            </h3>
            <div className="space-y-0">
              {getReportingChain(user, flatUsers).map((person, i, arr) => (
                <div key={person.id} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        i === arr.length - 1 ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    />
                    {i < arr.length - 1 && (
                      <div className="w-0.5 h-8 bg-gray-200" />
                    )}
                  </div>
                  <div className="pb-4">
                    <p className={`text-sm ${i === arr.length - 1 ? "font-semibold text-gray-900" : "text-gray-600"}`}>
                      {person.full_name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {person.role_title || person.roles[0]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function DetailRow({
  icon,
  label,
  value,
  capitalize = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <div className="flex items-center gap-2 text-gray-500">
        {icon}
        <span>{label}</span>
      </div>
      <span
        className={`font-medium text-gray-900 ${
          capitalize ? "capitalize" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function flattenUsers(nodes: OrgUser[]): OrgUser[] {
  const result: OrgUser[] = [];
  const seen = new Set<string>();
  function walk(list: OrgUser[]) {
    for (const node of list) {
      if (!seen.has(node.id)) {
        seen.add(node.id);
        result.push(node);
        if (node.children) walk(node.children);
      }
    }
  }
  walk(nodes);
  return result;
}

function getReportingChain(user: OrgUser, allUsers: OrgUser[]): OrgUser[] {
  const chain: OrgUser[] = [user];
  let current = user;
  const visited = new Set<string>([user.id]);

  while (current.reporting_manager_id) {
    if (visited.has(current.reporting_manager_id)) break;
    visited.add(current.reporting_manager_id);
    const manager = allUsers.find((u) => u.id === current.reporting_manager_id);
    if (!manager) break;
    chain.unshift(manager);
    current = manager;
  }

  return chain;
}
