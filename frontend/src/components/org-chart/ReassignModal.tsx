import { useState, useEffect } from "react";
import { ArrowRight, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ReassignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (newManagerId: string) => void;
  isLoading: boolean;
  managers?: { id: string; fullName: string }[];
  data: {
    employeeId: string;
    employeeName: string;
    oldManagerId: string;
    oldManagerName: string;
    newManagerId: string;
    newManagerName: string;
  } | null;
}

export function ReassignModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  managers = [],
  data,
}: ReassignModalProps) {
  const [selectedManager, setSelectedManager] = useState("");

  useEffect(() => {
    if (data?.newManagerId) {
      setSelectedManager(data.newManagerId);
    } else {
      setSelectedManager("");
    }
  }, [data]);

  if (!data) return null;

  const filteredManagers = managers.filter(
    (m) => m.id !== data.employeeId && m.id !== data.oldManagerId
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Reassign Reporting Manager
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <p className="text-sm text-gray-600">
            You are about to change the reporting structure. The update will be reflected immediately in the organization chart and saved to the database.
          </p>

          {/* Employee Card */}
          <div className="bg-gray-50 rounded-lg p-3.5 border border-gray-100">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">
              Employee
            </p>
            <p className="font-semibold text-gray-900">{data.employeeName}</p>
          </div>

          {/* Manager Change */}
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-red-50 rounded-lg p-3 border border-red-100 min-w-0">
              <p className="text-[10px] text-red-500 uppercase tracking-wider font-semibold mb-1">
                Current Manager
              </p>
              <p className="text-sm font-medium text-red-700 truncate">
                {data.oldManagerName || "None"}
              </p>
            </div>

            <ArrowRight className="h-5 w-5 text-gray-400 shrink-0" />

            <div className="flex-1 bg-green-50 rounded-lg p-3 border border-green-100 min-w-0">
              <p className="text-[10px] text-green-600 uppercase tracking-wider font-semibold mb-1">
                New Manager *
              </p>
              <Select value={selectedManager} onValueChange={setSelectedManager}>
                <SelectTrigger className="w-full h-8 text-xs bg-white border-green-200">
                  <SelectValue placeholder="Select manager..." />
                </SelectTrigger>
                <SelectContent>
                  {filteredManagers.length === 0 ? (
                    <SelectItem value="none" disabled>No eligible managers</SelectItem>
                  ) : (
                    filteredManagers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.fullName}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              onClick={() => onConfirm(selectedManager)}
              disabled={isLoading || !selectedManager}
            >
              {isLoading ? "Reassigning…" : "Confirm Reassign"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
