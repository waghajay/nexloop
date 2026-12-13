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

        # Verify deduplicated user_wise & partial payout difference tracking
        ref_user = User.objects.create_user(
            email="diffref@example.com",
            password="StrongPassword123!",
            first_name="Diff",
            last_name="Owner",
            role="student",
        )
        ref_prof = StudentProfile.objects.create(
            user=ref_user,
            mobile_number="+919999988888",
            college=College.objects.create(
                name="DiffCol", code="DIFC", city="Pune", state="Maharashtra"
            ),
            degree="B.Tech",
            branch="CSE",
            current_year=4,
            current_semester=8,
            graduation_year=2027,
            email_verified=True,
        )
        diff_code = ensure_student_referral_code(ref_prof)
        prog = InternshipProgram.objects.create(
            title="Diff Prog",
            slug="diff-prog",
            description="desc",
            domain="Frontend Development",
            duration_weeks=8,
            first_installment=Decimal("999.00"),
            second_installment=Decimal("1000.00"),
            total_fee=Decimal("1999.00"),
            is_published=True,
        )
        sched = CollegeInternshipSchedule.objects.create(
            college=ref_prof.college,
            internship_program=prog,
            start_date=date(2026, 7, 1),
            end_date=date(2026, 9, 1),
            max_students=50,
            is_active=True,
        )
        for i in (1, 2):
            u = User.objects.create_user(
                email=f"diffstu{i}@example.com",
                password="StrongPassword123!",
                first_name=f"D{i}",
                last_name="Stu",
                role="student",
            )
            sp = StudentProfile.objects.create(
                user=u,
                mobile_number="+919876500000",
                college=ref_prof.college,
                degree="B.Tech",
                branch="CSE",
                current_year=3,
                current_semester=6,
                graduation_year=2028,
                email_verified=True,
            )
            register_referral_for_user(u, diff_code)
            app = InternshipApplication.objects.create(
                student=sp,
                internship_program=prog,
                college=ref_prof.college,
                college_schedule=sched,
                status="email_verified",
                first_installment_amount=Decimal("999.00"),
                second_installment_amount=Decimal("1000.00"),
                total_fee_amount=Decimal("1999.00"),
            )
            p1 = Payment.objects.create(
                application=app,
                installment_type="first",
                amount=Decimal("999.00"),
                razorpay_order_id=f"ord_diff1_{i}",
                status="pending",
            )
            with patch("apps.notifications.services.send_mail", return_value=1):
                process_successful_payment(p1, f"pay_diff1_{i}")

        # Mark 2nd referral (5% of 999 = 49.95) as paid
        ref2 = Referral.objects.get(referrer_user=ref_user, qualified_rank=2)
        assert ref2.reward_amount == Decimal("49.95")
        pay_resp = client.post(
            f"/api/v1/referrals/admin/{ref2.id}/payout/",
            data={"payout_status": "paid"},
            content_type="application/json",
            **admin_headers,
        )
        assert pay_resp.status_code == 200

        # Now referred student #2 pays 2nd installment (1000) -> total 1999 -> reward 99.95 -> 50.00 diff due
        p2 = Payment.objects.create(
            application=ref2.referred_user.student_profile.applications.first(),
            installment_type="second",
            amount=Decimal("1000.00"),
            razorpay_order_id="ord_diff2_2",
            status="pending",
        )
        with patch("apps.notifications.services.send_mail", return_value=1):
            process_successful_payment(p2, "pay_diff2_2")

        ref2.refresh_from_db()
        assert ref2.reward_amount == Decimal("99.95")
        assert ref2.paid_out_amount == Decimal("49.95")
        assert ref2.payout_status == "partially_paid"

        # Deduplicated user_wise has exactly 1 entry for ref_user
        ov2 = client.get("/api/v1/referrals/admin/overview/", **admin_headers).json()
        matching = [u for u in ov2["user_wise"] if u["user_id"] == ref_user.id]
        assert len(matching) == 1
        assert matching[0]["mobile_number"] == "+919999988888"
        assert matching[0]["pending_payout"] == "50.00"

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
