from datetime import date
from decimal import Decimal
from unittest.mock import patch

import pytest
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import StudentProfile, User
from apps.applications.models import InternshipApplication
from apps.colleges.models import College, CollegeRequest
from apps.internships.models import CollegeInternshipSchedule, InternshipProgram
from apps.payments.models import Payment
from apps.payments.services import process_successful_payment
from apps.referrals.models import CentralReferralCode, Referral
from apps.referrals.services import ensure_student_referral_code, register_referral_for_user


def _auth_headers(user: User) -> dict:
    token = str(RefreshToken.for_user(user).access_token)
    return {"HTTP_AUTHORIZATION": f"Bearer {token}"}


@pytest.mark.django_db
class TestReferralsAndCollegeRequests:
    @patch("apps.notifications.services.send_mail", return_value=1)
    def test_tiered_user_referrals_1st_unlock_2_to_5_5pct_6_to_10_10pct_11plus_exclusive(
        self, _mock_mail, client
    ):
        college = College.objects.create(
            name="Ref College", code="REFC", city="Pune", state="Maharashtra"
        )
        program = InternshipProgram.objects.create(
            title="Ref Program",
            slug="ref-program",
            description="Ref desc",
            domain="Full Stack Development",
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
            end_date=date(2026, 9, 30),
            max_students=100,
            is_active=True,
        )

        referrer = User.objects.create_user(
            email="referrer@example.com",
            password="StrongPassword123!",
            first_name="Ref",
            last_name="Owner",
            role="student",
        )
        ref_profile = StudentProfile.objects.create(
            user=referrer,
            mobile_number="+919876543210",
            college=college,
            degree="B.Tech",
            branch="CSE",
            current_year=4,
            current_semester=8,
            graduation_year=2027,
            email_verified=True,
        )
        code = ensure_student_referral_code(ref_profile)
        assert code.startswith("NXL-")

        # Simulate 11 referred students paying ₹1,999 (₹999 + ₹1,000)
        for idx in range(1, 12):
            u = User.objects.create_user(
                email=f"referred{idx}@example.com",
                password="StrongPassword123!",
                first_name=f"Stu{idx}",
                last_name="Test",
                role="student",
            )
            sp = StudentProfile.objects.create(
                user=u,
                mobile_number="+919876543211",
                college=college,
                degree="B.Tech",
                branch="CSE",
                current_year=3,
                current_semester=6,
                graduation_year=2028,
                email_verified=True,
            )
            register_referral_for_user(u, code)
            app = InternshipApplication.objects.create(
                student=sp,
                internship_program=program,
                college=college,
                college_schedule=schedule,
                status="email_verified",
                first_installment_amount=Decimal("999.00"),
                second_installment_amount=Decimal("1000.00"),
                total_fee_amount=Decimal("1999.00"),
            )
            p1 = Payment.objects.create(
                application=app,
                installment_type="first",
                amount=Decimal("999.00"),
                razorpay_order_id=f"ord_ref1_{idx}",
                status="pending",
            )
            process_successful_payment(p1, f"pay_ref1_{idx}")

            p2 = Payment.objects.create(
                application=app,
                installment_type="second",
                amount=Decimal("1000.00"),
                razorpay_order_id=f"ord_ref2_{idx}",
                status="pending",
            )
            process_successful_payment(p2, f"pay_ref2_{idx}")

        refs = {r.qualified_rank: r for r in Referral.objects.filter(referrer_user=referrer)}
        assert refs[1].tier == "unlock_milestone"
        assert refs[1].reward_amount == Decimal("0.00")

        for rank in (2, 3, 4, 5):
            assert refs[rank].tier == "tier_5pct"
            assert refs[rank].reward_percent == Decimal("5.00")
            assert refs[rank].reward_amount == Decimal("99.95")
            assert refs[rank].payout_status == "pending"

        for rank in (6, 7, 8, 9, 10):
            assert refs[rank].tier == "tier_10pct"
            assert refs[rank].reward_percent == Decimal("10.00")
            assert refs[rank].reward_amount == Decimal("199.90")
            assert refs[rank].payout_status == "pending"

        assert refs[11].tier == "exclusive_manual"
        assert refs[11].reward_percent is None
        assert refs[11].payout_status == "manual_contact_pending"

        # Student referral API
        me_resp = client.get("/api/v1/referrals/me/", **_auth_headers(referrer))
        assert me_resp.status_code == 200
        me_data = me_resp.json()
        assert me_data["qualified_referrals"] == 11
        assert me_data["incentive_unlocked"] is True
        assert me_data["exclusive_tier_unlocked"] is True

    def test_central_referral_code_and_college_add_request_workflow(self, client):
        admin = User.objects.create_user(
            email="refadmin@example.com",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="User",
            role="admin",
            is_staff=True,
        )
        admin_headers = _auth_headers(admin)

        # Create central code
        c_resp = client.post(
            "/api/v1/referrals/admin/central-codes/",
            data={"code": "NXL-CAMPUS26", "title": "Campus Drive", "max_uses": 50},
            content_type="application/json",
            **admin_headers,
        )
        assert c_resp.status_code == 200
        assert CentralReferralCode.objects.filter(code="NXL-CAMPUS26").exists()

        # Overview endpoint works
        ov_resp = client.get("/api/v1/referrals/admin/overview/", **admin_headers)
        assert ov_resp.status_code == 200
        assert len(ov_resp.json()["central_codes"]) == 1

        # Public college request submission
        req_resp = client.post(
            "/api/v1/colleges/request/",
            data={
                "name": "Walchand College of Engineering",
                "code": "WCE",
                "city": "Sangli",
                "state": "Maharashtra",
                "requester_name": "Student One",
                "requester_email": "student1@example.com",
            },
            content_type="application/json",
        )
        assert req_resp.status_code == 200
        req_id = req_resp.json()["id"]
        assert CollegeRequest.objects.filter(id=req_id, status="pending").exists()

        # Admin approves request -> College created
        app_resp = client.post(
            f"/api/v1/colleges/requests/{req_id}/approve/",
            data={},
            content_type="application/json",
            **admin_headers,
        )
        assert app_resp.status_code == 200
        assert College.objects.filter(name="Walchand College of Engineering", code="WCE").exists()
