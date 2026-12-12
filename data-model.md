# NEXLOOP EduTech - Data Model

## 1. Entity Relationship Overview

```
┌────────────────┐         ┌─────────────────────┐
│      User      │◄────────│    StudentProfile   │
│   (Abstract)   │         └──────────┬──────────┘
└───────┬────────┘                    │
        │                             │
        │                    ┌────────┴────────┐
        │                    │                 │
        │                    ▼                 ▼
┌───────▼────────┐  ┌─────────────────┐  ┌────────────────┐
│  AdminProfile  │  │  Application    │  │  Enrollment    │
└────────────────┘  └────────┬────────┘  └───────┬────────┘
                             │                    │
                             │                    │
                    ┌────────┴────────┐  ┌────────┴────────┐
                    ▼                 ▼  ▼                ▼
            ┌──────────────┐  ┌─────────────┐  ┌────────────────┐
            │   College    │  │ Internship  │  │    Payment     │
            │              │  │  Program    │  │                │
            └──────────────┘  └─────────────┘  └────────────────┘
                                  │
                                  ▼
                         ┌─────────────────┐
                         │  Document       │
                         │  (Offer/Cert)   │
                         └─────────────────┘
```

---

## 2. Core Models

### 2.1 User (Abstract Base)

```python
class User(AbstractBaseUser):
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_superuser = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(null=True, blank=True)

    # Role choices
    ROLE_CHOICES = [
        ('student', 'Student'),
        ('admin', 'Admin'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='student')

    objects = UserManager()

    class Meta:
        db_table = 'users'
```

**Constraints:**
- `email` is unique
- `is_superuser` implies all permissions
- `role` determines primary account type

---

### 2.2 StudentProfile

```python
class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    
    # Contact
    mobile_number = models.CharField(max_length=15)
    
    # Academic
    college = models.ForeignKey('colleges.College', on_delete=models.PROTECT)
    degree = models.CharField(max_length=200)
    branch = models.CharField(max_length=200)
    current_year = models.PositiveIntegerField()
    current_semester = models.PositiveIntegerField()
    graduation_year = models.PositiveIntegerField()
    
    # Verification
    email_verified = models.BooleanField(default=False)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    verification_token = models.CharField(max_length=255, null=True, blank=True)
    verification_token_expires = models.DateTimeField(null=True, blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'student_profiles'
```

**Constraints:**
- `user` is one-to-one with User (role='student')
- `mobile_number` should be validated for format
- `college` cannot be deleted if students exist (PROTECT)

---

### 2.3 AdminProfile

```python
class AdminProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='admin_profile')
    
    # Admin level
    ADMIN_LEVEL_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('admin', 'Admin'),
    ]
    admin_level = models.CharField(max_length=20, choices=ADMIN_LEVEL_CHOICES, default='admin')
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'admin_profiles'
```

**Constraints:**
- `user` is one-to-one with User (role='admin')
- Only one Super Admin initially (can add more later)

---

## 3. College & Internship Models

### 3.1 College

```python
class College(models.Model):
    name = models.CharField(max_length=255, unique=True)
    code = models.CharField(max_length=20, unique=True)  # e.g., 'IIT-DEL'
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'colleges'
        ordering = ['name']
```

**Constraints:**
- `name` and `code` must be unique

---

### 3.2 InternshipProgram

```python
class InternshipProgram(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    description = models.TextField()
    
    # Domain (e.g., Frontend, Backend, Full Stack, Data Science)
    domain = models.CharField(max_length=100)
    
    # Pricing
    first_installment = models.DecimalField(max_digits=10, decimal_places=2)
    second_installment = models.DecimalField(max_digits=10, decimal_places=2)
    total_fee = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Duration (in weeks)
    duration_weeks = models.PositiveIntegerField()
    
    # Status
    is_published = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'internship_programs'
        ordering = ['title']
        indexes = [
            models.Index(fields=['domain', 'is_published']),
        ]
```

**Constraints:**
- `domain` corresponds to internship domain
- `total_fee` should equal `first_installment + second_installment`
- Only published programs available for registration

---

### 3.3 CollegeInternshipSchedule

```python
class CollegeInternshipSchedule(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='internship_schedules')
    internship_program = models.ForeignKey(InternshipProgram, on_delete=models.CASCADE)
    
    start_date = models.DateField()
    end_date = models.DateField()
    max_students = models.PositiveIntegerField(null=True, blank=True)  # Null = unlimited
    enrolled_count = models.PositiveIntegerField(default=0)
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'college_internship_schedules'
        unique_together = ['college', 'internship_program']
        indexes = [
            models.Index(fields=['college', 'internship_program']),
        ]
```

**Constraints:**
- `unique_together` ensures one schedule per college-program combination
- `end_date` should be after `start_date` (validated in model)
- `enrolled_count` tracks current enrollment

