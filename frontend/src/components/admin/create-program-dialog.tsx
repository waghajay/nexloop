"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormFieldError } from "@/components/forms/form-field-error";
import { DOMAINS } from "@/lib/constants";
import {
  internshipProgramSchema,
  type InternshipProgramFormData,
} from "@/lib/validation";
import { createProgram } from "@/services/admin-service";
import { toApiError } from "@/lib/api";

function toSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface CreateProgramDialogProps {
  onCreated?: () => void | Promise<void>;
}

export function CreateProgramDialog({ onCreated }: CreateProgramDialogProps) {
  const [open, setOpen] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InternshipProgramFormData>({
    resolver: zodResolver(internshipProgramSchema),
    defaultValues: {
      title: "",
      description: "",
      domain: DOMAINS[0],
      firstInstallment: "999",
      secondInstallment: "1000",
      durationWeeks: "8",
      isPublished: true,
    },
  });

  const firstVal = Number(watch("firstInstallment") || 0);
  const secondVal = Number(watch("secondInstallment") || 0);
  const totalFee =
    (Number.isFinite(firstVal) ? firstVal : 0) +
    (Number.isFinite(secondVal) ? secondVal : 0);

  const onSubmit = async (values: InternshipProgramFormData) => {
    const firstNum = Number(values.firstInstallment);
    const secondNum = Number(values.secondInstallment);
    const durationNum = Number(values.durationWeeks);
    if (!Number.isFinite(firstNum) || !Number.isFinite(secondNum)) {
      toast.error("Installment amounts must be valid numbers");
      return;
    }

    try {
      await createProgram({
        title: values.title,
        slug: toSlug(values.title),
        description: values.description,
        domain: values.domain,
        first_installment: firstNum,
        second_installment: secondNum,
        total_fee: firstNum + secondNum,
        duration_weeks: durationNum,
        is_published: values.isPublished,
      });
      toast.success("Program created successfully");
      reset();
      setOpen(false);
      await onCreated?.();
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not create program");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button">
          <Plus className="mr-2 h-4 w-4" />
          Create Program
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Internship Program</DialogTitle>
          <DialogDescription>
            Define a new internship program and its installment fee structure.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="programTitle">Program title</Label>
            <Input
              id="programTitle"
              placeholder="Full Stack Web Development"
              {...register("title")}
            />
            <FormFieldError message={errors.title?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="programDomain">Domain</Label>
              <select
                id="programDomain"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                {...register("domain")}
              >
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <FormFieldError message={errors.domain?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="durationWeeks">Duration (weeks)</Label>
              <Input
                id="durationWeeks"
                type="number"
                min={4}
                max={52}
                {...register("durationWeeks")}
              />
              <FormFieldError message={errors.durationWeeks?.message} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="programDescription">Description</Label>
            <Textarea
              id="programDescription"
              placeholder="Hands-on industry project covering backend APIs, frontend UI, and deployment."
              rows={3}
              {...register("description")}
            />
            <FormFieldError message={errors.description?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="firstInstallment">1st Installment (₹)</Label>
              <Input
                id="firstInstallment"
                type="number"
                min={0}
                {...register("firstInstallment")}
              />
              <FormFieldError message={errors.firstInstallment?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="secondInstallment">2nd Installment (₹)</Label>
              <Input
                id="secondInstallment"
                type="number"
                min={0}
                {...register("secondInstallment")}
              />
              <FormFieldError message={errors.secondInstallment?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="totalFee">Total Fee (₹)</Label>
              <Input
                id="totalFee"
                value={String(totalFee)}
                disabled
                readOnly
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="isPublished"
              type="checkbox"
              className="h-4 w-4 rounded border-input"
              {...register("isPublished")}
            />
            <Label htmlFor="isPublished">Publish immediately</Label>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create Program"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
