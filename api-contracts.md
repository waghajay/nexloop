# NEXLOOP EduTech - API Contracts

## 1. API Overview

- **Base URL:** `/api/v1/`
- **Documentation:** `/api/docs/` (Swagger UI)
- **Authentication:** JWT Bearer tokens
- **Content-Type:** `application/json`

### Authentication Headers

```
Authorization: Bearer <access_token>
Refresh-Token: <refresh_token>
```

### Standard Response Format

**Success:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  },
  "details": {}
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Validation Error |
| 500 | Internal Server Error |

---

## 2. Public APIs

### 2.1 Document Verification

**GET** `/api/v1/verify/{document_id}/`

Verifies a document by ID (offer letter or certificate).

**Response (200):**
```json
{
  "success": true,
  "data": {
    "document_id": "NXL-PINCL-OL-2026-00001",
    "document_type": "offer_letter",
    "student_name": "John Doe",
    "internship_domain": "Backend Development",
    "issue_date": "2026-01-15",
    "issuing_organizations": ["NEXLOOP EduTech", "Pinnacle Technologies"],
    "is_valid": true,
    "verification_id": "V-2026-00001"
  }
}
```

**Response (404 - Invalid):**
```json
{
  "success": false,
  "error": {
    "code": "DOCUMENT_NOT_FOUND",
    "message": "No document found with this ID"
  }
}
```

**Response (200 - Revoked):**
```json
{
  "success": true,
  "data": {
    "document_id": "NXL-PINCL-OL-2026-00001",
    "document_type": "offer_letter",
    "is_valid": false,
    "revoked": true,
    "revoked_at": "2026-02-01",
    "revoked_reason": "Duplicate certificate issued"
  }
}
```

---

## 3. Authentication APIs

### 3.1 Student Registration

**POST** `/api/v1/auth/register/`

**Request:**
```json
{
  "email": "student@example.com",
  "password": "SecurePassword123!",
  "first_name": "John",
  "last_name": "Doe",
  "mobile_number": "+919876543210",
  "college_id": 1,
  "degree": "B.Tech",
  "branch": "Computer Science",
  "current_year": 3,
  "current_semester": 6,
  "graduation_year": 2026,
  "internship_program_id": 1
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user_id": "uuid",
    "email": "student@example.com",
    "message": "Registration successful. Please verify your email."
  }
}
```

**Validation Rules:**
- Email: valid format, unique
- Password: min 8 chars, 1 uppercase, 1 lowercase, 1 digit
- Mobile: valid Indian format (+91...)
- College exists and is active
- Internship program exists, published, and has available capacity
- No duplicate application for same program

### 3.2 Email Verification

**POST** `/api/v1/auth/verify-email/`

**Request:**
```json
{
  "token": "abc123xyz..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Email verified successfully",
    "can_pay_first_installment": true
  }
}
```

