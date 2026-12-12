"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertCircle, Award, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/dashboard/empty-state";
import { DocumentCard } from "@/components/documents/document-card";
import {
  loadStudentCertificatesPage,
  triggerBlobDownload,
} from "@/features/student/loaders";
import { StudentService } from "@/services/student-service";
import { toApiError } from "@/lib/api";
import type { StudentDashboardData } from "@/types/student";

export default function StudentCertificatesPage() {
  const [dashboard, setDashboard] = React.useState<StudentDashboardData | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadStudentCertificatesPage();
      setDashboard(data);
    } catch (err) {
      const e = toApiError(err);
      setError(e.message ?? e.detail ?? "Could not load document status.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleDownloadOfferLetter = async () => {
    try {
      const blob = await StudentService.downloadOfferLetter();
      triggerBlobDownload(blob, "NEXLOOP-Offer-Letter.pdf");
      toast.success("Offer letter downloaded");
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not download offer letter");
    }
  };

  const handleDownloadCertificate = async () => {
    try {
      const blob = await StudentService.downloadCertificate();
      triggerBlobDownload(blob, "NEXLOOP-Completion-Certificate.pdf");
      toast.success("Certificate downloaded");
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not download certificate");
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-3">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">
              Could not load documents
            </h2>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
          <Button type="button" onClick={() => void fetchData()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const offer = dashboard?.documents.offer_letter;
  const cert = dashboard?.documents.certificate;
  const neitherAvailable = !offer?.available && !cert?.available;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">
          Your Documents
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Download official PDFs and verify their authenticity online.
        </p>
      </div>

      {neitherAvailable && (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="No documents issued yet"
          description="Your documents will appear here after the first installment is verified."
          action={
            <Button asChild size="sm">
              <Link href="/student/payments">Go to Payments</Link>
            </Button>
          }
        />
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <DocumentCard
          title="Offer Letter"
          description="Official internship offer letter issued by NEXLOOP EduTech & Pinnacle Technologies"
          documentType="offer_letter"
          available={Boolean(offer?.available)}
          documentId={offer?.document_id ?? null}
          issueDate={offer?.issue_date}
          onDownload={handleDownloadOfferLetter}
        />

        <DocumentCard
          title="Completion Certificate"
          description="Verified internship completion certificate upon completing all program requirements"
          documentType="certificate"
          available={Boolean(cert?.available)}
          documentId={cert?.document_id ?? null}
          issueDate={cert?.issue_date}
          onDownload={handleDownloadCertificate}
        />
      </div>
    </div>
  );
}
