"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BRAND, NAV_LINKS } from "@/lib/constants";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground font-bold">
            N
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight">
            {BRAND.name}
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-5">
          {NAV_LINKS.map((link) => (
            <div key={link.label} className="relative flex items-center gap-1.5 whitespace-nowrap">
              {link.disabled ? (
                <span className="text-sm text-muted-foreground cursor-not-allowed">
                  {link.label}
                </span>
              ) : (
                <Link
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors",
                    pathname === link.href ||
                      (link.href !== "/" && pathname.startsWith(link.href + "/"))
                      ? "text-primary font-semibold"
                      : "text-foreground/80 hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              )}
              {link.badge && (
                <Badge variant="promo" className="text-[10px] px-1.5 py-0">
                  {link.badge}
                </Badge>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            asChild
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex"
          >
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/register">Sign Up</Link>
          </Button>
          
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>{BRAND.name}</SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-4">
                {NAV_LINKS.map((link) => (
                  <div key={link.label}>
                    {link.disabled ? (
                      <span className="flex items-center justify-between text-muted-foreground">
                        {link.label}
                        {link.badge && (
                          <Badge variant="promo" className="text-[10px]">
                            {link.badge}
                          </Badge>
                        )}
                      </span>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between text-base font-medium text-foreground/90 hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    )}
                  </div>
                ))}
                <div className="mt-4 flex flex-col gap-2">
                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setOpen(false)}
                  >
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button asChild onClick={() => setOpen(false)}>
                    <Link href="/register">Sign Up</Link>
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}