"use client";

import * as React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileForm } from "@/components/profile/profile-form";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import { loadStudentProfilePage } from "@/features/student/loaders";
import { useAuthStore } from "@/store/auth-store";
import { toApiError } from "@/lib/api";
import type { StudentProfile } from "@/types/auth";

export default function StudentProfilePage() {
  const storeProfile = useAuthStore((s) => s.profile);
  const [profile, setProfile] = React.useState<StudentProfile | null>(
    storeProfile
  );
  const [loading, setLoading] = React.useState(!storeProfile);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fresh = await loadStudentProfilePage();
      setProfile(fresh);
    } catch (err) {
      const e = toApiError(err);
      setError(e.message ?? e.detail ?? "Could not load student profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  if (loading && !profile) {
    return (
      <Card className="max-w-2xl">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-6 w-48" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error && !profile) {
    return (
      <Card className="max-w-2xl border-destructive/30">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-3">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">
              Could not load profile
            </h2>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
          <Button type="button" onClick={() => void fetchData()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!profile) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-display text-xl">Student Profile</CardTitle>
          <p className="text-sm text-muted-foreground">
            Review your academic details and update your contact or semester information.
          </p>
        </CardHeader>
        <CardContent>
          <ProfileForm profile={profile} onUpdated={setProfile} />
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-display text-xl">Update Password</CardTitle>
          <p className="text-sm text-muted-foreground">
            Change your account password. Use at least 8 characters with uppercase, lowercase, number, and special character.
          </p>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
