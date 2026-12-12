"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Megaphone } from "lucide-react";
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
import { campaignSchema, type CampaignFormData } from "@/lib/validation";
import { publishCampaign } from "@/services/admin-service";
import { toApiError } from "@/lib/api";

interface PublishCampaignDialogProps {
  onPublished?: () => void | Promise<void>;
}

export function PublishCampaignDialog({
  onPublished,
}: PublishCampaignDialogProps) {
  const [open, setOpen] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: { title: "", description: "" },
  });

  const onSubmit = async (values: CampaignFormData) => {
    try {
      const res = await publishCampaign({
        title: values.title,
        description: values.description,
      });
      toast.success(res.message ?? "Campaign published successfully");
      reset();
      setOpen(false);
      await onPublished?.();
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not publish campaign");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button">
          <Megaphone className="mr-2 h-4 w-4" />
          Publish Second Installment Campaign
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Publish Second Installment Campaign</DialogTitle>
          <DialogDescription>
            Immediately opens second installment payments for all students with
            an active internship whose first installment is completed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="campaignTitle">Campaign title</Label>
            <Input
              id="campaignTitle"
              placeholder="Winter 2026 Second Installment"
              {...register("title")}
            />
            <FormFieldError message={errors.title?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaignDescription">Description</Label>
            <Textarea
              id="campaignDescription"
              placeholder="Complete your second installment to unlock your completion certificate."
              rows={3}
              {...register("description")}
            />
            <FormFieldError message={errors.description?.message} />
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
              {isSubmitting ? "Publishing…" : "Publish Campaign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
