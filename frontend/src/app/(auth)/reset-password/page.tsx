import { Suspense } from "react";
import ResetPasswordClient from "./reset-password-client";

export const metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground text-center">
          Loading…
        </div>
      }
    >
      <ResetPasswordClient />
    </Suspense>
  );
}
