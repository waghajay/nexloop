"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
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
import { FormFieldError } from "@/components/forms/form-field-error";
import { collegeSchema, type CollegeFormData } from "@/lib/validation";
import { createCollege } from "@/services/admin-service";
import { toApiError } from "@/lib/api";

interface CreateCollegeDialogProps {
  onCreated?: () => void | Promise<void>;
}

export function CreateCollegeDialog({ onCreated }: CreateCollegeDialogProps) {
  const [open, setOpen] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CollegeFormData>({
    resolver: zodResolver(collegeSchema),
    defaultValues: { name: "", code: "", city: "", state: "" },
  });

  const onSubmit = async (values: CollegeFormData) => {
    try {
      await createCollege({
        name: values.name,
        code: values.code,
        city: values.city,
        state: values.state,
        is_active: true,
      });
      toast.success("College added successfully");
      reset();
      setOpen(false);
      await onCreated?.();
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not create college");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button">
          <Plus className="mr-2 h-4 w-4" />
          Add College
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add College</DialogTitle>
          <DialogDescription>
            Register a partner college for student internship enrollment.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="collegeName">College name</Label>
            <Input
              id="collegeName"
              placeholder="Maharashtra Institute of Technology"
              {...register("name")}
            />
            <FormFieldError message={errors.name?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="collegeCode">College code</Label>
            <Input id="collegeCode" placeholder="MIT21" {...register("code")} />
            <FormFieldError message={errors.code?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="collegeCity">City</Label>
              <Input
                id="collegeCity"
                placeholder="Pune"
                {...register("city")}
              />
              <FormFieldError message={errors.city?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="collegeState">State</Label>
              <Input
                id="collegeState"
                placeholder="Maharashtra"
                {...register("state")}
              />
              <FormFieldError message={errors.state?.message} />
            </div>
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
              {isSubmitting ? "Adding…" : "Add College"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
