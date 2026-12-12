import { Code2, Server, Layers, BarChart3, LucideIcon } from "lucide-react";
import { DOMAINS, FEES } from "@/lib/constants";

export interface HomepageProgramCard {
  domain: (typeof DOMAINS)[number];
  shortDescription: string;
  icon: LucideIcon;
  bulletPoints: string[];
}

// Presentation-only content for the marketing homepage.
// The authoritative program list is fetched from GET /api/v1/internships/ (Stage 3).
export const HOMEPAGE_PROGRAMS: HomepageProgramCard[] = [
  {
    domain: "Frontend Development",
    shortDescription: "Build responsive, accessible interfaces with modern frameworks.",
    icon: Code2,
    bulletPoints: ["HTML, CSS, JavaScript", "React & Next.js", "UI/UX fundamentals"],
  },
  {
    domain: "Backend Development",
    shortDescription: "Design APIs, model data, and ship reliable server-side systems.",
    icon: Server,
    bulletPoints: ["Python / Django", "REST APIs", "PostgreSQL"],
  },
  {
    domain: "Full Stack Development",
    shortDescription: "Own features end to end, from database to deployed UI.",
    icon: Layers,
    bulletPoints: ["Frontend + Backend", "Deployment workflows", "Code review"],
  },
  {
    domain: "Data Science",
    shortDescription: "Turn data into insight using Python and applied statistics.",
    icon: BarChart3,
    bulletPoints: ["Python & pandas", "Analysis & visualization", "ML basics"],
  },
];

// Source of truth for pricing copy used across the public site.
// Amounts defined in `lib/constants.ts → FEES`.
export const PROGRAM_FEES = FEES;