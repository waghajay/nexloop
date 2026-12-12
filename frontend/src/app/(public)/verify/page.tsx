import { Suspense } from "react";
import { VerifyWorkbench } from "@/features/verify/verify-workbench";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Verify Documents",
  description:
    "Verify the authenticity of NEXLOOP EduTech & Pinnacle Technologies offer letters and completion certificates.",
};

export default function VerifyPage() {
  return (
    <section className="container py-12 sm:py-16">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          Document Verification
        </h1>
        <p className="mt-2 text-sm sm:text-base text-muted-foreground">
          Confirm the authenticity of any internship offer letter or completion
          certificate issued by NEXLOOP EduTech &amp; Pinnacle Technologies.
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
    </section>
  );
}
