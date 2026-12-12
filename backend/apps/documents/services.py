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
    """Generates an executive corporate A4 Offer Letter or Completion Certificate PDF."""
    data = snapshot or build_document_snapshot(application, document_type, doc_id)
    buffer = BytesIO()
    width, height = A4
    margin_x = 0.78 * inch
    content_width = width - (2 * margin_x)
    p = canvas.Canvas(buffer, pagesize=A4)

    # Subtle page border + bottom executive accent bar (inspired by classic corporate letterheads)
    p.setStrokeColor(HexColor("#cbd5e1"))
    p.setLineWidth(0.7)
    p.rect(0.35 * inch, 0.35 * inch, width - 0.7 * inch, height - 0.7 * inch)
    p.setFillColor(HexColor("#0f172a"))
    p.rect(0.35 * inch, 0.35 * inch, width - 0.7 * inch, 0.14 * inch, fill=1, stroke=0)
    p.setFillColor(HexColor("#0ea5e9"))
    p.rect(0.35 * inch, 0.46 * inch, width - 0.7 * inch, 0.03 * inch, fill=1, stroke=0)

    # Corporate Letterhead (Logos + Contact Block)
    header_y = height - 1.18 * inch
    drew_nexloop = _draw_image_if_exists(
        p, "nexloop_logo.png", margin_x, header_y + 0.08 * inch, 1.85 * inch, 0.56 * inch
    )
    if not drew_nexloop:
        p.setFont("Helvetica-Bold", 18)
        p.setFillColor(HexColor("#1e3a8a"))
        p.drawString(margin_x, header_y + 0.25 * inch, "NEXLOOP EduTech")

    drew_pinnacle = _draw_image_if_exists(
        p, "pinnacle_logo.png", margin_x + 2.05 * inch, header_y + 0.02 * inch, 1.35 * inch, 0.68 * inch
    )
    if not drew_pinnacle:
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(HexColor("#0284c7"))
        p.drawString(margin_x + 2.05 * inch, header_y + 0.25 * inch, "Pinnacle Technologies")

    p.setFont("Helvetica-Bold", 8.5)
    p.setFillColor(HexColor("#0f172a"))
    p.drawRightString(width - margin_x, header_y + 0.50 * inch, "NEXLOOP EduTech & Pinnacle Technologies")
    p.setFont("Helvetica", 8.5)
    p.setFillColor(HexColor("#475569"))
    p.drawRightString(width - margin_x, header_y + 0.34 * inch, "+91 75075 74789")
    p.drawRightString(width - margin_x, header_y + 0.19 * inch, "contact@nexloopedutech.in")
    p.drawRightString(width - margin_x, header_y + 0.04 * inch, "https://nexloopedutech.in")

    # Classic Letterhead Divider Rule
    p.setStrokeColor(HexColor("#1e3a8a"))
    p.setLineWidth(1.4)
    p.line(margin_x, header_y - 0.12 * inch, width - margin_x, header_y - 0.12 * inch)

    # Centered Formal Title
    title_y = header_y - 0.52 * inch
    p.setFont("Helvetica-Bold", 16)
    p.setFillColor(HexColor("#0f172a"))
    title = (
        "INTERNSHIP OFFER LETTER"
        if document_type == "offer_letter"
        else "INTERNSHIP COMPLETION CERTIFICATE"
    )
    p.drawCentredString(width / 2, title_y, title)

    # Recipient ("To:") on Left & Date / Ref ID on Right
    meta_y = title_y - 0.42 * inch
    p.setFont("Helvetica-Bold", 9.5)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, meta_y, "To:")
    p.drawRightString(width - margin_x, meta_y, f"Date: {data['issue_date_display']}")

    p.setFont("Helvetica", 9.5)
    p.setFillColor(HexColor("#334155"))
    p.drawRightString(width - margin_x, meta_y - 0.18 * inch, f"Ref ID: {data['document_id']}")

    styles = getSampleStyleSheet()
    recipient_style = ParagraphStyle(
        "RecipientBlock",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        alignment=TA_LEFT,
        textColor=HexColor("#1e293b"),
    )
    recipient_html = (
        f"<b>{data['student_name']}</b><br/>"
        f"{data['college_name']}<br/>"
        f"{data['degree']} — {data['branch']}<br/>"
        f"{data['student_email']}"
    )
    rec_para = Paragraph(recipient_html, recipient_style)
    _, rec_h = rec_para.wrap(content_width * 0.62, 1.2 * inch)
    rec_para.drawOn(p, margin_x, meta_y - 6 - rec_h)

    # Subject Line
    cursor_y = meta_y - rec_h - 24
    subject_style = ParagraphStyle(
        "SubjectLine",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10,
        leading=14,
        alignment=TA_LEFT,
        textColor=HexColor("#0f172a"),
    )
    subject_text = (
        f"Subject: Internship Offer for {data['internship_domain']} ({data['program_title']})"
        if document_type == "offer_letter"
        else f"Subject: Certificate of Internship Completion — {data['internship_domain']}"
    )
    subj_para = Paragraph(subject_text, subject_style)
    _, subj_h = subj_para.wrap(content_width, 40)
    subj_para.drawOn(p, margin_x, cursor_y - subj_h)
    cursor_y -= subj_h + 14

    # Salutation & Structured Letter Body (Executive TankhaPay / Wealth Bank style)
    body_style = ParagraphStyle(
        "LetterBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.75,
        leading=14,
        alignment=TA_JUSTIFY,
        textColor=HexColor("#1e293b"),
    )
    bullet_style = ParagraphStyle(
        "LetterBullet",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.4,
        leading=13.5,
        leftIndent=14,
        alignment=TA_LEFT,
        textColor=HexColor("#1e293b"),
    )

    if document_type == "offer_letter":
        intro_html = (
            f"Dear <b>{data['student_name']}</b>,<br/><br/>"
            f"We are pleased to offer you an internship position in the <b>{data['program_title']}</b> program "
            f"with <b>NEXLOOP EduTech</b>, in training partnership with <b>Pinnacle Technologies</b>. "
            f"Following a review of your academic profile, we are delighted to welcome you to our upcoming cohort."
        )
        details_heading = "Internship Details:"
        details_items = [
            f"• <b>Domain / Role:</b> {data['internship_domain']} Intern",
            f"• <b>Program:</b> {data['program_title']}",
            f"• <b>Scheduled Period:</b> {data['start_date']} to {data['end_date']} ({data['duration_weeks']} weeks)",
            "• <b>Issuing Organizations:</b> NEXLOOP EduTech &amp; Pinnacle Technologies",
        ]
        terms_heading = "Terms &amp; Conditions:"
        terms_items = [
            "• Participants are expected to maintain academic integrity and submit original project work.",
            "• Cohort schedules, project deliverables, and mentorship updates will be shared via the NEXLOOP Student Portal.",
            "• Official Completion Certificate issuance is subject to fulfilling all program and fee requirements.",
        ]
        closing_html = (
            "We are excited to have you on board and look forward to a rewarding learning experience.<br/><br/>"
            "Sincerely,"
        )
    else:
        intro_html = (
            f"To Whom It May Concern,<br/><br/>"
            f"This is to certify that <b>{data['student_name']}</b>, a student of <b>{data['college_name']}</b> "
            f"({data['degree']} — {data['branch']}), has fulfilled all program and fee requirements for the "
            f"<b>{data['program_title']}</b> internship at <b>NEXLOOP EduTech</b>, conducted in partnership with "
            f"<b>Pinnacle Technologies</b>."
        )
        details_heading = "Program Summary:"
        details_items = [
            f"• <b>Internship Domain:</b> {data['internship_domain']}",
            f"• <b>Program:</b> {data['program_title']}",
            f"• <b>Scheduled Period:</b> {data['start_date']} to {data['end_date']} ({data['duration_weeks']} weeks)",
            f"• <b>Certificate Issue Date:</b> {data['issue_date_display']}",
        ]
        terms_heading = "Verification &amp; Authenticity:"
        terms_items = [
            "• This credential is jointly issued by NEXLOOP EduTech and Pinnacle Technologies.",
            "• Authenticity can be verified online anytime using the Document ID or QR code below.",
        ]
        closing_html = (
            f"We commend <b>{data['student_name']}</b> for their commitment and wish them every success ahead.<br/><br/>"
            "Sincerely,"
        )

    intro_para = Paragraph(intro_html, body_style)
    _, intro_h = intro_para.wrap(content_width, 2.0 * inch)
    intro_para.drawOn(p, margin_x, cursor_y - intro_h)
    cursor_y -= intro_h + 12

    p.setFont("Helvetica-Bold", 9.75)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, cursor_y, details_heading)
    cursor_y -= 6
    for item in details_items:
        b_para = Paragraph(item, bullet_style)
        _, b_h = b_para.wrap(content_width, 40)
        b_para.drawOn(p, margin_x, cursor_y - b_h)
        cursor_y -= b_h + 2

    cursor_y -= 10
    p.setFont("Helvetica-Bold", 9.75)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, cursor_y, terms_heading.replace("&amp;", "&"))
    cursor_y -= 6
    for item in terms_items:
        t_para = Paragraph(item, bullet_style)
        _, t_h = t_para.wrap(content_width, 40)
        t_para.drawOn(p, margin_x, cursor_y - t_h)
        cursor_y -= t_h + 2

    cursor_y -= 10
    close_para = Paragraph(closing_html, body_style)
    _, close_h = close_para.wrap(content_width, 60)
    close_para.drawOn(p, margin_x, cursor_y - close_h)

    # Dual Signatures
    sig_line_y = 1.62 * inch
    _draw_image_if_exists(
        p, "nexloop_signature.png", margin_x + 0.05 * inch, sig_line_y + 0.05 * inch, 1.4 * inch, 0.48 * inch
    )
    p.setStrokeColor(HexColor("#64748b"))
    p.setLineWidth(0.8)
    p.line(margin_x, sig_line_y, margin_x + 2.35 * inch, sig_line_y)
    p.setFont("Helvetica-Bold", 9)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, sig_line_y - 0.16 * inch, "For NEXLOOP EduTech")
    p.setFont("Helvetica", 8)
    p.setFillColor(HexColor("#475569"))
    p.drawString(margin_x, sig_line_y - 0.3 * inch, "Authorized Signatory")

    right_sig_x = width - margin_x - 2.35 * inch
    _draw_image_if_exists(
        p, "pinnacle_signature.png", right_sig_x + 0.05 * inch, sig_line_y + 0.05 * inch, 1.4 * inch, 0.48 * inch
    )
    p.line(right_sig_x, sig_line_y, width - margin_x, sig_line_y)
    p.setFont("Helvetica-Bold", 9)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(right_sig_x, sig_line_y - 0.16 * inch, "For Pinnacle Technologies")
    p.setFont("Helvetica", 8)
    p.setFillColor(HexColor("#475569"))
    p.drawString(right_sig_x, sig_line_y - 0.3 * inch, "Authorized Signatory")

    # Understated Corporate Verification Strip + QR Code
    strip_y = 0.62 * inch
    p.setStrokeColor(HexColor("#e2e8f0"))
    p.setLineWidth(0.7)
    p.line(margin_x, strip_y + 0.56 * inch, width - margin_x, strip_y + 0.56 * inch)

    qr_size = 0.52 * inch
    qr_x = width - margin_x - qr_size
    verify_url = data["verification_url"]
    qr_content = generate_qr_code(verify_url)
    p.drawImage(ImageReader(BytesIO(qr_content.read())), qr_x, strip_y, width=qr_size, height=qr_size)

    p.setFont("Helvetica-Bold", 7.5)
    p.setFillColor(HexColor("#0f172a"))
    p.drawString(margin_x, strip_y + 0.36 * inch, f"Document Verification ID: {data['document_id']}")
    p.setFont("Helvetica", 7.5)
    p.setFillColor(HexColor("#475569"))
    p.drawString(margin_x, strip_y + 0.2 * inch, f"Verify authenticity online: {verify_url}")
    p.drawString(margin_x, strip_y + 0.04 * inch, "NEXLOOP EduTech  |  Learn. Intern. Grow.  |  Digitally generated official document.")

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
