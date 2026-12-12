import Link from "next/link";
import { Award, Building2, GraduationCap, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/constants";

export const metadata = {
  title: "About Us",
  description:
    "Learn about NEXLOOP EduTech and Pinnacle Technologies' industry-aligned student internship programs.",
};

export default function AboutPage() {
  return (
    <section className="container py-12 sm:py-16 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          About {BRAND.name} EduTech
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          Bridging Campus Learning &amp; Industry Practice
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          {BRAND.name} EduTech partners with {BRAND.partner} to deliver
          structured, mentor-led student internships with transparent fee
          milestones and publicly verifiable credentials.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <GraduationCap className="h-6 w-6 text-primary mb-2" />
            <CardTitle>Student-First Workflow</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            From college-scheduled registration to installment tracking, every
            step is designed around academic calendars.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Building2 className="h-6 w-6 text-primary mb-2" />
            <CardTitle>Joint Industry Backing</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Every offer letter and completion certificate is co-issued by{" "}
            {BRAND.name} EduTech and {BRAND.partner}.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <ShieldCheck className="h-6 w-6 text-primary mb-2" />
            <CardTitle>Instant Document Verification</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Employers and colleges can verify any issued document ID or QR code
            on our public verification portal.
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/internships">Explore Internships</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/verify">
            <Award className="mr-2 h-4 w-4" />
            Verify a Document
          </Link>
        </Button>
      </div>
    </section>
  );
}
