import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusPill, type StatusTone } from "@/components/dashboard/status-pill";
import { formatDate } from "@/lib/utils";

interface ApplicationCardProps {
  application: {
    status: string;
    program: string;
    domain?: string;
    start_date: string | null;
    end_date: string | null;
  };
  collegeName?: string;
}

const APPLICATION_STATUS_MAP: Record<
  string,
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Pending payment", tone: "pending" },
  email_verified: { label: "Pending payment", tone: "pending" },
  first_payment_pending: { label: "Pending payment", tone: "pending" },
  first_payment_verified: { label: "Enrolled", tone: "success" },
  enrolled: { label: "Enrolled", tone: "success" },
  second_payment_pending: { label: "Second installment due", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  rejected: { label: "Rejected", tone: "error" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

function getPrimaryAction(
  status: string
): { label: string; href: string } | null {
  switch (status) {
    case "pending":
    case "email_verified":
    case "first_payment_pending":
      return { label: "Pay First Installment", href: "/student/payments" };
    case "first_payment_verified":
    case "enrolled":
      return { label: "View Payments", href: "/student/payments" };
    case "second_payment_pending":
      return { label: "Pay Second Installment", href: "/student/payments" };
    case "completed":
      return { label: "Download Certificate", href: "/student/certificates" };
    default:
      return null;
  }
}

export function ApplicationCard({
  application,
  collegeName,
}: ApplicationCardProps) {
  const statusInfo = APPLICATION_STATUS_MAP[application.status] ?? {
    label: application.status.replace(/_/g, " "),
    tone: "neutral" as StatusTone,
  };
  const action = getPrimaryAction(application.status);
  const isClosed =
    application.status === "rejected" || application.status === "cancelled";

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-col gap-3 border-b sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Internship Program
          </p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight">
            {application.program}
          </h2>
        </div>
        <StatusPill
          status={application.status}
          label={statusInfo.label}
          tone={statusInfo.tone}
        />
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <dl className="grid gap-5 md:grid-cols-2 text-sm">
          <div className="space-y-4">
            <div>
              <dt className="text-xs text-muted-foreground">Program Name</dt>
              <dd className="mt-0.5 font-medium">{application.program}</dd>
            </div>
            {application.domain && (
              <div>
                <dt className="text-xs text-muted-foreground">Domain</dt>
                <dd className="mt-0.5 font-medium">{application.domain}</dd>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">Start Date</dt>
                <dd className="mt-0.5 font-medium">
                  {formatDate(application.start_date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">End Date</dt>
                <dd className="mt-0.5 font-medium">
                  {formatDate(application.end_date)}
                </dd>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <dt className="text-xs text-muted-foreground">College</dt>
              <dd className="mt-0.5 font-medium">{collegeName || "—"}</dd>
            </div>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
          {isClosed ? (
            <p className="text-sm text-muted-foreground">
              Contact support for assistance
            </p>
          ) : (
            action && (
              <Button asChild>
                <Link href={action.href}>
                  {action.label}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}
