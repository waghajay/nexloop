from decimal import Decimal
from typing import Optional
from django.conf import settings
from django.db.models import Count, Q, Sum
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError

from apps.accounts.models import StudentProfile, User
from apps.core.auth import JWTAuth
from apps.payments.models import Payment
from .models import CentralReferralCode, Referral
from .services import ensure_student_referral_code

router = Router(tags=["Referrals"])


def _require_admin(request):
    if not request.auth or getattr(request.auth, "role", None) != "admin":
        raise HttpError(403, "Only admins can perform this action")


def _installment_flags(user_id: int) -> tuple[bool, bool]:
    paid_types = set(
        Payment.objects.filter(
            application__student__user_id=user_id,
            status="completed",
        ).values_list("installment_type", flat=True)
    )
    return ("first" in paid_types, "second" in paid_types)


def _remaining_payout(r: Referral) -> Decimal:
    if r.payout_status in ("not_applicable", "manual_contact_pending", "manual_contacted"):
        return Decimal("0.00")
    diff = r.reward_amount - r.paid_out_amount
    return diff if diff > Decimal("0.00") else Decimal("0.00")


class CentralCodeCreateIn(Schema):
    code: str
    title: str
    description: str = ""
    max_uses: Optional[int] = None


class PayoutUpdateIn(Schema):
    payout_status: str
    payout_reference: str = ""
    payout_notes: str = ""


# --- Student Referral Endpoints ---


@router.get("/me/", auth=JWTAuth())
def get_my_referrals(request):
    user = request.auth
    if user.role != "student":
        raise HttpError(403, "Only students can view student referrals")

    profile = user.student_profile
    code = ensure_student_referral_code(profile)
    share_url = f"{settings.FRONTEND_URL.rstrip('/')}/register?ref={code}"

    referrals = list(
        Referral.objects.select_related("referred_user")
        .filter(referrer_user=user)
        .order_by("-created_at")
    )
    qualified_count = sum(1 for r in referrals if r.status == "qualified")
    total_earned = sum((r.reward_amount for r in referrals), Decimal("0.00"))
    pending_payout = sum((_remaining_payout(r) for r in referrals), Decimal("0.00"))
    paid_out = sum((r.paid_out_amount for r in referrals), Decimal("0.00"))

    if qualified_count == 0:
        current_tier = "Refer 1st friend to unlock incentives"
    elif qualified_count <= 5:
        current_tier = "5% Incentive Tier (Referrals 2–5)"
    elif qualified_count <= 10:
        current_tier = "10% Incentive Tier (Referrals 6–10)"
    else:
        current_tier = "Exclusive Rewards Tier (11+ Referrals — Team Outreach)"

    items = []
    for r in referrals:
        first_paid, second_paid = _installment_flags(r.referred_user_id)
        remaining = _remaining_payout(r)
        items.append(
            {
                "id": r.id,
                "referred_name": f"{r.referred_user.first_name} {r.referred_user.last_name}".strip()
                or r.referred_user.email.split("@")[0],
                "status": r.status,
                "qualified_rank": r.qualified_rank,
                "tier": r.tier,
                "reward_percent": str(r.reward_percent) if r.reward_percent is not None else None,
                "first_installment_paid": first_paid,
                "second_installment_paid": second_paid,
                "qualified_paid_amount": str(r.qualified_paid_amount),
                "reward_amount": str(r.reward_amount),
                "paid_out_amount": str(r.paid_out_amount),
                "remaining_payout_amount": str(remaining),
                "payout_status": r.payout_status,
                "created_at": r.created_at.isoformat(),
                "qualified_at": r.qualified_at.isoformat() if r.qualified_at else None,
            }
        )

    return {
        "referral_code": code,
        "share_url": share_url,
        "total_referrals": len(referrals),
        "qualified_referrals": qualified_count,
        "incentive_unlocked": qualified_count >= 1,
        "exclusive_tier_unlocked": qualified_count > 10,
        "current_tier_label": current_tier,
        "total_earned": str(total_earned),
        "pending_payout": str(pending_payout),
        "paid_out": str(paid_out),
        "referrals": items,
    }