---

## 4. Application & Enrollment

### 4.1 InternshipApplication

```python
class InternshipApplication(models.Model):
    # Student reference
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='applications')
    
    # Program & College
    internship_program = models.ForeignKey(InternshipProgram, on_delete=models.PROTECT)
    college = models.ForeignKey(College, on_delete=models.PROTECT)
    college_schedule = models.ForeignKey(CollegeInternshipSchedule, on_delete=models.PROTECT, null=True, blank=True)
    
    # Historical pricing (captured at registration time - does not change if program pricing is edited)
    first_installment_amount = models.DecimalField(max_digits=10, decimal_places=2)
    second_installment_amount = models.DecimalField(max_digits=10, decimal_places=2)
    total_fee_amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Status
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('email_verified', 'Email Verified'),
        ('first_payment_pending', 'First Payment Pending'),
        ('first_payment_verified', 'First Payment Verified'),
        ('enrolled', 'Enrolled'),
        ('second_payment_pending', 'Second Payment Pending'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
    ]
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Admin notes
    notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'internship_applications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['student', 'status']),
            models.Index(fields=['status', 'created_at']),
        ]
```

**Constraints:**
- One application per student-program combination
- Status transitions follow business flow
- `college_schedule` captured at application time (historical record)

---

### 4.2 InternshipEnrollment

```python
class InternshipEnrollment(models.Model):
    application = models.OneToOneField(InternshipApplication, on_delete=models.CASCADE, related_name='enrollment')
    
    # Academic details from application
    degree = models.CharField(max_length=200)
    branch = models.CharField(max_length=200)
    current_year = models.PositiveIntegerField()
    current_semester = models.PositiveIntegerField()
    graduation_year = models.PositiveIntegerField()
    
    # Enrollment dates (from college schedule at time of enrollment)
    start_date = models.DateField()
    end_date = models.DateField()
    
    # Status
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('dropped', 'Dropped'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'internship_enrollments'
        indexes = [
            models.Index(fields=['status', 'start_date']),
        ]
```

**Constraints:**
- One enrollment per application
- Dates captured at enrollment creation (not from schedule later)

---

## 5. Payment Models

### 5.1 Payment

```python
class Payment(models.Model):
    # References
    application = models.ForeignKey(InternshipApplication, on_delete=models.CASCADE, related_name='payments')
    
    # Installment
    INSTALLMENT_CHOICES = [
        ('first', 'First Installment'),
        ('second', 'Second Installment'),
    ]
    installment_type = models.CharField(max_length=20, choices=INSTALLMENT_CHOICES)
    
    # Amount
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Razorpay details
    razorpay_order_id = models.CharField(max_length=100, unique=True)
    razorpay_payment_id = models.CharField(max_length=100, null=True, blank=True)
    razorpay_signature = models.CharField(max_length=255, null=True, blank=True)
    
    # Status
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Webhook handling
    webhook_received = models.BooleanField(default=False)
    webhook_processed_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Failure reason
    failure_reason = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['application', 'installment_type']),
            models.Index(fields=['razorpay_order_id']),
            models.Index(fields=['status']),
        ]
```

**Constraints:**
- `installment_type` + `application` is unique (one payment per installment)
- `razorpay_order_id` is unique
- Webhook idempotency via `razorpay_payment_id` check

---

### 5.2 SecondInstallmentCampaign

```python
class SecondInstallmentCampaign(models.Model):
    # Campaign details
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    
    # Publishing
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    published_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='published_campaigns')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'second_installment_campaigns'
        ordering = ['-created_at']
```

**Constraints:**
- Only one active campaign at a time
- Published timestamp recorded for audit

---

## 6. Document Models

### 6.1 Document

```python
class Document(models.Model):
    # Type
    DOCUMENT_TYPES = [
        ('offer_letter', 'Offer Letter'),
        ('certificate', 'Completion Certificate'),
    ]
    document_type = models.CharField(max_length=30, choices=DOCUMENT_TYPES)
    
    # References
    enrollment = models.ForeignKey(InternshipEnrollment, on_delete=models.CASCADE, related_name='documents')
    
    # Document ID (unique)
    document_id = models.CharField(max_length=50, unique=True)
    
    # File
    file = models.FileField(upload_to='documents/%Y/%m/')
    file_name = models.CharField(max_length=255)
    
    # QR Code
    qr_code = models.ImageField(upload_to='qr_codes/%Y/%m/', null=True, blank=True)
    verification_url = models.URLField(max_length=500)
    
    # Status
    is_valid = models.BooleanField(default=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.TextField(blank=True, default='')
    
    # Timestamps
    issued_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'documents'
        ordering = ['-issued_at']
        indexes = [
            models.Index(fields=['document_type', 'is_valid']),
            models.Index(fields=['enrollment', 'document_type']),
        ]
```

