from datetime import date, timedelta
from decimal import Decimal
from unittest.mock import patch

import pytest
from django.core.files.base import ContentFile
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import StudentProfile, User
from apps.applications.models import InternshipApplication
from apps.colleges.models import College
from apps.documents.models import Document, PaymentReceipt
from apps.documents.services import generate_document_id, generate_pdf, generate_receipt_pdf
from apps.internships.models import CollegeInternshipSchedule, InternshipProgram
from apps.payments.models import Payment
from apps.payments.services import process_successful_payment


def _auth_headers(user: User) -> dict:
    token = str(RefreshToken.for_user(user).access_token)
    return {"HTTP_AUTHORIZATION": f"Bearer {token}"}


def _create_student_app(
    email: str,
    first_name: str,
    last_name: str,
    college: College,
    program: InternshipProgram,
    schedule: CollegeInternshipSchedule,
    degree: str = "B.Tech",
    branch: str = "CSE",
):
    user = User.objects.create_user(
        email=email,
        password="StrongPassword123!",
        first_name=first_name,
        last_name=last_name,
        role="student",
    )
    profile = StudentProfile.objects.create(
        user=user,
        mobile_number="+919876543210",
        college=college,
        degree=degree,
        branch=branch,
        current_year=4,
        current_semester=8,
        graduation_year=2027,
        email_verified=True,
    )
    app = InternshipApplication.objects.create(
        student=profile,
        internship_program=program,
        college=college,
        college_schedule=schedule,
        status="pending_first_payment",
        first_installment_amount=Decimal("999.00"),
        second_installment_amount=Decimal("1000.00"),
        total_fee_amount=Decimal("1999.00"),
    )
    return user, profile, app


