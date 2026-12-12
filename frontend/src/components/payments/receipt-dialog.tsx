"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatRupees } from "@/lib/utils";
import { StudentService } from "@/services/student-service";
import { triggerBlobDownload } from "@/features/student/loaders";
import { toApiError } from "@/lib/api";
import type { PaymentHistoryItem } from "@/types/student";

interface ReceiptDialogProps {
  payment: PaymentHistoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReceiptDialog({
  payment,
  open,
  onOpenChange,
}: ReceiptDialogProps) {
  const [downloading, setDownloading] = React.useState(false);

  if (!payment) return null;

  const numericAmount = Number(payment.amount);
  const formattedAmount = Number.isFinite(numericAmount)
    ? formatRupees(numericAmount)
    : `₹${payment.amount}`;

  const installmentLabel =
    payment.installment_type === "first"
      ? "First Installment"
      : payment.installment_type === "second"
        ? "Second Installment"
        : payment.installment_type;

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await StudentService.downloadReceipt(payment.id);
      triggerBlobDownload(blob, `NEXLOOP-Receipt-${payment.id}.pdf`);
      toast.success("Receipt PDF downloaded");
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not download receipt PDF");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Payment Receipt Summary</DialogTitle>
          <DialogDescription>
            NEXLOOP EduTech · Recorded transaction details
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border bg-muted/30 p-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Installment</span>
            <span className="font-medium">{installmentLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-semibold">{formattedAmount}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Status</span>
            <span className="font-medium capitalize">{payment.status}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Date</span>
            <span className="font-medium">
              {new Date(payment.created_at).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Razorpay Payment ID</span>
            <span className="font-mono text-xs break-all">
              {payment.razorpay_payment_id ?? "—"}
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
          >
            <Download className="mr-2 h-4 w-4" />
            {downloading ? "Downloading…" : "Download PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
