from ninja import Router
from ninja.errors import HttpError
from django.shortcuts import get_object_or_404
from django.http import FileResponse, HttpResponse

from apps.core.auth import JWTAuth
from apps.applications.models import InternshipApplication
from apps.payments.models import Payment
from .models import Document, DocumentVerification, PaymentReceipt
from .schemas import VerificationOut
from .services import generate_qr_code, generate_receipt_for_payment, generate_receipt_pdf

router = Router(tags=["Documents"])

@router.get("/download/{document_type}/", auth=JWTAuth())
def download_document(request, document_type: str):
    user = request.auth
    if user.role != "student":
        raise HttpError(403, "Only students can download their documents")
        
    application = InternshipApplication.objects.filter(student__user=user).first()
    if not application:
        raise HttpError(404, "Application not found")

    document = Document.objects.filter(application=application, document_type=document_type, is_valid=True).first()
    
    if not document:
        raise HttpError(404, f"{document_type.replace('_', ' ').title()} not found. Please ensure your payment is complete.")
    
    # Ensure the file actually exists on disk
    if not document.file or not document.file.storage.exists(document.file.name):
        raise HttpError(500, "Document file is missing from storage.")

    return FileResponse(
        document.file.open("rb"),
        as_attachment=True,
        filename=document.file_name,
        content_type="application/pdf"
    )


@router.get("/qr/{document_type}/", auth=JWTAuth())
def get_document_qr(request, document_type: str):
    user = request.auth
    if user.role != "student":
        raise HttpError(403, "Only students can access document QR codes")

    application = InternshipApplication.objects.filter(student__user=user).first()
    if not application:
        raise HttpError(404, "Application not found")

    document = Document.objects.filter(
        application=application, document_type=document_type, is_valid=True
    ).first()
    if not document:
        raise HttpError(404, "Document not found")

    if document.qr_code and document.qr_code.storage.exists(document.qr_code.name):
        return FileResponse(
            document.qr_code.open("rb"),
            content_type="image/png",
            filename=f"qr_{document.document_id}.png",
        )

    qr_content = generate_qr_code(document.verification_url)
    return HttpResponse(qr_content.read(), content_type="image/png")


@router.get("/receipt/{payment_id}/", auth=JWTAuth())
def download_payment_receipt(request, payment_id: int):
    user = request.auth
    if user.role != "student":
        raise HttpError(403, "Only students can download receipts")

    payment = (
        Payment.objects.select_related(
            "application__student__user", "application__internship_program"
        )
        .filter(id=payment_id, application__student__user=user)
        .first()
    )
    if not payment:
        raise HttpError(404, "Payment record not found")
    if payment.status != "completed":
        raise HttpError(400, "Receipt is only available for completed payments")

    receipt = PaymentReceipt.objects.filter(payment=payment).first()
    if not receipt:
        receipt = generate_receipt_for_payment(payment)

    if receipt.file and receipt.file.storage.exists(receipt.file.name):
        return FileResponse(
            receipt.file.open("rb"),
            as_attachment=True,
            filename=receipt.file_name,
            content_type="application/pdf",
        )

    pdf_bytes = generate_receipt_pdf(payment, receipt_number=receipt.receipt_number)
    resp = HttpResponse(pdf_bytes, content_type="application/pdf")
    resp["Content-Disposition"] = (
        f'attachment; filename="{receipt.file_name}"'
    )
    return resp

# --- Public Verification Endpoint ---

@router.get("/verify/{document_id}/", auth=None, response=VerificationOut)
def verify_document(request, document_id: str):
    """Public endpoint for anyone to verify a document by scanning the QR code."""
    document = Document.objects.filter(document_id=document_id).first()
    
    # Log the verification attempt
    ip = request.META.get("REMOTE_ADDR")
    ua = request.META.get("HTTP_USER_AGENT", "")
    
    if not document:
        raise HttpError(404, "Document not found")

    # Log verification
    DocumentVerification.objects.create(
        document=document,
        ip_address=ip,
        user_agent=ua,
        is_valid=document.is_valid
    )

    app = document.application
    snapshot = document.data_snapshot or {}

    return {
        "document_id": document.document_id,
        "document_type": document.document_type,
        "student_name": snapshot.get(
            "student_name",
            f"{app.student.user.first_name} {app.student.user.last_name}".strip(),
        ),
        "internship_domain": snapshot.get(
            "internship_domain",
            app.internship_program.domain,
        ),
        "issue_date": snapshot.get(
            "issue_date",
            document.issued_at.strftime("%Y-%m-%d"),
        ),
        "issuing_organizations": snapshot.get(
            "issuing_organizations",
            ["NEXLOOP EduTech", "Pinnacle Technologies"],
        ),
        "is_valid": document.is_valid,
        "revoked": not document.is_valid,
        "revoked_reason": document.revoked_reason if not document.is_valid else None,
    }