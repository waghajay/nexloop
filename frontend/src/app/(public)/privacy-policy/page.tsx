import { BRAND } from "@/lib/constants";

export const metadata = {
  title: "Privacy Policy",
  description:
    "How NEXLOOP EduTech collects, uses, and protects student data, payment records, and verification details.",
};

export default function PrivacyPolicyPage() {
  return (
    <section className="container max-w-4xl py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Legal
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Effective Date: December 2026 · {BRAND.name} EduTech
        </p>
      </div>

      <div className="space-y-6 text-sm sm:text-base leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            1. Information We Collect
          </h2>
          <p>
            When you register for an internship on {BRAND.name} EduTech, we
            collect your full name, email address, mobile number, college name,
            degree, branch, current academic year/semester, and graduation year.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            2. How We Use Your Information
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To verify your account and manage your internship application.</li>
            <li>
              To process installment payments securely via Razorpay and generate
              official Payment Receipts.
            </li>
            <li>
              To generate your official Offer Letter and Completion Certificate
              jointly with {BRAND.partner}.
            </li>
            <li>
              To send transactional notifications regarding verification,
              payments, and document readiness.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            3. Public Document Verification Privacy
          </h2>
          <p>
            Our public verification page displays only essential credential
            fields (student name, document type, internship domain, issue date,
            issuing organizations, and validity status). Private contact details
            such as email address, mobile number, and payment transactions are
            never exposed publicly.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            4. Payment Security
          </h2>
          <p>
            All online payments are processed through Razorpay. {BRAND.name}{" "}
            EduTech does not store your card, UPI, or banking credentials on its
            servers; only verified Razorpay order and payment reference IDs are
            recorded for receipts and audit compliance.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            5. Contact Us
          </h2>
          <p>
            For privacy or data-correction inquiries, email{" "}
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
            </a>
            .
          </p>
        </section>
      </div>
    </section>
  );
}
