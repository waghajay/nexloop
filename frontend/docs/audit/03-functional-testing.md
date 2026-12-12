# 03 — Functional Testing

## Registration & Authentication

- [PASS] `/register` validates all 13 fields with Zod v3 (`required_error` + regex + password match) and submits snake_case JSON to `POST /api/v1/auth/register/`.
- [PASS] `/verify-email` verifies token once per mount (`attemptedTokenRef` prevents React StrictMode double-submit `400`).
- [PASS] `/login` authenticates students and admins, routes students to `/student/dashboard` and admins (`403` on `/auth/student/profile/`) to `/admin/dashboard`, and displays `"Invalid credentials"` on `401` without reloading.
- [PASS] `/forgot-password` and `/reset-password` wired end-to-end to `POST /api/v1/auth/forgot-password/` and `POST /api/v1/auth/reset-password/`.
- [PASS] `ChangePasswordForm` wired to `POST /api/v1/auth/change-password/` on both `/student/profile` and `/admin/settings`.

## Student Portal & Payments

- [PASS] Persistent student shell redirects unauthenticated users to `/login?next=<path>`, redirects unverified students to `/verify-email`, and redirects `401`/`403` to `/login`.
- [PASS] First installment Razorpay Checkout (`first-initiate/` → modal → `first-verify/`) verified in live Django logs (`200`).
- [PASS] Razorpay webhook (`POST /api/v1/payments/webhook/`) verified returning `200` after `RAZORPAY_WEBHOOK_SECRET` configuration, handling both `payment.captured` and `payment.failed` and logging payloads.
- [PASS] Failed payment retry resets `failed` `Payment` row in `initiate_first_installment` instead of hitting `(application, installment_type)` unique constraint.
- [PARTIAL] Second installment Razorpay flow (`second-initiate/`, `second-verify/`, college-scoped `SecondInstallmentCampaign`) implemented and compiled; live Razorpay test-mode checkout for 2nd installment not yet run end-to-end after migration.
- [PASS] Offer letter PDF download (`GET /api/v1/documents/download/offer_letter/`) verified in live Django logs (`200 11148`).
- [PARTIAL] Printable receipt summary opens in `ReceiptDialog`; backend PDF receipt endpoint does not exist.

## Public Verification & Admin Portal

- [PASS] `/verify` and `/student/verify` both verified across all 5 states (empty, valid, revoked, 404 not found, network error); fixed backend `500 IntegrityError` on nonexistent document IDs in `apps/documents/api.py`.
- [PASS] Admin shell (`useAdminGuard`) verified: redirects no-token → `/login?next=...`, student (`200` on student profile) → `/student/dashboard`, admin (`403`) → proceeds.
- [PASS] Fixed `api.ts` `isPublic()` substring bug that blocked Bearer auth on `GET /api/v1/admin/colleges/`.
- [PASS] College schedule assignment (`start_date`, `end_date`) wired on `/admin/colleges`.
