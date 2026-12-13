"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Briefcase,
  CreditCard,
  Download,
  ExternalLink,
  IndianRupee,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusPill } from "@/components/dashboard/status-pill";
import { EmptyState } from "@/components/dashboard/empty-state";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { InstallmentRow } from "@/components/payments/installment-row";
import { PayFirstButton } from "@/components/payments/pay-first-button";
import { PaySecondButton } from "@/components/payments/pay-second-button";
import {
  loadStudentDashboardPage,
  triggerBlobDownload,
} from "@/features/student/loaders";
import { StudentService } from "@/services/student-service";
import { useAuthStore } from "@/store/auth-store";
import { toApiError } from "@/lib/api";
import { formatRupees } from "@/lib/utils";
import type {
  StudentDashboardData,
  StudentNotification,
} from "@/types/student";

export default function StudentDashboardPage() {
  const profile = useAuthStore((s) => s.profile);
  const [dashboard, setDashboard] = React.useState<StudentDashboardData | null>(
    null
  );
  const [notifications, setNotifications] = React.useState<
    StudentNotification[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [downloadingDoc, setDownloadingDoc] = React.useState<
    "offer_letter" | "certificate" | null
  >(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const bundle = await loadStudentDashboardPage();
      setDashboard(bundle.dashboard);
      setNotifications(bundle.notifications);
    } catch (err) {
      const e = toApiError(err);
      setError(e.message ?? e.detail ?? "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const hasPendingInstallment =
    dashboard?.payments.first_installment.status === "pending" ||
    dashboard?.payments.second_installment.status === "pending";

  // Poll backend while an installment is pending so webhook confirmations reflect without manual refresh
  React.useEffect(() => {
    if (!hasPendingInstallment) return;
    const interval = setInterval(() => {
      loadStudentDashboardPage()
        .then((bundle) => {
          setDashboard(bundle.dashboard);
          setNotifications(bundle.notifications);
        })
        .catch(() => {
          /* ignore background poll errors */
        });
    }, 4000);
    return () => clearInterval(interval);
  }, [hasPendingInstallment]);

  const handleDownload = async (type: "offer_letter" | "certificate") => {
    setDownloadingDoc(type);
    try {
      const blob =
        type === "offer_letter"
          ? await StudentService.downloadOfferLetter()
          : await StudentService.downloadCertificate();
      triggerBlobDownload(
        blob,
        type === "offer_letter"
          ? "NEXLOOP-Offer-Letter.pdf"
          : "NEXLOOP-Certificate.pdf"
      );
      toast.success(
        type === "offer_letter"
          ? "Offer letter downloaded"
          : "Certificate downloaded"
      );
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not download document");
    } finally {
      setDownloadingDoc(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-3">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">
              Could not load dashboard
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

  const firstName =
    profile?.first_name ??
    dashboard?.profile?.name?.split(" ")[0] ??
    "Student";

  const firstInst = dashboard?.payments.first_installment;
  const secondInst = dashboard?.payments.second_installment;
  const firstStatus = firstInst?.status ?? "not_started";
  const secondStatus = secondInst?.status ?? "not_started";
  const firstPaid = firstStatus === "completed";
  const secondPaid = secondStatus === "completed";

  const firstShortLabel =
    firstStatus === "completed"
      ? "1st Paid"
      : firstStatus === "failed"
        ? "1st Failed"
        : firstStatus === "pending"
          ? "1st Pending"
          : "1st Unpaid";

  const secondShortLabel =
    secondStatus === "completed"
      ? "2nd Paid"
      : secondStatus === "failed"
        ? "2nd Failed"
        : secondStatus === "pending"
          ? "2nd Pending"
          : "2nd Open/Wait";

  const totalPaid =
    (firstPaid ? Number(firstInst?.amount ?? 0) : 0) +
    (secondPaid ? Number(secondInst?.amount ?? 0) : 0);

  const offerAvailable = Boolean(dashboard?.documents.offer_letter.available);
  const certAvailable = Boolean(dashboard?.documents.certificate.available);
  const certsCount = (offerAvailable ? 1 : 0) + (certAvailable ? 1 : 0);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
          Welcome, {firstName} 👋
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your internship application, installment payments, and official documents.
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Internship Application"
          value={
            dashboard?.application ? (
              <StatusPill status={dashboard.application.status} />
            ) : (
              <span className="text-base text-muted-foreground">No Application</span>
            )
          }
          hint={dashboard?.application?.program ?? "Apply to a program"}
          icon={<Briefcase className="h-5 w-5" />}
        />

        <StatCard
          label="Payment Status"
          value={`${firstShortLabel} · ${secondShortLabel}`}
          hint={
            firstPaid && secondPaid
              ? "All installments complete"
              : firstStatus === "failed"
                ? "First installment failed — please retry"
                : firstPaid
                  ? "First installment verified"
                  : firstStatus === "pending"
                    ? "First installment processing"
                    : "First installment not yet paid"
          }
          icon={<CreditCard className="h-5 w-5" />}
        />

        <StatCard
          label="Certificates"
          value={`${certsCount} / 2 Ready`}
          hint={
            certAvailable
              ? "Offer letter & certificate ready"
              : offerAvailable
                ? "Offer letter ready"
                : "Unlocked after payment"
          }
          icon={<Award className="h-5 w-5" />}
        />

        <StatCard
          label="Total Amount Paid"
          value={formatRupees(totalPaid)}
          hint="Verified installment payments"
          icon={<IndianRupee className="h-5 w-5" />}
        />
      </div>

      {/* Application & Payment Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Internship Application Panel */}
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base">Internship Application</CardTitle>
            {dashboard?.application && (
              <StatusPill status={dashboard.application.status} />
            )}
          </CardHeader>
          <CardContent>
            {dashboard?.application ? (
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Program</dt>
                  <dd className="font-medium text-right">
                    {dashboard.application.program}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">College</dt>
                  <dd className="font-medium text-right">
                    {profile?.college_name || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Start Date</dt>
                  <dd className="font-medium text-right">
                    {dashboard.application.start_date
                      ? new Date(
                          dashboard.application.start_date
                        ).toLocaleDateString("en-IN")
                      : "TBA"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">End Date</dt>
                  <dd className="font-medium text-right">
                    {dashboard.application.end_date
                      ? new Date(
                          dashboard.application.end_date
                        ).toLocaleDateString("en-IN")
                      : "TBA"}
                  </dd>
                </div>
              </dl>
            ) : (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" />}
                title="No active application"
                description="Explore published internship programs to start your application."
                action={
                  <Button asChild size="sm">
                    <Link href="/internships">Browse Internships</Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        {/* Payment Status Panel */}
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base">Payment Status</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/student/payments">
                Details <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard ? (
              <>
                <InstallmentRow
                  title="First Installment"
                  amount={dashboard.payments.first_installment.amount}
                  status={dashboard.payments.first_installment.status}
                  paidAt={dashboard.payments.first_installment.paid_at}
                  action={
                    !firstPaid && profile?.email_verified ? (
                      <PayFirstButton size="sm" onSuccess={fetchData} />
                    ) : undefined
                  }
                />
                <InstallmentRow
                  title="Second Installment"
                  amount={dashboard.payments.second_installment.amount}
                  status={dashboard.payments.second_installment.status}
                  subtitle={
                    !secondPaid &&
                    dashboard.payments.second_installment.eligible !== true
                      ? "Second installment is not yet open."
                      : undefined
                  }
                  action={
                    !secondPaid &&
                    dashboard.payments.second_installment.eligible === true ? (
                      <PaySecondButton size="sm" onSuccess={fetchData} />
                    ) : undefined
                  }
                />
              </>
            ) : (
              <EmptyState
                icon={<CreditCard className="h-5 w-5" />}
                title="No payment schedule yet"
                description="Your installment schedule will appear once an internship application is created."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & Quick Links */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <SectionHeading
            title="Recent Activity"
            description="Latest updates from your notifications"
          />
          {notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No recent activity"
              description="Notifications about payments, verification, and documents will appear here."
            />
          ) : (
            <Card className="shadow-card">
              <CardContent className="divide-y p-0">
                {notifications.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{item.title}</p>
                        {!item.is_read && (
                          <span className="h-2 w-2 rounded-full bg-primary" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.message}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(item.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <SectionHeading title="Quick Links" />
          <Card className="shadow-card">
            <CardContent className="p-4 space-y-2.5">
              <Button asChild variant="outline" className="w-full justify-between">
                <Link href="/student/payments">
                  <span>View Payments</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              {offerAvailable && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-between"
                  disabled={downloadingDoc === "offer_letter"}
                  onClick={() => void handleDownload("offer_letter")}
                >
                  <span>
                    {downloadingDoc === "offer_letter"
                      ? "Downloading Offer Letter…"
                      : "Download Offer Letter"}
                  </span>
                  <Download className="h-4 w-4" />
                </Button>
              )}

              {certAvailable && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-between"
                  disabled={downloadingDoc === "certificate"}
                  onClick={() => void handleDownload("certificate")}
                >
                  <span>
                    {downloadingDoc === "certificate"
                      ? "Downloading Certificate…"
                      : "Download Certificate"}
                  </span>
                  <Download className="h-4 w-4" />
                </Button>
              )}

              <Button asChild variant="ghost" className="w-full justify-between">
                <Link href="/student/certificates">
                  <span>All Documents</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              {dashboard?.application?.whatsapp_group_url ? (
                <Button
                  asChild
                  className="w-full justify-between bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <a
                    href={dashboard.application.whatsapp_group_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle className="h-4 w-4" />
                      Join Cohort WhatsApp Group
                    </span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground px-1 pt-1">
                  Cohort WhatsApp group link unlocks after your 1st installment
                  payment.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
