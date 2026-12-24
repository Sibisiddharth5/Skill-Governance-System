import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Users, Trash2 } from "lucide-react";
import { toast } from "sonner";

const STATUS_STYLE: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  submitted: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  assigned: "bg-slate-100 text-slate-700",
  rejected: "bg-red-100 text-red-700",
  overdue: "bg-red-100 text-red-700",
};

export function AssignedUsersDialog({
  courseId,
  pathwayId,
  label = "Assigned",
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: {
  courseId?: string;
  pathwayId?: string;
  label?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}) {
  const qc = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  // Fetch all assignments once (cached across dialogs)
  const { data: all } = useQuery({
    queryKey: ["admin-assignments-all"],
    queryFn: () => apiFetch<any[]>("/api/assignments/all"),
  });

  const unassignMutation = useMutation({
    mutationFn: (assignmentId: string) =>
      apiFetch(`/api/assignments/${assignmentId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("User unassigned successfully");
      qc.invalidateQueries({ queryKey: ["admin-assignments-all"] });
      qc.invalidateQueries({ queryKey: ["courses"] });
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      qc.invalidateQueries({ queryKey: ["my-assignments"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to unassign user"),
  });

  const rows = (all ?? []).filter((a: any) =>
    courseId ? a.course_id === courseId : a.pathway_id === pathwayId
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button size="sm" variant="outline"><Users className="mr-1.5 h-3.5 w-3.5" />{label} ({rows.length})</Button>
          </DialogTrigger>
        )
      )}
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assigned Users ({rows.length})</DialogTitle>
        </DialogHeader>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">No users assigned yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Deadline</th>
                <th className="py-2 pr-3">Assigned by</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a: any) => (
                <tr key={a.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="py-2 pr-3 font-medium">{a.user_name || "—"}</td>
                  <td className="py-2 pr-3 text-muted-foreground">{a.user_email || "—"}</td>
                  <td className="py-2 pr-3">
                    <Badge className={STATUS_STYLE[a.status] ?? ""} variant="secondary">
                      {a.status?.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3">{a.deadline ? new Date(a.deadline).toLocaleDateString() : "—"}</td>
                  <td className="py-2 pr-3 text-muted-foreground">{a.assigner_name || "—"}</td>
                  <td className="py-2 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                      title={`Unassign ${a.user_name || "user"}`}
                      onClick={() => {
                        if (confirm(`Are you sure you want to unassign ${a.user_name || "this user"} from this ${courseId ? "course" : "pathway"}?`)) {
                          unassignMutation.mutate(a.id);
                        }
                      }}
                      disabled={unassignMutation.isPending}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DialogContent>
    </Dialog>
  );
}
