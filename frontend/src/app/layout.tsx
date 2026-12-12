import type { Metadata } from "next";
import "./globals.css";
import { inter, jakarta } from "@/lib/fonts";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: {
    default: "NEXLOOP — Learn. Intern. Grow.",
    template: "%s · NEXLOOP",
  },
  description:
    "Industry-relevant internships with NEXLOOP EduTech in partnership with Pinnacle Technologies.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          inter.variable,
          jakarta.variable,
          "font-sans min-h-screen bg-background"
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}