# NEXLOOP EduTech - System Design

## 1. Architecture Overview

NEXLOOP EduTech backend uses a modular Django project with Django Ninja for REST APIs, following a clean separation of concerns.

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Separate)                      │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTPS
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Nginx (Production)                         │
│                    (SSL Termination / Load Balancer)            │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Django Application                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   Django    │  │   Django    │  │      Celery Workers     │ │
│  │   Ninja     │  │   ORM       │  │  (Email, PDF Generation)│ │
│  │   APIs      │  │             │  │                         │ │
│  └──────┬──────┘  └──────┬──────┘  └───────────┬─────────────┘ │
│         │                │                      │               │
│         │         ┌──────┴──────┐               │               │
│         │         │             │               │ Redis         │
│         └────────►│ PostgreSQL  │◄──────────────┘ (Broker)      │
│                   │             │                              │
│                   └─────────────┘                              │
└─────────────────────────────────────────────────────────────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
       ┌────────────┐  ┌──────────────┐  ┌──────────────┐
       │   Brevo    │  │   Razorpay   │  │   External   │
       │   SMTP     │  │   Gateway    │  │   Storage    │
       │  (Email)   │  │  (Payments)  │  │   (Future)   │
       └────────────┘  └──────────────┘  └──────────────┘
```

### 1.2 Modular Application Structure

```
backend/
├── config/                      # Django project configuration
│   ├── settings/
│   │   ├── __init__.py
│   │   ├── base.py             # Common settings
│   │   ├── development.py      # Dev-specific settings
│   │   └── production.py       # Production settings
│   ├── __init__.py
│   ├── urls.py                 # Main URL routing
│   ├── api.py                  # Django Ninja API setup
│   ├── celery.py               # Celery configuration
│   └── asgi.py                 # ASGI configuration
│
├── apps/                       # Django applications
│   ├── accounts/              # User authentication & profiles
│   ├── colleges/              # College management
│   ├── internships/           # Internship programs & domains
│   ├── applications/          # Internship applications
│   ├── payments/              # Payment processing
│   ├── documents/             # Offer letters & certificates
│   ├── notifications/         # Email notifications
│   ├── dashboard/             # Dashboard APIs
│   └── audit_logs/            # Audit logging
│
├── templates/                  # HTML/Email templates
│   ├── emails/
│   ├── offer_letters/
│   └── certificates/
│
├── media/                     # Uploaded files (offer letters, certificates)
├── requirements/              # Python requirements files
├── tests/                     # Test suite
├── manage.py
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 2. Technology Component Design

### 2.1 Django + Django Ninja Integration

- **Django** handles ORM, migrations, authentication backends, and project settings
- **Django Ninja** provides REST API layer with schema validation
- Custom JWT authentication middleware integrates Simple JWT with Ninja
- OpenAPI/Swagger auto-generated at `/api/docs`

### 2.2 Authentication Flow

```
┌──────────┐    ┌─────────────┐    ┌──────────────┐    ┌──────────┐
│  Student │    │  Login API  │    │  JWT Token   │    │ Protected│
│          │───►│  /auth/login│───►│  Generation  │───►│  API     │
│          │    │             │    │  (Access +   │    │ Endpoints│
│          │    │             │    │   Refresh)   │    │          │
└──────────┘    └─────────────┘    └──────────────┘    └──────────┘
```

- Access token: 30 minutes
- Refresh token: 7 days
- Token refresh via `/auth/refresh/`

### 2.3 Payment Processing Flow