@pytest.mark.django_db
class TestDynamicDocumentGeneration:
    @patch("apps.notifications.services.send_mail", return_value=1)
    def test_payment_triggers_offer_letter_certificate_and_receipts(
        self, _mock_mail, client
    ):
        college = College.objects.create(
            name="MIT Pune", code="MITP", city="Pune", state="Maharashtra"
        )
        program = InternshipProgram.objects.create(
            title="Full Stack Web Development",
            slug="full-stack-web-dev",
            description="Full stack program",
            domain="Full Stack Development",
            duration_weeks=12,
            first_installment=Decimal("999.00"),
            second_installment=Decimal("1000.00"),
            total_fee=Decimal("1999.00"),
            is_published=True,
        )
        # Future end_date to verify completion certificate still issues on 2nd payment
        today = date.today()
        schedule = CollegeInternshipSchedule.objects.create(
            college=college,
            internship_program=program,
            start_date=today,
            end_date=today + timedelta(days=90),
            max_students=50,
            is_active=True,
        )
        user, _, app = _create_student_app(
            "docstudent@example.com", "Aarav", "Sharma", college, program, schedule
        )

        p1 = Payment.objects.create(
            application=app,
            installment_type="first",
            amount=Decimal("999.00"),
            razorpay_order_id="order_first_001",
            status="created",
        )
        process_successful_payment(p1, "pay_first_001")

        year = timezone.now().year
        offer = Document.objects.get(application=app, document_type="offer_letter")
        assert offer.document_id == f"NXL-PINCL-OL-{year}-00001"
        assert offer.is_valid is True
        assert offer.data_snapshot["student_name"] == "Aarav Sharma"
        assert offer.data_snapshot["student_email"] == "docstudent@example.com"
        assert offer.data_snapshot["college_name"] == "MIT Pune"
        assert offer.data_snapshot["degree"] == "B.Tech"
        assert offer.data_snapshot["branch"] == "CSE"
        assert offer.data_snapshot["internship_domain"] == "Full Stack Development"
        assert f"/verify?id={offer.document_id}" in offer.verification_url

        r1 = PaymentReceipt.objects.get(payment=p1)
        assert r1.receipt_number == f"NXL-PINCL-RC-{year}-00001"
        assert r1.data_snapshot["transaction_id"] == "pay_first_001"
        assert r1.data_snapshot["amount"] == "999.00"

        # Duplicate webhook retry must be idempotent
        process_successful_payment(p1, "pay_first_001")
        assert Document.objects.filter(application=app, document_type="offer_letter").count() == 1
        assert PaymentReceipt.objects.filter(payment=p1).count() == 1

        # Second payment triggers completion certificate regardless of future end_date
        p2 = Payment.objects.create(
            application=app,
            installment_type="second",
            amount=Decimal("1000.00"),
            razorpay_order_id="order_second_001",
            status="created",
        )
        process_successful_payment(p2, "pay_second_001")

        cert = Document.objects.get(application=app, document_type="certificate")
        assert cert.document_id == f"NXL-PINCL-CC-{year}-00001"
        assert cert.is_valid is True
        assert cert.data_snapshot["internship_domain"] == "Full Stack Development"

        r2 = PaymentReceipt.objects.get(payment=p2)
        assert r2.receipt_number == f"NXL-PINCL-RC-{year}-00002"

        # Verify PDF download endpoints & QR endpoint
        headers = _auth_headers(user)
        dl_ol = client.get("/api/v1/documents/download/offer_letter/", **headers)
        assert dl_ol.status_code == 200
        assert b"%PDF-1." in b"".join(dl_ol.streaming_content)

        dl_cc = client.get("/api/v1/documents/download/certificate/", **headers)
        assert dl_cc.status_code == 200
        assert b"%PDF-1." in b"".join(dl_cc.streaming_content)

        dl_rc = client.get(f"/api/v1/documents/receipt/{p1.id}/", **headers)
        assert dl_rc.status_code == 200
        assert b"%PDF-1." in b"".join(dl_rc.streaming_content)

        qr_resp = client.get("/api/v1/documents/qr/offer_letter/", **headers)
        assert qr_resp.status_code == 200
        assert qr_resp["Content-Type"] == "image/png"

    @patch("apps.notifications.services.send_mail", return_value=1)
    def test_multiple_domains_share_single_template_and_unique_sequences(
        self, _mock_mail
    ):
        college = College.objects.create(
            name="COEP", code="COEP", city="Pune", state="Maharashtra"
        )
        domains = ["Frontend Development", "Backend Development", "Data Science"]
        docs = []
        for idx, dom in enumerate(domains, start=1):
            prog = InternshipProgram.objects.create(
                title=f"{dom} Track",
                slug=f"track-{idx}",
                description=f"{dom} desc",
                domain=dom,
                duration_weeks=8,
                first_installment=Decimal("999.00"),
                second_installment=Decimal("1000.00"),
                total_fee=Decimal("1999.00"),
                is_published=True,
            )
            sched = CollegeInternshipSchedule.objects.create(
                college=college,
                internship_program=prog,
                start_date=date(2026, 6, 1),
                end_date=date(2026, 8, 1),
                max_students=30,
                is_active=True,
            )
            _, _, app = _create_student_app(
                f"multi{idx}@example.com", f"User{idx}", "Test", college, prog, sched
            )
            p = Payment.objects.create(
                application=app,
                installment_type="first",
                amount=Decimal("999.00"),
                razorpay_order_id=f"order_multi_{idx}",
                status="created",
            )
            process_successful_payment(p, f"pay_multi_{idx}")
            doc = Document.objects.get(application=app, document_type="offer_letter")
            docs.append(doc)

        ids = [d.document_id for d in docs]
        assert len(set(ids)) == 3
        assert [d.data_snapshot["internship_domain"] for d in docs] == domains

        # Sequence generator never reuses IDs
        seq_ids = [generate_document_id("offer_letter") for _ in range(3)]
        assert len(set(seq_ids)) == 3
        assert len(set(ids + seq_ids)) == 6

    @patch("apps.notifications.services.send_mail", return_value=1)
    def test_snapshot_immutability_public_verify_privacy_and_reissue(
        self, _mock_mail, client
    ):
        college = College.objects.create(
            name="VJTI", code="VJTI", city="Mumbai", state="Maharashtra"
        )
        program = InternshipProgram.objects.create(
            title="Cloud Engineering",
            slug="cloud-eng",
            description="Cloud desc",
            domain="Cloud Engineering",
            duration_weeks=10,
            first_installment=Decimal("999.00"),
            second_installment=Decimal("1000.00"),
            total_fee=Decimal("1999.00"),
            is_published=True,
        )
        schedule = CollegeInternshipSchedule.objects.create(
            college=college,
            internship_program=program,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 7, 15),
            max_students=40,
            is_active=True,
        )
        user, _, app = _create_student_app(
            "immutable@example.com", "Original", "Name", college, program, schedule
        )
        admin = User.objects.create_user(
            email="docadmin@example.com",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="User",
            role="admin",
            is_staff=True,
        )

        p1 = Payment.objects.create(
            application=app,
            installment_type="first",
            amount=Decimal("999.00"),
            razorpay_order_id="order_imm_1",
            status="created",
        )
        process_successful_payment(p1, "pay_imm_1")
        doc = Document.objects.get(application=app, document_type="offer_letter")

        # Mutate user name & program domain after issuance
        user.first_name = "Changed"
        user.save()
        program.domain = "Mutated Domain"
        program.save()

        # Public verification must still show original snapshot and NEVER leak private fields
        verify_resp = client.get(f"/api/v1/documents/verify/{doc.document_id}/")
        assert verify_resp.status_code == 200
        payload = verify_resp.json()
        assert payload["is_valid"] is True
        assert payload["revoked"] is False
        assert payload["student_name"] == "Original Name"
        assert payload["internship_domain"] == "Cloud Engineering"
        for private_key in ("email", "student_email", "mobile", "college", "degree", "payment"):
            assert private_key not in payload

        # Non-existent ID returns 404
        not_found = client.get("/api/v1/documents/verify/NXL-PINCL-OL-2026-99999/")
        assert not_found.status_code == 404

        # Controlled reissuance via admin endpoint
        admin_headers = _auth_headers(admin)
        reissue_resp = client.post(
            f"/api/v1/admin/documents/{doc.document_id}/reissue/",
            data={"reason": "Name correction"},
            content_type="application/json",
            **admin_headers,
        )
        assert reissue_resp.status_code == 200
        reissue_data = reissue_resp.json()
        new_id = reissue_data["new_document_id"]
        assert new_id != doc.document_id

        # Old document is now revoked on public verification
        old_verify = client.get(f"/api/v1/documents/verify/{doc.document_id}/").json()
        assert old_verify["is_valid"] is False
        assert old_verify["revoked"] is True
        assert old_verify["revoked_reason"] == "Name correction"

        # New document is valid and linked via reissued_from
        new_doc = Document.objects.get(document_id=new_id)
        assert new_doc.reissued_from_id == doc.id
        new_verify = client.get(f"/api/v1/documents/verify/{new_id}/").json()
        assert new_verify["is_valid"] is True
        assert new_verify["student_name"] == "Changed Name"

    @patch(
        "apps.payments.services.create_razorpay_order",
        return_value={"id": "order_idem_001", "amount": 99900, "currency": "INR"},
    )
    def test_payment_initiation_respects_idempotency_key(self, mock_order, client):
        college = College.objects.create(
            name="PICT", code="PICT", city="Pune", state="Maharashtra"
        )
        program = InternshipProgram.objects.create(
            title="Backend Systems",
            slug="backend-systems",
            description="Backend track",
            domain="Backend Development",
            duration_weeks=12,
            first_installment=Decimal("999.00"),
            second_installment=Decimal("1000.00"),
            total_fee=Decimal("1999.00"),
            is_published=True,
        )
        schedule = CollegeInternshipSchedule.objects.create(
            college=college,
            internship_program=program,
            start_date=date(2026, 7, 1),
            end_date=date(2026, 9, 25),
            max_students=50,
            is_active=True,
        )
        user, _, app = _create_student_app(
            "idem@example.com", "Idem", "Tester", college, program, schedule
        )
        app.status = "email_verified"
        app.save(update_fields=["status"])
        headers = {**_auth_headers(user), "HTTP_IDEMPOTENCY_KEY": "idem-key-12345"}

        r1 = client.post("/api/v1/payments/first-initiate/", **headers)
        r2 = client.post("/api/v1/payments/first-initiate/", **headers)
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r1.json() == r2.json()
        assert mock_order.call_count == 1

    def test_admin_report_preview_and_csv_pdf_export(self, client):
        college = College.objects.create(
            name="DYPCOE", code="DYP", city="Pune", state="Maharashtra"
        )
        program = InternshipProgram.objects.create(
            title="AI Foundations",
            slug="ai-foundations",
            description="AI track",
            domain="Data Science",
            duration_weeks=8,
            first_installment=Decimal("999.00"),
            second_installment=Decimal("1000.00"),
            total_fee=Decimal("1999.00"),
            is_published=True,
        )
        schedule = CollegeInternshipSchedule.objects.create(
            college=college,
            internship_program=program,
            start_date=date(2026, 8, 1),
            end_date=date(2026, 10, 1),
            max_students=40,
            is_active=True,
        )
        _create_student_app("repstudent@example.com", "Riya", "Patil", college, program, schedule)
        admin = User.objects.create_user(
            email="repadmin@example.com",
            password="AdminPassword123!",
            first_name="Report",
            last_name="Admin",
            role="admin",
            is_staff=True,
        )
        headers = _auth_headers(admin)

        prev = client.get("/api/v1/admin/reports/preview/?report_type=enrollments", **headers)
        assert prev.status_code == 200
        prev_data = prev.json()
        assert prev_data["total"] >= 1
        assert "Student Name" in prev_data["headers"]

        csv_resp = client.get("/api/v1/admin/reports/export/?report_type=enrollments&format=csv", **headers)
        assert csv_resp.status_code == 200
        csv_body = b"".join(csv_resp.streaming_content).decode("utf-8")
        assert "Student Name" in csv_body
        assert "repstudent@example.com" in csv_body

        pdf_resp = client.get("/api/v1/admin/reports/export/?report_type=college_summary&format=pdf", **headers)
        assert pdf_resp.status_code == 200
        assert b"%PDF-1." in b"".join(pdf_resp.streaming_content)
