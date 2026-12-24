import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { LucideIcon } from "lucide-react";

/** Consistent page header: title + description + right-aligned actions. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-page-title text-foreground">{title}</h1>
        {description && <p className="mt-1 text-secondary text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Uniform KPI card used across dashboards. */
export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  sub?: string;
  tone?: "primary" | "success" | "warning" | "destructive" | "muted";
}) {
  const tones: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-secondary text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
            {sub && <p className="mt-0.5 text-helper text-muted-foreground">{sub}</p>}
          </div>
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
              tones[tone],
            )}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Consistent empty state. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center">
      {Icon && <Icon className="h-8 w-8 text-muted-foreground/50" />}
      <p className="text-sm font-medium">{title}</p>
      {description && (
        <p className="max-w-sm text-secondary text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Consistent loading skeleton rows. */
export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}

const STATUS_MAP: Record<
  string,
  {
    variant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info";
    label: string;
  }
> = {
  assigned: { variant: "info", label: "Assigned" },
  in_progress: { variant: "info", label: "In progress" },
  submitted: { variant: "warning", label: "Submitted" },
  approved: { variant: "success", label: "Approved" },
  rejected: { variant: "destructive", label: "Rejected" },
  overdue: { variant: "destructive", label: "Overdue" },
  completed: { variant: "success", label: "Completed" },
  pending: { variant: "warning", label: "Pending" },
  draft: { variant: "secondary", label: "Draft" },
  shared: { variant: "success", label: "Shared" },
  archived: { variant: "outline", label: "Archived" },
  published: { variant: "success", label: "Published" },
  active: { variant: "success", label: "Active" },
  inactive: { variant: "secondary", label: "Inactive" },
  locked: { variant: "secondary", label: "Locked" },
  sent: { variant: "success", label: "Sent" },
  failed: { variant: "destructive", label: "Failed" },
  queued: { variant: "secondary", label: "Queued" },
  retry: { variant: "warning", label: "Retry" },
  met: { variant: "success", label: "Met" },
  partial: { variant: "warning", label: "Partial" },
  missing: { variant: "destructive", label: "Missing" },
};

/** Single source of truth for status badge styling across the app. */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const s = STATUS_MAP[status] ?? {
    variant: "secondary" as const,
    label: status.replace(/_/g, " "),
  };
  return (
    <Badge variant={s.variant} className="capitalize">
      {label ?? s.label}
    </Badge>
  );
}

/** Styled table wrapper with enterprise defaults. */
export function DataTable({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left">
            {head.map((h, i) => (
              <th
                key={i}
                className="px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
    </div>
  );
}
