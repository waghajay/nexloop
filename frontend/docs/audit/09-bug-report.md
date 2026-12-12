# 09 — Bug Report (Discovered & Resolved During Audit)

| ID | Severity | Feature / Route | Root Cause | Resolution | Status |
|---|---|---|---|---|---|
| BUG-01 | **HIGH** | `/register`, `/login` (`src/components/ui/input.tsx`) | `Input` lacked `React.forwardRef` in React 18, dropping RHF `ref` and causing Zod `required_error` on filled fields | Wrapped `Input` in `React.forwardRef` | **FIXED** |
| BUG-02 | **HIGH** | `/verify-email` (`verify-email-client.tsx`) | React 18 StrictMode double-invoked `useEffect`, causing 2nd `POST /auth/verify-email/` to return `400 Invalid token` | Added `attemptedTokenRef` guard | **FIXED** |
| BUG-03 | **HIGH** | `/login` (`src/lib/api.ts`) | `401` interceptor redirected `window.location.href = "/login"` on `POST /auth/login/`, hiding `"Invalid credentials"` | Excluded public auth paths from `401` refresh/redirect | **FIXED** |
| BUG-04 | **HIGH** | `/admin/colleges` (`src/lib/api.ts`) | `url.includes("/colleges")` matched `/admin/colleges/` and omitted Bearer token (`401 Unauthorized`) | Scoped `isPublic` to `GET` + exact path prefixes | **FIXED** |
| BUG-05 | **HIGH** | `GET /api/v1/documents/verify/{id}/` (`apps/documents/api.py`) | Created `DocumentVerification(document=None)` on missing ID, throwing `500 IntegrityError` | Removed null insert; raises `HttpError(404, "Document not found")` | **FIXED** |
| BUG-06 | **MEDIUM** | All `Card` components (`src/components/ui/card.tsx`) | Tailwind v4 `px-(--card-spacing)` classes ignored by Tailwind v3, leaving 0 padding | Replaced with Tailwind v3 `p-6` / `p-6 pt-0` | **FIXED** |
| BUG-07 | **MEDIUM** | `/internships`, `/internships/[slug]`, `/about`, `/contact`, footer | Placeholder pages and placeholder footer contact text (`hello@nexloop.example`) | Implemented real pages, footer links, `robots.ts`, `sitemap.ts` | **FIXED** |
| BUG-08 | **MEDIUM** | `/forgot-password`, `/reset-password`, password update | Placeholder forgot-password page and missing backend reset/change endpoints | Implemented Django + Next.js forgot, reset, and change password flows | **FIXED** |
| BUG-09 | **MEDIUM** | `POST /api/v1/auth/refresh/` (`backend/apps/accounts/api.py`) | Frontend `api.ts` calls `/auth/refresh/` on expired JWT `401`, which returns `404` | **OPEN (Backend)** — mount Simple JWT token refresh endpoint | **OPEN** |
| BUG-10 | **LOW** | `GET /api/v1/internships/{slug}/` & `ProgramOut` | No single-program slug endpoint or `description` in `ProgramOut` | **OPEN (Backend)** — frontend reconstructs from list | **OPEN** |
