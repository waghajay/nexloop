import { Suspense } from "react";
import VerifyEmailClient from "./verify-email-client";

export const metadata = { title: "Verify email" };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground text-center">Loading…</div>}>
      <VerifyEmailClient />
    </Suspense>
  );
}