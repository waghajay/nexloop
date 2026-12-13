import Link from "next/link";
import { BRAND, NAV_LINKS } from "@/lib/constants";
import { NexloopLogo, PinnacleLogo } from "@/components/brand/brand-logo";

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="container py-10 grid gap-8 md:grid-cols-4">
        <div className="space-y-3">
          <Link href="/" className="inline-flex items-center">
            <NexloopLogo variant="header" className="h-9" />
          </Link>
          <p className="text-sm text-muted-foreground">{BRAND.tagline}</p>
          <div className="flex items-center gap-2.5 pt-1">
            <div className="rounded-md bg-white px-2 py-1 border border-border/60">
              <PinnacleLogo className="h-8" />
            </div>
            <p className="text-xs text-muted-foreground">
              In partnership with {BRAND.partner}
            </p>
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-3 text-sm">Useful Links</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {NAV_LINKS.filter((l) => !l.disabled).map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-semibold mb-3 text-sm">Support</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <a
                href={`mailto:${BRAND.email}`}
                className="hover:text-foreground"
              >
                {BRAND.email}
              </a>
            </li>
            <li>
              <a
                href={BRAND.phoneHref}
                className="hover:text-foreground"
              >
                {BRAND.phone}
              </a>
            </li>
            <li>
              <Link href="/contact" className="hover:text-foreground">
                Contact Page
              </Link>
            </li>
            <li>
              <Link href="/verify" className="hover:text-foreground">
                Document Verification
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold mb-3 text-sm">Legal &amp; Portal</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/terms" className="hover:text-foreground">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-foreground">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-foreground">
                Student Login
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-foreground">
                Apply for Internship
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4">
        <div className="container flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2">
          <p>
            © {new Date().getFullYear()} {BRAND.name} EduTech. All rights
            reserved.
          </p>
          <p>Internship platform. Courses coming soon.</p>
        </div>
      </div>
    </footer>
  );
}