**Response (400):**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Verification token is invalid or expired"
  }
}
```

### 3.3 Login

**POST** `/api/v1/auth/login/`

**Request:**
```json
{
  "email": "student@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "access": "eyJ0eXAiOiJKV1Q...",
    "refresh": "eyJ0eXAiOiJKV1Q...",
    "user": {
      "id": "uuid",
      "email": "student@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "role": "student"
    }
  }
}
```

### 3.4 Refresh Token

**POST** `/api/v1/auth/refresh/`

**Request:**
```json
{
  "refresh": "eyJ0eXAiOiJKV1Q..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "access": "new_access_token..."
  }
}
```

### 3.5 Password Reset Request

**POST** `/api/v1/auth/password-reset-request/`

**Request:**
```json
{
  "email": "student@example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "If the email exists, a password reset link has been sent"
  }
}
```

### 3.6 Password Reset Confirm

**POST** `/api/v1/auth/password-reset-confirm/`

**Request:**
```json
{
  "token": "abc123xyz...",
  "new_password": "NewSecurePassword123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Password reset successful"
  }
}
```

---

## 4. Student APIs

*All Student APIs require authentication*

### 4.1 Get Profile

**GET** `/api/v1/students/profile/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user_id": "uuid",
    "email": "student@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "mobile_number": "+919876543210",
    "college": {
      "id": 1,
      "name": "IIT Delhi",
      "code": "IIT-DEL"
    },
    "degree": "B.Tech",
    "branch": "Computer Science",
    "current_year": 3,
    "current_semester": 6,
    "graduation_year": 2026,
    "email_verified": true,
    "email_verified_at": "2026-01-10T10:00:00Z"
  }
}
```

### 4.2 Update Profile

**PUT** `/api/v1/students/profile/`

**Request:**
```json
{
  "mobile_number": "+919876543211",
  "current_year": 4,
  "current_semester": 7
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Profile updated successfully"
  }
}
```

*Note: Email, college, degree, branch, graduation_year cannot be changed after application submission.*

### 4.3 Get My Application

**GET** `/api/v1/students/application/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "internship_program": {
      "id": 1,
      "title": "Backend Development Internship",
      "domain": "Backend Development",
      "duration_weeks": 12
    },
    "college": {
      "id": 1,
      "name": "IIT Delhi"
    },
    "status": "enrolled",
    "created_at": "2026-01-05T10:00:00Z",
    "updated_at": "2026-01-15T14:30:00Z"
  }
}
```

### 4.4 Get My Enrollment

**GET** `/api/v1/students/enrollment/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "internship_program": {
      "id": 1,
      "title": "Backend Development Internship",
      "domain": "Backend Development",
      "duration_weeks": 12
    },
    "start_date": "2026-01-15",
    "end_date": "2026-04-15",
    "status": "active",
    "created_at": "2026-01-15T14:30:00Z"
  }
}
```

### 4.5 Initiate First Installment Payment

**POST** `/api/v1/students/payments/first-initiate/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "order_id": "order_abc123",
    "amount": 99900,  # in paise
    "currency": "INR",
    "application_id": 1,
    "razorpay_key": "rzp_test_xxx"
  }
}
```

**Response (400 - Not eligible):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_ELIGIBLE",
    "message": "Please verify your email before making payment"
  }
}
```

### 4.6 Verify First Installment Payment

**POST** `/api/v1/students/payments/first-verify/`

**Request:**
```json
{
  "razorpay_order_id": "order_abc123",
  "razorpay_payment_id": "pay_xyz789",
  "razorpay_signature": "sig_abc123..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Payment verified successfully",
    "application_status": "enrolled",
    "offer_letter_available": true
  }
}
```

### 4.7 Check Second Installment Eligibility

**GET** `/api/v1/students/payments/second-eligibility/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "eligible": true,
    "amount": 100000,  # in paise
    "campaign_published": true,
    "already_paid": false
  }
}
```

### 4.8 Initiate Second Installment Payment

**POST** `/api/v1/students/payments/second-initiate/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "order_id": "order_def456",
    "amount": 100000,  # in paise
    "currency": "INR",
    "application_id": 1,
    "razorpay_key": "rzp_test_xxx"
  }
}
```

### 4.9 Verify Second Installment Payment

**POST** `/api/v1/students/payments/second-verify/`

**Request:**
```json
{
  "razorpay_order_id": "order_def456",
  "razorpay_payment_id": "pay_ghi789",
  "razorpay_signature": "sig_def456..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Payment verified successfully",
    "application_status": "completed",
    "certificate_available": true
  }
}
```

### 4.10 Get Payment History

**GET** `/api/v1/students/payments/history/`

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "installment_type": "first",
      "amount": "999.00",
      "status": "completed",
      "razorpay_payment_id": "pay_xyz789",
      "created_at": "2026-01-15T14:30:00Z"
    },
    {
      "id": 2,
      "installment_type": "second",
      "amount": "1000.00",
      "status": "completed",
      "razorpay_payment_id": "pay_ghi789",
      "created_at": "2026-03-01T10:00:00Z"
    }
  ]
}
```

### 4.11 Download Offer Letter

**GET** `/api/v1/students/documents/offer-letter/`

**Response (200):** Returns PDF file with headers:
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="offer_letter_NXL-PINCL-OL-2026-00001.pdf"
```

