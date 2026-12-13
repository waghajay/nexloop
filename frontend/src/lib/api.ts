import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

const PUBLIC_GET_PREFIXES = [
  "/internships",
  "/documents/verify",
];

const PUBLIC_EXACT_GET_PATHS = ["/colleges", "/colleges/"];

const PUBLIC_AUTH_PATHS = [
  "/auth/register/",
  "/auth/login/",
  "/auth/verify-email/",
  "/auth/resend-verification/",
  "/auth/forgot-password/",
  "/auth/reset-password/",
  "/auth/refresh/",
  "/colleges/request/",
];

function isPublic(url?: string, method?: string): boolean {
  if (!url) return false;
  const normalizedMethod = (method ?? "get").toLowerCase();
  if (
    normalizedMethod === "get" &&
    (PUBLIC_EXACT_GET_PATHS.some(
      (p) => url === p || url.startsWith(`${p}?`)
    ) ||
      PUBLIC_GET_PREFIXES.some(
        (p) => url === p || url.startsWith(`${p}/`) || url.startsWith(`${p}?`)
      ))
  ) {
    return true;
  }
  return PUBLIC_AUTH_PATHS.some((p) => url === p || url.startsWith(p));
}

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window === "undefined") return config;
    if (isPublic(config.url, config.method)) return config;
    const token = localStorage.getItem("nexloop-auth");
    if (token) {
      try {
        const parsed = JSON.parse(token) as { state?: { accessToken?: string | null } };
        const access = parsed.state?.accessToken;
        if (access) {
          config.headers.Authorization = `Bearer ${access}`;
        }
      } catch {
        /* ignore malformed */
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(refreshToken: string): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/refresh/`, {
        refresh: refreshToken,
      })
      .then((res) => {
        const data = res.data as { access?: string } | { data?: { access?: string } };
        const newAccess =
          (data as { access?: string }).access ??
          (data as { data?: { access?: string } }).data?.access;
        if (!newAccess) throw new Error("No access in refresh response");
        return newAccess;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isPublic(originalRequest.url, originalRequest.method)
    ) {
      return Promise.reject(error);
    }
    originalRequest._retry = true;

    if (typeof window === "undefined") return Promise.reject(error);

    const raw = localStorage.getItem("nexloop-auth");
    let refresh: string | null = null;
    try {
      const parsed = JSON.parse(raw ?? "{}") as { state?: { refreshToken?: string | null } };
      refresh = parsed.state?.refreshToken ?? null;
    } catch {
      refresh = null;
    }

    if (!refresh) {
      localStorage.removeItem("nexloop-auth");
      window.location.href = "/login";
      return Promise.reject(error);
    }

    try {
      const newAccess = await refreshAccessToken(refresh);

      try {
        const parsed = JSON.parse(localStorage.getItem("nexloop-auth") ?? "{}");
        parsed.state = { ...(parsed.state ?? {}), accessToken: newAccess };
        localStorage.setItem("nexloop-auth", JSON.stringify(parsed));
      } catch {
        /* ignore */
      }

      originalRequest.headers.Authorization = `Bearer ${newAccess}`;
      return api(originalRequest);
    } catch {
      localStorage.removeItem("nexloop-auth");
      window.location.href = "/login";
      return Promise.reject(error);
    }
  }
);

export interface ApiErrorShape {
  detail?: string;
  message?: string;
  code?: string;
  errors?: Record<string, string | string[]>;
}

export function toApiError(err: unknown): ApiErrorShape {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<ApiErrorShape>;
    return (
      axiosErr.response?.data ?? {
        message: axiosErr.message || "Network error",
      }
    );
  }
  return { message: "Unexpected error" };
}