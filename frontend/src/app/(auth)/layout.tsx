import Link from "next/link";
import { BRAND } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-navy text-navy-foreground p-10">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground font-bold">N</span>
          <span className="font-display text-xl font-extrabold">{BRAND.name}</span>
        </Link>
        <div>
          <h2 className="font-display text-3xl font-extrabold leading-tight">
            Learn. Intern. Grow.
            <br />
            with {BRAND.name} &amp; {BRAND.partner}
          </h2>
          <p className="mt-4 text-navy-foreground/80 max-w-md">
            Hands-on internships, verifiable offer letters, and completion certificates
            issued jointly by two organizations.
          </p>
        </div>
        <p className="text-xs text-navy-foreground/60">
          © {new Date().getFullYear()} {BRAND.name} EduTech. All rights reserved.
        </p>
      </div>

      <div className="flex flex-col p-6 sm:p-10">
        <div className="lg:hidden mb-6">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground font-bold">N</span>
            <span className="font-display text-xl font-extrabold">{BRAND.name}</span>
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}