### 4.12 Download Completion Certificate

**GET** `/api/v1/students/documents/certificate/`

**Response (200):** Returns PDF file

### 4.13 Get Notifications

**GET** `/api/v1/students/notifications/`

**Query Parameters:**
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "title": "Payment Successful",
        "message": "Your first installment payment was successful",
        "is_read": false,
        "created_at": "2026-01-15T14:30:00Z"
      }
    ],
    "total": 1,
    "page": 1,
    "page_size": 20
  }
}
```

### 4.14 Mark Notification Read

**POST** `/api/v1/students/notifications/{id}/read/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Notification marked as read"
  }
}
```

### 4.15 Student Dashboard

**GET** `/api/v1/students/dashboard/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "profile": {
      "name": "John Doe",
      "email": "student@example.com",
      "email_verified": true
    },
    "application": {
      "status": "enrolled",
      "program": "Backend Development Internship",
      "start_date": "2026-01-15",
      "end_date": "2026-04-15"
    },
    "payments": {
      "first_installment": {
        "status": "completed",
        "amount": "₹999",
        "paid_at": "2026-01-15"
      },
      "second_installment": {
        "status": "pending",
        "amount": "₹1,000"
      }
    },
    "documents": {
      "offer_letter": {
        "available": true,
        "document_id": "NXL-PINCL-OL-2026-00001"
      },
      "certificate": {
        "available": false,
        "document_id": null
      }
    },
    "unread_notifications": 2
  }
}
```

---

## 5. Admin APIs

*All Admin APIs require authentication and admin role*

### 5.1 Admin Dashboard Stats

**GET** `/api/v1/admin/dashboard/stats/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_students": 150,
    "total_applications": 180,
    "total_enrollments": 120,
    "completed_internships": 95,
    "total_revenue": 215850,  # in ₹
    "revenue_this_month": 45000,
    "pending_payments": 5,
    "recent_applications": [
      {
        "id": 180,
        "student_name": "Jane Smith",
        "program": "Backend Development",
        "status": "pending",
        "created_at": "2026-01-20T10:00:00Z"
      }
    ]
  }
}
```

### 5.2 List Students

**GET** `/api/v1/admin/students/`

**Query Parameters:**
- `page`: Page number
- `page_size`: Items per page
- `search`: Search by name/email
- `status`: Filter by application status
- `college_id`: Filter by college

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "John Doe",
        "email": "student@example.com",
        "mobile": "+919876543210",
        "college": "IIT Delhi",
        "program": "Backend Development",
        "application_status": "enrolled",
        "enrollment_status": "active",
        "first_payment": "completed",
        "second_payment": "pending",
        "created_at": "2026-01-05T10:00:00Z"
      }
    ],
    "total": 150,
    "page": 1,
    "page_size": 20
  }
}
```

### 5.3 Get Student Details

**GET** `/api/v1/admin/students/{id}/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user_id": "uuid",
    "profile": {
      "email": "student@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "mobile_number": "+919876543210",
      "college": "IIT Delhi",
      "degree": "B.Tech",
      "branch": "Computer Science",
      "current_year": 3,
      "current_semester": 6,
      "graduation_year": 2026,
      "email_verified": true,
      "email_verified_at": "2026-01-10T10:00:00Z"
    },
    "application": {
      "id": 1,
      "internship_program": "Backend Development",
      "college": "IIT Delhi",
      "status": "enrolled",
      "created_at": "2026-01-05T10:00:00Z"
    },
    "payments": [
      {
        "installment_type": "first",
        "amount": "999.00",
        "status": "completed",
        "paid_at": "2026-01-15T14:30:00Z"
      }
    ],
    "documents": [
      {
        "document_type": "offer_letter",
        "document_id": "NXL-PINCL-OL-2026-00001",
        "issued_at": "2026-01-15T14:30:00Z",
        "is_valid": true
      }
    ]
  }
}
```

### 5.4 List Colleges

**GET** `/api/v1/admin/colleges/`

