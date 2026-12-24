import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  component: AuditPage,
});

function AuditPage() {
  const { isAdmin } = useAuth();
  const [filter, setFilter] = useState("");

  const { data } = useQuery({
    queryKey: ["audit-log"],
    enabled: isAdmin,
    queryFn: async () => {
      return apiFetch("/api/admin/audit");
    },
  });

  if (!isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;

  const rows = (data ?? []).filter((r: any) =>
    !filter ||
    r.entity_type.toLowerCase().includes(filter.toLowerCase()) ||
    r.action.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page-title">Audit Log</h1>
        <p className="text-muted-foreground">Immutable trail of changes across the system.</p>
      </div>
      <Input
        placeholder="Filter by entity or action…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="max-w-md"
      />
      <Card>
        <CardHeader><CardTitle>Recent events</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No events.</p>}
          {rows.map((r: any) => (
            <div key={r.id} className="flex items-start justify-between rounded-md border p-3 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{r.action}</Badge>
                  <span className="font-medium">{r.entity_type}</span>
                  <span className="font-mono text-xs text-muted-foreground">{r.entity_id?.slice(0, 8)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  actor {r.actor_name || r.actor_id?.slice(0, 8) || "system"}
                </p>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {new Date(r.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
