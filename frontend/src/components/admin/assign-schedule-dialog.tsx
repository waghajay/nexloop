"use client";

import * as React from "react";
import { toast } from "sonner";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createCollegeSchedule } from "@/services/admin-service";
import { toApiError } from "@/lib/api";
import type { AdminCollegeItem, AdminProgramItem } from "@/types/admin";

interface AssignScheduleDialogProps {
  colleges: AdminCollegeItem[];
  programs: AdminProgramItem[];
  defaultCollegeId?: number;
  onCreated?: () => void | Promise<void>;
  triggerLabel?: string;
}

export function AssignScheduleDialog({
  colleges,
  programs,
  defaultCollegeId,
  onCreated,
  triggerLabel = "Assign Schedule",
}: AssignScheduleDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [collegeId, setCollegeId] = React.useState<string>(
    defaultCollegeId ? String(defaultCollegeId) : ""
  );
  const [programId, setProgramId] = React.useState<string>("");
  const [startDate, setStartDate] = React.useState<string>("");
  const [endDate, setEndDate] = React.useState<string>("");
  const [maxStudents, setMaxStudents] = React.useState<string>("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (defaultCollegeId) {
      setCollegeId(String(defaultCollegeId));
    } else if (!collegeId && colleges.length > 0) {
      setCollegeId(String(colleges[0].id));
    }
  }, [defaultCollegeId, colleges, collegeId]);

  React.useEffect(() => {
    if (!programId && programs.length > 0) {
      setProgramId(String(programs[0].id));
    }
  }, [programs, programId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collegeId || !programId || !startDate || !endDate) {
      toast.error("Please select college, program, start date, and end date.");
      return;
    }
    if (endDate < startDate) {
      toast.error("End date must be after start date.");
      return;
    }

    setSubmitting(true);
    try {
      await createCollegeSchedule(Number(collegeId), {
        internship_program_id: Number(programId),
        start_date: startDate,
        end_date: endDate,
        max_students: maxStudents.trim() ? Number(maxStudents) : null,
      });
      toast.success("Internship schedule assigned");
      setStartDate("");
      setEndDate("");
      setMaxStudents("");
      setOpen(false);
      await onCreated?.();
    } catch (err) {
      const apiErr = toApiError(err);
      toast.error(apiErr.message ?? apiErr.detail ?? "Could not assign schedule");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size={defaultCollegeId ? "sm" : "default"}>
          <CalendarPlus className="mr-2 h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Internship Schedule</DialogTitle>
          <DialogDescription>
            Set the start and end dates for a college &amp; internship program
            (used on student registration and offer letters).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="scheduleCollege">College</Label>
            <select
              id="scheduleCollege"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              disabled={Boolean(defaultCollegeId)}
              required
            >
              <option value="">Select college</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="scheduleProgram">Internship program</Label>
            <select
              id="scheduleProgram"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              required
            >
              <option value="">Select program</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="scheduleStart">Start date</Label>
              <Input
                id="scheduleStart"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="scheduleEnd">End date</Label>
              <Input
                id="scheduleEnd"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="scheduleMax">Max students (optional)</Label>
            <Input
              id="scheduleMax"
              type="number"
              min={1}
              placeholder="Unlimited"
              value={maxStudents}
              onChange={(e) => setMaxStudents(e.target.value)}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save Schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
