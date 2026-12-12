"use client";

import * as React from "react";
import { Eye, Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  loadAdminStudentDetail,
  loadAdminStudents,
} from "@/features/admin/loaders";
import type { AdminStudentDetail, AdminStudentItem } from "@/types/admin";

const STATUS_FILTERS = ["all", "pending", "enrolled", "completed", "cancelled"] as const;

export default function AdminStudentsPage() {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] =
    React.useState<(typeof STATUS_FILTERS)[number]>("all");
  const [students, setStudents] = React.useState<AdminStudentItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [selected, setSelected] = React.useState<AdminStudentDetail | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailLoading, setDetailLoading] = React.useState(false);

  const fetchList = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await loadAdminStudents({
        search: search.trim() || undefined,
        status: statusFilter,
      });
      setStudents(items);
    } catch {
      setError("Could not load students.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void fetchList();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchList]);

  const openDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setSelected(null);
    try {
      const detail = await loadAdminStudentDetail(id);
      setSelected(detail);
    } catch {
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search students"
            placeholder="Search by name, email, or mobile…"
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
              variant={statusFilter === s ? "default" : "outline"}
              onClick={() => setStatusFilter(s)}
              className="capitalize"
            >
              {s}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registered Students</CardTitle>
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
          ) : students.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No students found"
              description="Try adjusting your search query or status filter."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>College</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Application</TableHead>
                  <TableHead>1st Payment</TableHead>
                  <TableHead>2nd Payment</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((st) => (
                  <TableRow key={st.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {st.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {st.email}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {st.college}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {st.program}
                    </TableCell>
                    <TableCell>
                      <StatusPill status={st.application_status} />
                    </TableCell>
                    <TableCell>
                      <StatusPill status={st.first_payment} />
                    </TableCell>
                    <TableCell>
                      <StatusPill status={st.second_payment} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void openDetail(st.id)}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Student Detail</DialogTitle>
            <DialogDescription>
              Profile, academic details, and payment status
            </DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : !selected ? (
            <p className="text-sm text-destructive py-4">
              Could not load student detail.
            </p>
          ) : (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Name</dt>
                  <dd className="font-medium">{selected.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="font-medium break-all">{selected.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Mobile</dt>
                  <dd className="font-medium">{selected.mobile}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">College</dt>
                  <dd className="font-medium">{selected.college}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Degree / Branch</dt>
                  <dd className="font-medium">
                    {selected.degree} · {selected.branch}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Program</dt>
                  <dd className="font-medium">{selected.program}</dd>
                </div>
              </dl>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
