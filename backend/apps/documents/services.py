from io import BytesIO

import qrcode
from django.conf import settings
from django.core.files.base import ContentFile
from django.db import transaction
from django.utils import timezone
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.pdfgen import canvas

from apps.applications.models import InternshipApplication
from .models import Document, DocumentSequence, PaymentReceipt

DOCUMENT_PREFIXES = {
    "offer_letter": "OL",
    "certificate": "CC",
    "receipt": "RC",
}

ISSUING_ORGANIZATIONS = ["NEXLOOP EduTech", "Pinnacle Technologies"]


def generate_document_id(document_type: str) -> str:
    """Generates a unique Document ID like NXL-PINCL-OL-2026-00001."""
    if document_type not in DOCUMENT_PREFIXES:
        raise ValueError(f"Unsupported document_type: {document_type}")

    with transaction.atomic():
        seq, _ = DocumentSequence.objects.select_for_update().get_or_create(
            document_type=document_type,
            defaults={"last_sequence": 0},
        )
        seq.last_sequence += 1
        seq.save(update_fields=["last_sequence", "updated_at"])

        prefix = DOCUMENT_PREFIXES[document_type]
        year = timezone.now().year
        return f"NXL-PINCL-{prefix}-{year}-{seq.last_sequence:05d}"


def generate_qr_code(url: str) -> ContentFile:
    """Generates a QR code PNG image for a given URL."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buffer = BytesIO()
    img.save(buffer, format="PNG")
    return ContentFile(buffer.getvalue())


def build_document_snapshot(
    application: InternshipApplication,
    document_type: str,
    doc_id: str,
    issued_at=None,
) -> dict:
    """Captures an immutable snapshot of verified DB records at issuance time."""
    issued_dt = issued_at or timezone.now()
    student_profile = application.student
    user = student_profile.user
    program = application.internship_program
    schedule = application.college_schedule

    student_name = f"{user.first_name} {user.last_name}".strip() or user.email
    start_date = (
        schedule.start_date.strftime("%B %d, %Y") if schedule else "To be announced"
    )
    end_date = (
        schedule.end_date.strftime("%B %d, %Y") if schedule else "To be announced"
    )

    return {
        "document_id": doc_id,
        "document_type": document_type,
        "student_name": student_name,
        "student_email": user.email,
        "college_name": application.college.name,
        "degree": student_profile.degree,
        "branch": student_profile.branch,
        "program_title": program.title,
        "internship_domain": program.domain,
        "duration_weeks": program.duration_weeks,
        "start_date": start_date,
        "end_date": end_date,
        "start_date_iso": schedule.start_date.isoformat() if schedule else None,
        "end_date_iso": schedule.end_date.isoformat() if schedule else None,
        "issue_date": issued_dt.strftime("%Y-%m-%d"),
        "issue_date_display": issued_dt.strftime("%B %d, %Y"),
        "issuing_organizations": ISSUING_ORGANIZATIONS,
        "verification_url": f"{settings.FRONTEND_URL}/verify?id={doc_id}",
    }


def _draw_a4_frame(p: canvas.Canvas, width: float, height: float) -> None:
    """Draws consistent A4 border and NEXLOOP + Pinnacle Technologies header."""
    p.setStrokeColor(HexColor("#1e293b"))
    p.setLineWidth(1.5)
    p.rect(0.45 * inch, 0.45 * inch, width - 0.9 * inch, height - 0.9 * inch)

    p.setStrokeColor(HexColor("#cbd5e1"))
    p.setLineWidth(0.5)
    p.rect(0.53 * inch, 0.53 * inch, width - 1.06 * inch, height - 1.06 * inch)

    p.setFont("Helvetica-Bold", 22)
    p.setFillColor(HexColor("#1a237e"))
    p.drawCentredString(width / 2, height - 1.05 * inch, "NEXLOOP EduTech")

    p.setFont("Helvetica", 11)
    p.setFillColor(HexColor("#475569"))
    p.drawCentredString(
        width / 2,
        height - 1.3 * inch,
        "In Partnership with Pinnacle Technologies",
    )

    p.setStrokeColor(HexColor("#1a237e"))
    p.setLineWidth(1.5)
    p.line(0.9 * inch, height - 1.48 * inch, width - 0.9 * inch, height - 1.48 * inch)


def generate_pdf(
    application: InternshipApplication,
    document_type: str,
    doc_id: str,
    snapshot: dict | None = None,
) -> ContentFile:
    """Generates a reusable A4 Offer Letter or Completion Certificate PDF."""
    data = snapshot or build_document_snapshot(application, document_type, doc_id)
    buffer = BytesIO()
    width, height = A4
    p = canvas.Canvas(buffer, pagesize=A4)

    _draw_a4_frame(p, width, height)

    # Document Title
    p.setFont("Helvetica-Bold", 17)
    p.setFillColor(HexColor("#0f172a"))
    title = (
        "INTERNSHIP OFFER LETTER"
        if document_type == "offer_letter"
        else "INTERNSHIP COMPLETION CERTIFICATE"
    )
    p.drawCentredString(width / 2, height - 1.98 * inch, title)

    # Metadata & Academic Block
    y = height - 2.42 * inch
    p.setFont("Helvetica", 10)
    p.setFillColor(HexColor("#334155"))
    p.drawString(0.9 * inch, y, f"Document ID: {data['document_id']}")
    p.drawRightString(
        width - 0.9 * inch,
        y,
        f"Issue Date: {data['issue_date_display']}",
    )

    y -= 0.28 * inch
    p.setFillColor(HexColor("#f8fafc"))
    p.setStrokeColor(HexColor("#e2e8f0"))
    p.setLineWidth(0.75)
    box_height = 1.25 * inch if document_type == "offer_letter" else 1.05 * inch
    p.rect(0.9 * inch, y - box_height, width - 1.8 * inch, box_height, fill=1, stroke=1)

    meta_rows = [
        ("Student Name", data["student_name"]),
        ("College", data["college_name"]),
    ]
    if document_type == "offer_letter":
        meta_rows.append(("Student Email", data["student_email"]))
        meta_rows.append(("Academic Program", f"{data['degree']} ({data['branch']})"))
    meta_rows.append(("Internship Domain", data["internship_domain"]))
    meta_rows.append(
        ("Internship Period", f"{data['start_date']} to {data['end_date']}")
    )

    row_y = y - 0.22 * inch
    for label, value in meta_rows:
        p.setFont("Helvetica-Bold", 9.5)
        p.setFillColor(HexColor("#475569"))
        p.drawString(1.05 * inch, row_y, f"{label}:")
        p.setFont("Helvetica", 9.5)
        p.setFillColor(HexColor("#0f172a"))
        p.drawString(2.55 * inch, row_y, str(value)[:75])
        row_y -= 0.19 * inch

    # Body Content
    styles = getSampleStyleSheet()
    body_style = ParagraphStyle(
        "BodyText",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=15.5,
        alignment=TA_JUSTIFY,
        textColor=HexColor("#1e293b"),
    )

    content_y = y - box_height - 0.35 * inch
    if document_type == "offer_letter":
        salutation = f"Dear {data['student_name']},"
        body_text = (
            f"We are pleased to offer you an internship position in the <b>{data['program_title']}</b> "
            f"program at <b>NEXLOOP EduTech</b>, in partnership with <b>Pinnacle Technologies</b>, "
            f"in the domain of <b>{data['internship_domain']}</b>.<br/><br/>"
            f"This internship is scheduled from <b>{data['start_date']}</b> to <b>{data['end_date']}</b>, "
            f"spanning a duration of <b>{data['duration_weeks']} weeks</b>. "
            f"Your academic enrollment details from <b>{data['college_name']}</b> "
            f"({data['degree']} - {data['branch']}) have been recorded for this cohort.<br/><br/>"
            f"During this program, you will work on structured practical assignments and industry-aligned "
            f"projects. We congratulate you on your selection and look forward to your active participation."
        )
    else:
        salutation = "To Whom It May Concern,"
        body_text = (
            f"This certificate is awarded to <b>{data['student_name']}</b>, a student of "
            f"<b>{data['college_name']}</b>, in recognition of fulfilling all program and fee requirements "
            f"for the <b>{data['program_title']}</b> internship at <b>NEXLOOP EduTech</b>, conducted in "
            f"partnership with <b>Pinnacle Technologies</b>.<br/><br/>"
            f"The internship program is in the domain of <b>{data['internship_domain']}</b> with a "
            f"duration of <b>{data['duration_weeks']} weeks</b>, for the scheduled internship period of "
            f"<b>{data['start_date']}</b> to <b>{data['end_date']}</b>.<br/><br/>"
            f"Issued on <b>{data['issue_date_display']}</b>. We commend {data['student_name']} for their "
            f"commitment and wish them continued success in their future endeavors."
        )

    p.setFont("Helvetica-Bold", 11.5)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(0.9 * inch, content_y, salutation)

    p_wrap = Paragraph(body_text, body_style)
    _, h = p_wrap.wrap(width - 1.8 * inch, 3.6 * inch)
    p_wrap.drawOn(p, 0.9 * inch, content_y - h - 10)

    # Authorized Signatory Placeholders
    sig_y = 2.05 * inch
    p.setStrokeColor(HexColor("#334155"))
    p.setLineWidth(0.9)
    p.line(1.0 * inch, sig_y, 2.9 * inch, sig_y)
    p.setFont("Helvetica-Bold", 10)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(1.0 * inch, sig_y - 0.18 * inch, "NEXLOOP EduTech")
    p.setFont("Helvetica", 9)
    p.setFillColor(HexColor("#64748b"))
    p.drawString(1.0 * inch, sig_y - 0.34 * inch, "Authorized Signatory Placeholder")

    p.line(width - 2.9 * inch, sig_y, width - 1.0 * inch, sig_y)
    p.setFont("Helvetica-Bold", 10)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(width - 2.9 * inch, sig_y - 0.18 * inch, "Pinnacle Technologies")
    p.setFont("Helvetica", 9)
    p.setFillColor(HexColor("#64748b"))
    p.drawString(width - 2.9 * inch, sig_y - 0.34 * inch, "Authorized Signatory Placeholder")

    # QR Code & Public Verification Footer
    verify_url = data["verification_url"]
    qr_content = generate_qr_code(verify_url)
    p.drawImage(
        ImageReader(BytesIO(qr_content.read())),
        width - 1.85 * inch,
        0.65 * inch,
        width=1.05 * inch,
        height=1.05 * inch,
    )

    p.setFont("Helvetica", 8.5)
    p.setFillColor(HexColor("#475569"))
    p.drawString(
        0.9 * inch,
        1.02 * inch,
        f"Verify authenticity at: {verify_url}",
    )
    p.drawString(
        0.9 * inch,
        0.84 * inch,
        f"Verification ID: {data['document_id']}  |  Issued: {data['issue_date_display']}",
    )

    p.save()
    return ContentFile(buffer.getvalue())


def generate_document_for_application(
    application: InternshipApplication,
    document_type: str,
) -> Document:
    """Creates a Document record, PDF, QR code, and immutable snapshot idempotently."""
    with transaction.atomic():
        # Lock the application row to serialize concurrent webhook/verify calls
        locked_app = InternshipApplication.objects.select_for_update().get(
            pk=application.pk
        )
        existing = Document.objects.filter(
            application=locked_app,
            document_type=document_type,
            is_valid=True,
        ).first()
        if existing:
            return existing

        doc_id = generate_document_id(document_type)
        issued_at = timezone.now()
        snapshot = build_document_snapshot(
            locked_app, document_type, doc_id, issued_at=issued_at
        )
        pdf_content = generate_pdf(
            locked_app, document_type, doc_id, snapshot=snapshot
        )
        verify_url = snapshot["verification_url"]
        qr_content = generate_qr_code(verify_url)
        file_name = f"{document_type}_{doc_id}.pdf"

        document = Document.objects.create(
            application=locked_app,
            document_type=document_type,
            document_id=doc_id,
            file_name=file_name,
            verification_url=verify_url,
            data_snapshot=snapshot,
        )
        document.file.save(file_name, pdf_content, save=True)
        document.qr_code.save(f"qr_{doc_id}.png", qr_content, save=True)
        return document


def reissue_document(
    document_id: str,
    reason: str = "Reissued by administrator",
) -> Document:
    """Revokes an existing document and issues a replacement with a new sequence ID."""
    with transaction.atomic():
        old_doc = (
            Document.objects.select_for_update(of=("self",))
            .select_related(
                "application__student__user",
                "application__college",
                "application__internship_program",
                "application__college_schedule",
            )
            .filter(document_id=document_id)
            .first()
        )
        if not old_doc:
            raise Document.DoesNotExist(f"Document {document_id} not found")

        if old_doc.is_valid:
            old_doc.is_valid = False
            old_doc.revoked_at = timezone.now()
            old_doc.revoked_reason = reason.strip() or "Reissued by administrator"
            old_doc.save(
                update_fields=["is_valid", "revoked_at", "revoked_reason", "updated_at"]
            )

        new_doc_id = generate_document_id(old_doc.document_type)
        issued_at = timezone.now()
        snapshot = build_document_snapshot(
            old_doc.application, old_doc.document_type, new_doc_id, issued_at=issued_at
        )
        pdf_content = generate_pdf(
            old_doc.application, old_doc.document_type, new_doc_id, snapshot=snapshot
        )
        verify_url = snapshot["verification_url"]
        qr_content = generate_qr_code(verify_url)
        file_name = f"{old_doc.document_type}_{new_doc_id}.pdf"

        new_doc = Document.objects.create(
            application=old_doc.application,
            document_type=old_doc.document_type,
            document_id=new_doc_id,
            file_name=file_name,
            verification_url=verify_url,
            data_snapshot=snapshot,
            reissued_from=old_doc,
        )
        new_doc.file.save(file_name, pdf_content, save=True)
        new_doc.qr_code.save(f"qr_{new_doc_id}.png", qr_content, save=True)
        return new_doc


def build_receipt_snapshot(payment, receipt_number: str) -> dict:
    """Captures an immutable snapshot of verified payment data for a receipt."""
    app = payment.application
    user = app.student.user
    student_name = f"{user.first_name} {user.last_name}".strip() or user.email
    paid_dt = getattr(payment, "updated_at", None) or payment.created_at or timezone.now()
    installment_label = (
        "First Installment"
        if payment.installment_type == "first"
        else "Second Installment"
    )
    return {
        "receipt_number": receipt_number,
        "payment_id": payment.id,
        "transaction_id": payment.razorpay_payment_id or payment.razorpay_order_id,
        "razorpay_payment_id": payment.razorpay_payment_id or "—",
        "razorpay_order_id": payment.razorpay_order_id,
        "student_name": student_name,
        "student_email": user.email,
        "program_title": app.internship_program.title,
        "installment_type": payment.installment_type,
        "installment_label": installment_label,
        "amount": str(payment.amount),
        "payment_status": payment.status.upper(),
        "payment_date": paid_dt.strftime("%d %b %Y, %H:%M UTC"),
        "issuing_organization": "NEXLOOP EduTech (in partnership with Pinnacle Technologies)",
    }


def generate_receipt_pdf(
    payment,
    receipt_number: str | None = None,
    snapshot: dict | None = None,
) -> bytes:
    """Generate a reusable A4 PDF payment receipt for a completed Razorpay payment."""
    resolved_number = receipt_number or f"NXL-PINCL-RC-{payment.id:05d}"
    data = snapshot or build_receipt_snapshot(payment, resolved_number)

    buffer = BytesIO()
    p = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    p.setStrokeColor(HexColor("#cbd5e1"))
    p.setLineWidth(1)
    p.rect(0.45 * inch, 0.45 * inch, width - 0.9 * inch, height - 0.9 * inch)

    p.setFillColor(HexColor("#0f172a"))
    p.rect(0.45 * inch, height - 1.55 * inch, width - 0.9 * inch, 1.1 * inch, fill=1, stroke=0)
    p.setFillColor(HexColor("#ffffff"))
    p.setFont("Helvetica-Bold", 18)
    p.drawString(0.75 * inch, height - 0.92 * inch, "NEXLOOP EduTech")
    p.setFont("Helvetica", 10)
    p.drawString(
        0.75 * inch,
        height - 1.18 * inch,
        "Official Payment Receipt · In partnership with Pinnacle Technologies",
    )

    p.setFillColor(HexColor("#0f172a"))
    y = height - 2.05 * inch
    p.setFont("Helvetica-Bold", 14)
    p.drawString(0.75 * inch, y, f"Payment Receipt: {data['receipt_number']}")
    y -= 0.42 * inch

    rows = [
        ("Receipt Number", data["receipt_number"]),
        ("Student Name", data["student_name"]),
        ("Student Email", data["student_email"]),
        ("Program", data["program_title"]),
        ("Installment Type", data["installment_label"]),
        ("Amount Paid", f"INR {data['amount']}"),
        ("Payment Status", data["payment_status"]),
        ("Payment ID", str(data["payment_id"])),
        ("Transaction ID", data["transaction_id"]),
        ("Razorpay Order ID", data["razorpay_order_id"]),
        ("Payment Date", data["payment_date"]),
        ("Issuing Organization", data["issuing_organization"]),
    ]

    p.setFont("Helvetica", 10.5)
    for label, value in rows:
        p.setFillColor(HexColor("#475569"))
        p.drawString(0.75 * inch, y, label)
        p.setFillColor(HexColor("#0f172a"))
        p.drawString(2.65 * inch, y, str(value))
        y -= 0.30 * inch

    p.setFillColor(HexColor("#64748b"))
    p.setFont("Helvetica", 9)
    p.drawString(
        0.75 * inch,
        0.75 * inch,
        "This is a computer-generated receipt issued by NEXLOOP EduTech & Pinnacle Technologies.",
    )
    p.save()
    return buffer.getvalue()


def generate_receipt_for_payment(payment) -> PaymentReceipt:
    """Idempotently generates and persists a PaymentReceipt for a completed payment."""
    from apps.payments.models import Payment

    with transaction.atomic():
        locked_payment = (
            Payment.objects.select_for_update()
            .select_related(
                "application__student__user",
                "application__internship_program",
            )
            .get(pk=payment.pk)
        )
        existing = PaymentReceipt.objects.filter(payment=locked_payment).first()
        if existing:
            return existing

        receipt_number = generate_document_id("receipt")
        snapshot = build_receipt_snapshot(locked_payment, receipt_number)
        pdf_bytes = generate_receipt_pdf(
            locked_payment, receipt_number=receipt_number, snapshot=snapshot
        )
        file_name = f"receipt_{receipt_number}.pdf"
        receipt = PaymentReceipt.objects.create(
            payment=locked_payment,
            receipt_number=receipt_number,
            file_name=file_name,
            data_snapshot=snapshot,
        )
        receipt.file.save(file_name, ContentFile(pdf_bytes), save=True)
        return receipt
