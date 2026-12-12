import { BRAND } from "@/lib/constants";

export const metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Refund and cancellation policy for NEXLOOP EduTech internship installment payments.",
};

export default function RefundPolicyPage() {
  return (
    <section className="container max-w-4xl py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Legal
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          Refund &amp; Cancellation Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Effective Date: December 2026 · {BRAND.name} EduTech
        </p>
      </div>

      <div className="space-y-6 text-sm sm:text-base leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            1. Installment Payments
          </h2>
          <p>
            Internship enrollment fees on {BRAND.name} EduTech are collected in
            two installments (₹999 first installment and ₹1,000 second
            installment). Upon successful verification of each installment,
            official credentials (Offer Letter and Completion Certificate,
            respectively) and Payment Receipts are generated automatically.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            2. Non-Refundable Enrollment &amp; Issued Credentials
          </h2>
          <p>
            Once an installment payment is verified and the corresponding
            official Offer Letter or Completion Certificate has been issued, the
            payment is non-refundable except in cases of verified duplicate
            charges or technical payment errors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            3. Duplicate Charges &amp; Failed Transactions
          </h2>
          <p>
            If an amount is debited from your bank/UPI account during a failed or
            timed-out Razorpay session without generating a confirmed payment
            status, Razorpay typically reverses the amount automatically within
            5–7 business days. If you are charged twice for the same
            installment, contact our support team with your Razorpay Payment ID
            for a full refund of the duplicate charge.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            4. How to Request a Refund Review
          </h2>
          <p>
            Please email{" "}
            <a
              href={`mailto:${BRAND.email}`}
              className="text-primary font-medium underline"
            >
              {BRAND.email}
            </a>{" "}
            or call{" "}
            <a
              href={BRAND.phoneHref}
              className="text-primary font-medium underline"
            >
              {BRAND.phone}
            </a>{" "}
            within 7 days of the transaction with your registered email address,
            Razorpay Order ID, and Payment ID. Approved refunds are processed
            back to the original payment method within 5–7 business days.
          </p>
        </section>
      </div>
    </section>
  );
}
