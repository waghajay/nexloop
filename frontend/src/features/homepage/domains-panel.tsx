import { CheckCircle2, Code2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DOMAINS } from "@/lib/constants";

export function DomainsPanel() {
  return (
    <section className="container py-16">
      {/* Using items-start ensures the top of the heading aligns with the top of the card */}
      <div className="grid gap-8 md:grid-cols-2 md:items-start lg:gap-12">
        
        {/* Left Side: Text and Checklist */}
        <div className="flex flex-col">
          <h3 className="font-display text-2xl font-bold sm:text-3xl mb-3">Internship Domains</h3>
          <p className="text-sm sm:text-base text-muted-foreground mb-8 max-w-lg">
            Pick a track aligned with your career direction. Each domain runs under mentor
            supervision with a hands-on project at the core.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
            {DOMAINS.map((domain) => (
              <li key={domain} className="flex items-center gap-3 text-base font-medium">
                <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                {domain}
              </li>
            ))}
          </ul>
        </div>

        {/* Right Side: Info Card - Removed h-full, added tight padding */}
        <Card className="bg-muted/40 border-none shadow-none rounded-2xl">
          <CardHeader className="p-8 pb-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary mb-5">
              <Code2 className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl sm:text-2xl">Built for real work</CardTitle>
          </CardHeader>
          <CardContent className="p-8 pt-0 text-sm sm:text-base text-muted-foreground leading-relaxed">
            You ship features, review code, and follow the same workflow a professional
            engineering team uses — under the joint mentorship of NEXLOOP and Pinnacle
            Technologies. This is not a passive tutorial; it&apos;s an active development experience.
          </CardContent>
        </Card>

      </div>
    </section>
  );
}