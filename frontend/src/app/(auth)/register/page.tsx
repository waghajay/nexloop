import Link from "next/link";
import { RegisterForm } from "@/components/forms/register-form";

export const metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Register to apply for internships. You&apos;ll verify your email next.
      </p>
      <div className="mt-6">
        <RegisterForm />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}