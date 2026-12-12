"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, User } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StudentService } from "@/services/student-service";
import { useAuthStore } from "@/store/auth-store";
import type { StudentNotification } from "@/types/student";
import { MobileNav } from "./mobile-nav";

const ROUTE_TITLES: Record<string, string> = {
  "/student/dashboard": "Dashboard",
  "/student/applications": "Internship Applications",
  "/student/payments": "Payments & Invoices",
  "/student/certificates": "Certificates",
  "/student/verify": "Verify Documents",
  "/student/profile": "Profile Settings",
};

function getPageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  const matched = Object.entries(ROUTE_TITLES).find(([prefix]) =>
    pathname.startsWith(prefix + "/")
  );
  return matched ? matched[1] : "Student Portal";
}

function getInitials(firstName?: string, lastName?: string, email?: string | null): string {
  const first = firstName?.trim()?.[0] ?? "";
  const last = lastName?.trim()?.[0] ?? "";
  if (first || last) return `${first}${last}`.toUpperCase();
  return (email?.trim()?.[0] ?? "S").toUpperCase();
}

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const storeEmail = useAuthStore((s) => s.email);
  const clear = useAuthStore((s) => s.clear);

  const [notifications, setNotifications] = React.useState<StudentNotification[]>([]);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    let cancelled = false;
    StudentService.getNotifications()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setNotifications(list);
        }
      })
      .catch(() => {
        /* ignore notification fetch errors in topbar */
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id: number) => {
    try {
      await StudentService.markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch {
      /* ignore */
    }
  };

  const handleLogout = () => {
    clear();
    router.push("/login");
  };

  const displayEmail = profile?.email ?? storeEmail ?? "";
  const fullName = profile
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : "Student";
  const initials = mounted
    ? getInitials(profile?.first_name, profile?.last_name, displayEmail)
    : "S";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b bg-background/95 backdrop-blur px-4 sm:px-6 lg:px-8">
      <MobileNav />

      <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight truncate">
        {getPageTitle(pathname)}
      </h1>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {unreadCount} unread
                  </span>
                )}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                No notifications yet.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                {notifications.slice(0, 6).map((n) => (
                  <DropdownMenuItem
                    key={n.id}
                    onClick={() => {
                      if (!n.is_read) void handleMarkRead(n.id);
                    }}
                    className="flex flex-col items-start gap-1 py-2.5 cursor-pointer"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold leading-none">
                        {n.title}
                      </span>
                      {!n.is_read && (
                        <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {n.message}
                    </p>
                  </DropdownMenuItem>
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="User menu"
            className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-2 pr-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              {initials}
            </span>
            <span className="hidden sm:inline max-w-[140px] truncate text-xs">
              {mounted ? fullName : "Student"}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-medium leading-none">{fullName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {displayEmail}
                  </p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => router.push("/student/profile")}
              className="cursor-pointer"
            >
              <User className="mr-2 h-4 w-4" />
              <Link href="/student/profile" className="flex-1">
                Profile Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              variant="destructive"
              className="cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>Logout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
