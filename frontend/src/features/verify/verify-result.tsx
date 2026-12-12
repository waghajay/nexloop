"use client";

import {
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND } from "@/lib/constants";
import type { VerificationResponse } from "@/services/public-service";
import type { VerifyState } from "./use-verify";

function formatDocumentType(docType: string): string {
  if (docType === "offer_letter") return "Internship Offer Letter";
  if (docType === "completion_certificate" || docType === "certificate") {
    return "Internship Completion Certificate";
  }
  return docType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatIssueDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function DetailGrid({
  data,
  isValid,
}: {
  data: VerificationResponse;
  isValid: boolean;
}) {
  const orgs =
    data.issuing_organizations?.length > 0
      ? data.issuing_organizations.join(" & ")
      : BRAND.issuingOrganizations.join(" & ");

  return (
    <dl className="mt-5 grid gap-4 border-t pt-4 text-sm md:grid-cols-2">
      <div>
        <dt className="text-xs text-muted-foreground">Student Name</dt>
        <dd className="mt-0.5 font-medium">{data.student_name}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Document Type</dt>
        <dd className="mt-0.5 font-medium">
          {formatDocumentType(data.document_type)}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Verification ID</dt>
        <dd className="mt-0.5 font-mono text-xs sm:text-sm font-medium break-all">
          {data.document_id}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Internship Domain</dt>
        <dd className="mt-0.5 font-medium">{data.internship_domain}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Issue Date</dt>
        <dd className="mt-0.5 font-medium">{formatIssueDate(data.issue_date)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Issuing Organizations</dt>
        <dd className="mt-0.5 font-medium">{orgs}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Status</dt>
        <dd className="mt-1">
          {isValid ? (
            <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              Valid
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
              Revoked
            </span>
          )}
        </dd>
      </div>
    </dl>
  );
}

interface VerifyResultProps {
  state: VerifyState;
  onRetry: () => void;
}

export function VerifyResult({ state, onRetry }: VerifyResultProps) {
  if (state.kind === "idle") {
    return (
      <Card role="status" className="bg-muted/40 border-dashed">
        <CardContent className="flex min-h-[260px] flex-col items-center justify-center p-8 text-center">
          <ShieldCheck className="h-10 w-10 text-muted-foreground/60 mb-3" />
          <p className="max-w-sm text-sm text-muted-foreground">
            Enter a verification ID or scan the QR code on the document to
            verify its authenticity.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (state.kind === "loading") {
    return (
      <Card role="status" aria-label="Verifying document">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-52" />
              <Skeleton className="h-3 w-36" />
            </div>
          </div>
          <div className="grid gap-4 pt-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (state.kind === "valid") {
    const orgs =
      state.data.issuing_organizations?.length > 0
        ? state.data.issuing_organizations.join(" & ")
        : BRAND.issuingOrganizations.join(" & ");

    return (
      <Card
        role="status"
        className="border-emerald-500/35 bg-emerald-500/5 shadow-card"
      >
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-emerald-800 dark:text-emerald-300">
                Document Authenticity Confirmed
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official record verified against NEXLOOP EduTech registry.
              </p>
            </div>
          </div>

          <DetailGrid data={state.data} isValid />

          <p className="mt-5 border-t pt-3 text-xs text-muted-foreground">
            This document was issued by {orgs}.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (state.kind === "revoked") {
    return (
      <Card
        role="status"
        className="border-destructive/40 bg-destructive/5 shadow-card"
      >
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-destructive/15 text-destructive">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-destructive">
                Document Revoked
              </h2>
              {state.data.revoked_reason && (
                <p className="text-sm text-destructive/90 mt-1">
                  Reason: {state.data.revoked_reason}
                </p>
              )}
            </div>
          </div>

          <DetailGrid data={state.data} isValid={false} />

          <p className="mt-5 border-t pt-3 text-xs text-muted-foreground">
            If you believe this is an error, contact the issuing organization.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (state.kind === "not_found") {
    return (
      <Card
        role="status"
        className="border-amber-500/35 bg-amber-500/5 shadow-card"
      >
        <CardContent className="flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
          <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold">No document found</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            The verification ID you entered does not match any issued document.
            Please check the ID and try again.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card role="status" className="border-border shadow-card">
      <CardContent className="flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
        <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <WifiOff className="h-6 w-6" />
        </div>
        <h2 className="font-display text-lg font-bold">
          Verification service unavailable
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          Could not reach the verification service. Please try again.
        </p>
        <Button type="button" variant="outline" className="mt-4" onClick={onRetry}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </CardContent>
    </Card>
  );
}
