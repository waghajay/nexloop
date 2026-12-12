import { Building2, GraduationCap, Users2 } from "lucide-react";
import { BRAND } from "@/lib/constants";

const HIGHLIGHTS = [
  {
    icon: GraduationCap,
    title: "Student-first design",
    body: "Every touchpoint — registration, verification, payments, and documents — is engineered for a student's schedule.",
  },
  {
    icon: Building2,
    title: "Industry partnership",
    body: `${BRAND.name} EduTech and ${BRAND.partner} co-issue every offer letter and completion certificate.`,
  },
  {
    icon: Users2,
    title: "Mentor-led internship",
    body: "Students work on real tasks with mentor feedback, code review, and a clear final deliverable.",
  },
];

export function Partnership() {
  return (
    <section className="bg-navy text-navy-foreground">
      <div className="container py-14">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary/90">
            About the Partnership
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold">
            {BRAND.name} EduTech × {BRAND.partner}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-navy-foreground/80">
            NEXLOOP EduTech builds the learning experience. Pinnacle Technologies brings
            industry practice, mentorship and credibility. Together we issue every
            internship document — verifiable from the public verification page.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-xl border border-white/10 bg-white/5 p-5">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-navy-foreground/75">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}