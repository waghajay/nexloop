import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "./section-heading";
import { HOMEPAGE_PROGRAMS } from "@/features/internships/homepage-programs";

export function Programs() {
  return (
    <section className="container py-14">
      <SectionHeading
        eyebrow="Our Programs"
        title="Choose the internship domain that fits your goals"
        description="Every program includes mentorship, project work, an offer letter, and a completion certificate jointly issued by NEXLOOP and Pinnacle Technologies."
      />

      {/* Increased gap to 6 to prevent cards from looking crowded */}
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {HOMEPAGE_PROGRAMS.map((program) => {
          const Icon = program.icon;
          return (
            <Card key={program.domain} className="h-full border shadow-card flex flex-col">
              <CardHeader className="p-6 pb-2">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="mt-4 text-base leading-snug">{program.domain}</CardTitle>
                <CardDescription className="mt-2 text-sm">{program.shortDescription}</CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-4 flex-grow">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {program.bulletPoints.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span aria-hidden className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-10">
        <Link
          href="/internships"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View all internships <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}