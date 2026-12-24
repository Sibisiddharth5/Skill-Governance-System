import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader, EmptyState, LoadingRows, StatusBadge } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, ShieldCheck, ShieldAlert } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/admin/security")({
  component: SecurityPage,
});

function SecurityPage() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();

  const { data: logs, isLoading } = useQuery({
    queryKey: ["login-history"],
    enabled: isAdmin,
    queryFn: () => apiFetch<any[]>("/api/admin/security/login-history?limit=200"),
  });

  if (!isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;

  const rows = logs ?? [];
  const successes = rows.filter((r) => r.action === "LOGIN_SUCCESS").length;
  const failures = rows.filter((r) => r.action === "LOGIN_FAILED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Console"
        description="Login activity, failed attempts, and access monitoring."
        actions={
          <Button variant="outline" size="sm" onClick={() => qc.invalidateQueries({ queryKey: ["login-history"] })}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <ShieldCheck className="h-8 w-8 text-success" />
            <div>
              <p className="text-2xl font-semibold">{successes}</p>
              <p className="text-secondary text-muted-foreground">Successful logins</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <ShieldAlert className="h-8 w-8 text-destructive" />
            <div>
              <p className="text-2xl font-semibold">{failures}</p>
              <p className="text-secondary text-muted-foreground">Failed attempts</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <ShieldCheck className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-semibold">{rows.length}</p>
              <p className="text-secondary text-muted-foreground">Recent events shown</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Login History</CardTitle>
          <CardDescription>Most recent authentication events across the system</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && <LoadingRows rows={6} />}
          {!isLoading && rows.length === 0 && (
            <EmptyState icon={ShieldCheck} title="No login activity yet" description="Authentication events will appear here as users sign in." />
          )}
          {!isLoading && rows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left">
                    {["Time", "Email", "Result", "Reason", "IP Address", "User ID"].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((r: any) => (
                    <tr key={r.id} className="hover:bg-muted/30">
                      <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                        {r.created_at ? new Date(r.created_at).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{r.email ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={r.action === "LOGIN_SUCCESS" ? "approved" : "rejected"}
                          label={r.action === "LOGIN_SUCCESS" ? "Success" : "Failed"} />
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{r.reason?.replace(/_/g, " ") ?? "—"}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{r.ip_address ?? "—"}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{r.actor_id?.slice(0, 8) ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
