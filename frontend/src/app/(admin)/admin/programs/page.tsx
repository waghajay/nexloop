"use client";

import * as React from "react";
import { GraduationCap } from "lucide-react";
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
import { CreateProgramDialog } from "@/components/admin/create-program-dialog";
import { loadAdminPrograms } from "@/features/admin/loaders";
import { formatRupees } from "@/lib/utils";
import type { AdminProgramItem } from "@/types/admin";

export default function AdminProgramsPage() {
  const [programs, setPrograms] = React.useState<AdminProgramItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchPrograms = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await loadAdminPrograms();
      setPrograms(list);
    } catch {
      setError("Could not load internship programs.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchPrograms();
  }, [fetchPrograms]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-xl font-bold">Internship Programs</h2>
        <CreateProgramDialog onCreated={fetchPrograms} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Programs</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive py-4">{error}</p>
          ) : programs.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="h-5 w-5" />}
              title="No programs yet"
              description="Create your first internship program using the button above."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Domain</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Published</TableHead>
                  <TableHead>Student Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programs.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {p.title}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{p.domain}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatRupees(Number(p.total_fee))}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {p.duration_weeks} weeks
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        status={p.is_published ? "available" : "not_available"}
                        label={p.is_published ? "Published" : "Draft"}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {p.student_count}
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
