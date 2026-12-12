from django.db import models
from apps.applications.models import InternshipApplication

class DocumentSequence(models.Model):
    DOCUMENT_TYPE_CHOICES = [
        ("offer_letter", "Offer Letter"),
        ("certificate", "Certificate"),
        ("receipt", "Payment Receipt"),
    ]
    document_type = models.CharField(max_length=20, choices=DOCUMENT_TYPE_CHOICES, unique=True)
    last_sequence = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "document_sequences"

    def __str__(self):
        return f"{self.document_type} - {self.last_sequence}"


class Document(models.Model):
    DOCUMENT_TYPES = [
        ("offer_letter", "Offer Letter"),
        ("certificate", "Completion Certificate"),
    ]
    document_type = models.CharField(max_length=30, choices=DOCUMENT_TYPES)
    
    application = models.ForeignKey(InternshipApplication, on_delete=models.CASCADE, related_name="documents")
    document_id = models.CharField(max_length=50, unique=True)
    
    file = models.FileField(upload_to="documents/%Y/%m/")
    file_name = models.CharField(max_length=255)
    
    qr_code = models.ImageField(upload_to="qr_codes/%Y/%m/", null=True, blank=True)
    verification_url = models.URLField(max_length=500)
    data_snapshot = models.JSONField(default=dict, blank=True)
    reissued_from = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reissues",
    )
    
    is_valid = models.BooleanField(default=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.TextField(blank=True, default="")
    
    issued_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "documents"
        ordering = ["-issued_at"]

    def __str__(self):
        return f"{self.document_id} - {self.document_type}"


class PaymentReceipt(models.Model):
    payment = models.OneToOneField(
        "payments.Payment",
        on_delete=models.CASCADE,
        related_name="receipt",
    )
    receipt_number = models.CharField(max_length=100, unique=True)
    file = models.FileField(upload_to="documents/receipts/%Y/%m/")
    file_name = models.CharField(max_length=255)
    data_snapshot = models.JSONField(default=dict, blank=True)
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "payment_receipts"
        ordering = ["-issued_at"]

    def __str__(self):
        return f"{self.receipt_number} - Payment #{self.payment_id}"


class DocumentVerification(models.Model):
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name="verifications")
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default="")
    is_valid = models.BooleanField()
    verified_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "document_verifications"
        ordering = ["-verified_at"]