from io import BytesIO
from pathlib import Path

import qrcode
from django.conf import settings
from django.core.files.base import ContentFile
from django.db import transaction
from django.utils import timezone
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.pdfgen import canvas

from apps.applications.models import InternshipApplication
from apps.internships.models import CollegeInternshipSchedule
from .models import Document, DocumentSequence, PaymentReceipt

DOCUMENT_PREFIXES = {
    "offer_letter": "OL",
    "certificate": "CC",
    "receipt": "RC",
}

ISSUING_ORGANIZATIONS = ["NEXLOOP EduTech", "Pinnacle Technologies"]
ASSETS_DIR = Path(__file__).resolve().parent / "assets"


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
        border=2,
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
    if schedule is None:
        schedule = (
            CollegeInternshipSchedule.objects.filter(
                college=application.college,
                internship_program=program,
                is_active=True,
            )
            .order_by("-start_date")
            .first()
        )

    student_name = f"{user.first_name} {user.last_name}".strip() or user.email
    start_date = (
        schedule.start_date.strftime("%d %b %Y") if schedule else "To be announced"
    )
    end_date = (
        schedule.end_date.strftime("%d %b %Y") if schedule else "To be announced"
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
        "issue_date_display": issued_dt.strftime("%d %b %Y"),
        "issuing_organizations": ISSUING_ORGANIZATIONS,
        "verification_url": f"{settings.FRONTEND_URL}/verify?id={doc_id}",
    }


def _draw_image_if_exists(
    p: canvas.Canvas,
    filename: str,
    x: float,
    y: float,
    width: float,
    height: float,
) -> bool:
    path = ASSETS_DIR / filename
    if not path.exists():
        return False
    p.drawImage(
        ImageReader(str(path)),
        x,
        y,
        width=width,
        height=height,
        preserveAspectRatio=True,
        mask="auto",
    )
    return True


def _draw_detail_field(
    p: canvas.Canvas,
    x: float,
    y: float,
    max_width: float,
    label: str,
    value: str,
    value_style: ParagraphStyle,
) -> float:
    """Draws a label + wrapped value pair and returns the vertical height consumed."""
    p.setFont("Helvetica-Bold", 7.5)
    p.setFillColor(HexColor("#64748b"))
    p.drawString(x, y, label.upper())

    para = Paragraph(value, value_style)
    _, h = para.wrap(max_width, 60)
    para.drawOn(p, x, y - 4 - h)
    return 14 + h