```
┌──────────┐    ┌─────────────┐    ┌──────────────┐    ┌──────────┐
│  Student │    │ Create Order│    │  Razorpay    │    │ Verify   │
│          │───►│    API      │───►│   Checkout   │───►│ Payment  │
│          │    │             │    │   Page       │    │ Signature│
└──────────┘    └─────────────┘    └──────────────┘    └──────────┘
                                                          │
                                                          ▼
                                               ┌──────────────────┐
                                               │  Webhook Handler │
                                               │  (Idempotent)    │
                                               └────────┬─────────┘
                                                        │
                    ┌───────────────────────────────────┼────────────────┐
                    │                   ┌───────────────┴───────────────┐│
                    ▼                   ▼                               ▼│
            ┌────────────┐      ┌──────────────┐              ┌────────────┐
            │  Approve   │      │   Generate   │              │   Send     │
            │Application │      │ Offer Letter │              │   Email    │
            └────────────┘      └──────────────┘              └────────────┘
```

### 2.4 Celery Task Design

| Task | Trigger | Description |
|------|---------|-------------|
| `send_verification_email` | Student registration | Send email verification link |
| `send_payment_confirmation` | Verified payment | Send payment success email |
| `generate_offer_letter` | First installment paid | Generate PDF and send email |
| `generate_certificate` | Second installment paid | Generate PDF and send email |
| `send_second_installment_notification` | Admin publishes campaign | Notify all eligible students |

### 2.5 Document Generation Pipeline

```
Payment Verified ──► Generate Document ID ──► Create PDF with ReportLab
       │                    │                       │
       │                    │                       │
       ▼                    ▼                       ▼
  Update Status      Lock & Increment         Add QR Code
                     Sequence                 with Verify URL
                        │                        │
                        └────────┬───────────────┘
                                 ▼
                          Save to Media
                                 │
                                 ▼
                          Store in Database
                                 │
                                 ▼
                          Trigger Email Task
```

---

## 3. Docker Configuration

### 3.1 Services

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: nexloop
      POSTGRES_USER: nexloop
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U nexloop"]
      interval: 10s

  redis:
    image: redis:7-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s

  web:
    build: .
    command: gunicorn config.asgi:application
    volumes:
      - ./media:/app/media
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy

  celery:
    build: .
    command: celery -A config worker -l info
    volumes:
      - ./media:/app/media
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy

  celery-beat:
    build: .
    command: celery -A config beat -l info
    depends_on:
      redis:
        condition: service_healthy
```

---

## 4. Security Design

### 4.1 API Security

- All student endpoints require JWT authentication
- Admin endpoints require admin role check
- Public endpoints (document verification) are unauthenticated
- CORS configured for frontend domain only

### 4.2 Payment Security

- Razorpay signature verification on all payment responses
- Webhook secret validation
- Idempotent webhook processing (use payment_order_id as key)
- Never trust frontend payment success callbacks

### 4.3 Data Security

- Passwords hashed with Django's PBKDF2
- JWT tokens signed with Django secret key
- No sensitive data in logs
- Environment variables for all secrets

---

## 5. Design Decisions & Trade-offs

### 5.1 Database Choice: PostgreSQL

- **Why:** ACID compliance, foreign keys, JSON fields, robust indexing
- **Trade-off:** Requires Docker container (not SQLite)

### 5.2 Django Ninja over DRF

- **Why:** Schema validation, OpenAPI auto-generation, cleaner API code
- **Trade-off:** Less community resources than DRF

### 5.3 Celery for Background Tasks

- **Why:** Reliable async processing, retry mechanism, task scheduling
- **Trade-off:** Additional complexity (Redis, workers)

### 5.4 Local Media Storage Initially

- **Why:** Simpler development, can add S3 later
- **Trade-off:** Need to handle media in Docker volumes

### 5.5 Single Sequence for Document IDs

- **Why:** Ensures uniqueness across all documents
- **Trade-off:** Requires database locking for concurrent requests
- **Mitigation:** Use `select_for_update()` with transaction

---

## 6. Scalability Considerations

- Stateless API (JWT authentication)
- Database connection pooling via PostgreSQL
- Redis for caching and Celery broker
- Media storage can migrate to S3
- Celery workers can scale horizontally

---

## 7. Future-Proofing

- Modular app structure for easy feature additions
- Separate apps for logical domains
- Environment-based configuration
- Document templates in templates/ directory
- No hardcoded business logic in models