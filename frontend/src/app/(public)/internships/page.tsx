"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Clock, RefreshCw, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DOMAINS } from "@/lib/constants";
import { formatRupees } from "@/lib/utils";
import { fetchPrograms, type ProgramResponse } from "@/services/public-service";

export default function InternshipsPage() {
  const [programs, setPrograms] = React.useState<ProgramResponse[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [domainFilter, setDomainFilter] = React.useState<string>("all");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchPrograms();
      setPrograms(list.filter((p) => p.is_published));
    } catch {
      setError("Could not load internship programs. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return programs.filter((p) => {
      if (domainFilter !== "all" && p.domain !== domainFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.domain.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [programs, search, domainFilter]);

  return (
    <section className="container py-12 sm:py-16 space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Internship Programs
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          Explore Hands-On Internships
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Industry-aligned programs by NEXLOOP EduTech &amp; Pinnacle Technologies
          with verifiable offer letters and completion certificates.
        </p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search internships"
            placeholder="Search programs or domains…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={domainFilter === "all" ? "default" : "outline"}
            onClick={() => setDomainFilter("all")}
          >
            All Domains
          </Button>
          {DOMAINS.map((d) => (
            <Button
              key={d}
              type="button"
              size="sm"
              variant={domainFilter === d ? "default" : "outline"}
              onClick={() => setDomainFilter(d)}
            >
              {d}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-60 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button type="button" onClick={() => void load()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center space-y-2">
            <h2 className="font-display text-lg font-semibold">
              No internship programs found
            </h2>
            <p className="text-sm text-muted-foreground">
              Try clearing your search or selecting a different domain.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{p.domain}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {p.duration_weeks} weeks
                  </span>
                </div>
                <CardTitle className="mt-3 text-lg">{p.title}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Includes mentor-led project work, verified offer letter, and
                  completion certificate.
                </p>
                <p className="font-display text-xl font-bold text-foreground pt-1">
                  {formatRupees(p.total_fee)}
                </p>
              </CardContent>

              <CardFooter className="flex items-center gap-2 border-t pt-4">
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link href={`/internships/${encodeURIComponent(p.slug)}`}>
                    View Details
                  </Link>
                </Button>
                <Button asChild size="sm" className="flex-1">
                  <Link href="/register">
                    Apply
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
