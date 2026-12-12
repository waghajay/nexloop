"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormFieldError } from "@/components/forms/form-field-error";
import {
  profileUpdateSchema,
  type ProfileUpdateFormData,
} from "@/lib/validation";
import { StudentService } from "@/services/student-service";
import { useAuthStore } from "@/store/auth-store";
import { toApiError } from "@/lib/api";
import type { StudentProfile } from "@/types/auth";

interface ProfileFormProps {
  profile: StudentProfile;
  onUpdated?: (freshProfile: StudentProfile) => void;
}

export function ProfileForm({ profile, onUpdated }: ProfileFormProps) {
  const setProfile = useAuthStore((s) => s.setProfile);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateFormData>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      mobileNumber: profile.mobile_number ?? "",
      currentYear: String(profile.current_year ?? ""),
      currentSemester: String(profile.current_semester ?? ""),
    },
  });

  React.useEffect(() => {
    reset({
      mobileNumber: profile.mobile_number ?? "",
      currentYear: String(profile.current_year ?? ""),
      currentSemester: String(profile.current_semester ?? ""),
    });
  }, [profile, reset]);

  const onSubmit = async (values: ProfileUpdateFormData) => {
    try {
      const payload: {
        mobile_number?: string;
        current_year?: number;
        current_semester?: number;
      } = {};

      if (values.mobileNumber && values.mobileNumber.trim() !== "") {
        payload.mobile_number = values.mobileNumber.trim();
      }
      if (values.currentYear && values.currentYear.trim() !== "") {
        const yearNum = Number(values.currentYear);
        if (!Number.isInteger(yearNum) || yearNum < 1 || yearNum > 5) {
          toast.error("Year must be between 1 and 5");
          return;
        }
        payload.current_year = yearNum;
      }
      if (values.currentSemester && values.currentSemester.trim() !== "") {
        const semNum = Number(values.currentSemester);
        if (!Number.isInteger(semNum) || semNum < 1 || semNum > 10) {
          toast.error("Semester must be between 1 and 10");
          return;
        }
        payload.current_semester = semNum;
      }

      await StudentService.updateProfile(payload);
      const freshProfile = await StudentService.getProfile();
      setProfile(freshProfile);
      onUpdated?.(freshProfile);
      toast.success("Profile updated");
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not update profile");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" value={profile.first_name} disabled readOnly />
        </div>
        <div>
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" value={profile.last_name} disabled readOnly />
        </div>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" value={profile.email} disabled readOnly />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="collegeName">College</Label>
          <Input
            id="collegeName"
            value={profile.college_name}
            disabled
            readOnly
          />
        </div>
        <div>
          <Label htmlFor="graduationYear">Graduation year</Label>
          <Input
            id="graduationYear"
            value={String(profile.graduation_year)}
            disabled
            readOnly
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="degree">Degree</Label>
          <Input id="degree" value={profile.degree} disabled readOnly />
        </div>
        <div>
          <Label htmlFor="branch">Branch</Label>
          <Input id="branch" value={profile.branch} disabled readOnly />
        </div>
      </div>

      <div className="border-t pt-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold">
            Editable Details
          </h3>
          <p className="text-xs text-muted-foreground">
            You can update your mobile number, current year, and current semester.
          </p>
        </div>

        <div>
          <Label htmlFor="mobileNumber">Mobile number (+91XXXXXXXXXX)</Label>
          <Input
            id="mobileNumber"
            placeholder="+919876543210"
            {...register("mobileNumber")}
          />
          <FormFieldError message={errors.mobileNumber?.message} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="currentYear">Current year (1–5)</Label>
            <Input
              id="currentYear"
              type="number"
              min={1}
              max={5}
              {...register("currentYear")}
            />
            <FormFieldError message={errors.currentYear?.message} />
          </div>
          <div>
            <Label htmlFor="currentSemester">Current semester (1–10)</Label>
            <Input
              id="currentSemester"
              type="number"
              min={1}
              max={10}
              {...register("currentSemester")}
            />
            <FormFieldError message={errors.currentSemester?.message} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          <Save className="mr-2 h-4 w-4" />
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
