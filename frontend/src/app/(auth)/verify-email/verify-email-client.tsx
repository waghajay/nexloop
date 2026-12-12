"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, AlertCircle, Mail } from "lucide-react";
import { verifyEmail, resendVerification } from "@/services/auth-service";
import { toApiError } from "@/lib/api";

type State =
  | { kind: "verifying" }
  | { kind: "verified" }
  | { kind: "invalid"; message: string }
  | { kind: "no-token" };

export default function VerifyEmailClient() {
  const params = useSearchParams();
  const token = params.get("token");
  const emailFromQuery = params.get("email") ?? "";

  const [state, setState] = React.useState<State>(
    token ? { kind: "verifying" } : { kind: "no-token" }
  );
  const [email, setEmail] = React.useState(emailFromQuery);
  const [resending, setResending] = React.useState(false);
  const attemptedTokenRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!token) return;
    if (attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;

    (async () => {
      try {
        await verifyEmail(token);
        setState({ kind: "verified" });
      } catch (err) {
        const e = toApiError(err);
        setState({
          kind: "invalid",
          message: e.message ?? e.detail ?? "Verification failed",
        });
      }
    })();
  }, [token]);

  const onResend = async () => {
    if (!email) {
      toast.error("Please enter your email first");
      return;
    }
    setResending(true);
    try {
      await resendVerification(email);
      toast.success("Verification email sent. Check your inbox.");
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Could not resend");
    } finally {
      setResending(false);
    }
  };

  if (state.kind === "verifying") {
    return (
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Verifying your email…</p>
      </div>
    );
  }

  if (state.kind === "verified") {
    return (
      <div className="text-center">
        <CheckCircle2 className="h-14 w-14 text-success mx-auto" />
        <h1 className="mt-4 font-display text-2xl font-extrabold">Email verified</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account is ready. The next step is to pay the first installment of ₹999.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/student/dashboard">Go to dashboard</Link>
        </Button>
        <Button asChild variant="ghost" className="mt-2 w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      {state.kind === "invalid" && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 mb-6 flex gap-3">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-destructive">{state.message}</p>
            <p className="text-xs text-muted-foreground mt-1">
              The link may have expired or already been used. Request a new one below.
            </p>
          </div>
        </div>
      )}

      {state.kind === "no-token" && (
        <div className="rounded-lg border bg-muted/40 p-4 mb-6 flex gap-3">
          <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground">
            Enter your email to resend the verification link.
          </p>
        </div>
      )}

      <h1 className="font-display text-2xl font-extrabold">Verify your email</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        We&apos;ll send a fresh verification link to your inbox.
      </p>

      <div className="mt-6 space-y-3">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <Button onClick={onResend} disabled={resending} className="w-full">
          {resending ? "Sending…" : "Resend verification email"}
        </Button>
      </div>

      <p className="mt-6 text-sm text-muted-foreground text-center">
        <Link href="/login" className="text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}