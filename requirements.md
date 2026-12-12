# NEXLOOP EduTech - Requirements Specification

## 1. Project Overview

**Product:** NEXLOOP EduTech  
**Tagline:** Learn. Intern. Grow.  
**Partnership:** NEXLOOP EduTech + Pinnacle Technologies  
**First Release:** Internship Management Platform

### Core Functionality
Students register for internships, verify email, pay fees in two installments, receive offer letters, and obtain completion certificates. Both organizations jointly issue documents.

### Future Scope (Out of Scope for Phase 1)
- Professional courses
- Course enrollment
- LMS functionality
- Course payments

---

## 2. Technology Stack

| Component | Technology |
|-----------|------------|
| Programming Language | Python 3.11+ |
| Backend Framework | Django 5.x |
| API Framework | Django Ninja |
| Database | PostgreSQL |
| Authentication | JWT (Simple JWT) |
| Background Processing | Celery |
| Message Broker/Cache | Redis |
| Email Service | Brevo SMTP |
| Payment Gateway | Razorpay |
| PDF Generation | ReportLab |
| QR Code Generation | python-qrcode |
| API Documentation | OpenAPI / Swagger |
| Local Development | Docker & Docker Compose |
| Version Control | Git |

---

## 3. Core Features (Phase 1)

### 3.1 Student Registration
- Full name, email, mobile number
- College name (must exist in system)
- Degree, branch, current year/semester
- Graduation year
- Internship domain (must match published program)
- Email verification required before payment

### 3.2 Email Verification
- Secure, expiring tokens
- Backend validation only (no frontend flags)
- Enables first installment payment after verification

### 3.3 Payments
| Installment | Amount | Trigger |
|-------------|--------|---------|
| First | ₹999 | After email verification |
| Second | ₹1,000 | Admin publishes campaign |

- Razorpay integration
- Order creation, signature verification, webhook handling
- Duplicate payment prevention
- Idempotent webhook processing

### 3.4 Internship Programs
- Dynamic management (add, edit, publish/unpublish)
- Domains: Frontend, Backend, Full Stack, Data Science
- Variable pricing and duration per program

### 3.5 College Management
- Add/edit colleges
- Set internship start/end dates per college
- Student registration assigns college schedule

### 3.6 Document Generation
- **Offer Letter:** After first installment payment
- **Completion Certificate:** After second installment payment
- QR codes for public verification
- Unique document IDs with format:
  - Offer Letter: `NXL-PINCL-OL-2026-00001`
  - Certificate: `NXL-PINCL-CC-2026-00001`

### 3.7 Public Verification
- QR code scanning without login
- Returns: student name, document type, domain, issue date, validity status

### 3.8 Authentication & Authorization
- Student accounts
- Admin accounts (Super Admin + future admins)
- Role-based access control
- JWT with refresh tokens

---

## 4. Email Notifications (Brevo SMTP)

1. Email verification link
2. First installment payment confirmation
3. Offer letter generated notification
4. Second installment published notification
5. Second installment payment confirmation
6. Completion certificate generated notification

---

## 5. Python Package Dependencies

```
Django>=5.0,<6.0
django-ninja>=1.0,<2.0
djangorestframework-simplejwt>=5.3,<6.0
psycopg2-binary>=2.9,<3.0
celery>=5.3,<6.0
redis>=5.0,<6.0
django-celery-beat>=2.5,<3.0
razorpay>=1.4,<2.0
reportlab>=4.0,<5.0
qrcode>=7.4,<8.0
Pillow>=10.0,<11.0
python-dotenv>=1.0,<2.0
gunicorn>=21.0,<23.0
django-cors-headers>=4.3,<5.0
```

---

## 6. Environment Variables Required

| Variable | Description |
|----------|-------------|
| `DJANGO_SECRET_KEY` | Django secret key |
| `DEBUG` | Debug mode (True/False) |
| `ALLOWED_HOSTS` | Comma-separated hosts |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `BREVO_SMTP_HOST` | Brevo SMTP host |
| `BREVO_SMTP_PORT` | Brevo SMTP port |
| `BREVO_SMTP_USERNAME` | Brevo SMTP username |
| `BREVO_SMTP_PASSWORD` | Brevo SMTP password |
| `BREVO_EMAIL_FROM` | Sender email address |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook secret |
| `FRONTEND_URL` | Frontend base URL |

---

## 7. Testing Requirements

- Django test framework
- Mocked Razorpay and Brevo services
- No real credentials required for tests
- Coverage for:
  - Registration validation
  - Email verification (valid/expired tokens)
  - Authentication flows
  - Authorization checks
  - Payment verification
  - Webhook handling (including duplicates)
  - Document generation
  - Public verification

---

## 8. Out of Scope

- Assignment submission
- Project management
- LMS functionality
- Course enrollment
- Professional courses
- Multiple batches/cohorts (not discussed)