import hashlib
import hmac
import json
from datetime import date, timedelta
from unittest.mock import patch

import pytest
from django.conf import settings
from django.test import Client
from django.utils import timezone

from apps.accounts.models import StudentProfile, User
from apps.applications.models import InternshipApplication
from apps.colleges.models import College
from apps.documents.models import Document
from apps.internships.models import CollegeInternshipSchedule, InternshipProgram
from apps.payments.models import Payment, SecondInstallmentCampaign


@pytest.fixture
def api_client():
    return Client()


@pytest.fixture
def test_college(db):
    return College.objects.create(
        name="Test Institute of Technology",
        code="TIT01",
        city="Pune",
        state="Maharashtra",
        is_active=True,
    )


@pytest.fixture
def second_college(db):
    return College.objects.create(
        name="Second Partner College",
        code="SPC02",
        city="Mumbai",
        state="Maharashtra",
        is_active=True,
    )


@pytest.fixture
def test_program(db):
    return InternshipProgram.objects.create(
        title="Backend Engineering Internship",
        slug="backend-engineering-internship",
        description="Build scalable APIs with Django and PostgreSQL.",
        domain="Backend Development",
        first_installment=999,
        second_installment=1000,
        total_fee=1999,
        duration_weeks=8,
        is_published=True,
    )


@pytest.fixture
def draft_program(db):
    return InternshipProgram.objects.create(
        title="Internal Draft Program",
        slug="internal-draft-program",
        description="Should not be visible publicly.",
        domain="Data Science",
        first_installment=999,
        second_installment=1000,
        total_fee=1999,
        duration_weeks=8,
        is_published=False,
    )


@pytest.fixture
def future_schedule(test_college, test_program):
    today = timezone.now().date()
    return CollegeInternshipSchedule.objects.create(
        college=test_college,
        internship_program=test_program,
        start_date=today + timedelta(days=1),
        end_date=today + timedelta(days=90),
        is_active=True,
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin-audit@nexloop.example.com",
        password="AdminPassword123!",
        first_name="Super",
        last_name="Admin",
        role="admin",
        is_staff=True,
    )


def _auth_header(client: Client, email: str, password: str) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/login/",
        data=json.dumps({"email": email, "password": password}),
        content_type="application/json",
    )
    assert resp.status_code == 200, resp.content
    token = resp.json()["access"]
    return {"HTTP_AUTHORIZATION": f"Bearer {token}"}


def _sign_razorpay(order_id: str, payment_id: str) -> str:
    secret = (settings.RAZORPAY_KEY_SECRET or "test_secret").encode()
    msg = f"{order_id}|{payment_id}".encode()
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


@pytest.mark.django_db
def test_auth_registration_verify_login_and_refresh(
    api_client, test_college, test_program, future_schedule
):
    with patch("apps.notifications.services.send_mail", return_value=1):
        reg_resp = api_client.post(
            "/api/v1/auth/register/",
            data=json.dumps(
                {
                    "email": "student-e2e@nexloop.example.com",
                    "password": "StudentPassword123!",
                    "first_name": "Aarav",
                    "last_name": "Sharma",
                    "mobile_number": "+919876543210",
                    "college_id": test_college.id,
                    "degree": "B.Tech",
                    "branch": "CSE",
                    "current_year": 3,
                    "current_semester": 6,
                    "graduation_year": 2027,
                    "internship_program_id": test_program.id,
                }
            ),
            content_type="application/json",
        )
    assert reg_resp.status_code == 200

    # Unverified student cannot log in
    unverified_login = api_client.post(
        "/api/v1/auth/login/",
        data=json.dumps(
            {"email": "student-e2e@nexloop.example.com", "password": "StudentPassword123!"}
        ),
        content_type="application/json",
    )
    assert unverified_login.status_code == 403

    # Invalid password returns 401
    bad_login = api_client.post(
        "/api/v1/auth/login/",
        data=json.dumps(
            {"email": "student-e2e@nexloop.example.com", "password": "WrongPassword!"}
        ),
        content_type="application/json",
    )
    assert bad_login.status_code == 401

    # Verify email
    profile = StudentProfile.objects.get(user__email="student-e2e@nexloop.example.com")
    token = profile.verification_token
    verify_resp = api_client.post(
        "/api/v1/auth/verify-email/",
        data=json.dumps({"token": token}),
        content_type="application/json",
    )
    assert verify_resp.status_code == 200

    # Reused token fails
    reuse_resp = api_client.post(
        "/api/v1/auth/verify-email/",
        data=json.dumps({"token": token}),
        content_type="application/json",
    )
    assert reuse_resp.status_code == 400

    # Login succeeds and returns access + refresh
    login_resp = api_client.post(
        "/api/v1/auth/login/",
        data=json.dumps(
            {"email": "student-e2e@nexloop.example.com", "password": "StudentPassword123!"}
        ),
        content_type="application/json",
    )
    assert login_resp.status_code == 200
    tokens = login_resp.json()
    assert "access" in tokens and "refresh" in tokens

    # Refresh token returns new access token
    refresh_resp = api_client.post(
        "/api/v1/auth/refresh/",
        data=json.dumps({"refresh": tokens["refresh"]}),
        content_type="application/json",
    )
    assert refresh_resp.status_code == 200
    assert "access" in refresh_resp.json()

    # Invalid refresh token returns 401
    bad_refresh = api_client.post(
        "/api/v1/auth/refresh/",
        data=json.dumps({"refresh": "not.a.valid.jwt"}),
        content_type="application/json",
    )
    assert bad_refresh.status_code == 401


