import csv
from datetime import date, datetime, time
from decimal import Decimal
from io import BytesIO, StringIO
from typing import Optional

from django.db.models import Count, Q, Sum
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from apps.applications.models import InternshipApplication
from apps.colleges.models import College
from apps.documents.models import Document
from apps.payments.models import Payment

REPORT_TITLES = {
    "enrollments": "Student Enrollments & Applications Report",
    "payments": "Payments & Revenue Report",
    "documents": "Issued Documents & Verification Report",
    "college_summary": "College Cohort Summary Report",
}


def _apply_date_range(qs, field: str, date_from: Optional[date], date_to: Optional[date]):
    if date_from:
        start_dt = timezone.make_aware(datetime.combine(date_from, time.min))
        qs = qs.filter(**{f"{field}__gte": start_dt})
    if date_to:
        end_dt = timezone.make_aware(datetime.combine(date_to, time.max))
        qs = qs.filter(**{f"{field}__lte": end_dt})
    return qs


def build_report_data(
    report_type: str,
    *,
    college_id: Optional[int] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> dict:
    if report_type not in REPORT_TITLES:
        raise ValueError(f"Unsupported report_type: {report_type}")

    summary: dict[str, str | int] = {}

    if report_type == "enrollments":
        headers = [
            "Student Name",
            "Email",
            "Mobile",
            "College",
            "Program",
            "Domain",
            "Degree / Branch",
            "Status",
            "Total Fee (INR)",
            "Applied Date",
        ]
        qs = InternshipApplication.objects.select_related(
            "student__user", "college", "internship_program"
        ).order_by("-created_at")
        if college_id:
            qs = qs.filter(college_id=college_id)
        if status and status != "all":
            qs = qs.filter(status=status)
        qs = _apply_date_range(qs, "created_at", date_from, date_to)

        rows = [
            [
                f"{a.student.user.first_name} {a.student.user.last_name}".strip() or a.student.user.email,
                a.student.user.email,
                a.student.mobile_number,
                a.college.name,
                a.internship_program.title,
                a.internship_program.domain,
                f"{a.student.degree} - {a.student.branch}",
                a.status,
                str(a.total_fee_amount),
                a.created_at.strftime("%Y-%m-%d"),
            ]
            for a in qs
        ]
        enrolled_count = sum(1 for a in qs if a.status in ("enrolled", "completed"))
        summary = {"Total Applications": len(rows), "Enrolled / Completed": enrolled_count}

    elif report_type == "payments":
        headers = [
            "Payment ID",
            "Student Name",
            "Email",
            "College",
            "Program",
            "Installment",
            "Amount (INR)",
            "Status",
            "Razorpay Order ID",
            "Razorpay Payment ID",
            "Date",
        ]
        qs = Payment.objects.select_related(
            "application__student__user",
            "application__college",
            "application__internship_program",
        ).order_by("-created_at")
        if college_id:
            qs = qs.filter(application__college_id=college_id)
        if status and status != "all":
            qs = qs.filter(status=status)
        qs = _apply_date_range(qs, "created_at", date_from, date_to)

        rows = []
        total_revenue = Decimal("0.00")
        completed_count = 0
        for p in qs:
            if p.status == "completed":
                total_revenue += p.amount
                completed_count += 1
            rows.append(
                [
                    str(p.id),
                    f"{p.application.student.user.first_name} {p.application.student.user.last_name}".strip()
                    or p.application.student.user.email,
                    p.application.student.user.email,
                    p.application.college.name,
                    p.application.internship_program.title,
                    p.installment_type.title(),
                    str(p.amount),
                    p.status,
                    p.razorpay_order_id,
                    p.razorpay_payment_id or "—",
                    p.created_at.strftime("%Y-%m-%d %H:%M"),
                ]
            )
        summary = {
            "Total Transactions": len(rows),
            "Completed Payments": completed_count,
            "Total Revenue (INR)": f"{total_revenue:.2f}",
        }

    elif report_type == "documents":
        headers = [
            "Document ID",
            "Type",
            "Student Name",
            "Email",
            "College",
            "Domain",
            "Validity",
            "Revoked Reason",
            "Issued Date",
        ]
        qs = Document.objects.select_related(
            "application__student__user",
            "application__college",
            "application__internship_program",
        ).order_by("-issued_at")
        if college_id:
            qs = qs.filter(application__college_id=college_id)
        if status == "valid":
            qs = qs.filter(is_valid=True)
        elif status == "revoked":
            qs = qs.filter(is_valid=False)
        qs = _apply_date_range(qs, "issued_at", date_from, date_to)

        rows = [
            [
                d.document_id,
                d.document_type.replace("_", " ").title(),
                (d.data_snapshot or {}).get("student_name")
                or f"{d.application.student.user.first_name} {d.application.student.user.last_name}".strip(),
                d.application.student.user.email,
                (d.data_snapshot or {}).get("college_name") or d.application.college.name,
                (d.data_snapshot or {}).get("internship_domain") or d.application.internship_program.domain,
                "Valid" if d.is_valid else "Revoked",
                d.revoked_reason or "—",
                d.issued_at.strftime("%Y-%m-%d"),
            ]
            for d in qs
        ]
        summary = {
            "Total Documents": len(rows),
            "Valid Documents": sum(1 for r in rows if r[6] == "Valid"),
        }

    else:  # college_summary
        headers = [
            "College Name",
            "Code",
            "City",
            "State",
            "Applications",
            "Enrolled",
            "Completed",
            "Collected Revenue (INR)",
        ]
        qs = College.objects.all().order_by("name")
        if college_id:
            qs = qs.filter(id=college_id)

        rows = []
        grand_revenue = Decimal("0.00")
        for c in qs:
            apps = InternshipApplication.objects.filter(college=c)
            app_count = apps.count()
            enrolled_count = apps.filter(status="enrolled").count()
            completed_count = apps.filter(status="completed").count()
            rev = (
                Payment.objects.filter(
                    application__college=c, status="completed"
                ).aggregate(total=Sum("amount"))["total"]
                or Decimal("0.00")
            )
            grand_revenue += rev
            rows.append(
                [
                    c.name,
                    c.code,
                    c.city,
                    c.state,
                    str(app_count),
                    str(enrolled_count),
                    str(completed_count),
                    f"{rev:.2f}",
                ]
            )
        summary = {
            "Total Colleges": len(rows),
            "Total Revenue (INR)": f"{grand_revenue:.2f}",
        }

    return {
        "report_type": report_type,
        "title": REPORT_TITLES[report_type],
        "generated_at": timezone.now().strftime("%Y-%m-%d %H:%M UTC"),
        "headers": headers,
        "rows": rows,
        "total": len(rows),
        "summary": summary,
    }


def render_report_csv(report: dict) -> bytes:
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(report["headers"])
    writer.writerows(report["rows"])
    return buf.getvalue().encode("utf-8")


def render_report_pdf(report: dict) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=0.45 * inch,
        rightMargin=0.45 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=15,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=4,
    )
    meta_style = ParagraphStyle(
        "ReportMeta",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        textColor=colors.HexColor("#475569"),
        spaceAfter=10,
    )
    cell_style = ParagraphStyle(
        "ReportCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#0f172a"),
    )
    head_style = ParagraphStyle(
        "ReportHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7.8,
        leading=10,
        textColor=colors.white,
    )

    summary_text = "  |  ".join(f"{k}: {v}" for k, v in report["summary"].items())
    elements = [
        Paragraph(f"NEXLOOP EduTech &amp; Pinnacle Technologies — {report['title']}", title_style),
        Paragraph(
            f"Generated: {report['generated_at']}  |  {summary_text}",
            meta_style,
        ),
        Spacer(1, 6),
    ]

    table_data = [
        [Paragraph(str(h), head_style) for h in report["headers"]],
        *[
            [Paragraph(str(cell), cell_style) for cell in row]
            for row in (report["rows"] or [["No matching records"] + [""] * (len(report["headers"]) - 1)])
        ],
    ]
    avail_w = landscape(A4)[0] - (0.9 * inch)
    col_w = avail_w / max(len(report["headers"]), 1)
    table = Table(table_data, colWidths=[col_w] * len(report["headers"]), repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    elements.append(table)
    doc.build(elements)
    return buf.getvalue()
