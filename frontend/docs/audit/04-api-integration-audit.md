# 04 — API Integration Audit

| Feature | Endpoint | Method | Status | Notes |
|---|---|---|---|---|
| Registration | `/api/v1/auth/register/` | `POST` | [PASS] | Live `200` verified |
| Email verification | `/api/v1/auth/verify-email/` | `POST` | [PASS] | Live `200` verified |
| Resend verification | `/api/v1/auth/resend-verification/` | `POST` | [PASS] | Wired |
| Login | `/api/v1/auth/login/` | `POST` | [PASS] | Live `200` / `401` / `403` verified |
| WhoAmI | `/api/v1/auth/whoami/` | `GET` | [PASS] | Live `200` verified |
| Forgot / Reset / Change Password | `/api/v1/auth/{forgot,reset,change}-password/` | `POST` | [PASS] | Implemented in `accounts/api.py` & frontend |
| Token refresh | `/api/v1/auth/refresh/` | `POST` | [NOT IMPLEMENTED] | `api.ts` calls `/auth/refresh/` on 401, which returned `404` in Django logs (Simple JWT refresh route not mounted) |
| Student profile | `/api/v1/auth/student/profile/` | `GET`, `PUT` | [PASS] | Live `200` verified |
| Student dashboard | `/api/v1/dashboard/student/` | `GET` | [PASS] | Live `200` verified; includes `second_installment.eligible` |
| Internship listing | `/api/v1/internships/` | `GET` | [PASS] | Live `200` verified |
| Internship details by slug | `/api/v1/internships/{slug}/` | `GET` | [NOT IMPLEMENTED] | BACKEND DEPENDENCY — `/internships/[slug]` reconstructs from `GET /api/v1/internships/` |
| Colleges list | `/api/v1/colleges/` | `GET` | [PASS] | Live `200` verified |
| Payment history | `/api/v1/payments/history/` | `GET` | [PASS] | Live `200` verified |
| First installment initiate/verify | `/api/v1/payments/first-{initiate,verify}/` | `POST` | [PASS] | Live `200` verified |
| Second installment initiate/verify | `/api/v1/payments/second-{initiate,verify}/` | `POST` | [PASS] | Implemented in `payments/api.py` & frontend |
| Razorpay webhook | `/api/v1/payments/webhook/` | `POST` | [PASS] | Live `200` verified; handles `payment.captured` & `payment.failed` |
| Document download | `/api/v1/documents/download/{document_type}/` | `GET` | [PASS] | Live `200` verified for `offer_letter` |
| Public verification | `/api/v1/documents/verify/{document_id}/` | `GET` | [PASS] | Fixed 404 `IntegrityError`; no auth header sent |
| Notifications | `/api/v1/notifications/`, `/{id}/read/` | `GET`, `POST` | [PASS] | Live `200` verified |
| Admin stats | `/api/v1/dashboard/admin/stats/` | `GET` | [PASS] | Live `200` verified; includes `pending_payments` & `recent_payments` |
| Admin management | `/api/v1/admin/{students,colleges,programs,applications,payments,documents,schedules,audit-logs,accounts}/` | `GET`, `POST` | [PASS] | Implemented in `dashboard/admin_api.py` & wired to all 9 admin pages |
| Admin campaign publish | `/api/v1/payments/admin/campaigns/publish/` | `POST` | [PASS] | Supports `college_id` (college-by-college or global) |
