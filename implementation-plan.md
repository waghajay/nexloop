# NEXLOOP EduTech - Implementation Plan

## Phase Overview

| Phase | Description | Key Deliverables |
|-------|-------------|------------------|
| 0 | Requirements & Architecture | Specification documents |
| 1 | Project Foundation | Django project, Docker, JWT, API docs |
| 2 | Accounts & Authentication | User models, registration, login, email verification |
| 3 | Colleges & Internship Programs | CRUD for colleges, programs, schedules |
| 4 | Applications & Enrollments | Application flow, enrollment creation |
| 5 | Payment System | Razorpay integration, webhooks, idempotency |
| 6 | Documents & Verification | Offer letters, certificates, QR codes, public verification |
| 7 | Notifications | Email templates, Celery tasks, in-app notifications |
| 8 | Admin & Dashboard APIs | Student dashboard, admin endpoints |
| 9 | Integration & Testing | Full integration, security, final testing |

---

## Phase 1: Project Foundation

**Duration:** 2-3 days  
**Goal:** Establish working development environment

### Tasks

1.1 Initialize Django 5.x project
- Create `backend/` directory structure
- Configure `settings/base.py`, `development.py`, `production.py`
- Set up Django Ninja in `api.py`

1.2 Configure PostgreSQL
- Set up database connection
- Create migration files for initial setup

1.3 Configure Environment Variables
- Create `.env.example`
- Document all required variables

1.4 Configure JWT Authentication
- Install Simple JWT
- Create custom authentication for Django Ninja
- Configure token lifetimes

1.5 Configure Redis & Celery
- Set up Redis connection
- Configure Celery beat and workers
- Create initial task structure

1.6 Configure Docker Compose
- PostgreSQL service
- Redis service
- Web service (Django)
- Celery worker service
- Celery beat service

1.7 Health Check & API Docs
- Add `/health/` endpoint
- Configure Swagger UI at `/api/docs/`

1.8 Basic Tests
- Test environment setup
- Test health endpoint

### Files to Create
```
backend/
├── config/
│   ├── __init__.py
│   ├── settings/
│   │   ├── __init__.py
│   │   ├── base.py
│   │   ├── development.py
│   │   └── production.py
│   ├── urls.py
│   ├── api.py
│   ├── celery.py
│   └── asgi.py
├── manage.py
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── tests/
    └── test_environment.py
```

---

## Phase 2: Accounts & Authentication

**Duration:** 3-4 days  
**Goal:** User management and authentication

### Tasks

2.1 User Model
- Extend AbstractBaseUser
- Add role field (student/admin)
- Create UserManager

2.2 Student Profile Model
- One-to-one with User
- Academic fields (college, degree, branch, etc.)
- Email verification fields

2.3 Admin Profile Model
- One-to-one with User
- Admin level field

2.4 Student Registration API
- Validation rules
- Duplicate check
- Create user + profile + application
- Send verification email

2.5 Email Verification
- Generate secure token
- Verify token endpoint
- Update verification status

2.6 Authentication APIs
- Login endpoint
- JWT token management
- Refresh token endpoint

2.7 Password Management
- Password reset request
- Password reset confirm
- Password validation

### Files to Create/Modify
```
apps/
├── accounts/
│   ├── __init__.py
│   ├── models.py          # User, StudentProfile, AdminProfile
│   ├── managers.py        # UserManager
│   ├── schemas.py         # Ninja schemas
│   ├── api.py             # Auth endpoints
│   ├── auth.py            # JWT auth backend
│   └── tests/
│       ├── test_models.py
│       ├── test_registration.py
│       ├── test_auth.py
│       └── test_email_verification.py
```

---

## Phase 3: Colleges & Internship Programs

**Duration:** 2-3 days  
**Goal:** Core data management

### Tasks

3.1 College Model & API
- CRUD operations
- Unique constraints

3.2 Internship Program Model & API
- CRUD operations
- Domain management
- Published/unpublished status

3.3 College Internship Schedule
- Link college + program + dates
- Capacity management
- Enrollment counting

3.4 Initial Data Seeding
- Default internship domains
- Sample colleges

### Files to Create/Modify
```
apps/
├── colleges/
│   ├── models.py          # College
│   ├── schemas.py
│   ├── api.py
│   └── tests/
│       └── test_colleges.py
├── internships/
│   ├── models.py          # InternshipProgram, CollegeInternshipSchedule
│   ├── schemas.py
│   ├── api.py
│   └── tests/
│       └── test_programs.py
```

---

## Phase 4: Applications & Enrollments

**Duration:** 2-3 days  
**Goal:** Application lifecycle management

### Tasks

4.1 Application Model
- Link student, program, college
- Status field and transitions
- Historical data capture

4.2 Application APIs
- Create application (via registration)
- View application status
- Status transition logic

4.3 Enrollment Model
- Link to approved application
- Capture dates at enrollment time
- Status management

4.4 Automatic Enrollment Creation
- Trigger on first payment verified
- Create enrollment record
- Update application status

### Files to Create/Modify
```
apps/
├── applications/
│   ├── models.py          # InternshipApplication
│   ├── schemas.py
│   ├── api.py
│   ├── services.py        # Application service logic
│   └── tests/
│       └── test_applications.py
├── internships/
│   └── models.py          # Add InternshipEnrollment
```

---

## Phase 5: Payment System

**Duration:** 4-5 days  
**Goal:** Complete payment integration

### Tasks

5.1 Payment Model
- Track payments per application
- Razorpay fields
- Status management

