from decimal import Decimal
from typing import Optional
from django.conf import settings
from django.db.models import Count, Q, Sum
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError

from apps.accounts.models import StudentProfile, User
from apps.core.auth import JWTAuth
from .models import CentralReferralCode, Referral
from .services import ensure_student_referral_code

router = Router(tags=["Referrals"])


def _require_admin(request):
    if not request.auth or getattr(request.auth, "role", None) != "admin":
        raise HttpError(403, "Only admins can perform this action")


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

    referrals = (
        Referral.objects.select_related("referred_user")
        .filter(referrer_user=user)
        .order_by("-created_at")
    )
    qualified_count = referrals.filter(status="qualified").count()
    total_earned = (
        referrals.aggregate(total=Sum("reward_amount"))["total"] or Decimal("0.00")
    )
    pending_payout = (
        referrals.filter(payout_status="pending").aggregate(total=Sum("reward_amount"))[
            "total"
        ]
        or Decimal("0.00")
    )
    paid_out = (
        referrals.filter(payout_status="paid").aggregate(total=Sum("reward_amount"))[
            "total"
        ]
        or Decimal("0.00")
    )

    if qualified_count == 0:
        current_tier = "Refer 1st friend to unlock incentives"
    elif qualified_count <= 5:
        current_tier = "5% Incentive Tier (Referrals 2–5)"
    elif qualified_count <= 10:
        current_tier = "10% Incentive Tier (Referrals 6–10)"
    else:
        current_tier = "Exclusive Rewards Tier (11+ Referrals — Team Outreach)"

    items = [
        {
            "id": r.id,
            "referred_name": f"{r.referred_user.first_name} {r.referred_user.last_name}".strip()
            or r.referred_user.email.split("@")[0],
            "status": r.status,
            "qualified_rank": r.qualified_rank,
            "tier": r.tier,
            "reward_percent": str(r.reward_percent) if r.reward_percent is not None else None,
            "qualified_paid_amount": str(r.qualified_paid_amount),
            "reward_amount": str(r.reward_amount),
            "payout_status": r.payout_status,
            "created_at": r.created_at.isoformat(),
            "qualified_at": r.qualified_at.isoformat() if r.qualified_at else None,
        }
        for r in referrals
    ]

    return {
        "referral_code": code,
        "share_url": share_url,
        "total_referrals": referrals.count(),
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

    all_refs = Referral.objects.select_related(
        "referrer_user", "referred_user", "central_code"
    ).order_by("-created_at")

    filtered_refs = all_refs
    if referral_type and referral_type != "all":
        filtered_refs = filtered_refs.filter(referral_type=referral_type)
    if payout_status and payout_status != "all":
        filtered_refs = filtered_refs.filter(payout_status=payout_status)

    total_referrals = all_refs.count()
    qualified_referrals = all_refs.filter(status="qualified").count()
    pending_payout_total = (
        all_refs.filter(payout_status="pending").aggregate(total=Sum("reward_amount"))[
            "total"
        ]
        or Decimal("0.00")
    )
    paid_out_total = (
        all_refs.filter(payout_status="paid").aggregate(total=Sum("reward_amount"))[
            "total"
        ]
        or Decimal("0.00")
    )
    exclusive_pending_count = all_refs.filter(
        tier="exclusive_manual", payout_status="manual_contact_pending"
    ).count()

    # User-wise summary (all referrers who have at least 1 referral)
    referrer_ids = (
        all_refs.filter(referral_type="user", referrer_user__isnull=False)
        .values_list("referrer_user_id", flat=True)
        .distinct()
    )
    user_wise = []
    for uid in referrer_ids:
        u = User.objects.get(pk=uid)
        u_refs = all_refs.filter(referrer_user_id=uid)
        q_count = u_refs.filter(status="qualified").count()
        earned = u_refs.aggregate(total=Sum("reward_amount"))["total"] or Decimal("0.00")
        pending = (
            u_refs.filter(payout_status="pending").aggregate(total=Sum("reward_amount"))[
                "total"
            ]
            or Decimal("0.00")
        )
        paid = (
            u_refs.filter(payout_status="paid").aggregate(total=Sum("reward_amount"))[
                "total"
            ]
            or Decimal("0.00")
        )
        profile = StudentProfile.objects.filter(user=u).first()
        user_wise.append(
            {
                "user_id": u.id,
                "name": f"{u.first_name} {u.last_name}".strip() or u.email,
                "email": u.email,
                "referral_code": profile.referral_code if profile else "—",
                "total_referrals": u_refs.count(),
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

    items = [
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
            "qualified_paid_amount": str(r.qualified_paid_amount),
            "reward_amount": str(r.reward_amount),
            "payout_status": r.payout_status,
            "payout_reference": r.payout_reference,
            "payout_notes": r.payout_notes,
            "created_at": r.created_at.isoformat(),
            "qualified_at": r.qualified_at.isoformat() if r.qualified_at else None,
        }
        for r in filtered_refs
    ]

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
    allowed = {"pending", "paid", "manual_contact_pending", "manual_contacted"}
    if data.payout_status not in allowed:
        raise HttpError(400, "Invalid payout_status")

    ref = Referral.objects.filter(id=referral_id).first()
    if not ref:
        raise HttpError(404, "Referral not found")

    ref.payout_status = data.payout_status
    ref.payout_reference = data.payout_reference.strip()
    ref.payout_notes = data.payout_notes.strip()
    if data.payout_status in ("paid", "manual_contacted") and not ref.paid_out_at:
        ref.paid_out_at = timezone.now()
    ref.save()
    return {
        "id": ref.id,
        "payout_status": ref.payout_status,
        "payout_reference": ref.payout_reference,
    }