def generate_pdf(
    application: InternshipApplication,
    document_type: str,
    doc_id: str,
    snapshot: dict | None = None,
) -> ContentFile:
    """Generates a modern A4 Offer Letter or Completion Certificate PDF."""
    data = snapshot or build_document_snapshot(application, document_type, doc_id)
    buffer = BytesIO()
    width, height = A4
    margin_x = 0.72 * inch
    content_width = width - (2 * margin_x)
    p = canvas.Canvas(buffer, pagesize=A4)

    # Top accent header bar
    p.setFillColor(HexColor("#0f172a"))
    p.rect(0, height - 0.24 * inch, width, 0.24 * inch, fill=1, stroke=0)
    p.setFillColor(HexColor("#06b6d4"))
    p.rect(0, height - 0.24 * inch, 2.2 * inch, 0.06 * inch, fill=1, stroke=0)

    # Dual-logo header
    header_y = height - 1.18 * inch
    drew_nexloop = _draw_image_if_exists(
        p, "nexloop_logo.png", margin_x + 0.1 * inch, header_y + 0.08 * inch, 2.05 * inch, 0.62 * inch
    )
    if not drew_nexloop:
        p.setFont("Helvetica-Bold", 18)
        p.setFillColor(HexColor("#2563eb"))
        p.drawString(margin_x, header_y + 0.3 * inch, "Nexloop")

    p.setStrokeColor(HexColor("#cbd5e1"))
    p.setLineWidth(0.8)
    p.line(width / 2, header_y + 0.08 * inch, width / 2, header_y + 0.72 * inch)

    drew_pinnacle = _draw_image_if_exists(
        p, "pinnacle_logo.png", width - margin_x - 1.75 * inch, header_y, 1.55 * inch, 0.78 * inch
    )
    if not drew_pinnacle:
        p.setFont("Helvetica-Bold", 14)
        p.setFillColor(HexColor("#06b6d4"))
        p.drawRightString(width - margin_x, header_y + 0.3 * inch, "PINNACLE TECHNOLOGIES")

    p.setFont("Helvetica-Bold", 7.5)
    p.setFillColor(HexColor("#64748b"))
    p.drawCentredString(width / 2, header_y - 0.14 * inch, "IN PARTNERSHIP")

    # Document Title + blue accent pill
    title_y = header_y - 0.54 * inch
    p.setFont("Helvetica-Bold", 19)
    p.setFillColor(HexColor("#0f172a"))
    title = (
        "INTERNSHIP OFFER LETTER"
        if document_type == "offer_letter"
        else "INTERNSHIP COMPLETION CERTIFICATE"
    )
    p.drawString(margin_x, title_y, title)
    p.setFillColor(HexColor("#2563eb"))
    p.roundRect(margin_x, title_y - 0.14 * inch, 1.3 * inch, 0.05 * inch, 2, fill=1, stroke=0)

    # Metadata Card (Document ID & Issue Date)
    card_y = title_y - 0.88 * inch
    p.setFillColor(HexColor("#f1f5f9"))
    p.roundRect(margin_x, card_y, content_width, 0.58 * inch, 6, fill=1, stroke=0)

    p.setFont("Helvetica-Bold", 7.5)
    p.setFillColor(HexColor("#64748b"))
    p.drawString(margin_x + 0.22 * inch, card_y + 0.36 * inch, "DOCUMENT ID")
    p.drawString(width / 2 + 0.1 * inch, card_y + 0.36 * inch, "ISSUE DATE")

    p.setFont("Helvetica-Bold", 10)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x + 0.22 * inch, card_y + 0.15 * inch, data["document_id"])
    p.drawString(width / 2 + 0.1 * inch, card_y + 0.15 * inch, data["issue_date_display"])

    # Candidate Details Section
    section_y = card_y - 0.34 * inch
    p.setFont("Helvetica-Bold", 9.5)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, section_y, "CANDIDATE DETAILS")
    p.setStrokeColor(HexColor("#e2e8f0"))
    p.setLineWidth(0.8)
    p.line(margin_x, section_y - 0.08 * inch, width - margin_x, section_y - 0.08 * inch)

    styles = getSampleStyleSheet()
    detail_style = ParagraphStyle(
        "DetailValue",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=12.5,
        alignment=TA_LEFT,
        textColor=HexColor("#0f172a"),
    )

    col_left_x = margin_x
    col_right_x = width / 2 + 0.1 * inch
    col_width = (content_width / 2) - 0.18 * inch
    row_y = section_y - 0.3 * inch

    # Row 1: Student Name | College / Institution
    h1_l = _draw_detail_field(p, col_left_x, row_y, col_width, "Student Name", data["student_name"], detail_style)
    h1_r = _draw_detail_field(p, col_right_x, row_y, col_width, "College / Institution", data["college_name"], detail_style)
    row_y -= max(h1_l, h1_r) + 8

    # Row 2: Email Address (Offer Letter) / Program | Academic Program
    left_label_2 = "Email Address" if document_type == "offer_letter" else "Program"
    left_val_2 = data["student_email"] if document_type == "offer_letter" else data["program_title"]
    h2_l = _draw_detail_field(p, col_left_x, row_y, col_width, left_label_2, left_val_2, detail_style)
    h2_r = _draw_detail_field(
        p,
        col_right_x,
        row_y,
        col_width,
        "Academic Program",
        f"{data['degree']} — {data['branch']}",
        detail_style,
    )
    row_y -= max(h2_l, h2_r) + 8

    # Row 3: Internship Domain | Internship Period
    h3_l = _draw_detail_field(p, col_left_x, row_y, col_width, "Internship Domain", data["internship_domain"], detail_style)
    h3_r = _draw_detail_field(
        p,
        col_right_x,
        row_y,
        col_width,
        "Internship Period",
        f"{data['start_date']} to {data['end_date']}",
        detail_style,
    )
    row_y -= max(h3_l, h3_r) + 18

    # Body Copy
    body_style = ParagraphStyle(
        "LetterBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=14.5,
        alignment=TA_JUSTIFY,
        textColor=HexColor("#1e293b"),
    )

    if document_type == "offer_letter":
        salutation = f"Dear {data['student_name']},"
        body_text = (
            f"We are pleased to offer you an internship position in the <b>{data['program_title']}</b> program at "
            f"<b>NEXLOOP EduTech</b>, in partnership with <b>Pinnacle Technologies</b>, in the domain of "
            f"<b>{data['internship_domain']}</b>.<br/><br/>"
            f"Your internship is scheduled to run from <b>{data['start_date']}</b> to <b>{data['end_date']}</b>, "
            f"for a duration of <b>{data['duration_weeks']} weeks</b>. During this program, you will participate in "
            f"structured learning activities and practical, industry-aligned work designed to strengthen your technical capabilities.<br/><br/>"
            f"Please review the program information and any instructions shared through your student account. "
            f"We look forward to your commitment, curiosity, and contributions throughout the internship.<br/><br/>"
            f"Congratulations on your selection. We wish you a valuable and rewarding experience.<br/><br/>Sincerely,"
        )
    else:
        salutation = "To Whom It May Concern,"
        body_text = (
            f"This certificate is awarded to <b>{data['student_name']}</b>, a student of <b>{data['college_name']}</b>, "
            f"in recognition of fulfilling all program and fee requirements for the <b>{data['program_title']}</b> internship at "
            f"<b>NEXLOOP EduTech</b>, conducted in partnership with <b>Pinnacle Technologies</b>.<br/><br/>"
            f"The internship program is in the domain of <b>{data['internship_domain']}</b> for a duration of "
            f"<b>{data['duration_weeks']} weeks</b>, for the scheduled internship period of <b>{data['start_date']}</b> to "
            f"<b>{data['end_date']}</b>.<br/><br/>"
            f"Issued on <b>{data['issue_date_display']}</b>. We commend {data['student_name']} for their dedication and "
            f"wish them continued success in all future endeavors.<br/><br/>Sincerely,"
        )

    p.setFont("Helvetica", 10.5)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, row_y, salutation)

    p_wrap = Paragraph(body_text, body_style)
    _, h_body = p_wrap.wrap(content_width, 3.3 * inch)
    p_wrap.drawOn(p, margin_x, row_y - h_body - 10)

    # Signatures
    sig_line_y = 1.62 * inch
    _draw_image_if_exists(
        p, "nexloop_signature.png", margin_x + 0.1 * inch, sig_line_y + 0.05 * inch, 1.45 * inch, 0.5 * inch
    )
    p.setStrokeColor(HexColor("#94a3b8"))
    p.setLineWidth(0.8)
    p.line(margin_x, sig_line_y, margin_x + 2.4 * inch, sig_line_y)
    p.setFont("Helvetica-Bold", 9)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, sig_line_y - 0.16 * inch, "For NEXLOOP EduTech")
    p.setFont("Helvetica", 8)
    p.setFillColor(HexColor("#64748b"))
    p.drawString(margin_x, sig_line_y - 0.3 * inch, "Authorized Signatory")

    right_sig_x = width - margin_x - 2.4 * inch
    _draw_image_if_exists(
        p, "pinnacle_signature.png", right_sig_x + 0.1 * inch, sig_line_y + 0.05 * inch, 1.45 * inch, 0.5 * inch
    )
    p.line(right_sig_x, sig_line_y, width - margin_x, sig_line_y)
    p.setFont("Helvetica-Bold", 9)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(right_sig_x, sig_line_y - 0.16 * inch, "For Pinnacle Technologies")
    p.setFont("Helvetica", 8)
    p.setFillColor(HexColor("#64748b"))
    p.drawString(right_sig_x, sig_line_y - 0.3 * inch, "Authorized Signatory")

    # Dark Navy Document Verification Banner + QR Code
    banner_y = 0.54 * inch
    banner_h = 0.68 * inch
    p.setFillColor(HexColor("#0f172a"))
    p.roundRect(margin_x, banner_y, content_width, banner_h, 6, fill=1, stroke=0)

    qr_size = 0.54 * inch
    qr_x = width - margin_x - qr_size - 0.1 * inch
    qr_y = banner_y + (banner_h - qr_size) / 2
    p.setFillColor(HexColor("#ffffff"))
    p.roundRect(qr_x - 2, qr_y - 2, qr_size + 4, qr_size + 4, 3, fill=1, stroke=0)

    verify_url = data["verification_url"]
    qr_content = generate_qr_code(verify_url)
    p.drawImage(ImageReader(BytesIO(qr_content.read())), qr_x, qr_y, width=qr_size, height=qr_size)

    p.setFont("Helvetica-Bold", 8)
    p.setFillColor(HexColor("#ffffff"))
    p.drawString(margin_x + 0.18 * inch, banner_y + 0.44 * inch, "DOCUMENT VERIFICATION")
    p.setFont("Helvetica", 7.5)
    p.setFillColor(HexColor("#cbd5e1"))
    p.drawString(margin_x + 0.18 * inch, banner_y + 0.26 * inch, f"Verify authenticity: {verify_url}")
    p.setFont("Helvetica-Bold", 7.5)
    p.drawString(margin_x + 0.18 * inch, banner_y + 0.1 * inch, f"ID: {data['document_id']}")

    # Footer
    p.setFont("Helvetica", 7.5)
    p.setFillColor(HexColor("#64748b"))
    p.drawCentredString(
        width / 2,
        0.3 * inch,
        "NEXLOOP EduTech  |  Learn. Intern. Grow.  |  This document is digitally generated.",
    )

    p.save()
    return ContentFile(buffer.getvalue())


def generate_document_for_application(
    application: InternshipApplication,
    document_type: str,
) -> Document:
    """Creates a Document record, PDF, QR code, and immutable snapshot idempotently."""
    with transaction.atomic():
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
        verify_url = snapshot["verification_url"]
        file_name = f"{document_type}_{doc_id}.pdf"

        document = Document.objects.create(
            application=locked_app,
            document_type=document_type,
            document_id=doc_id,
            file_name=file_name,
            verification_url=verify_url,
            data_snapshot=snapshot,
        )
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
        verify_url = snapshot["verification_url"]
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
        file_name = f"receipt_{receipt_number}.pdf"
        receipt = PaymentReceipt.objects.create(
            payment=locked_payment,
            receipt_number=receipt_number,
            file_name=file_name,
            data_snapshot=snapshot,
        )
        return receipt
