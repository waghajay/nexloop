"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, ShieldCheck } from "lucide-react";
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
import { AdminMobileNav } from "./admin-sidebar";

const ROUTE_TITLES: Record<string, string> = {
  "/admin/dashboard": "Overview",
  "/admin/students": "Students",
  "/admin/colleges": "Colleges",
  "/admin/programs": "Internship Programs",
  "/admin/applications": "Applications",
  "/admin/payments": "Payments",
  "/admin/documents": "Documents",
  "/admin/reports": "Reports",
  "/admin/settings": "Admin Settings",
};

function getPageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  const matched = Object.entries(ROUTE_TITLES).find(([prefix]) =>
    pathname.startsWith(prefix + "/")
  );
  return matched ? matched[1] : "Admin Portal";
}

export function AdminTopbar() {
  const pathname = usePathname();
  const router = useRouter();
  const email = useAuthStore((s) => s.email);
  const clear = useAuthStore((s) => s.clear);

  const [notifications, setNotifications] = React.useState<
    StudentNotification[] | null
  >(null);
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
        if (!cancelled) {
          setNotifications(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const unreadCount = notifications
    ? notifications.filter((n) => !n.is_read).length
    : 0;

  const handleLogout = () => {
    clear();
    router.push("/login");
  };

  const displayEmail = mounted && email ? email : "Admin";
  const initial = displayEmail.trim()[0]?.toUpperCase() ?? "A";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b bg-background/95 backdrop-blur px-4 sm:px-6 lg:px-8">
      <AdminMobileNav />

      <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight truncate">
        {getPageTitle(pathname)}
      </h1>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <ThemeToggle />

        {notifications !== null && (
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
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              {notifications.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-muted-foreground">
                  No notifications.
                </div>
              ) : (
                notifications.slice(0, 5).map((n) => (
                  <DropdownMenuItem
                    key={n.id}
                    className="flex flex-col items-start gap-1 py-2"
                  >
                    <span className="text-xs font-semibold">{n.title}</span>
                    <span className="text-xs text-muted-foreground line-clamp-2">
                      {n.message}
                    </span>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Admin account menu"
            className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-2 pr-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              {initial}
            </span>
            <span className="hidden sm:inline max-w-[180px] truncate text-xs">
              {displayEmail}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-medium leading-none">
                    Administrator
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {displayEmail}
                  </p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => router.push("/admin/settings")}
              className="cursor-pointer"
            >
              <ShieldCheck className="mr-2 h-4 w-4" />
              <Link href="/admin/settings" className="flex-1">
                Admin Settings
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
