from django.contrib import admin
from .models import CentralReferralCode, Referral


@admin.register(CentralReferralCode)
class CentralReferralCodeAdmin(admin.ModelAdmin):
    list_display = ("id", "code", "title", "is_active", "max_uses", "created_by", "created_at")
    list_filter = ("is_active",)
    search_fields = ("code", "title")


@admin.register(Referral)
class ReferralAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "code_used",
        "referral_type",
        "referrer_user",
        "referred_user",
        "status",
        "qualified_rank",
        "tier",
        "reward_amount",
        "payout_status",
        "created_at",
    )
    list_filter = ("referral_type", "status", "tier", "payout_status")
    search_fields = ("code_used", "referrer_user__email", "referred_user__email")
