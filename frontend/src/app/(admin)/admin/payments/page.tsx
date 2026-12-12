"use client";

import * as React from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusPill } from "@/components/dashboard/status-pill";
import { EmptyState } from "@/components/dashboard/empty-state";
import { loadAdminPayments } from "@/features/admin/loaders";
import { formatRupees } from "@/lib/utils";
import type { AdminPaymentItem } from "@/types/admin";

const STATUS_FILTERS = ["all", "pending", "completed", "failed"] as const;
const INSTALLMENT_FILTERS = ["all", "first", "second"] as const;

export default function AdminPaymentsPage() {
  const [status, setStatus] =
    React.useState<(typeof STATUS_FILTERS)[number]>("all");
  const [installment, setInstallment] =
    React.useState<(typeof INSTALLMENT_FILTERS)[number]>("all");
  const [items, setItems] = React.useState<AdminPaymentItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchList = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadAdminPayments({
        status,
        installment_type: installment,
      });
      setItems(data);
    } catch {
      setError("Could not load payments ledger.");
    } finally {
      setLoading(false);
    }
  }, [status, installment]);

  React.useEffect(() => {
    void fetchList();
  }, [fetchList]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground mr-1">
            Status:
          </span>
          {STATUS_FILTERS.map((s) => (
            <Button
              key={s}
              type="button"
              size="sm"
              variant={status === s ? "default" : "outline"}
              onClick={() => setStatus(s)}
              className="capitalize"
            >
              {s}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground mr-1">
            Installment:
          </span>
          {INSTALLMENT_FILTERS.map((inst) => (
            <Button
              key={inst}
              type="button"
              size="sm"
              variant={installment === inst ? "default" : "outline"}
              onClick={() => setInstallment(inst)}
              className="capitalize"
            >
              {inst}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payments Ledger</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive py-4">{error}</p>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-5 w-5" />}
              title="No payments found"
              description="No payment records match the selected filters."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Installment</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Razorpay Payment ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs whitespace-nowrap">
                      {new Date(p.created_at).toLocaleDateString("en-IN")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium">{p.student_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.student_email}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize whitespace-nowrap">
                      {p.installment_type}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">
                      {formatRupees(Number(p.amount))}
                    </TableCell>
                    <TableCell>
                      <StatusPill status={p.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {p.razorpay_payment_id ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