5.2 First Installment Flow
- Create Razorpay order
- Verify payment signature
- Update payment status

5.3 Webhook Handler
- Validate Razorpay signature
- Idempotent processing
- Update application/enrollment

5.4 Second Installment Campaign
- Campaign model
- Publish/unpublish endpoint
- Audit logging

5.5 Second Installment Payment
- Eligibility check
- Order creation
- Verification
- Certificate trigger

5.6 Payment Security
- Signature verification
- Duplicate prevention
- Transaction handling

### Files to Create/Modify
```
apps/
├── payments/
│   ├── models.py          # Payment, SecondInstallmentCampaign
│   ├── schemas.py
│   ├── api.py
│   ├── services.py        # Payment service logic
│   ├── razorpay_client.py # Razorpay wrapper
│   ├── webhooks.py        # Webhook handler
│   └── tests/
│       ├── test_payments.py
│       ├── test_webhooks.py
│       └── test_idempotency.py
```

---

## Phase 6: Documents & Verification

**Duration:** 3-4 days  
**Goal:** Generate and verify documents

### Tasks

6.1 Document Sequence Model
- Separate sequences for offer letters and certificates
- Thread-safe increment

6.2 Document Model
- Store document metadata
- File and QR code paths

6.3 Offer Letter Generation
- PDF template
- Dynamic data population
- QR code generation

6.4 Completion Certificate Generation
- PDF template
- Dynamic data population
- QR code generation

6.5 Document Download
- Authorized download endpoint
- File streaming

6.6 Public Verification API
- Document lookup
- Validation response
- Logging

6.7 Document Revocation
- Mark as invalid
- Store revocation reason

### Files to Create/Modify
```
apps/
├── documents/
│   ├── models.py          # Document, DocumentSequence, DocumentVerification
│   ├── schemas.py
│   ├── api.py
│   ├── services.py        # Document generation service
│   ├── generators.py      # PDF generation
│   ├── templates/         # PDF templates
│   └── tests/
│       ├── test_document_generation.py
│       ├── test_verification.py
│       └── test_concurrency.py
```

---

## Phase 7: Notifications

**Duration:** 2-3 days  
**Goal:** Email and in-app notifications

### Tasks

7.1 Email Configuration
- Brevo SMTP setup
- Email backend configuration

7.2 Email Templates
- Verification email
- Payment confirmations
- Offer letter/certificate notifications
- Password reset

7.3 Celery Email Tasks
- Async email sending
- Retry logic
- Error handling

7.4 Email Logging
- Track sent emails
- Success/failure status

7.5 In-App Notifications
- Notification model
- Create on events
- Read status

### Files to Create/Modify
```
apps/
├── notifications/
│   ├── models.py          # Notification, EmailLog
│   ├── tasks.py           # Celery email tasks
│   ├── services.py        # Email service
│   ├── templates/         # Email templates
│   └── tests/
│       └── test_emails.py
```

---

## Phase 8: Admin & Dashboard APIs

**Duration:** 3-4 days  
**Goal:** Complete API surface

### Tasks

8.1 Student Dashboard API
- Summary endpoint
- Application status
- Payment status
- Document availability

8.2 Admin Dashboard API
- Statistics (students, revenue, etc.)
- Recent activity

8.3 Admin Student Management
- List students
- View student details
- Filter/search

8.4 Admin Payment Management
- List payments
- Payment details

8.5 Admin Reports
- Student CSV export
- Payment CSV export

8.6 Audit Logging
- Track admin actions
- Log model
- Log viewing

8.7 Admin Account Management
- Create admin accounts (Super Admin only)

### Files to Create/Modify
```
apps/
├── dashboard/
│   ├── schemas.py
│   ├── api.py
│   └── tests/
│       └── test_dashboard.py
├── audit_logs/
│   ├── models.py
│   ├── middleware.py
│   └── api.py
```

---

## Phase 9: Integration & Testing

**Duration:** 3-4 days  
**Goal:** Production-ready backend

### Tasks

9.1 Integration Tests
- End-to-end student flow
- End-to-end admin flow
- Payment flow

9.2 Security Tests
- Permission checks
- Authorization tests
- SQL injection prevention
- XSS prevention

9.3 Performance Tests
- Database query optimization
- Index verification
- Load testing preparation

9.4 Configuration Review
- Production settings
- Security settings
- CORS configuration

9.5 Docker Deployment
- Multi-stage Dockerfile
- Docker Compose production-ready
- Health checks

9.6 Documentation
- API documentation review
- README update
- Deployment guide

---

## Implementation Dependencies

```
Phase 1  → Phase 2
Phase 2  → Phase 3
Phase 3  → Phase 4
Phase 4  → Phase 5
Phase 5  → Phase 6
Phase 6  → Phase 7
Phase 7  → Phase 8
Phase 8  → Phase 9
```

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Payment concurrency | Use database transactions, idempotent webhooks |
| Document ID collision | Use select_for_update() and transactions |
| Email delivery failures | Celery with retry, error logging |
| Test dependencies | Mock Razorpay and Brevo |
| Django Ninja + JWT | Custom authentication middleware |

---

## Success Criteria

- [ ] All APIs documented and tested
- [ ] Payment flow works with test credentials
- [ ] Documents generate correctly with QR codes
- [ ] Public verification works
- [ ] Emails send successfully (mocked in tests)
- [ ] Docker environment runs successfully
- [ ] Test suite passes
- [ ] No security vulnerabilities