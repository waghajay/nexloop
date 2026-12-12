import { cn } from "@/lib/utils";

export type StatusTone = "success" | "pending" | "info" | "error" | "neutral";

const TONE_CLASSES: Record<StatusTone, string> = {
  success:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300",
  pending:
    "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300",
  info:
    "bg-blue-500/10 text-blue-700 border-blue-500/25 dark:text-blue-300",
  error: "bg-destructive/10 text-destructive border-destructive/25",
  neutral: "bg-muted text-muted-foreground border-border",
};

const STATUS_LABEL_MAP: Record<string, { label: string; tone: StatusTone }> = {
  completed: { label: "Paid", tone: "success" },
  enrolled: { label: "Enrolled", tone: "success" },
  email_verified: { label: "Pending payment", tone: "pending" },
  first_payment_verified: { label: "Enrolled", tone: "success" },
  available: { label: "Available", tone: "success" },
  paid: { label: "Paid", tone: "success" },
  pending: { label: "Pending payment", tone: "pending" },
  first_payment_pending: { label: "Pending payment", tone: "pending" },
  second_payment_pending: { label: "Second installment due", tone: "info" },
  failed: { label: "Failed", tone: "error" },
  rejected: { label: "Rejected", tone: "error" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  not_started: { label: "Not Yet Paid", tone: "neutral" },
  not_available: { label: "Not Yet Available", tone: "neutral" },
};

interface StatusPillProps {
  status: string;
  label?: string;
  tone?: StatusTone;
  className?: string;
}

export function StatusPill({
  status,
  label,
  tone,
  className,
}: StatusPillProps) {
  const mapped = STATUS_LABEL_MAP[status.toLowerCase()];
  const finalTone = tone ?? mapped?.tone ?? "neutral";
  const finalLabel =
    label ?? mapped?.label ?? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONE_CLASSES[finalTone],
        className
      )}
    >
      {finalLabel}
    </span>
  );
}
