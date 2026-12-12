"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRazorpay } from "@/hooks/use-razorpay";
import { StudentService } from "@/services/student-service";
import { toApiError } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

interface PaySecondButtonProps {
  disabled?: boolean;
  onSuccess?: () => void | Promise<void>;
  size?: "default" | "sm";
}

export function PaySecondButton({
  disabled = false,
  onSuccess,
  size = "default",
}: PaySecondButtonProps) {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const { loadingScript, openCheckout } = useRazorpay();
  const [submitting, setSubmitting] = React.useState(false);

  const handlePay = async () => {
    setSubmitting(true);
    try {
      const order = await StudentService.initiateSecondInstallment();
      const opened = await openCheckout({
        key: order.razorpay_key,
        order_id: order.order_id,
        name: "NEXLOOP EduTech",
        description: "Internship Second Installment",
        prefill: profile
          ? {
              name: `${profile.first_name} ${profile.last_name}`.trim(),
              email: profile.email,
              contact: profile.mobile_number,
            }
          : undefined,
        handler: async (response) => {
          try {
            await StudentService.verifySecondInstallment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success("Payment verified");
            router.refresh();
            await onSuccess?.();
          } catch (err) {
            const e = toApiError(err);
            toast.error(e.message ?? e.detail ?? "Payment verification failed");
          }
        },
        modal: {
          ondismiss: () => {
            // Do nothing on modal dismiss per security rules
          },
        },
      });

      if (!opened) {
        toast.error("Could not load Razorpay checkout. Please try again.");
      }
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not initiate second installment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Button
      type="button"
      size={size}
      disabled={disabled || submitting || loadingScript}
      onClick={() => void handlePay()}
    >
      <CreditCard className="mr-2 h-4 w-4" />
      {submitting || loadingScript ? "Processing…" : "Pay Second Installment"}
    </Button>
  );
}
