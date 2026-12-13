import Link from "next/link";
import { NexloopLogo, PinnacleLogo } from "@/components/brand/brand-logo";
import { BRAND } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-navy text-navy-foreground p-10">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center">
            <NexloopLogo variant="homepage-dark" className="h-11" />
          </Link>
          <span className="text-white/30 text-lg">×</span>
          <div className="rounded-lg bg-white px-2.5 py-1.5">
            <PinnacleLogo className="h-9" />
          </div>
        </div>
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
          <Link href="/" className="inline-flex items-center">
            <NexloopLogo variant="header" className="h-9" />
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}