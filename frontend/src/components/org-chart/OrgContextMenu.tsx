import { useEffect, useRef } from "react";
import {
  Scissors,
  Link2,
  Crown,
  Briefcase,
  User,
  GraduationCap,
  Pencil,
  Eye,
  ArrowRightLeft,
  Trash2,
  ShieldAlert,
} from "lucide-react";
import type { OrgUser } from "@/lib/orgChartStore";

interface OrgContextMenuProps {
  x: number;
  y: number;
  user: OrgUser;
  cutUser: OrgUser | null;
  onClose: () => void;
  onCut: (user: OrgUser) => void;
  onJoin: (cutUser: OrgUser, targetUser: OrgUser) => void;
  onChangeRole: (user: OrgUser, newRole: "admin" | "manager" | "employee" | "intern") => void;
  onEdit: (user: OrgUser) => void;
  onView: (user: OrgUser) => void;
  onReassign: (user: OrgUser) => void;
  onDelete: (user: OrgUser) => void;
  isAdmin: boolean;
}

export function OrgContextMenu({
  x,
  y,
  user,
  cutUser,
  onClose,
  onCut,
  onJoin,
  onChangeRole,
  onEdit,
  onView,
  onReassign,
  onDelete,
  isAdmin,
}: OrgContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Adjust positioning so menu stays inside viewport
  const menuWidth = 240;
  const menuHeight = 360;
  const posX = Math.min(x, window.innerWidth - menuWidth - 16);
  const posY = Math.min(y, window.innerHeight - menuHeight - 16);

  const primaryRole = user.roles.includes("admin")
    ? "admin"
    : user.roles.includes("manager")
    ? "manager"
    : user.roles.includes("intern")
    ? "intern"
    : "employee";

  const isCut = cutUser?.id === user.id;
  const canJoinHere =
    cutUser &&
    cutUser.id !== user.id &&
    (user.roles.includes("admin") || user.roles.includes("manager"));

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-100 select-none"
      style={{ left: posX, top: posY, width: menuWidth }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header Info */}
      <div className="px-3 py-2 border-b border-slate-100 bg-slate-50/70 rounded-t-xl mb-1">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
            {user.full_name
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900 truncate leading-tight">{user.full_name}</p>
            <p className="text-[10px] text-muted-foreground truncate">
              {user.role_title || primaryRole.toUpperCase()}
            </p>
          </div>
        </div>
      </div>

      {/* Cut & Join Actions */}
      {isAdmin && (
        <div className="px-1.5 py-0.5 space-y-0.5 border-b border-slate-100 pb-1 mb-1">
          {/* Cut button */}
          <button
            onClick={() => {
              onCut(user);
              onClose();
            }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition ${
              isCut
                ? "bg-amber-50 text-amber-700 font-medium"
                : "hover:bg-slate-100 text-slate-800"
            }`}
          >
            <Scissors className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span className="flex-1">{isCut ? "✂️ Currently Cut" : "Cut Employee (Detach)"}</span>
          </button>

          {/* Join button (when another node is cut) */}
          {cutUser && cutUser.id !== user.id && (
            <button
              onClick={() => {
                if (canJoinHere) {
                  onJoin(cutUser, user);
                  onClose();
                }
              }}
              disabled={!canJoinHere}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition ${
                canJoinHere
                  ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold"
                  : "opacity-40 cursor-not-allowed text-slate-400"
              }`}
            >
              <Link2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span className="flex-1 truncate">
                Join {cutUser.full_name.split(" ")[0]} here
              </span>
            </button>
          )}
        </div>
      )}

      {/* Role Switcher Menu */}
      {isAdmin && (
        <div className="px-1.5 py-1 border-b border-slate-100 pb-1.5 mb-1">
          <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Change Role
          </p>
          <div className="grid grid-cols-2 gap-1 px-1">
            <button
              onClick={() => {
                onChangeRole(user, "admin");
                onClose();
              }}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition ${
                primaryRole === "admin"
                  ? "bg-blue-600 text-white"
                  : "hover:bg-blue-50 text-blue-700"
              }`}
            >
              <Crown className="h-3 w-3 shrink-0" />
              <span>Admin</span>
            </button>

            <button
              onClick={() => {
                onChangeRole(user, "manager");
                onClose();
              }}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition ${
                primaryRole === "manager"
                  ? "bg-green-600 text-white"
                  : "hover:bg-green-50 text-green-700"
              }`}
            >
              <Briefcase className="h-3 w-3 shrink-0" />
              <span>Manager</span>
            </button>

            <button
              onClick={() => {
                onChangeRole(user, "employee");
                onClose();
              }}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition ${
                primaryRole === "employee"
                  ? "bg-slate-700 text-white"
                  : "hover:bg-slate-100 text-slate-800"
              }`}
            >
              <User className="h-3 w-3 shrink-0" />
              <span>Employee</span>
            </button>

            <button
              onClick={() => {
                onChangeRole(user, "intern");
                onClose();
              }}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition ${
                primaryRole === "intern"
                  ? "bg-orange-500 text-white"
                  : "hover:bg-orange-50 text-orange-700"
              }`}
            >
              <GraduationCap className="h-3 w-3 shrink-0" />
              <span>Intern</span>
            </button>
          </div>
        </div>
      )}

      {/* Standard Management Actions */}
      <div className="px-1.5 py-0.5 space-y-0.5">
        <button
          onClick={() => {
            onEdit(user);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-100 text-slate-800 transition"
        >
          <Pencil className="h-3.5 w-3.5 text-blue-600 shrink-0" />
          <span>Edit Details & Title</span>
        </button>

        <button
          onClick={() => {
            onView(user);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-100 text-slate-800 transition"
        >
          <Eye className="h-3.5 w-3.5 text-slate-600 shrink-0" />
          <span>View Full Profile</span>
        </button>

        {isAdmin && primaryRole !== "admin" && (
          <button
            onClick={() => {
              onReassign(user);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-100 text-slate-800 transition"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-orange-600 shrink-0" />
            <span>Reassign Reporting Line...</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => {
              onDelete(user);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-red-50 text-red-600 transition"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>Delete User</span>
          </button>
        )}
      </div>
    </div>
  );
}