@pytest.mark.django_db
def test_internship_listing_and_detail_by_slug(
    api_client, test_program, draft_program
):
    list_resp = api_client.get("/api/v1/internships/")
    assert list_resp.status_code == 200
    slugs = [p["slug"] for p in list_resp.json()]
    assert test_program.slug in slugs
    assert draft_program.slug not in slugs

    detail_resp = api_client.get(f"/api/v1/internships/{test_program.slug}/")
    assert detail_resp.status_code == 200
    body = detail_resp.json()
    assert body["description"] == test_program.description
    assert body["first_installment"] == 999.0
    assert body["second_installment"] == 1000.0

    draft_resp = api_client.get(f"/api/v1/internships/{draft_program.slug}/")
    assert draft_resp.status_code == 404


@pytest.mark.django_db
def test_full_payment_installments_documents_and_verification(
    api_client, test_college, second_college, test_program, future_schedule, admin_user, settings
):
    settings.RAZORPAY_KEY_SECRET = "test_razorpay_secret_key"
    settings.RAZORPAY_KEY_ID = "rzp_test_123"

    # Create verified student (schedule ends 90 days in future!)
    student_user = User.objects.create_user(
        email="pay-student@nexloop.example.com",
        password="StudentPassword123!",
        first_name="Priya",
        last_name="Patil",
        role="student",
    )
    sp = StudentProfile.objects.create(
        user=student_user,
        mobile_number="+919876543211",
        college=test_college,
        degree="B.Tech",
        branch="IT",
        current_year=3,
        current_semester=6,
        graduation_year=2027,
        email_verified=True,
    )
    app = InternshipApplication.objects.create(
        student=sp,
        internship_program=test_program,
        college=test_college,
        college_schedule=future_schedule,
        first_installment_amount=test_program.first_installment,
        second_installment_amount=test_program.second_installment,
        total_fee_amount=test_program.total_fee,
        status="email_verified",
    )

    student_headers = _auth_header(
        api_client, "pay-student@nexloop.example.com", "StudentPassword123!"
    )
    admin_headers = _auth_header(
        api_client, "admin-audit@nexloop.example.com", "AdminPassword123!"
    )

    # Admin authorization check: student cannot access admin endpoints
    assert (
        api_client.get("/api/v1/admin/students/", **student_headers).status_code
        == 403
    )
    assert (
        api_client.get("/api/v1/admin/students/", **admin_headers).status_code
        == 200
    )

    # 1. Initiate first installment
    with patch(
        "apps.payments.services.create_razorpay_order",
        return_value={"id": "order_first_001", "amount": 99900, "currency": "INR"},
    ):
        init1 = api_client.post("/api/v1/payments/first-initiate/", **student_headers)
    assert init1.status_code == 200
    assert init1.json()["order_id"] == "order_first_001"
    assert init1.json()["amount"] == 99900

    # 2. Verify first installment
    sig1 = _sign_razorpay("order_first_001", "pay_first_001")
    with patch("apps.notifications.services.send_mail", return_value=1):
        ver1 = api_client.post(
            "/api/v1/payments/first-verify/",
            data=json.dumps(
                {
                    "razorpay_order_id": "order_first_001",
                    "razorpay_payment_id": "pay_first_001",
                    "razorpay_signature": sig1,
                }
            ),
            content_type="application/json",
            **student_headers,
        )
    assert ver1.status_code == 200
    app.refresh_from_db()
    assert app.status == "enrolled"

    # Duplicate first installment prevented
    dup1 = api_client.post("/api/v1/payments/first-initiate/", **student_headers)
    assert dup1.status_code == 400

    # Offer letter + QR + Receipt PDF available
    ol_doc = Document.objects.get(application=app, document_type="offer_letter")
    assert ol_doc.document_id.startswith("NXL-PINCL-OL-")
    assert (
        api_client.get(
            "/api/v1/documents/download/offer_letter/", **student_headers
        ).status_code
        == 200
    )
    qr_resp = api_client.get(
        "/api/v1/documents/qr/offer_letter/", **student_headers
    )
    assert qr_resp.status_code == 200
    assert qr_resp["Content-Type"] == "image/png"

    first_payment = Payment.objects.get(application=app, installment_type="first")
    receipt_resp = api_client.get(
        f"/api/v1/documents/receipt/{first_payment.id}/", **student_headers
    )
    assert receipt_resp.status_code == 200
    assert receipt_resp["Content-Type"] == "application/pdf"

    # Before campaign publish, second installment is NOT eligible
    dash_before = api_client.get("/api/v1/dashboard/student/", **student_headers).json()
    assert dash_before["payments"]["second_installment"]["eligible"] is False

    # 3. Admin publishes second installment campaign globally (even though end_date is 90 days away)
    pub_resp = api_client.post(
        "/api/v1/payments/admin/campaigns/publish/",
        data=json.dumps(
            {
                "title": "Global 2nd Installment",
                "description": "Open for all active students",
                "college_id": second_college.id,
            }
        ),
        content_type="application/json",
        **admin_headers,
    )
    assert pub_resp.status_code == 200

    # Duplicate publication rejected
    dup_pub = api_client.post(
        "/api/v1/payments/admin/campaigns/publish/",
        data=json.dumps({"title": "Second", "description": "Duplicate"}),
        content_type="application/json",
        **admin_headers,
    )
    assert dup_pub.status_code == 400

    # Student from test_college is IMMEDIATELY eligible despite future end_date
    dash_after = api_client.get("/api/v1/dashboard/student/", **student_headers).json()
    assert dash_after["payments"]["second_installment"]["eligible"] is True

    # 4. Initiate & verify second installment (₹1,000 = 100000 paise)
    with patch(
        "apps.payments.services.create_razorpay_order",
        return_value={"id": "order_second_001", "amount": 100000, "currency": "INR"},
    ):
        init2 = api_client.post("/api/v1/payments/second-initiate/", **student_headers)
    assert init2.status_code == 200
    assert init2.json()["amount"] == 100000

    sig2 = _sign_razorpay("order_second_001", "pay_second_001")
    with patch("apps.notifications.services.send_mail", return_value=1):
        ver2 = api_client.post(
            "/api/v1/payments/second-verify/",
            data=json.dumps(
                {
                    "razorpay_order_id": "order_second_001",
                    "razorpay_payment_id": "pay_second_001",
                    "razorpay_signature": sig2,
                }
            ),
            content_type="application/json",
            **student_headers,
        )
    assert ver2.status_code == 200
    app.refresh_from_db()
    assert app.status == "completed"

    # Completion certificate generated & publicly verifiable
    cc_doc = Document.objects.get(application=app, document_type="certificate")
    assert cc_doc.document_id.startswith("NXL-PINCL-CC-")

    pub_verify = api_client.get(f"/api/v1/documents/verify/{cc_doc.document_id}/")
    assert pub_verify.status_code == 200
    assert pub_verify.json()["is_valid"] is True

    # Missing document returns 404 (not 500)
    missing_verify = api_client.get("/api/v1/documents/verify/NXL-DOES-NOT-EXIST/")
    assert missing_verify.status_code == 404

    # Revoke document -> public verify returns is_valid=False, revoked=True
    rev_resp = api_client.post(
        f"/api/v1/admin/documents/{cc_doc.document_id}/revoke/",
        data=json.dumps({"reason": "Test revocation"}),
        content_type="application/json",
        **admin_headers,
    )
    assert rev_resp.status_code == 200

    rev_verify = api_client.get(f"/api/v1/documents/verify/{cc_doc.document_id}/")
    assert rev_verify.status_code == 200
    assert rev_verify.json()["is_valid"] is False
    assert rev_verify.json()["revoked"] is True
    assert rev_verify.json()["revoked_reason"] == "Test revocation"
