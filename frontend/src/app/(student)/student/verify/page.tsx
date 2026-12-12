import { Suspense } from "react";
import { VerifyWorkbench } from "@/features/verify/verify-workbench";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Verify Documents",
};

export default function StudentVerifyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">
          Verify Documents
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check the authenticity and validity of your offer letter or completion
          certificate.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        }
      >
        <VerifyWorkbench />
      </Suspense>
    </div>
  );
}
