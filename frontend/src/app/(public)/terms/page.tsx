import Link from "next/link";
import { BRAND } from "@/lib/constants";

export const metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and Conditions governing student internship enrollment, payments, and credential issuance on NEXLOOP EduTech.",
};

export default function TermsPage() {
  return (
    <section className="container max-w-4xl py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Legal
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm text-muted-foreground">
          Effective Date: December 2026 · {BRAND.name} EduTech
        </p>
      </div>

      <div className="space-y-6 text-sm sm:text-base leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or registering on {BRAND.name} EduTech (in training
            partnership with {BRAND.partner}), you agree to be bound by these
            Terms &amp; Conditions, our{" "}
            <Link href="/privacy-policy" className="text-primary underline">
              Privacy Policy
            </Link>
            , and our{" "}
            <Link href="/refund-policy" className="text-primary underline">
              Refund &amp; Cancellation Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            2. Eligibility &amp; Student Registration
          </h2>
          <p>
            Students must provide accurate academic, personal, and contact
            details during registration, including a valid email address and
            mobile number. Email verification is required before initiating any
            internship installment payment.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            3. Program Fees &amp; Installment Structure
          </h2>
          <p>
            The total internship program fee is ₹1,999, payable in two
            installments via Razorpay:
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>First Installment (₹999):</strong> Confirms your seat and
              triggers issuance of your official Offer Letter.
            </li>
            <li>
              <strong>Second Installment (₹1,000):</strong> Becomes payable
              once published by {BRAND.name} EduTech and triggers issuance of your
              Completion Certificate upon server-side payment verification.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            4. Official Documents &amp; Verification
          </h2>
          <p>
            All Offer Letters, Completion Certificates, and Payment Receipts
            issued by {BRAND.name} EduTech &amp; {BRAND.partner} carry a unique
            Verification ID and QR code verifiable at{" "}
            <Link href="/verify" className="text-primary underline">
              /verify
            </Link>
            . {BRAND.name} EduTech reserves the right to revoke any document
            issued under fraudulent, inaccurate, or policy-violating
            circumstances.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            5. Code of Conduct
          </h2>
          <p>
            Participants are expected to maintain academic integrity, submit
            original project work, and adhere to cohort schedules communicated by
            their college and {BRAND.name} mentors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            6. Contact Information
          </h2>
          <p>
            For questions regarding these terms, contact us at{" "}
            <a
              href={`mailto:${BRAND.email}`}
              className="text-primary font-medium underline"
            >
              {BRAND.email}
            </a>{" "}
            or{" "}
            <a
              href={BRAND.phoneHref}
              className="text-primary font-medium underline"
            >
              {BRAND.phone}
            </a>
            .
          </p>
        </section>
      </div>
    </section>
  );
}
