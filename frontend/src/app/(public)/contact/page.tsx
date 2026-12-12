import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/constants";

export const metadata = {
  title: "Contact Us",
  description:
    "Get in touch with NEXLOOP EduTech support for student internships, college partnerships, and document verification.",
};

export default function ContactPage() {
  return (
    <section className="container py-12 sm:py-16 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Contact Support
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          We&apos;re Here to Help
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Questions about internship schedules, installment payments, or
          document verification? Reach out to the {BRAND.name} EduTech team.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <Mail className="h-6 w-6 text-primary mb-2" />
            <CardTitle>Email &amp; Phone Support</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <div>
              <a
                href={`mailto:${BRAND.email}`}
                className="text-primary font-medium hover:underline"
              >
                {BRAND.email}
              </a>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
              <a
                href={BRAND.phoneHref}
                className="text-foreground font-medium hover:underline"
              >
                {BRAND.phone}
              </a>
            </div>
            <p className="pt-1 text-xs">
              Student registration, payment receipts, and certificate queries.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <MapPin className="h-6 w-6 text-primary mb-2" />
            <CardTitle>Training Partner</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p className="font-medium text-foreground">{BRAND.partner}</p>
            <p className="mt-1 text-xs">
              Industry mentorship &amp; joint credential issuance.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <ShieldCheck className="h-6 w-6 text-primary mb-2" />
            <CardTitle>Document Verification</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p className="text-xs">
              Verify an offer letter or completion certificate immediately
              online.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/verify">Go to /verify</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
