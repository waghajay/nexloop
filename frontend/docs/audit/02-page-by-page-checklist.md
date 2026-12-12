# 02 — Page-by-Page Checklist

| Route | Role / Access | Build Status | Audit Status | Notes |
|---|---|---|---|---|
| `/` | Public | Static (`○`) | [PASS] | Hero, PromoStrip (`₹1,999` / `₹999` / `₹1,000`), Programs, Domains, Partnership, Header, Footer |
| `/internships` | Public | Static (`○`) | [PASS] | Replaced Stage 3 placeholder with live `GET /api/v1/internships/` listing, search, domain filter, loading/empty/error states |
| `/internships/[slug]` | Public | Dynamic (`ƒ`) | [PARTIAL] | Built dynamic detail page; reconstructs from `GET /api/v1/internships/` because `GET /api/v1/internships/{slug}/` does not exist in backend |
| `/verify` | Public | Static (`○`) | [PASS] | Two-column verification, `?id=` auto-verify, all 5 states, no auth header attached |
| `/about` | Public | Static (`○`) | [PASS] | Replaced placeholder with NEXLOOP × Pinnacle Technologies overview |
| `/contact` | Public | Static (`○`) | [PASS] | Replaced placeholder with support email, partner info, and `/verify` link |
| `/login` | Public | Static (`○`) | [PASS] | Fixed `401` interceptor reload bug so `"Invalid credentials"` displays properly |
| `/register` | Public | Static (`○`) | [PASS] | Fixed React 18 `forwardRef` bug in `src/components/ui/input.tsx`; verified in live Django logs (`POST /api/v1/auth/register/ 200`) |
| `/verify-email` | Public | Static (`○`) | [PASS] | Fixed StrictMode double-POST bug with `attemptedTokenRef` |
| `/forgot-password` | Public | Static (`○`) | [PASS] | Implemented RHF + Zod form wired to `POST /api/v1/auth/forgot-password/` |
| `/reset-password` | Public | Static (`○`) | [PASS] | Implemented `?token=` reset flow wired to `POST /api/v1/auth/reset-password/` |
| `/student/dashboard` | Student | Static (`○`) | [PASS] | Stat cards, application/payment panels, 4s pending polling, offer letter/certificate download |
| `/student/applications` | Student | Static (`○`) | [PASS] | Replaced placeholder; reads `GET /api/v1/dashboard/student/`, maps all 9 statuses |
| `/student/payments` | Student | Static (`○`) | [PASS] | Razorpay first & second installment checkout, history table, printable `ReceiptDialog`, 4s pending polling |
| `/student/certificates` | Student | Static (`○`) | [PASS] | Offer letter & completion certificate cards, PDF download, `/verify?id=` links, `QrPlaceholder` |
| `/student/verify` | Student | Static (`○`) | [PASS] | Student-portal document verification page inside student shell |
| `/student/profile` | Student | Static (`○`) | [PASS] | Editable mobile/year/semester + `ChangePasswordForm` |
| `/admin/dashboard` | Admin | Static (`○`) | [PASS] | 5 stat cards, recent registrations & payments, `PublishCampaignDialog` (college-by-college or global) |
| `/admin/students` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/students/` & `/students/{id}/` with search, filters, detail dialog |
| `/admin/colleges` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/colleges/`, `CreateCollegeDialog`, `AssignScheduleDialog`, schedules table |
| `/admin/programs` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/programs/` & `CreateProgramDialog` |
| `/admin/applications` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/applications/` with search & status filters |
| `/admin/payments` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/payments/` with status & installment filters |
| `/admin/documents` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/documents/` with Verify link & Revoke dialog |
| `/admin/reports` | Admin | Static (`○`) | [PASS] | Wired to `GET /api/v1/admin/audit-logs/` with action filters & CSV export |
| `/admin/settings` | Admin | Static (`○`) | [PASS] | Admin account info, `ChangePasswordForm`, admin accounts table & `Add Admin` dialog |
| `/robots.txt` & `/sitemap.xml` | Public | Static (`○`) | [PASS] | Disallows `/student/` & `/admin/` indexing; lists public routes |
