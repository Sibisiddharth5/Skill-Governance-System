import { createFileRoute, Link } from "@tanstack/react-router";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertTriangle, Clock, Award } from "lucide-react";

export const Route = createFileRoute("/_authenticated/$role/notifications")({
  component: NotificationsPage,
});

function iconFor(kind: string) {
  if (kind === "overdue" || kind === "assignment_overdue")
    return <AlertTriangle className="h-4 w-4 text-destructive" />;
  if (kind === "deadline_soon") return <Clock className="h-4 w-4 text-amber-500" />;
  if (kind === "cert_expiring") return <Award className="h-4 w-4 text-blue-500" />;
  return <Bell className="h-4 w-4" />;
}

function NotificationsPage() {
  const qc = useQueryClient();

  const { data: items } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      return apiFetch<any[]>("/api/notifications");
    },
  });

  const markAll = useMutation({
    mutationFn: async () => {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unread = (items ?? []).filter((n) => !n.read_at).length;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-page-title">Notifications</h1>
          <p className="text-muted-foreground">{unread} unread</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" onClick={() => markAll.mutate()}>
            Mark all read
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inbox</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(items ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">All caught up.</p>
          )}
          {(items ?? []).map((n) => (
            <Link
              key={n.id}
              to={(n.link as string) ?? "/dashboard"}
              className={`flex items-start gap-3 rounded-md border p-3 transition hover:bg-muted/40 ${
                n.read_at ? "opacity-60" : ""
              }`}
            >
              <div className="mt-0.5">{iconFor(n.kind)}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{n.title}</p>
                  {!n.read_at && <Badge variant="secondary">new</Badge>}
                </div>
                {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
