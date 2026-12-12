# 13 — Dynamic Document Generation Architecture & Verification

**Date:** 2026-12-12  
**Scope:** Backend dynamic PDF generation, immutable snapshots, sequences, triggers, public verification, controlled reissuance, and persistent storage readiness.

---

## 1. Files Created or Modified

- `backend/apps/documents/models.py`
  - Added `"receipt"` to `DocumentSequence.DOCUMENT_TYPE_CHOICES` (`NXL-PINCL-RC-YYYY-00001`).
  - Added `data_snapshot = models.JSONField(default=dict, blank=True)` and `reissued_from = models.ForeignKey("self", ...)` to `Document`.
  - Added `PaymentReceipt` model (`db_table = "payment_receipts"`) with `OneToOneField` to `payments.Payment`, `receipt_number`, `file`, `file_name`, `data_snapshot`, and `issued_at`.
- `backend/apps/documents/migrations/0002_document_data_snapshot_document_reissued_from_and_more.py`
  - Applied cleanly to PostgreSQL.
- `backend/apps/documents/services.py`
  - Refactored into a single reusable A4 ReportLab template per document type (`offer_letter`, `certificate`, `receipt`) shared across all internship domains.
  - Added `build_document_snapshot()` and `build_receipt_snapshot()` to persist immutable issuance snapshots.
  - Updated `generate_document_id()` to use `timezone.now().year` and `DocumentSequence.objects.select_for_update()` inside `transaction.atomic()`.
  - Fixed QR verification URL inside `generate_pdf()` to `{settings.FRONTEND_URL}/verify?id={doc_id}`.
  - Updated Completion Certificate wording to distinguish scheduled internship period (`start_date` to `end_date`) from `issue_date` without inventing unverified completion dates.
  - Added `reissue_document(document_id, reason)` using `select_for_update(of=("self",))` to revoke the prior document and issue a replacement with a new sequence ID linked via `reissued_from`.
  - Added `generate_receipt_for_payment(payment)` for idempotent, persisted Payment Receipt generation.
- `backend/apps/payments/services.py`
  - Updated `process_successful_payment()` to automatically generate and persist a `PaymentReceipt` on every verified payment (`first` and `second`) alongside Offer Letter / Completion Certificate triggers.
- `backend/apps/documents/api.py`
  - Updated `GET /api/v1/documents/receipt/{payment_id}/` to serve the persisted `PaymentReceipt` PDF (with idempotent backfill if a legacy completed payment has no stored receipt).
  - Updated `GET /api/v1/documents/verify/{document_id}/` to read `student_name`, `internship_domain`, `issue_date`, and `issuing_organizations` from `document.data_snapshot` (falling back to live relations only when empty) and never expose private student data.
- `backend/apps/dashboard/admin_api.py`
  - Added `POST /api/v1/admin/documents/{document_id}/reissue/` for admin-controlled revocation and reissuance.
- `backend/config/settings/production.py`
  - Added env-gated S3-compatible persistent object storage (`AWS_STORAGE_BUCKET_NAME`, `AWS_S3_REGION_NAME`, `AWS_S3_ENDPOINT_URL`) via `STORAGES["default"] = "storages.backends.s3boto3.S3Boto3Storage"`.
- `backend/tests/test_dynamic_documents.py`
  - Added end-to-end automated tests for all 3 document types, multiple domains sharing the same template, sequence uniqueness, duplicate webhook idempotency, PDF/QR downloads, snapshot immutability after profile/program edits, public verification privacy, and controlled reissuance.

---

## 2. Document-Generation Architecture

1. **Triggering:**
   - First installment (`₹999`) verified → `process_successful_payment()` generates `PaymentReceipt` (`RC`) + `Offer Letter` (`OL`).
   - Second installment (`₹1,000`) verified → `process_successful_payment()` generates `PaymentReceipt` (`RC`) + `Completion Certificate` (`CC`) regardless of whether the internship end date has passed.
2. **Sequence & Concurrency Safety:**
   - `generate_document_id()` locks `DocumentSequence` via `select_for_update()` inside `transaction.atomic()`.
   - `generate_document_for_application()` locks the `InternshipApplication` row via `select_for_update()`, and `generate_receipt_for_payment()` locks the `Payment` row via `select_for_update()`, preventing duplicate generation on concurrent webhook retries.
3. **Immutability & Verification:**
   - `Document.data_snapshot` and `PaymentReceipt.data_snapshot` freeze all dynamic fields at issuance time.
   - Public verification (`GET /api/v1/documents/verify/{document_id}/`) returns only `document_id`, `document_type`, `student_name`, `internship_domain`, `issue_date`, `issuing_organizations`, `is_valid`, `revoked`, and `revoked_reason`.
4. **Revocation & Reissuance:**
   - `POST /api/v1/admin/documents/{document_id}/revoke/` marks a document invalid with `revoked_at` and `revoked_reason`.
   - `POST /api/v1/admin/documents/{document_id}/reissue/` revokes the old document and issues a new one with a new sequence ID and `reissued_from` reference.

---

## 3. Sample PDFs Generated (Test Data)

Generated via `generate_pdf()` and `generate_receipt_pdf()` using test data:
- `/tmp/nexloop_sample_pdfs/sample_offer_letter.pdf` — 9,999 bytes (`%PDF-1.4`)
- `/tmp/nexloop_sample_pdfs/sample_completion_certificate.pdf` — 10,125 bytes (`%PDF-1.4`)
- `/tmp/nexloop_sample_pdfs/sample_payment_receipt.pdf` — 2,335 bytes (`%PDF-1.4`)

---

## 4. Verification Results

| Check | Result | Notes |
| --- | --- | --- |
| `python manage.py check` | PASS | `System check identified no issues (0 silenced).` |
| `pytest -v` | PASS | `29 passed` (includes 3 new tests in `tests/test_dynamic_documents.py`) |
| `npx tsc --noEmit` | PASS | Exit code `0`, no errors |
| `npm run lint` | PASS | `✔ No ESLint warnings or errors` |

---

## 5. Remaining Production Prerequisites

- Set `AWS_STORAGE_BUCKET_NAME` (and `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_REGION_NAME`, optional `AWS_S3_ENDPOINT_URL`) and install `django-storages` + `boto3` in the production environment so issued PDFs and QR codes persist on S3-compatible object storage rather than ephemeral container filesystems.