**Constraints:**
- `document_id` format: `NXL-PINCL-OL-2026-00001` or `NXL-PINCL-CC-2026-00001`
- Only one offer letter and one certificate per enrollment
- Revoked documents marked invalid (not deleted)

---

### 6.2 DocumentVerification

```python
class DocumentVerification(models.Model):
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name='verifications')
    
    # Verification details
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default='')
    
    # Result
    is_valid = models.BooleanField()
    verified_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'document_verifications'
        ordering = ['-verified_at']
        indexes = [
            models.Index(fields=['verified_at']),
        ]
```

**Constraints:**
- Logs every verification attempt (including failed)

---

## 7. Notification Models

### 7.1 Notification

```python
class Notification(models.Model):
    # Recipient
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    
    # Content
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=50)  # email_sent, payment, etc.
    
    # Status
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    
    # Related object
    content_type = models.ForeignKey(ContentType, on_delete=models.SET_NULL, null=True, blank=True)
    object_id = models.PositiveIntegerField(null=True, blank=True)
    content_object = GenericForeignKey('content_type', 'object_id')
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read', 'created_at']),
        ]
```

---

### 7.2 EmailLog

```python
class EmailLog(models.Model):
    # Recipient
    to_email = models.EmailField()
    to_name = models.CharField(max_length=255)
    
    # Email details
    subject = models.CharField(max_length=500)
    template_name = models.CharField(max_length=100)  # verification, payment_confirmed, etc.
    
    # Status
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Error details
    error_message = models.TextField(blank=True, default='')
    
    # Related object
    content_type = models.ForeignKey(ContentType, on_delete=models.SET_NULL, null=True, blank=True)
    object_id = models.PositiveIntegerField(null=True, blank=True)
    content_object = GenericForeignKey('content_type', 'object_id')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'email_logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
        ]
```

---

## 8. Audit Log Model

### 8.1 AuditLog

```python
class AuditLog(models.Model):
    # Actor
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='audit_logs')
    
    # Action
    action = models.CharField(max_length=100)  # second_installment_published, etc.
    
    # Details
    description = models.TextField()
    
    # Changes (JSON)
    old_values = models.JSONField(default=dict, blank=True)
    new_values = models.JSONField(default=dict, blank=True)
    
    # Request info
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default='')
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'audit_logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['action', 'created_at']),
        ]
```

---

## 9. Document ID Sequences

Two separate independent sequences are maintained in the database - one for offer letters and one for completion certificates. Each sequence is independent and resets/continues based on its own counter.

```python
class DocumentSequence(models.Model):
    DOCUMENT_TYPE_CHOICES = [
        ('offer_letter', 'Offer Letter'),
        ('certificate', 'Certificate'),
    ]
    document_type = models.CharField(max_length=20, choices=DOCUMENT_TYPE_CHOICES, unique=True)
    last_sequence = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'document_sequences'
```

**Document ID Formats:**
- **Offer Letter:** `NXL-PINCL-OL-{YEAR}-{SEQUENCE}` (e.g., NXL-PINCL-OL-2026-00001)
- **Completion Certificate:** `NXL-PINCL-CC-{YEAR}-{SEQUENCE}` (e.g., NXL-PINCL-CC-2026-00001)

**Usage:** 
- When generating a document, use the appropriate sequence for the document type
- Each document type has its own independent sequence counter
- Sequence is incremented within a database transaction using `select_for_update()` to prevent race conditions
- The YEAR component uses the actual document issue year (not application year)

---

## 10. Key Relationships Summary

| Relationship | Type | Description |
|--------------|------|-------------|
| User → StudentProfile | 1:1 | Student account details |
| User → AdminProfile | 1:1 | Admin account details |
| StudentProfile → Application | 1:N | Student can have multiple applications (different programs) |
| Application → Enrollment | 1:1 | One enrollment per approved application |
| Enrollment → Document | 1:N | One offer letter + one certificate per enrollment |
| College → CollegeSchedule | 1:N | Multiple programs with different schedules |
| Application → Payment | 1:N | Multiple payments (first + second) |
| Campaign → (No direct link) | N:N via enrollment | Campaign published triggers all active enrollments |

---

## 11. Indexes for Performance

| Table | Index | Purpose |
|-------|-------|---------|
| users | email, role | Auth lookups |
| student_profiles | college, user | Student queries |
| internship_applications | student, status | Student applications |
| internship_applications | status, created_at | Admin listing |
| payments | application, installment_type | Payment lookup |
| payments | razorpay_order_id | Webhook lookup |
| documents | document_type, is_valid | Public verification |
| notifications | user, is_read, created_at | User notifications |