# --- Admin Referral Endpoints ---


@router.get("/admin/overview/", auth=JWTAuth())
def admin_referral_overview(
    request,
    referral_type: Optional[str] = None,
    payout_status: Optional[str] = None,
):
    _require_admin(request)

    all_refs_qs = Referral.objects.select_related(
        "referrer_user", "referred_user", "central_code"
    ).order_by("-created_at")
    all_refs = list(all_refs_qs)

    filtered_refs = all_refs
    if referral_type and referral_type != "all":
        filtered_refs = [r for r in filtered_refs if r.referral_type == referral_type]
    if payout_status and payout_status != "all":
        filtered_refs = [r for r in filtered_refs if r.payout_status == payout_status]

    total_referrals = len(all_refs)
    qualified_referrals = sum(1 for r in all_refs if r.status == "qualified")
    pending_payout_total = sum((_remaining_payout(r) for r in all_refs), Decimal("0.00"))
    paid_out_total = sum((r.paid_out_amount for r in all_refs), Decimal("0.00"))
    exclusive_pending_count = sum(
        1
        for r in all_refs
        if r.tier == "exclusive_manual" and r.payout_status == "manual_contact_pending"
    )

    # Deduplicated user-wise summary (order_by() clears Meta.ordering before distinct())
    referrer_ids = list(
        Referral.objects.filter(referral_type="user", referrer_user__isnull=False)
        .order_by()
        .values_list("referrer_user_id", flat=True)
        .distinct()
    )
    user_wise = []
    for uid in referrer_ids:
        u = User.objects.get(pk=uid)
        u_refs = [r for r in all_refs if r.referrer_user_id == uid]
        q_count = sum(1 for r in u_refs if r.status == "qualified")
        earned = sum((r.reward_amount for r in u_refs), Decimal("0.00"))
        pending = sum((_remaining_payout(r) for r in u_refs), Decimal("0.00"))
        paid = sum((r.paid_out_amount for r in u_refs), Decimal("0.00"))
        profile = StudentProfile.objects.filter(user=u).first()
        user_wise.append(
            {
                "user_id": u.id,
                "name": f"{u.first_name} {u.last_name}".strip() or u.email,
                "email": u.email,
                "mobile_number": profile.mobile_number if profile else "—",
                "referral_code": profile.referral_code if profile else "—",
                "total_referrals": len(u_refs),
                "qualified_referrals": q_count,
                "incentive_unlocked": q_count >= 1,
                "exclusive_tier": q_count > 10,
                "total_earned": str(earned),
                "pending_payout": str(pending),
                "paid_out": str(paid),
            }
        )
    user_wise.sort(key=lambda x: (-x["qualified_referrals"], -x["total_referrals"]))

    central_codes = []
    for c in CentralReferralCode.objects.annotate(
        total_uses=Count("referrals"),
        qualified_uses=Count("referrals", filter=Q(referrals__status="qualified")),
    ):
        revenue = (
            c.referrals.aggregate(total=Sum("qualified_paid_amount"))["total"]
            or Decimal("0.00")
        )
        central_codes.append(
            {
                "id": c.id,
                "code": c.code,
                "title": c.title,
                "description": c.description,
                "is_active": c.is_active,
                "max_uses": c.max_uses,
                "total_uses": c.total_uses,
                "qualified_uses": c.qualified_uses,
                "revenue_generated": str(revenue),
                "created_at": c.created_at.isoformat(),
            }
        )

    items = []
    for r in filtered_refs:
        first_paid, second_paid = _installment_flags(r.referred_user_id)
        remaining = _remaining_payout(r)
        items.append(
            {
                "id": r.id,
                "referral_type": r.referral_type,
                "code_used": r.code_used,
                "referrer_name": (
                    f"{r.referrer_user.first_name} {r.referrer_user.last_name}".strip()
                    or r.referrer_user.email
                )
                if r.referrer_user
                else (r.central_code.title if r.central_code else "Central"),
                "referrer_email": r.referrer_user.email if r.referrer_user else "Admin Campaign",
                "referred_name": f"{r.referred_user.first_name} {r.referred_user.last_name}".strip()
                or r.referred_user.email,
                "referred_email": r.referred_user.email,
                "status": r.status,
                "qualified_rank": r.qualified_rank,
                "tier": r.tier,
                "reward_percent": str(r.reward_percent) if r.reward_percent is not None else None,
                "first_installment_paid": first_paid,
                "second_installment_paid": second_paid,
                "qualified_paid_amount": str(r.qualified_paid_amount),
                "reward_amount": str(r.reward_amount),
                "paid_out_amount": str(r.paid_out_amount),
                "remaining_payout_amount": str(remaining),
                "payout_status": r.payout_status,
                "payout_reference": r.payout_reference,
                "payout_notes": r.payout_notes,
                "created_at": r.created_at.isoformat(),
                "qualified_at": r.qualified_at.isoformat() if r.qualified_at else None,
            }
        )

    return {
        "kpis": {
            "total_referrals": total_referrals,
            "qualified_referrals": qualified_referrals,
            "pending_payout_total": str(pending_payout_total),
            "paid_out_total": str(paid_out_total),
            "exclusive_pending_count": exclusive_pending_count,
        },
        "central_codes": central_codes,
        "user_wise": user_wise,
        "items": items,
    }


