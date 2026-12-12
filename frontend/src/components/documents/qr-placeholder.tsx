"use client";

import * as React from "react";
import Image from "next/image";
import { StudentService } from "@/services/student-service";

interface QrPlaceholderProps {
  documentType?: "offer_letter" | "certificate";
  available?: boolean;
}

export function QrPlaceholder({
  documentType,
  available = false,
}: QrPlaceholderProps) {
  const [qrUrl, setQrUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!available || !documentType) {
      setQrUrl(null);
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;

    StudentService.downloadDocumentQr(documentType)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setQrUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setQrUrl(null);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [available, documentType]);

  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed bg-muted/30 p-3">
      <div className="shrink-0 rounded-md border bg-white p-1">
        {qrUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrUrl}
            alt="Document verification QR code"
            className="h-16 w-16"
          />
        ) : (
          <Image
            src="/qr-placeholder.svg"
            alt="Document verification QR placeholder"
            width={64}
            height={64}
            className="h-16 w-16"
          />
        )}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {qrUrl
          ? "Scan this QR code to verify authenticity online."
          : "Scan from the document to verify online."}
      </p>
    </div>
  );
}
