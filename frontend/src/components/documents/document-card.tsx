"use client";

import * as React from "react";
import Link from "next/link";
import { Download, ExternalLink, FileCheck2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/dashboard/status-pill";
import { QrPlaceholder } from "./qr-placeholder";

interface DocumentCardProps {
  title: string;
  description: string;
  documentType: "offer_letter" | "certificate";
  available: boolean;
  documentId: string | null;
  issueDate?: string | null;
  onDownload: () => Promise<void>;
}

export function DocumentCard({
  title,
  description,
  documentType,
  available,
  documentId,
  issueDate,
  onDownload,
}: DocumentCardProps) {
  const [downloading, setDownloading] = React.useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await onDownload();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card className="flex flex-col justify-between shadow-card">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {description}
              </CardDescription>
            </div>
          </div>
          <StatusPill
            status={available ? "available" : "not_available"}
            label={available ? "Available" : "Not yet available"}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2 rounded-lg border bg-muted/20 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Verification ID</span>
            <span className="font-mono font-medium">
              {documentId ?? "Pending issuance"}
            </span>
          </div>
          {issueDate && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Issue Date</span>
              <span className="font-medium">
                {new Date(issueDate).toLocaleDateString("en-IN")}
              </span>
            </div>
          )}
        </div>

        <QrPlaceholder documentType={documentType} available={available} />
      </CardContent>

      <CardFooter className="flex flex-wrap gap-2 border-t pt-4">
        <Button
          type="button"
          size="sm"
          disabled={!available || downloading}
          onClick={() => void handleDownload()}
        >
          <Download className="mr-2 h-4 w-4" />
          {downloading ? "Downloading…" : "Download PDF"}
        </Button>

        {available && documentId ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/verify?id=${encodeURIComponent(documentId)}`}>
              <ExternalLink className="mr-2 h-4 w-4" />
              Verify
            </Link>
          </Button>
        ) : (
          <Button type="button" variant="outline" size="sm" disabled>
            <ExternalLink className="mr-2 h-4 w-4" />
            Verify
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