**Query Parameters:**
- `search`: Search by name/code
- `is_active`: Filter by active status

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "name": "IIT Delhi",
        "code": "IIT-DEL",
        "city": "Delhi",
        "state": "Delhi",
        "is_active": true,
        "student_count": 45,
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "total": 10
  }
}
```

### 5.5 Create College

**POST** `/api/v1/admin/colleges/`

**Request:**
```json
{
  "name": "IIT Bombay",
  "code": "IIT-BOM",
  "city": "Mumbai",
  "state": "Maharashtra"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "IIT Bombay",
    "code": "IIT-BOM",
    "message": "College created successfully"
  }
}
```

### 5.6 Update College

**PUT** `/api/v1/admin/colleges/{id}/`

**Request:**
```json
{
  "name": "IIT Bombay (Updated)",
  "city": "Mumbai",
  "state": "Maharashtra",
  "is_active": true
}
```

### 5.7 List Internship Programs

**GET** `/api/v1/admin/programs/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "title": "Backend Development Internship",
        "domain": "Backend Development",
        "first_installment": "999.00",
        "second_installment": "1000.00",
        "total_fee": "1999.00",
        "duration_weeks": 12,
        "is_published": true,
        "student_count": 30,
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "total": 4
  }
}
```

### 5.8 Create Internship Program

**POST** `/api/v1/admin/programs/`

**Request:**
```json
{
  "title": "Data Science Internship",
  "description": "Learn data science fundamentals...",
  "domain": "Data Science",
  "first_installment": 999,
  "second_installment": 1000,
  "duration_weeks": 16,
  "is_published": true
}
```

### 5.9 Update Internship Program

**PUT** `/api/v1/admin/programs/{id}/`

**Request:**
```json
{
  "title": "Data Science Internship (Updated)",
  "description": "Updated description...",
  "first_installment": 1299,
  "is_published": true
}
```

### 5.10 Manage College Internship Schedule

**GET** `/api/v1/admin/colleges/{college_id}/schedules/`

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "internship_program": "Backend Development",
      "start_date": "2026-01-15",
      "end_date": "2026-04-15",
      "max_students": 50,
      "enrolled_count": 30,
      "is_active": true
    }
  ]
}
```

**POST** `/api/v1/admin/colleges/{college_id}/schedules/`

**Request:**
```json
{
  "internship_program_id": 1,
  "start_date": "2026-01-15",
  "end_date": "2026-04-15",
  "max_students": 50
}
```

### 5.11 List Applications

**GET** `/api/v1/admin/applications/`

**Query Parameters:**
- `status`: Filter by status
- `college_id`: Filter by college
- `program_id`: Filter by program
- `date_from`: Filter from date
- `date_to`: Filter to date

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "student_name": "John Doe",
        "student_email": "student@example.com",
        "college": "IIT Delhi",
        "program": "Backend Development",
        "status": "enrolled",
        "first_payment": "completed",
        "second_payment": "pending",
        "created_at": "2026-01-05T10:00:00Z"
      }
    ],
    "total": 180,
    "page": 1,
    "page_size": 20
  }
}
```

### 5.12 List Payments

**GET** `/api/v1/admin/payments/`

**Query Parameters:**
- `status`: Filter by status
- `installment_type`: Filter by installment
- `date_from`: Filter from date
- `date_to`: Filter to date

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "student_name": "John Doe",
        "application_id": 1,
        "installment_type": "first",
        "amount": "999.00",
        "status": "completed",
        "razorpay_payment_id": "pay_xyz789",
        "created_at": "2026-01-15T14:30:00Z"
      }
    ],
    "total": 200
  }
}
```

### 5.13 Publish Second Installment Campaign

**POST** `/api/v1/admin/campaigns/second-installment/publish/`

**Request:**
```json
{
  "title": "Second Installment - March 2026",
  "description": "Second installment payment window opened"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Second installment campaign published successfully",
    "campaign_id": 1,
    "eligible_students": 120,
    "published_at": "2026-03-01T10:00:00Z"
  }
}
```

