"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import { StudentService } from "@/services/student-service";
import { useAuthStore } from "@/store/auth-store";
import type { StudentProfile } from "@/types/auth";

export interface UseStudentGuardResult {
  isReady: boolean;
  loading: boolean;
  error: string | null;
  profile: StudentProfile | null;
  retry: () => void;
}

export function useStudentGuard(): UseStudentGuardResult {
  const router = useRouter();
  const pathname = usePathname();
  const accessToken = useAuthStore((s) => s.accessToken);
  const storedProfile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const clear = useAuthStore((s) => s.clear);

  const [mounted, setMounted] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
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
      .then((profile) => {
        if (cancelled) return;
        setProfile(profile);
        if (profile.email_verified === false) {
          router.replace(
            `/verify-email?email=${encodeURIComponent(profile.email)}`
          );
          return;
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (axios.isAxiosError(err)) {
          const status = err.response?.status;
          if (status === 403 || status === 401) {
            clear();
            router.replace("/login");
            return;
          }
        }
        setError("Unable to verify your student session. Please try again.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mounted, accessToken, pathname, router, setProfile, clear, tick]);

  const retry = React.useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  const isReady = mounted && !loading && !error && Boolean(storedProfile?.email_verified);

  return {
    isReady,
    loading: !mounted || loading,
    error,
    profile: storedProfile,
    retry,
  };
}
