"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/constants";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-navy text-navy-foreground">
      {/* Layered curved background */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-40 h-[520px] w-[520px] rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-24 h-[420px] w-[420px] rounded-full bg-primary/10 blur-3xl"
      />

      <div className="container relative grid gap-10 py-12 md:grid-cols-2 md:items-center md:py-20 lg:gap-16">
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary/90">
            {BRAND.tagline}
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
            Learn. Intern. Grow.
            <br />
            with Nexloop &amp; {BRAND.partner}
          </h1>
          <p className="mt-4 max-w-xl text-sm sm:text-base text-navy-foreground/80">
            Get hands-on internships at {BRAND.partner} and upskill with industry-relevant
            programs designed for students ready to build real products.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link href="/internships">
                Explore Internships <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full sm:w-auto border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/register">Get Started</Link>
            </Button>
          </div>

          <div className="mt-10 flex items-center gap-3 text-sm">
            <span className="text-navy-foreground/60">In partnership with</span>
            <span className="inline-flex items-center rounded-md bg-white/10 px-3 py-1 font-bold tracking-widest text-white border border-white/10">
              PINNACLE
            </span>
            <span className="text-navy-foreground/60">Technologies</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg md:max-w-none">
          <div className="relative aspect-[4/3] md:aspect-square lg:aspect-[5/4] w-full overflow-hidden rounded-2xl border border-white/10 bg-navy-muted shadow-2xl">
            <Image
              src="/images/hero-students.jpg"
              alt="Students collaborating with laptops"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div
            aria-hidden
            className="absolute -bottom-6 -right-6 hidden h-32 w-32 rounded-full bg-primary/30 blur-2xl md:block"
          />
        </div>
      </div>
    </section>
  );
}