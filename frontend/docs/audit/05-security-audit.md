# 05 — Security Audit

- [PASS] **JWT Authentication & Role Separation:** `JWTAuth` validates Simple JWT access tokens; admin endpoints check `request.auth.role == "admin"` (`403` otherwise); student endpoints check `user.role == "student"` (`403` otherwise).
- [PASS] **Route Guards:** `useStudentGuard` and `useAdminGuard` verify session and role on mount and redirect unauthorized users.
- [PASS] **Payment Integrity:** Razorpay `key` and `order_id` are issued only by backend `*-initiate/`; `amount`/`currency` are omitted from frontend Checkout options to prevent client tampering; payment completion is authoritative only via backend `*-verify/` HMAC-SHA256 verification or `X-Razorpay-Signature` webhook verification (`hmac.compare_digest`).
- [PASS] **Public Verification Privacy:** `GET /api/v1/documents/verify/{document_id}/` requires no auth and returns only `document_id`, `document_type`, `student_name`, `internship_domain`, `issue_date`, `issuing_organizations`, `is_valid`, `revoked`, `revoked_reason` — no email, mobile, college, or payment data.
- [PASS] **XSS & Email Safety:** `render_nexloop_email_html` escapes all dynamic values using `django.utils.html.escape`.
- [PASS] **No Secrets in Frontend or Git:** `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `DJANGO_SECRET_KEY` are backend-only; `frontend/.gitignore` updated to exclude `.env`.
- [PARTIAL] **CORS Configuration:** `backend/config/settings/development.py` sets `CORS_ALLOW_ALL_ORIGINS = True` (acceptable for dev; production must restrict `CORS_ALLOWED_ORIGINS` via `config/settings/production.py`).
- [PARTIAL] **Token Refresh Endpoint:** `/api/v1/auth/refresh/` is called by `frontend/src/lib/api.ts` on `401` but is not mounted in `backend/apps/accounts/api.py` (causes immediate logout/redirect to `/login` when an access token expires).
- [PARTIAL] **Rate Limiting:** No rate limiting is configured on `/auth/login/`, `/auth/forgot-password/`, or `/documents/verify/` at the application layer.
