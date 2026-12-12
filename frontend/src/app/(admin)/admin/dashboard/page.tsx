"use client";

import * as React from "react";
import {
  Briefcase,
  ClipboardList,
  Clock,
  IndianRupee,
  Users,
} from "lucide-react";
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
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusPill } from "@/components/dashboard/status-pill";
import { EmptyState } from "@/components/dashboard/empty-state";
import { AwaitingEndpointCard } from "@/components/admin/awaiting-endpoint-card";
import { PublishCampaignDialog } from "@/components/admin/publish-campaign-dialog";
import { loadAdminDashboard } from "@/features/admin/loaders";
import { formatRupees } from "@/lib/utils";
import type { AdminStats } from "@/types/admin";

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<AdminStats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [endpointMissing, setEndpointMissing] = React.useState(false);

  const fetchStats = React.useCallback(async () => {
    setLoading(true);
    setEndpointMissing(false);
    try {
      const data = await loadAdminDashboard();
      setStats(data);
    } catch {
      setEndpointMissing(true);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const activeInternships =
    stats?.total_enrolled ?? stats?.total_enrollments ?? 0;
  const totalRevenueNum = Number(stats?.total_revenue ?? 0);
  const formattedRevenue = Number.isFinite(totalRevenueNum)
    ? formatRupees(totalRevenueNum)
    : `₹${stats?.total_revenue ?? 0}`;

  return (
    <div className="space-y-8">
      {endpointMissing ? (
        <AwaitingEndpointCard
          title="Admin stats endpoint unavailable"
          endpoint="GET /api/v1/dashboard/admin/stats/"
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Total Students"
              value={stats?.total_students ?? 0}
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Total Applications"
              value={stats?.total_applications ?? 0}
              icon={<ClipboardList className="h-5 w-5" />}
            />
            <StatCard
              label="Active Internships"
              value={activeInternships}
              icon={<Briefcase className="h-5 w-5" />}
            />
            <StatCard
              label="Total Revenue"
              value={formattedRevenue}
              icon={<IndianRupee className="h-5 w-5" />}
            />
            <StatCard
              label="Pending Payments"
              value={stats?.pending_payments ?? "—"}
              hint={
                stats?.pending_payments === undefined
                  ? "Awaiting stats field"
                  : undefined
              }
              icon={<Clock className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Registrations</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {!stats?.recent_applications?.length ? (
                  <EmptyState
                    title="No recent applications"
                    description="New student registrations will appear here."
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Program</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.recent_applications.map((app) => {
                        const studentName =
                          app.student_name ??
                          (`${app.student__user__first_name ?? ""} ${
                            app.student__user__last_name ?? ""
                          }`.trim() ||
                            "Student");
                        const programTitle =
                          app.program ?? app.internship_program__title ?? "—";
                        return (
                          <TableRow key={app.id}>
                            <TableCell className="font-medium whitespace-nowrap">
                              {studentName}
                            </TableCell>
                            <TableCell className="text-muted-foreground whitespace-nowrap">
                              {programTitle}
                            </TableCell>
                            <TableCell>
                              <StatusPill status={app.status} />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Payments</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {!stats?.recent_payments ? (
                  <AwaitingEndpointCard
                    title="Recent payments feed not yet in stats"
                    endpoint="GET /api/v1/dashboard/admin/stats/ (recent_payments)"
                    description="The backend stats endpoint does not yet return recent_payments."
                  />
                ) : stats.recent_payments.length === 0 ? (
                  <EmptyState
                    title="No recent payments"
                    description="Completed or pending payments will appear here."
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Installment</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.recent_payments.map((pay) => (
                        <TableRow key={pay.id}>
                          <TableCell className="font-medium whitespace-nowrap">
                            {pay.student_name}
                          </TableCell>
                          <TableCell className="capitalize whitespace-nowrap">
                            {pay.installment_type}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatRupees(Number(pay.amount))}
                          </TableCell>
                          <TableCell>
                            <StatusPill status={pay.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Publish Second Installment Campaign</CardTitle>
            <p className="text-sm text-muted-foreground">
              Notify and unlock the second installment payment window for enrolled students.
            </p>
          </div>
          <PublishCampaignDialog onPublished={fetchStats} />
        </CardHeader>
      </Card>
    </div>
  );
}
