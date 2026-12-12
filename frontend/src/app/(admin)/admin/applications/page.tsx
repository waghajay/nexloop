"use client";

import * as React from "react";
import { ClipboardList, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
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
import { StatusPill } from "@/components/dashboard/status-pill";
import { EmptyState } from "@/components/dashboard/empty-state";
import { loadAdminApplications } from "@/features/admin/loaders";
import { formatRupees } from "@/lib/utils";
import type { AdminApplicationItem } from "@/types/admin";

const STATUS_FILTERS = ["all", "pending", "email_verified", "enrolled", "completed", "cancelled"] as const;

export default function AdminApplicationsPage() {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] =
    React.useState<(typeof STATUS_FILTERS)[number]>("all");
  const [items, setItems] = React.useState<AdminApplicationItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchList = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadAdminApplications({
        search: search.trim() || undefined,
        status,
      });
      setItems(data);
    } catch {
      setError("Could not load applications.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void fetchList();
    }, 250);
    return () => clearTimeout(t);
  }, [fetchList]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search applications"
            placeholder="Search student or program…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => (
            <Button
              key={s}
              type="button"
              size="sm"
              variant={status === s ? "default" : "outline"}
              onClick={() => setStatus(s)}
              className="capitalize"
            >
              {s.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Internship Applications</CardTitle>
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
          ) : items.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="No applications found"
              description="No student internship applications match your filters."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>College</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium">{a.student_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {a.student_email}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {a.college}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {a.program}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatRupees(Number(a.total_fee))}
                    </TableCell>
                    <TableCell>
                      <StatusPill status={a.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(a.created_at).toLocaleDateString("en-IN")}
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
