"use client";

import * as React from "react";
import { Building2, Calendar, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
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
import { CreateCollegeDialog } from "@/components/admin/create-college-dialog";
import { AssignScheduleDialog } from "@/components/admin/assign-schedule-dialog";
import {
  loadAdminColleges,
  loadAdminPrograms,
  loadAdminSchedules,
} from "@/features/admin/loaders";
import {
  approveCollegeRequest,
  fetchCollegeRequests,
  rejectCollegeRequest,
  type CollegeRequestItem,
} from "@/services/admin-service";
import { toApiError } from "@/lib/api";
import type {
  AdminCollegeItem,
  AdminProgramItem,
  AdminScheduleItem,
} from "@/types/admin";

export default function AdminCollegesPage() {
  const [colleges, setColleges] = React.useState<AdminCollegeItem[]>([]);
  const [programs, setPrograms] = React.useState<AdminProgramItem[]>([]);
  const [schedules, setSchedules] = React.useState<AdminScheduleItem[]>([]);
  const [requests, setRequests] = React.useState<CollegeRequestItem[]>([]);
  const [actingRequestId, setActingRequestId] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [collegeList, programList, scheduleList, reqRes] = await Promise.all([
        loadAdminColleges(),
        loadAdminPrograms(),
        loadAdminSchedules(),
        fetchCollegeRequests("all").catch(() => ({ items: [], total: 0 })),
      ]);
      setColleges(collegeList);
      setPrograms(programList);
      setSchedules(scheduleList);
      setRequests(reqRes.items);
    } catch {
      setError("Could not load colleges and schedules.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleApproveRequest = async (id: number) => {
    setActingRequestId(id);
    try {
      const res = await approveCollegeRequest(id);
      toast.success(`Added college (${res.code})!`);
      await fetchData();
    } catch (err) {
      toast.error(toApiError(err).message ?? "Failed to approve request.");
    } finally {
      setActingRequestId(null);
    }
  };

  const handleRejectRequest = async (id: number) => {
    setActingRequestId(id);
    try {
      await rejectCollegeRequest(id);
      toast.success("College request rejected.");
      await fetchData();
    } catch (err) {
      toast.error(toApiError(err).message ?? "Failed to reject request.");
    } finally {
      setActingRequestId(null);
    }
  };

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-xl font-bold">Partner Colleges</h2>
        <div className="flex flex-wrap gap-2">
          <AssignScheduleDialog
            colleges={colleges}
            programs={programs}
            onCreated={fetchData}
          />
          <CreateCollegeDialog onCreated={fetchData} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Colleges Directory</CardTitle>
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
          ) : colleges.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" />}
              title="No colleges yet"
              description="Add your first partner college using the button above."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead>Student Count</TableHead>
                  <TableHead className="text-right">Schedule</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {colleges.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {c.name}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {c.code}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{c.city}</TableCell>
                    <TableCell className="whitespace-nowrap">{c.state}</TableCell>
                    <TableCell>
                      <StatusPill
                        status={c.is_active ? "available" : "not_available"}
                        label={c.is_active ? "Active" : "Inactive"}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {c.student_count}
                    </TableCell>
                    <TableCell className="text-right">
                      <AssignScheduleDialog
                        colleges={colleges}
                        programs={programs}
                        defaultCollegeId={c.id}
                        triggerLabel="Add Dates"
                        onCreated={fetchData}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Internship Schedules (Start &amp; End Dates)</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : schedules.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="No schedules defined yet"
              description="Assign start and end dates to a college and internship program so students can register and receive offer letters."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>College</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Enrolled</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedules.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {s.college_name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {s.program_title}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {new Date(s.start_date).toLocaleDateString("en-IN")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {new Date(s.end_date).toLocaleDateString("en-IN")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {s.enrolled_count}
                      {s.max_students ? ` / ${s.max_students}` : ""}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        status={s.is_active ? "available" : "not_available"}
                        label={s.is_active ? "Active" : "Inactive"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>College Add Requests</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" />}
              title="No college requests"
              description="Student requests to add new colleges will appear here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>College Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {r.name}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {r.code || "Auto"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {r.city}, {r.state}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {r.requester_name || r.requester_email || "Anonymous"}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        status={
                          r.status === "approved"
                            ? "available"
                            : r.status === "rejected"
                              ? "not_available"
                              : "pending"
                        }
                        label={r.status}
                      />
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {r.status === "pending" ? (
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actingRequestId === r.id}
                            onClick={() => handleApproveRequest(r.id)}
                          >
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                            Approve &amp; Add
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={actingRequestId === r.id}
                            onClick={() => handleRejectRequest(r.id)}
                          >
                            <XCircle className="mr-1.5 h-3.5 w-3.5 text-destructive" />
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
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
