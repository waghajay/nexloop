"use client";

import * as React from "react";
import { AlertCircle, CreditCard, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/dashboard/empty-state";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { InstallmentRow } from "@/components/payments/installment-row";
import { PayFirstButton } from "@/components/payments/pay-first-button";
import { PaySecondButton } from "@/components/payments/pay-second-button";
import { PaymentHistoryTable } from "@/components/payments/payment-history-table";
import { loadStudentPaymentsPage } from "@/features/student/loaders";
import { useAuthStore } from "@/store/auth-store";
import { toApiError } from "@/lib/api";
import type { PaymentHistoryItem, StudentDashboardData } from "@/types/student";

export default function StudentPaymentsPage() {
  const profile = useAuthStore((s) => s.profile);
  const [dashboard, setDashboard] = React.useState<StudentDashboardData | null>(
    null
  );
  const [history, setHistory] = React.useState<PaymentHistoryItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const bundle = await loadStudentPaymentsPage();
      setDashboard(bundle.dashboard);
      setHistory(bundle.history);
    } catch (err) {
      const e = toApiError(err);
      setError(e.message ?? e.detail ?? "Could not load payment records.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const firstStatusForPoll =
    dashboard?.payments.first_installment.status ??
    history.find((h) => h.installment_type === "first")?.status;
  const secondStatusForPoll =
    dashboard?.payments.second_installment.status ??
    history.find((h) => h.installment_type === "second")?.status;
  const hasPendingPayment =
    firstStatusForPoll === "pending" || secondStatusForPoll === "pending";

  // Poll backend while a payment is pending so webhook-confirmed payments update automatically after refresh
  React.useEffect(() => {
    if (!hasPendingPayment) return;
    const interval = setInterval(() => {
      loadStudentPaymentsPage()
        .then((bundle) => {
          setDashboard(bundle.dashboard);
          setHistory(bundle.history);
        })
        .catch(() => {
          /* ignore background poll errors */
        });
    }, 4000);
    return () => clearInterval(interval);
  }, [hasPendingPayment]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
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
              Could not load payments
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

  const firstStatus =
    dashboard?.payments.first_installment.status ??
    history.find((h) => h.installment_type === "first")?.status ??
    "not_started";
  const secondStatus =
    dashboard?.payments.second_installment.status ??
    history.find((h) => h.installment_type === "second")?.status ??
    "not_started";

  const firstAmount = dashboard?.payments.first_installment.amount ?? "999";
  const secondAmount = dashboard?.payments.second_installment.amount ?? "1000";

  const isFirstPaid = firstStatus === "completed";
  const isSecondPaid = secondStatus === "completed";
  const isSecondEligible =
    dashboard?.payments.second_installment.eligible === true;

  const canPayFirst = Boolean(profile?.email_verified) && !isFirstPaid;

  return (
    <div className="space-y-8">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-display text-xl">
            Total internship fee — ₹1,999
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            First installment ₹999 · Second installment ₹1,000
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <InstallmentRow
            title="First Installment"
            amount={firstAmount}
            status={firstStatus}
            paidAt={dashboard?.payments.first_installment.paid_at}
            action={
              !isFirstPaid ? (
                <PayFirstButton disabled={!canPayFirst} onSuccess={fetchData} />
              ) : undefined
            }
          />

          <InstallmentRow
            title="Second Installment"
            amount={secondAmount}
            status={secondStatus}
            subtitle={
              !isSecondPaid && !isSecondEligible
                ? "Second installment is not yet open."
                : undefined
            }
            action={
              !isSecondPaid && isSecondEligible ? (
                <PaySecondButton onSuccess={fetchData} />
              ) : undefined
            }
          />
        </CardContent>
      </Card>

      <div className="space-y-4">
        <SectionHeading
          title="Payment History"
          description="All Razorpay transactions linked to your internship application"
        />

        {history.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-5 w-5" />}
            title="No payments yet"
            description="Complete your first installment payment to unlock your offer letter and enrollment."
            action={
              !isFirstPaid ? (
                <PayFirstButton disabled={!canPayFirst} onSuccess={fetchData} />
              ) : undefined
            }
          />
        ) : (
          <PaymentHistoryTable items={history} />
        )}
      </div>
    </div>
  );
}
