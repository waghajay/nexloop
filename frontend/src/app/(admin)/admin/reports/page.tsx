"use client";

import * as React from "react";
import { BarChart3, Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { loadAdminAuditLogs, loadAdminColleges } from "@/features/admin/loaders";
import { exportAdminReport, previewAdminReport } from "@/services/admin-service";
import type {
  AdminAuditLogItem,
  AdminCollegeItem,
  AdminReportPreview,
  AdminReportType,
} from "@/types/admin";

function exportAuditCsv(rows: AdminAuditLogItem[]): void {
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

const REPORT_OPTIONS: { value: AdminReportType; label: string }[] = [
  { value: "enrollments", label: "Student Enrollments & Applications" },
  { value: "payments", label: "Payments & Revenue" },
  { value: "documents", label: "Issued Documents & Verification" },
  { value: "college_summary", label: "College Cohort Summary" },
];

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
  const [reportType, setReportType] = React.useState<AdminReportType>("enrollments");
  const [collegeId, setCollegeId] = React.useState<string>("");
  const [dateFrom, setDateFrom] = React.useState<string>("");
  const [dateTo, setDateTo] = React.useState<string>("");
  const [colleges, setColleges] = React.useState<AdminCollegeItem[]>([]);
  const [preview, setPreview] = React.useState<AdminReportPreview | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [exporting, setExporting] = React.useState<"csv" | "pdf" | null>(null);

  const [action, setAction] =
    React.useState<(typeof ACTION_FILTERS)[number]>("all");
  const [logs, setLogs] = React.useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void loadAdminColleges()
      .then((res) => setColleges(res))
      .catch(() => {
        // Non-blocking: filter dropdown stays "All Colleges"
      });
  }, []);

  const buildReportParams = React.useCallback(
    () => ({
      report_type: reportType,
      ...(collegeId ? { college_id: Number(collegeId) } : {}),
      ...(dateFrom ? { date_from: dateFrom } : {}),
      ...(dateTo ? { date_to: dateTo } : {}),
    }),
    [reportType, collegeId, dateFrom, dateTo]
  );

  const handleGeneratePreview = async () => {
    setPreviewLoading(true);
    try {
      const data = await previewAdminReport(buildReportParams());
      setPreview(data);
    } catch {
      toast.error("Could not generate report preview.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleExport = async (format: "csv" | "pdf") => {
    setExporting(format);
    try {
      const blob = await exportAdminReport({
        ...buildReportParams(),
        format,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nexloop-${reportType}-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${format.toUpperCase()} report.`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()} report.`);
    } finally {
      setExporting(null);
    }
  };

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
      <div>
        <h2 className="font-display text-xl font-bold">
          Reports &amp; Audit Logs
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Generate downloadable CSV and PDF reports across enrollments, revenue,
          documents, and college cohorts.
        </p>
      </div>

      {/* Report Generator & Export */}
      <Card>
        <CardHeader>
          <CardTitle>Generate &amp; Export Report</CardTitle>
          <CardDescription>
            Filter by report type, college, or date range, then preview or
            download in CSV / PDF format.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-type">Report Type</Label>
              <select
                id="report-type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value as AdminReportType)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {REPORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-college">College (Optional)</Label>
              <select
                id="report-college"
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All Colleges</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-date-from">From Date</Label>
              <Input
                id="report-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-date-to">To Date</Label>
              <Input
                id="report-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={handleGeneratePreview}
              disabled={previewLoading}
            >
              {previewLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <BarChart3 className="mr-2 h-4 w-4" />
              )}
              Generate Preview
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleExport("csv")}
              disabled={exporting !== null}
            >
              {exporting === "csv" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="mr-2 h-4 w-4" />
              )}
              Export CSV
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleExport("pdf")}
              disabled={exporting !== null}
            >
              {exporting === "pdf" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              Export PDF
            </Button>
          </div>

          {preview && (
            <div className="space-y-4 border-t pt-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-semibold text-base">{preview.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    Generated {preview.generated_at} · Showing{" "}
                    {preview.rows.length} of {preview.total} records
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(preview.summary).map(([key, val]) => (
                    <div
                      key={key}
                      className="rounded-md border bg-muted/40 px-3 py-1.5 text-xs"
                    >
                      <span className="text-muted-foreground">{key}: </span>
                      <span className="font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border">
                {preview.rows.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No matching records found for the selected filters.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {preview.headers.map((h) => (
                          <TableHead key={h} className="whitespace-nowrap">
                            {h}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.rows.map((row, idx) => (
                        <TableRow key={idx}>
                          {row.map((cell, cIdx) => (
                            <TableCell key={cIdx} className="text-xs whitespace-nowrap">
                              {cell}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Audit Logs */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Audit Trail</CardTitle>
            <CardDescription>
              Recent activity across applications, Razorpay payments, document
              issuance, and verifications.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={logs.length === 0}
            onClick={() => exportAuditCsv(logs)}
          >
            <Download className="mr-2 h-4 w-4" />
            Export Audit CSV
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 overflow-x-auto">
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
