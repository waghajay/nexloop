from decimal import Decimal
from django.db import models
from apps.accounts.models import User


class CentralReferralCode(models.Model):
    """Admin-generated centralized referral/campaign code."""

    code = models.CharField(max_length=32, unique=True)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_central_referral_codes",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "central_referral_codes"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.code} ({self.title})"


class Referral(models.Model):
    """Tracks a referred student's signup, qualification rank, tier, and payout status."""

    REFERRAL_TYPE_CHOICES = [
        ("user", "User Referral Code"),
        ("central", "Centralized Admin Code"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending Payment"),
        ("qualified", "Qualified"),
    ]
    TIER_CHOICES = [
        ("pending", "Pending Qualification"),
        ("unlock_milestone", "1st Referral — Incentives Unlocked"),
        ("tier_5pct", "2nd–5th Referral (5% Incentive)"),
        ("tier_10pct", "6th–10th Referral (10% Incentive)"),
        ("exclusive_manual", "11+ Referrals (Exclusive Manual Reward)"),
    ]
    PAYOUT_STATUS_CHOICES = [
        ("not_applicable", "Not Applicable"),
        ("pending", "Pending Payout"),
        ("partially_paid", "Partially Paid (Difference Due)"),
        ("paid", "Paid Out"),
        ("manual_contact_pending", "Manual Outreach Pending"),
        ("manual_contacted", "Manual Outreach Completed"),
    ]

    referral_type = models.CharField(max_length=20, choices=REFERRAL_TYPE_CHOICES)
    referrer_user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="referrals_made",
    )
    central_code = models.ForeignKey(
        CentralReferralCode,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="referrals",
    )
    referred_user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="referred_by_record",
    )
    code_used = models.CharField(max_length=32)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    qualified_rank = models.PositiveIntegerField(null=True, blank=True)
    tier = models.CharField(max_length=32, choices=TIER_CHOICES, default="pending")
    reward_percent = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True
    )
    qualified_paid_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    reward_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    paid_out_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )

    payout_status = models.CharField(
        max_length=32, choices=PAYOUT_STATUS_CHOICES, default="not_applicable"
    )
    payout_reference = models.CharField(max_length=120, blank=True, default="")
    payout_notes = models.TextField(blank=True, default="")
    qualified_at = models.DateTimeField(null=True, blank=True)
    paid_out_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "referrals"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.code_used} -> {self.referred_user.email} ({self.tier})"
