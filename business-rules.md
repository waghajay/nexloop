# NEXLOOP EduTech - Business Rules

## 1. Student Registration Rules

### 1.1 Registration Eligibility
- Student must provide all required fields: full name, email, mobile, college, degree, branch, current year/semester, graduation year, internship domain
- Selected college must exist in the system and be active
- Selected internship program must exist, be published, and have available capacity
- No duplicate registration for the same program (one application per student-program combination)

### 1.2 Registration Process
1. Validate all input fields
2. Check college exists and is active
3. Check program exists, is published, and has capacity
4. Check no duplicate application exists
5. Create User account with role='student'
6. Create StudentProfile with provided details
7. Create InternshipApplication with status='pending'
8. Generate email verification token (secure, expiring)
9. Send verification email via Brevo
10. Do NOT allow payment until email is verified

### 1.3 Verification Token Rules
- Token must be cryptographically secure (use Django's default token generator)
- Token expiration: 24 hours
- Token must be stored in database (not just signed)
- Token can only be used once
- After successful verification: mark email_verified=true, store verification timestamp

---

## 2. Authentication Rules

### 2.1 JWT Configuration
- Access token lifetime: 30 minutes
- Refresh token lifetime: 7 days
- Token algorithm: HS256
- Require fresh token for sensitive operations (payments, profile changes)

### 2.2 Login
- Authenticate by email and password
- Return access and refresh tokens on success
- Track last_login timestamp
- Rate limit: 5 attempts per minute per IP

### 2.3 Password Requirements
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 digit
- Hash using Django's PBKDF2 (default)

---

## 3. Payment Rules

### 3.1 First Installment (₹999)
- **Trigger:** After successful email verification
- **Amount:** ₹999 (fixed, stored as 99900 in paise)
- **Student eligibility:**
  - Email must be verified
  - Application must exist and be in pending/email_verified/first_payment_pending status
  - First installment must NOT already be paid
- **API flow:**
  1. Student requests payment initiation
  2. Backend validates eligibility
  3. Backend creates Razorpay order
  4. Backend returns order details (NOT secret key)
  5. Frontend renders Razorpay checkout
  6. Student completes payment
  7. Backend verifies payment signature (server-side)
  8. Backend processes webhook (idempotent)
  9. On success: update payment status, update application status, create enrollment, generate offer letter

### 3.2 Second Installment (₹1,000)
- **Trigger:** Admin publishes campaign
- **Amount:** ₹1,000 (fixed, stored as 100000 in paise)
- **Admin action:** Super Admin publishes campaign → all active enrollments become eligible
- **Student eligibility:**
  - Must have active enrollment (status='active')
  - Second installment must NOT already be paid
  - Campaign must be published
- **Note:** Do NOT wait for college internship end date

### 3.3 Payment Validation Rules
- Never trust frontend payment success as proof of payment
- Always verify Razorpay signature server-side
- Always process Razorpay webhooks
- Prevent duplicate payments via idempotent webhook processing
- Use database transactions for payment state changes

### 3.4 Razorpay Integration
- **Order creation:** Backend creates order, receives order_id
- **Signature verification:** Verify razorpay_signature using key_secret
- **Webhook handling:**
  - Validate X-Razorpay-Signature header
  - Use payment_id as idempotency key
  - Mark webhook_processed_at after first successful processing
- **Amounts:** Always store and compare in paise (multiply by 100)

### 3.5 Duplicate Payment Prevention
- Database unique constraint on (application, installment_type)
- Check payment status before creating new order
- Idempotent webhook: if payment_id already exists, skip processing

---

## 4. Application & Enrollment Rules

### 4.1 Application Status Flow
```
pending → email_verified → first_payment_pending → first_payment_verified → enrolled
                                                                                  ↓
                                                              second_payment_pending → completed
```

### 4.2 Automatic Approval
- No manual admin approval required
- First installment payment verification automatically:
  1. Updates application status to 'enrolled'
  2. Creates InternshipEnrollment
  3. Captures dates from college schedule (historical record)
  4. Generates offer letter
  5. Sends notification email

### 4.3 Enrollment Status
- `active`: Student is currently in internship
- `completed`: Second installment paid (certificate generated)
- `dropped`: Student dropped out (future use)

---

## 5. College & Program Rules

### 5.1 College Management
- Admins can add/edit colleges
- College cannot be deleted if students exist (PROTECT)
- Setting is_active=False prevents new registrations but keeps historical data

### 5.2 Internship Program Management
- Admins can create programs with custom pricing and duration
- Only published programs visible to students
- Programs can be unpublished (stops new registrations)
- Price changes do not affect existing enrollments (historical pricing preserved in application)

### 5.3 College Schedule
- Each college-program combination can have different start/end dates
- Max students limit (optional, null = unlimited)
- Track enrolled_count for capacity management

---

## 6. Pricing Approach

### 6.1 Confirmed Pricing Structure
The confirmed pricing for NEXLOOP EduTech internships is:

| Installment | Amount | Description |
|-------------|--------|-------------|
| First | ₹999 | Due after email verification |
| Second | ₹1,000 | Due when admin publishes campaign |
| **Total** | **₹1,999** | Complete internship fee |

### 6.2 Historical Pricing Storage
- When a student registers for an internship, the program pricing at that time is **copied** to the InternshipApplication model
- This ensures historical applications retain their original pricing even if the program pricing is later changed
- The Payment records store the actual amount paid

### 6.3 Program Price Editing
- Admins can edit program pricing at any time
- Price edits affect **new** registrations only
- Existing applications and enrollments are **not affected** by price changes
- The system stores the pricing snapshot at registration time (not at payment time)

### 6.4 Future Decision Required
**The current implementation uses fixed amounts (₹999 and ₹1,000) across all programs.**
- Option A: Keep fixed pricing (simplest, matches current requirements)
- Option B: Use program-specific pricing stored in application (more flexible)

The current implementation follows Option A. If program-specific pricing is needed in the future, the application model would need to store:
- `first_installment_amount` (captured at registration)
- `second_installment_amount` (captured at registration)

---

## 7. Document Generation Rules

### 6.1 Document ID Format
- **Offer Letter:** `NXL-PINCL-OL-{YEAR}-{SEQUENCE}`
- **Certificate:** `NXL-PINCL-CC-{YEAR}-{SEQUENCE}`
- SEQUENCE: 5-digit zero-padded (00001, 00002, etc.)
- Year: Actual issue year (not application year)

### 6.2 Document ID Generation
- Use database sequence table (not application count)
- Use `select_for_update()` to prevent race conditions
- Increment sequence within transaction
- Never reuse revoked document IDs

### 6.3 Offer Letter Generation
- **Trigger:** First installment payment verified
- **Contents:**
  - Student name
  - Internship domain
  - Internship start/end dates
  - College name
  - Issuing organizations (NEXLOOP EduTech, Pinnacle Technologies)
  - Document ID
  - Issue date
  - QR code with verification URL

### 6.4 Completion Certificate Generation
- **Trigger:** Second installment payment verified
- **Contents:**
  - Student name
  - Internship domain
  - Issuing organizations
  - Document ID
  - Issue date
  - QR code with verification URL
- **Note:** Do NOT require internship end date to pass

### 6.5 QR Code Generation
- Generate QR code containing: `https://nexloop.com/verify/{document_id}`
- Embed QR code in PDF
- Store QR code image in media folder

### 6.6 Document Storage
- Store in media/documents/{year}/{month}/
- File naming: `{document_type}_{document_id}.pdf`
- Store file path in database

### 6.7 Document Download Authorization
- Only the owning student can download their documents
- Admin can view/download any document
- Public verification is read-only (no download)

---

## 7. Public Verification Rules

### 7.1 Verification Endpoint
- Public access (no authentication)
- GET /api/v1/verify/{document_id}/

### 7.2 Verification Response
- Valid document: Show student name, document type, domain, issue date, validity=true
- Revoked document: Show document info, validity=false, revoked reason
- Invalid ID: Show error (no such document)

### 7.3 Verification Logging
- Log every verification attempt (IP, user agent, result)
- Store in DocumentVerification model

---

## 8. Notification Rules

### 8.1 Email Notifications (Brevo SMTP)
| Trigger | Template | Recipient |
|---------|----------|-----------|
| Registration | verification_email | Student |
| Email Verified | email_verified_success | Student |
| First Payment Success | first_payment_confirmed | Student |
| Offer Letter Generated | offer_letter_ready | Student |
| Second Installment Published | second_installment_available | All eligible students |
| Second Payment Success | second_payment_confirmed | Student |
| Certificate Generated | certificate_ready | Student |
| Password Reset | password_reset | Student/Admin |

### 8.2 Email Sending
- Use Celery for background sending
- Log all emails (EmailLog model)
- Retry failed emails (3 attempts with exponential backoff)
- Do NOT expose SMTP credentials in logs

### 8.3 In-App Notifications
- Create Notification record for each event
- Students can view in dashboard
- Mark as read when viewed

---

## 9. Admin Rules

### 9.1 Admin Roles
- **Super Admin:** Full access, can create other admins
- **Admin:** Standard admin access (future)

### 9.2 Super Admin Privileges
- Publish/unpublish second installment campaign
- Create admin accounts
- View all data
- Access audit logs

### 9.3 Second Installment Campaign
- Only one campaign can be published at a time
- Publishing triggers notification to ALL active enrollments
- Unpublishing prevents NEW payments but doesn't refund existing
- Audit log every publish/unpublish action

---

## 10. Security Rules

### 10.1 API Security
- All student endpoints require JWT authentication
- Admin endpoints require admin role
- Document verification is public
- CORS restricted to frontend domain

### 10.2 Payment Security
- Verify all Razorpay signatures server-side
- Validate webhook signatures
- Never store payment credentials
- Never expose Razorpay secret key

### 10.3 Rate Limiting
- Login: 5 attempts/minute/IP
- Registration: 3 attempts/minute/IP
- Payment initiation: 10 attempts/minute/user
- Password reset: 3 attempts/hour/email

### 10.4 Audit Logging
- Log sensitive admin actions:
  - Second installment publish/unpublish
  - Admin account creation
  - College/program deletion
- Store: user, action, description, old/new values, IP, timestamp

---

## 11. Data Integrity Rules

### 11.1 Database Transactions
- Use transactions for:
  - Payment verification (payment + application + enrollment updates)
  - Document generation (ID sequence + document record + file save)
  - Campaign publish (campaign + notification triggers)

### 11.2 CASCADE Rules
- Delete User → Delete StudentProfile (CASCADE)
- Delete Application → Delete Payments (CASCADE)
- Delete Enrollment → Delete Documents (CASCADE)

### 11.3 PROTECT Rules
- Cannot delete college if students exist
- Cannot delete program if applications exist

---

## 12. Out-of-Scope Rules

The following are explicitly NOT implemented in Phase 1:
- Multiple batches/cohorts
- Professional courses
- Course enrollment
- LMS functionality
- Assignment submission
- Project management
- Refund processing (manual handling only)