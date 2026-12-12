"use client";

/**
 * This hook renders application data from `GET /api/v1/dashboard/student/`.
 * If the backend later ships a dedicated `GET /api/v1/students/applications/`
 * endpoint (for multi-application students), switch this hook to that endpoint
 * and support a list. Until then, one application per student is assumed per
 * the business rules.
 */
import * as React from "react";
import { StudentService } from "@/services/student-service";
import type { StudentDashboardData } from "@/types/student";

export function useApplication() {
  const [data, setData] = React.useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await StudentService.getDashboard();
      setData(res);
    } catch {
      setError("Could not load your application. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, reload: load };
}
