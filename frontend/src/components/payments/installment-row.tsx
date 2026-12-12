import * as React from "react";
import { StatusPill } from "@/components/dashboard/status-pill";
import { formatRupees } from "@/lib/utils";

interface InstallmentRowProps {
  title: string;
  subtitle?: string;
  amount: string | number;
  status: string;
  paidAt?: string | null;
  action?: React.ReactNode;
}

export function InstallmentRow({
  title,
  subtitle,
  amount,
  status,
  paidAt,
  action,
}: InstallmentRowProps) {
  const numericAmount = Number(amount);
  const formattedAmount = Number.isFinite(numericAmount)
    ? formatRupees(numericAmount)
    : `₹${amount}`;

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-sm">{title}</span>
          <StatusPill status={status} />
        </div>
        <p className="text-xs text-muted-foreground">
          Amount: <span className="font-semibold text-foreground">{formattedAmount}</span>
          {paidAt && ` · Paid on ${new Date(paidAt).toLocaleDateString("en-IN")}`}
          {subtitle && ` · ${subtitle}`}
        </p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
