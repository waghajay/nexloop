"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";
import { StudentService } from "@/services/student-service";
import { useAuthStore } from "@/store/auth-store";

export interface UseAdminGuardResult {
  isReady: boolean;
  loading: boolean;
  error: string | null;
  adminEmail: string | null;
  retry: () => void;
}

export function useAdminGuard(): UseAdminGuardResult {
  const router = useRouter();
  const pathname = usePathname();
  const accessToken = useAuthStore((s) => s.accessToken);
  const email = useAuthStore((s) => s.email);
  const setRole = useAuthStore((s) => s.setRole);
  const clear = useAuthStore((s) => s.clear);

  const [mounted, setMounted] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [authorized, setAuthorized] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;

    if (!accessToken) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    StudentService.getProfile()
      .then(() => {
        if (cancelled) return;
        // 200 on /auth/student/profile/ means the user is a student, not an admin
        setRole("student");
        toast.error("Admin access only");
        router.replace("/student/dashboard");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (axios.isAxiosError(err)) {
          const status = err.response?.status;
          if (status === 403) {
            setRole("admin");
            setAuthorized(true);
            setLoading(false);
            return;
          }
          if (status === 401) {
            clear();
            router.replace("/login");
            return;
          }
        }
        setError("Unable to verify admin session. Please try again.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mounted, accessToken, pathname, router, setRole, clear, tick]);

  const retry = React.useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  return {
    isReady: mounted && !loading && !error && authorized,
    loading: !mounted || loading,
    error,
    adminEmail: email,
    retry,
  };
}