@router.post("/admin/central-codes/", auth=JWTAuth())
def create_central_code(request, data: CentralCodeCreateIn):
    _require_admin(request)
    code = data.code.strip().upper()
    if len(code) < 3:
        raise HttpError(400, "Code must be at least 3 characters")
    if (
        CentralReferralCode.objects.filter(code__iexact=code).exists()
        or StudentProfile.objects.filter(referral_code__iexact=code).exists()
    ):
        raise HttpError(409, "A referral code with this value already exists")

    obj = CentralReferralCode.objects.create(
        code=code,
        title=data.title.strip(),
        description=data.description.strip(),
        max_uses=data.max_uses,
        created_by=request.auth,
    )
    return {
        "id": obj.id,
        "code": obj.code,
        "title": obj.title,
        "description": obj.description,
        "is_active": obj.is_active,
        "max_uses": obj.max_uses,
        "created_at": obj.created_at.isoformat(),
    }


@router.post("/admin/central-codes/{code_id}/toggle/", auth=JWTAuth())
def toggle_central_code(request, code_id: int):
    _require_admin(request)
    obj = CentralReferralCode.objects.filter(id=code_id).first()
    if not obj:
        raise HttpError(404, "Central referral code not found")
    obj.is_active = not obj.is_active
    obj.save(update_fields=["is_active", "updated_at"])
    return {"id": obj.id, "code": obj.code, "is_active": obj.is_active}


@router.post("/admin/{referral_id}/payout/", auth=JWTAuth())
def update_referral_payout(request, referral_id: int, data: PayoutUpdateIn):
    _require_admin(request)
    allowed = {"pending", "partially_paid", "paid", "manual_contact_pending", "manual_contacted"}
    if data.payout_status not in allowed:
        raise HttpError(400, "Invalid payout_status")

    ref = Referral.objects.filter(id=referral_id).first()
    if not ref:
        raise HttpError(404, "Referral not found")

    ref.payout_status = data.payout_status
    ref.payout_reference = data.payout_reference.strip()
    ref.payout_notes = data.payout_notes.strip()
    if data.payout_status == "paid":
        ref.paid_out_amount = ref.reward_amount
        ref.paid_out_at = timezone.now()
    elif data.payout_status == "manual_contacted" and not ref.paid_out_at:
        ref.paid_out_at = timezone.now()
    ref.save()
    return {
        "id": ref.id,
        "payout_status": ref.payout_status,
        "paid_out_amount": str(ref.paid_out_amount),
        "remaining_payout_amount": str(_remaining_payout(ref)),
        "payout_reference": ref.payout_reference,
    }