**Response (400 - Already published):**
```json
{
  "success": false,
  "error": {
    "code": "CAMPAIGN_ALREADY_PUBLISHED",
    "message": "A campaign is already active. Please unpublish it first."
  }
}
```

### 5.14 Unpublish Second Installment Campaign

**POST** `/api/v1/admin/campaigns/second-installment/unpublish/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Second installment campaign unpublished"
  }
}
```

### 5.15 Get Audit Logs

**GET** `/api/v1/admin/audit-logs/`

**Query Parameters:**
- `action`: Filter by action
- `user_id`: Filter by user
- `date_from`: Filter from date
- `date_to`: Filter to date

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "user": "admin@nexloop.com",
        "action": "second_installment_published",
        "description": "Published second installment campaign",
        "new_values": {
          "campaign_id": 1,
          "eligible_students": 120
        },
        "ip_address": "192.168.1.1",
        "created_at": "2026-03-01T10:00:00Z"
      }
    ],
    "total": 50
  }
}
```

### 5.16 List Admin Accounts

**GET** `/api/v1/admin/accounts/`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "email": "admin@nexloop.com",
        "name": "Admin User",
        "admin_level": "super_admin",
        "last_login": "2026-01-20T10:00:00Z",
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "total": 2
  }
}
```

### 5.17 Create Admin Account

**POST** `/api/v1/admin/accounts/`

*Super Admin only*

**Request:**
```json
{
  "email": "newadmin@nexloop.com",
  "password": "SecureAdminPass123!",
  "first_name": "New",
  "last_name": "Admin",
  "admin_level": "admin"
}
```

### 5.18 Download Reports

**GET** `/api/v1/admin/reports/students/`

Returns CSV/Excel of all students with their enrollment status and payment details.

**GET** `/api/v1/admin/reports/payments/`

Returns CSV/Excel of all payments with status and timestamps.

---

## 6. Webhook APIs

*No authentication (Razorpay webhook signature verification used)*

### 6.1 Razorpay Webhook

**POST** `/api/v1/webhooks/razorpay/`

Razorpay sends payment confirmation webhooks here.

**Headers:**
```
X-Razorpay-Signature: sha256=abc123...
```

**Request (payment.captured):**
```json
{
  "event": "payment.captured",
  "payload": {
    "payment": {
      "id": "pay_xyz789",
      "order_id": "order_abc123",
      "amount": 99900,
      "status": "captured"
    }
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Webhook processed"
  }
}
```

---

## 7. Error Codes

| Code | Meaning | HTTP Status |
|------|---------|-------------|
| `INVALID_CREDENTIALS` | Wrong email/password | 401 |
| `TOKEN_EXPIRED` | JWT token expired | 401 |
| `INVALID_TOKEN` | Invalid JWT token | 401 |
| `EMAIL_ALREADY_EXISTS` | Duplicate email | 409 |
| `INVALID_COLLEGE` | College not found/inactive | 400 |
| `INVALID_PROGRAM` | Program not found/unpublished | 400 |
| `PROGRAM_FULL` | No capacity left | 400 |
| `DUPLICATE_APPLICATION` | Already applied to this program | 409 |
| `EMAIL_NOT_VERIFIED` | Email not verified | 400 |
| `INVALID_TOKEN` | Invalid/expired verification token | 400 |
| `PAYMENT_ALREADY_COMPLETE` | Installment already paid | 400 |
| `NOT_ELIGIBLE` | Not eligible for this action | 400 |
| `CAMPAIGN_ALREADY_PUBLISHED` | Second installment already published | 400 |
| `DOCUMENT_NOT_FOUND` | Document ID not found | 404 |
| `PERMISSION_DENIED` | User lacks permission | 403 |
| `INVALID_WEBHOOK_SIGNATURE` | Razorpay signature invalid | 400 |

---

## 8. Pagination

All list endpoints support pagination:

**Request:**
```
GET /api/v1/admin/students/?page=2&page_size=20
```

**Response:**
```json
{
  "success": true,
  "data": {
    "items": [...],
    "total": 150,
    "page": 2,
    "page_size": 20,
    "total_pages": 8
  }
}
```

Default page size: 20
Max page size: 100