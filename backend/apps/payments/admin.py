from django.contrib import admin
from .models import Payment, SecondInstallmentCampaign


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "application",
        "installment_type",
        "amount",
        "status",
        "razorpay_order_id",
        "razorpay_payment_id",
        "webhook_received",
        "created_at",
    )
    list_filter = ("status", "installment_type", "webhook_received")
    search_fields = (
        "razorpay_order_id",
        "razorpay_payment_id",
        "application__student__user__email",
    )


@admin.register(SecondInstallmentCampaign)
class SecondInstallmentCampaignAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "college",
        "is_published",
        "published_at",
        "published_by",
        "created_at",
    )
    list_filter = ("is_published", "college")
    search_fields = ("title", "description")
