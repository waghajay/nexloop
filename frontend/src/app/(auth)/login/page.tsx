import Link from "next/link";
import { LoginForm } from "@/components/forms/login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Sign in to continue your internship journey.
      </p>
      <div className="mt-6">
        <LoginForm />
      </div>
      <div className="mt-6 text-sm text-muted-foreground space-y-2">
        <p>
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-primary font-medium hover:underline">
            Create one
          </Link>
        </p>
        <p>
          <Link href="/forgot-password" className="text-primary hover:underline">
            Forgot password?
          </Link>
        </p>
      </div>
    </div>
  );
}