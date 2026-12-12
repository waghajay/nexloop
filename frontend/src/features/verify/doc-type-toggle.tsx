"use client";

import { cn } from "@/lib/utils";

export type VerifyDocType = "offer_letter" | "completion_certificate";

interface DocTypeToggleProps {
  value: VerifyDocType;
  onChange: (value: VerifyDocType) => void;
  disabled?: boolean;
}

const OPTIONS: { value: VerifyDocType; label: string }[] = [
  { value: "offer_letter", label: "Offer Letter" },
  { value: "completion_certificate", label: "Completion Certificate" },
];

export function DocTypeToggle({
  value,
  onChange,
  disabled = false,
}: DocTypeToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Document type"
      className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-1"
    >
      {OPTIONS.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "rounded-md px-3 py-2 text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
              selected
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
