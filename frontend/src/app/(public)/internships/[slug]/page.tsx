"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Laptop,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND } from "@/lib/constants";
import { formatRupees } from "@/lib/utils";
import {
  fetchProgramBySlug,
  type ProgramDetailResponse,
} from "@/services/public-service";
import axios from "axios";

export default function InternshipDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";

  const [program, setProgram] = React.useState<ProgramDetailResponse | null>(null);
  const [notFound, setNotFound] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const detail = await fetchProgramBySlug(decodeURIComponent(slug));
      setProgram(detail);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setNotFound(true);
      } else {
        setError("Could not load internship details. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <section className="container py-12 space-y-6">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="container py-16">
        <Card className="max-w-lg mx-auto border-destructive/30">
          <CardContent className="p-8 text-center space-y-4">
            <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button type="button" onClick={() => void load()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (notFound || !program) {
    return (
      <section className="container py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-extrabold">
          Internship Not Found
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          The internship program you are looking for does not exist or is no
          longer published.
        </p>
        <Button asChild variant="outline">
          <Link href="/internships">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Internships
          </Link>
        </Button>
      </section>
    );
  }

  return (
    <section className="container py-12 sm:py-16 space-y-8">
      <Link
        href="/internships"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        All Internships
      </Link>

      <div className="grid gap-8 lg:grid-cols-3 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{program.domain}</Badge>
              <Badge variant="outline">
                {BRAND.name} × {BRAND.partner}
              </Badge>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              {program.title}
            </h1>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                {program.duration_weeks} weeks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Laptop className="h-4 w-4 text-primary" />
                Online + Project-Based
              </span>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Program Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              <p>{program.description}</p>
            </CardContent>
          </Card>

          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Eligibility</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    Enrolled college/university students
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    Active schedule for your college
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    Verified student email address
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Benefits</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Award className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    Official Offer Letter after 1st installment
                  </li>
                  <li className="flex items-start gap-2">
                    <Award className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    Completion Certificate after 2nd installment
                  </li>
                  <li className="flex items-start gap-2">
                    <Award className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    Public QR &amp; ID verification on /verify
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="lg:sticky lg:top-24">
          <CardHeader>
            <CardTitle>Program Fee</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="font-display text-3xl font-extrabold">
              {formatRupees(program.total_fee)}
            </p>
            <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>1st Installment</span>
                <span className="font-semibold text-foreground">
                  {formatRupees(program.first_installment)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>2nd Installment</span>
                <span className="font-semibold text-foreground">
                  {formatRupees(program.second_installment)}
                </span>
              </div>
            </div>
            <Button asChild className="w-full" size="lg">
              <Link href="/register">
                Apply Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
