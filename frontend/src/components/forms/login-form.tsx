"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";
import { FormFieldError } from "./form-field-error";
import { loginSchema, LoginFormData } from "@/lib/validation";
import {
  login,
  whoAmI,
  getStudentProfile,
} from "@/services/auth-service";
import { useAuthStore } from "@/store/auth-store";
import { toApiError } from "@/lib/api";

export function LoginForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const setTokens = useAuthStore((s) => s.setTokens);
  const setIdentity = useAuthStore((s) => s.setIdentity);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setRole = useAuthStore((s) => s.setRole);

  const onSubmit = async (values: LoginFormData) => {
    try {
      const tokens = await login({ email: values.email, password: values.password });
      setTokens(tokens.access, tokens.refresh);

      const me = await whoAmI();
      setIdentity(me.id, me.email);

      try {
        const profile = await getStudentProfile();
        setProfile(profile);
        setRole("student");
        if (!profile.email_verified) {
          toast.warning("Please verify your email to continue.");
          router.push("/verify-email");
          return;
        }
        toast.success("Welcome back!");
        router.push("/student/dashboard");
      } catch {
        // Profile endpoint 403 → treat as admin
        setProfile(null);
        setRole("admin");
        toast.success("Welcome back!");
        router.push("/admin/dashboard");
      }
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Login failed");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        <FormFieldError message={errors.email?.message} />
      </div>

      <div>
        <Label htmlFor="password">Password</Label>
        <PasswordInput id="password" autoComplete="current-password" {...register("password")} />
        <FormFieldError message={errors.password?.message} />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}