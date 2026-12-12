import type { NavItem } from "@/types";

export const BRAND = {
  name: "NEXLOOP",
  tagline: "Learn. Intern. Grow.",
  partner: "Pinnacle Technologies",
  issuingOrganizations: ["NEXLOOP EduTech", "Pinnacle Technologies"],
  email: "contact@nexloopedutech.in",
  phone: "+91 75075 74789",
  phoneHref: "tel:+917507574789",
} as const;

export const NAV_LINKS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Internships", href: "/internships" },
  { label: "Courses", href: "#", disabled: true, badge: "Coming Soon" },
  { label: "Verify Documents", href: "/verify" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const DOMAINS = [
  "Frontend Development",
  "Backend Development",
  "Full Stack Development",
  "Data Science",
] as const;

export type Domain = (typeof DOMAINS)[number];

export const FEES = {
  firstInstallment: 999,
  secondInstallment: 1000,
  total: 1999,
} as const;