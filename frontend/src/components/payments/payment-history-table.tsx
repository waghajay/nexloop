"use client";

import * as React from "react";
import { Receipt } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/dashboard/status-pill";
import { formatRupees } from "@/lib/utils";
import type { PaymentHistoryItem } from "@/types/student";
import { ReceiptDialog } from "./receipt-dialog";

function maskPaymentId(id: string | null): string {
  if (!id) return "—";
  if (id.length <= 8) return id;
  return `${id.slice(0, 6)}••••${id.slice(-4)}`;
}

interface PaymentHistoryTableProps {
  items: PaymentHistoryItem[];
}

export function PaymentHistoryTable({ items }: PaymentHistoryTableProps) {
  const [selected, setSelected] = React.useState<PaymentHistoryItem | null>(null);

  return (
    <>
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Installment</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Razorpay Payment ID</TableHead>
              <TableHead className="text-right">Receipt</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const numericAmount = Number(item.amount);
              const formattedAmount = Number.isFinite(numericAmount)
                ? formatRupees(numericAmount)
                : `₹${item.amount}`;
              const canViewReceipt =
                item.status === "completed" && Boolean(item.razorpay_payment_id);

              return (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap text-xs sm:text-sm">
                    {new Date(item.created_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="capitalize whitespace-nowrap text-xs sm:text-sm">
                    {item.installment_type === "first"
                      ? "First Installment"
                      : item.installment_type === "second"
                        ? "Second Installment"
                        : item.installment_type}
                  </TableCell>
                  <TableCell className="font-medium whitespace-nowrap">
                    {formattedAmount}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={item.status} />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                    {maskPaymentId(item.razorpay_payment_id)}
                  </TableCell>
                  <TableCell className="text-right">
                    {canViewReceipt ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelected(item)}
                      >
                        <Receipt className="mr-1.5 h-3.5 w-3.5" />
                        Receipt
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ReceiptDialog
        payment={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </>
  );
}
