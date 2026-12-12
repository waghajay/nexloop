"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/forms/password-input";
import { FormFieldError } from "@/components/forms/form-field-error";
import {
  resetPasswordSchema,
  type ResetPasswordFormData,
} from "@/lib/validation";
import { resetPassword } from "@/services/auth-service";
import { toApiError } from "@/lib/api";

export default function ResetPasswordClient() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [done, setDone] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token,
      newPassword: "",
      confirmPassword: "",
    },
  });

  React.useEffect(() => {
    if (token) setValue("token", token);
  }, [token, setValue]);

  const onSubmit = async (values: ResetPasswordFormData) => {
    try {
      const res = await resetPassword(values.token, values.newPassword);
      toast.success(res.message);
      setDone(true);
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not reset password");
    }
  };

  if (!token) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex gap-3">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-destructive">
              Missing reset token
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Please open the password reset link directly from your email or
              request a new one.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/forgot-password">Request new reset link</Link>
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center space-y-4">
        <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
        <h1 className="font-display text-2xl font-extrabold">
          Password updated
        </h1>
        <p className="text-sm text-muted-foreground">
          Your password has been reset. You can now sign in with your new
          password.
        </p>
        <Button asChild className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Set new password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose a strong password for your NEXLOOP account.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <input type="hidden" {...register("token")} />

        <div>
          <Label htmlFor="newPassword">New password</Label>
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            {...register("newPassword")}
          />
          <FormFieldError message={errors.newPassword?.message} />
        </div>

        <div>
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          <FormFieldError message={errors.confirmPassword?.message} />
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          <KeyRound className="mr-2 h-4 w-4" />
          {isSubmitting ? "Resetting…" : "Reset password"}
        </Button>
      </form>
    </div>
  );
}
