from django.contrib import admin
from .models import Document, DocumentSequence, DocumentVerification, PaymentReceipt


@admin.register(DocumentSequence)
class DocumentSequenceAdmin(admin.ModelAdmin):
    list_display = ("document_type", "last_sequence", "updated_at")


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "document_id",
        "document_type",
        "application",
        "is_valid",
        "issued_at",
    )
    list_filter = ("document_type", "is_valid")
    search_fields = (
        "document_id",
        "application__student__user__email",
        "application__student__user__first_name",
    )


@admin.register(PaymentReceipt)
class PaymentReceiptAdmin(admin.ModelAdmin):
    list_display = ("id", "receipt_number", "payment", "issued_at")
    search_fields = ("receipt_number", "payment__razorpay_payment_id")


@admin.register(DocumentVerification)
class DocumentVerificationAdmin(admin.ModelAdmin):
    list_display = ("id", "document", "is_valid", "ip_address", "verified_at")
    list_filter = ("is_valid",)
    search_fields = ("document__document_id", "ip_address")
