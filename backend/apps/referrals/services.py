import secrets
from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from ninja.errors import HttpError

from apps.accounts.models import StudentProfile, User
from apps.payments.models import Payment
from .models import CentralReferralCode, Referral

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def ensure_student_referral_code(profile: StudentProfile) -> str:
    """Returns the student's unique referral code, generating one if missing."""
    if profile.referral_code:
        return profile.referral_code

    for _ in range(15):
        suffix = "".join(secrets.choice(ALPHABET) for _ in range(6))
        candidate = f"NXL-{suffix}"
        if (
            not StudentProfile.objects.filter(referral_code=candidate).exists()
            and not CentralReferralCode.objects.filter(code=candidate).exists()
        ):
            profile.referral_code = candidate
            profile.save(update_fields=["referral_code", "updated_at"])
            return candidate
    raise RuntimeError("Could not generate unique referral code")


def register_referral_for_user(referred_user: User, raw_code: str | None) -> Referral | None:
    """Validates and links a referral code (user or centralized admin code) at signup."""
    if not raw_code or not raw_code.strip():
        return None

    code = raw_code.strip().upper()
    if Referral.objects.filter(referred_user=referred_user).exists():
        return Referral.objects.get(referred_user=referred_user)

    student_referrer = (
        StudentProfile.objects.select_related("user")
        .filter(referral_code__iexact=code)
        .first()
    )
    if student_referrer:
        if student_referrer.user_id == referred_user.id:
            raise HttpError(400, "You cannot use your own referral code")
        return Referral.objects.create(
            referral_type="user",
            referrer_user=student_referrer.user,
            referred_user=referred_user,
            code_used=student_referrer.referral_code or code,
            status="pending",
            tier="pending",
            payout_status="not_applicable",
        )

    central = CentralReferralCode.objects.filter(code__iexact=code, is_active=True).first()
    if central:
        if central.max_uses is not None and central.referrals.count() >= central.max_uses:
            raise HttpError(400, "This referral code has reached its usage limit")
        return Referral.objects.create(
            referral_type="central",
            central_code=central,
            referred_user=referred_user,
            code_used=central.code,
            status="pending",
            tier="pending",
            payout_status="not_applicable",
        )

    raise HttpError(400, "Invalid or inactive referral code")


def _tier_for_user_rank(rank: int) -> tuple[str, Decimal | None, str]:
    """Returns (tier, reward_percent, payout_status) for a user referral rank."""
    if rank == 1:
        return "unlock_milestone", Decimal("0.00"), "not_applicable"
    if 2 <= rank <= 5:
        return "tier_5pct", Decimal("5.00"), "pending"
    if 6 <= rank <= 10:
        return "tier_10pct", Decimal("10.00"), "pending"
    return "exclusive_manual", None, "manual_contact_pending"


def qualify_referral_on_payment(payment: Payment) -> Referral | None:
    """Qualifies a pending referral on verified payment and recalculates incentive reward."""
    referred_user = payment.application.student.user

    with transaction.atomic():
        referral = (
            Referral.objects.select_for_update()
            .filter(referred_user=referred_user)
            .first()
        )
        if not referral:
            return None

        completed_payments = Payment.objects.filter(
            application=payment.application, status="completed"
        )
        total_paid = sum((p.amount for p in completed_payments), Decimal("0.00"))

        if referral.status == "pending":
            if referral.referral_type == "user" and referral.referrer_user_id:
                User.objects.select_for_update().get(pk=referral.referrer_user_id)
                rank = (
                    Referral.objects.filter(
                        referrer_user_id=referral.referrer_user_id,
                        status="qualified",
                    ).count()
                    + 1
                )
                tier, pct, payout_status = _tier_for_user_rank(rank)
            else:
                if referral.central_code_id:
                    CentralReferralCode.objects.select_for_update().get(
                        pk=referral.central_code_id
                    )
                rank = (
                    Referral.objects.filter(
                        central_code_id=referral.central_code_id,
                        status="qualified",
                    ).count()
                    + 1
                )
                tier, pct, payout_status = "central_campaign", Decimal("0.00"), "not_applicable"

            referral.status = "qualified"
            referral.qualified_rank = rank
            referral.tier = tier
            referral.reward_percent = pct
            referral.payout_status = payout_status
            referral.qualified_at = timezone.now()

        referral.qualified_paid_amount = total_paid
        if referral.reward_percent is not None:
            referral.reward_amount = (
                total_paid * referral.reward_percent / Decimal("100")
            ).quantize(Decimal("0.01"))
            if referral.reward_percent > 0:
                remaining = referral.reward_amount - referral.paid_out_amount
                if referral.paid_out_amount > 0 and remaining > 0:
                    referral.payout_status = "partially_paid"
                elif referral.paid_out_amount > 0 and remaining <= 0:
                    referral.payout_status = "paid"
                else:
                    referral.payout_status = "pending"
        else:
            referral.reward_amount = Decimal("0.00")

        referral.save()
        return referral
