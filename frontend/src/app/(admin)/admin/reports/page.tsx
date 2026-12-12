"use client";

import * as React from "react";
import { BarChart3, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { loadAdminAuditLogs } from "@/features/admin/loaders";
import type { AdminAuditLogItem } from "@/types/admin";

function exportCsv(rows: AdminAuditLogItem[]): void {
  const header = ["Timestamp", "User", "Action", "Description", "IP Address"];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [r.created_at, r.user, r.action, r.description, r.ip_address]
        .map(escape)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nexloop-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const ACTION_FILTERS = [
  "all",
  "APPLICATION_CREATED",
  "PAYMENT_COMPLETED",
  "PAYMENT_FAILED",
  "DOCUMENT_ISSUED",
  "DOCUMENT_VERIFIED",
  "CAMPAIGN_PUBLISHED",
] as const;

export default function AdminReportsPage() {
  const [action, setAction] =
    React.useState<(typeof ACTION_FILTERS)[number]>("all");
  const [logs, setLogs] = React.useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchLogs = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await loadAdminAuditLogs({ action });
      setLogs(items);
    } catch {
      setError("Could not load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [action]);

  React.useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">
            Reports &amp; Audit Logs
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Activity across applications, Razorpay payments, document issuance,
            and verifications.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={logs.length === 0}
          onClick={() => exportCsv(logs)}
        >
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {ACTION_FILTERS.map((f) => (
          <Button
            key={f}
            type="button"
            size="sm"
            variant={action === f ? "default" : "outline"}
            onClick={() => setAction(f)}
          >
            {f === "all" ? "All Events" : f}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive py-4">{error}</p>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No audit events"
              description="No recorded events match the selected filter."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-xs font-medium whitespace-nowrap">
                      {log.user}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {log.action}
                    </TableCell>
                    <TableCell className="text-sm">{log.description}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {log.ip_address}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
