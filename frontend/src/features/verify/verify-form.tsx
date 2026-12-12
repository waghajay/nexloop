"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormFieldError } from "@/components/forms/form-field-error";
import {
  documentVerificationSchema,
  type DocumentVerificationFormData,
} from "@/lib/validation";
import { DocTypeToggle, type VerifyDocType } from "./doc-type-toggle";

interface VerifyFormProps {
  initialDocumentId?: string;
  loading: boolean;
  onSubmit: (documentId: string) => Promise<void>;
}

export function VerifyForm({
  initialDocumentId = "",
  loading,
  onSubmit,
}: VerifyFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DocumentVerificationFormData>({
    resolver: zodResolver(documentVerificationSchema),
    defaultValues: {
      documentId: initialDocumentId,
      documentType: "offer_letter",
    },
  });

  React.useEffect(() => {
    if (initialDocumentId) {
      setValue("documentId", initialDocumentId);
    }
  }, [initialDocumentId, setValue]);

  const docType = watch("documentType");

  const handleFormSubmit = async (values: DocumentVerificationFormData) => {
    await onSubmit(values.documentId);
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="font-display text-lg">
          Verify Document Authenticity
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Enter the verification ID printed on your NEXLOOP EduTech document.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label>Document Type</Label>
            <DocTypeToggle
              value={docType}
              disabled={loading}
              onChange={(next: VerifyDocType) =>
                setValue("documentType", next, { shouldValidate: true })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="documentId">Verification ID</Label>
            <Input
              id="documentId"
              placeholder="NXL-PINCL-OL-2026-00001"
              disabled={loading}
              {...register("documentId")}
            />
            <FormFieldError message={errors.documentId?.message} />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying…
              </>
            ) : (
              <>
                Verify Document
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
