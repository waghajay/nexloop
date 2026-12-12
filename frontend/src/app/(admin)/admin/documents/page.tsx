"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink, FileCheck2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusPill } from "@/components/dashboard/status-pill";
import { EmptyState } from "@/components/dashboard/empty-state";
import { loadAdminDocuments } from "@/features/admin/loaders";
import { revokeAdminDocument } from "@/services/admin-service";
import { toApiError } from "@/lib/api";
import type { AdminDocumentItem } from "@/types/admin";

const DOC_FILTERS = ["all", "offer_letter", "certificate"] as const;

export default function AdminDocumentsPage() {
  const [docType, setDocType] =
    React.useState<(typeof DOC_FILTERS)[number]>("all");
  const [items, setItems] = React.useState<AdminDocumentItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [revokeTarget, setRevokeTarget] = React.useState<AdminDocumentItem | null>(
    null
  );
  const [revokeReason, setRevokeReason] = React.useState("");
  const [revoking, setRevoking] = React.useState(false);

  const fetchList = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadAdminDocuments({ document_type: docType });
      setItems(data);
    } catch {
      setError("Could not load issued documents.");
    } finally {
      setLoading(false);
    }
  }, [docType]);

  React.useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await revokeAdminDocument(
        revokeTarget.document_id,
        revokeReason || "Revoked by administrator"
      );
      toast.success("Document revoked");
      setRevokeTarget(null);
      setRevokeReason("");
      await fetchList();
    } catch (err) {
      const apiErr = toApiError(err);
      toast.error(apiErr.message ?? apiErr.detail ?? "Could not revoke document");
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Issued Documents</h2>
          <p className="text-sm text-muted-foreground">
            Offer letters and completion certificates generated on payment verification.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {DOC_FILTERS.map((f) => (
            <Button
              key={f}
              type="button"
              size="sm"
              variant={docType === f ? "default" : "outline"}
              onClick={() => setDocType(f)}
              className="capitalize"
            >
              {f.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Documents Registry</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive py-4">{error}</p>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<FileCheck2 className="h-5 w-5" />}
              title="No documents issued yet"
              description="Documents are generated automatically when students complete payments."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Document ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {d.document_id}
                    </TableCell>
                    <TableCell className="capitalize whitespace-nowrap">
                      {d.document_type.replace("_", " ")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium">{d.student_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {d.student_email}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {d.program}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        status={d.is_valid ? "available" : "failed"}
                        label={d.is_valid ? "Valid" : "Revoked"}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(d.issued_at).toLocaleDateString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap space-x-2">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={`/verify?id=${encodeURIComponent(d.document_id)}`}
                        >
                          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                          Verify
                        </Link>
                      </Button>
                      {d.is_valid && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setRevokeTarget(d)}
                        >
                          <ShieldAlert className="mr-1.5 h-3.5 w-3.5" />
                          Revoke
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke Document</DialogTitle>
            <DialogDescription>
              Revoking{" "}
              <span className="font-mono font-semibold">
                {revokeTarget?.document_id}
              </span>{" "}
              will mark it invalid on public verification.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleRevoke(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="revokeReason">Reason for revocation</Label>
              <Input
                id="revokeReason"
                placeholder="Duplicate certificate issued"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                required
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRevokeTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={revoking}>
                {revoking ? "Revoking…" : "Confirm Revoke"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
