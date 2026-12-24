import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OrgUser } from "@/lib/orgChartStore";

interface DragDropRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  draggedUser: OrgUser | null;
  targetUser: OrgUser | null;
  actionType: "promote_to_manager" | "demote_to_employee" | "reassign";
}

export function DragDropRoleModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  draggedUser,
  targetUser,
  actionType,
}: DragDropRoleModalProps) {
  if (!draggedUser || !targetUser) return null;

  const title =
    actionType === "promote_to_manager"
      ? "Promote to Manager & Reassign?"
      : actionType === "demote_to_employee"
      ? "Change Role to Employee & Reassign?"
      : "Reassign Reporting Line?";

  const description =
    actionType === "promote_to_manager"
      ? `${draggedUser.full_name} was dropped onto Admin ${targetUser.full_name}. In SGS hierarchy, Managers report to Admins. Would you like to promote ${draggedUser.full_name} to Manager and assign them to report to ${targetUser.full_name}?`
      : actionType === "demote_to_employee"
      ? `${draggedUser.full_name} was dropped onto Manager ${targetUser.full_name}. In SGS hierarchy, Employees report to Managers. Would you like to set ${draggedUser.full_name}'s role to Employee and assign them to report to ${targetUser.full_name}?`
      : `Reassign ${draggedUser.full_name} to report to ${targetUser.full_name}?`;

  const newRoleBadge =
    actionType === "promote_to_manager"
      ? "Manager"
      : actionType === "demote_to_employee"
      ? "Employee"
      : draggedUser.roles[0];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-blue-600" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-slate-600 leading-relaxed">{description}</p>

          {/* Before & After card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Employee:</span>
              <span className="font-semibold text-slate-900">{draggedUser.full_name}</span>
            </div>

            {actionType !== "reassign" && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">New Role:</span>
                <span className="font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase text-[10px]">
                  {newRoleBadge}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">New Reporting Manager:</span>
              <span className="font-semibold text-emerald-700">{targetUser.full_name}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2.5 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              onClick={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? "Updating…" : "Confirm Update"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
