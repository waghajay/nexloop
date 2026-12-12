"use client";

/**
 * This page renders application data from `/dashboard/student/`. If the backend
 * later ships a dedicated `GET /students/applications/` endpoint (for
 * multi-application students), this page should switch to that endpoint and
 * support a list. Until then, one application per student is assumed per the
 * business rules.
 */

import Link from "next/link";
import { AlertCircle, ClipboardList, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ApplicationCard } from "@/features/applications/application-card";
import { useApplication } from "@/features/applications/use-application";
import { useAuthStore } from "@/store/auth-store";

export default function StudentApplicationsPage() {
  const profile = useAuthStore((s) => s.profile);
  const { data, loading, error, reload } = useApplication();
  const application = data?.application ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Internship Applications
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="text-sm text-muted-foreground">
              View and manage your internship applications.
            </p>
            {!loading && !error && application && (
              <Badge variant="secondary">1 active application</Badge>
            )}
          </div>
        </div>

        {!loading && !error && !application && (
          <Button asChild variant="outline">
            <Link href="/internships">Browse Internships</Link>
          </Button>
        )}
      </div>

      {loading ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b">
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-6 w-56" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-4 w-52" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
            <div className="flex justify-end border-t pt-4">
              <Skeleton className="h-9 w-40" />
            </div>
          </CardContent>
        </Card>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-3">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold">
                Could not load application
              </h3>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <Button type="button" onClick={() => void reload()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : !application ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="No internship applications yet"
          description="You haven't applied for an internship. Browse available programs to get started."
          action={
            <Button asChild>
              <Link href="/internships">Browse Internships</Link>
            </Button>
          }
        />
      ) : (
        <ApplicationCard
          application={application}
          collegeName={profile?.college_name}
        />
      )}
    </div>
  );
}
