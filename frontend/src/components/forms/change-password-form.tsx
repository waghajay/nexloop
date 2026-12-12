"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";
import { FormFieldError } from "./form-field-error";
import {
  changePasswordSchema,
  type ChangePasswordFormData,
} from "@/lib/validation";
import { changePassword } from "@/services/auth-service";
import { toApiError } from "@/lib/api";

export function ChangePasswordForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ChangePasswordFormData) => {
    try {
      const res = await changePassword(
        values.currentPassword,
        values.newPassword
      );
      toast.success(res.message ?? "Password updated successfully");
      reset();
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not update password");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="currentPassword">Current password</Label>
        <PasswordInput
          id="currentPassword"
          autoComplete="current-password"
          {...register("currentPassword")}
        />
        <FormFieldError message={errors.currentPassword?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="changeNewPassword">New password</Label>
          <PasswordInput
            id="changeNewPassword"
            autoComplete="new-password"
            {...register("newPassword")}
          />
          <FormFieldError message={errors.newPassword?.message} />
        </div>

        <div>
          <Label htmlFor="changeConfirmPassword">Confirm new password</Label>
          <PasswordInput
            id="changeConfirmPassword"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          <FormFieldError message={errors.confirmPassword?.message} />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          <KeyRound className="mr-2 h-4 w-4" />
          {isSubmitting ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
