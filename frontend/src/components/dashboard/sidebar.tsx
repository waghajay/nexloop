"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  CreditCard,
  Award,
  FileCheck,
  Gift,
  User,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

export interface StudentNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const STUDENT_NAV_ITEMS: StudentNavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  {
    label: "Internship Applications",
    href: "/student/applications",
    icon: FileText,
  },
  {
    label: "Payments & Invoices",
    href: "/student/payments",
    icon: CreditCard,
  },
  { label: "Certificates", href: "/student/certificates", icon: Award },
  { label: "Referrals", href: "/student/referrals", icon: Gift },
  { label: "Verify Documents", href: "/student/verify", icon: FileCheck },
  { label: "Profile Settings", href: "/student/profile", icon: User },
];

interface StudentSidebarContentProps {
  onNavigate?: () => void;
}

export function StudentSidebarContent({
  onNavigate,
}: StudentSidebarContentProps) {
  const pathname = usePathname();
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);

  const handleLogout = () => {
    clear();
    onNavigate?.();
    router.push("/login");
  };

  return (
    <div className="flex h-full flex-col bg-navy text-navy-foreground">
      <div className="flex h-16 items-center border-b border-white/10 px-6">
        <Link
          href="/student/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground font-bold">
            N
          </span>
          <div className="leading-tight">
            <span className="font-display text-base font-extrabold tracking-tight block">
              NEXLOOP
            </span>
            <span className="text-[11px] text-navy-muted">Student Portal</span>
          </div>
        </Link>
      </div>

      <nav
        aria-label="Student navigation"
        className="flex-1 overflow-y-auto px-3 py-5 space-y-1"
      >
        {STUDENT_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/verify" && pathname.startsWith(item.href + "/"));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-navy-foreground/75 hover:bg-white/10 hover:text-navy-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-navy-foreground/75 transition-colors hover:bg-white/10 hover:text-navy-foreground"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-white/10">
      <StudentSidebarContent />
    </aside>
  );
}
