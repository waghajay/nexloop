from datetime import date
from io import BytesIO
from typing import Optional
from django.db.models import Count, Q
from django.http import FileResponse
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError

from apps.accounts.models import AdminProfile, StudentProfile, User
from apps.applications.models import InternshipApplication
from apps.colleges.models import College
from apps.core.auth import JWTAuth
from apps.documents.models import Document, DocumentVerification
from apps.internships.models import CollegeInternshipSchedule, InternshipProgram
from apps.notifications.models import EmailLog
from apps.payments.models import Payment, SecondInstallmentCampaign

router = Router(tags=["Admin"])


def _require_admin(request):
    if not request.auth or getattr(request.auth, "role", None) != "admin":
        raise HttpError(403, "Only admins can perform this action")


class AdminAccountCreateIn(Schema):
    email: str
    first_name: str
    last_name: str
    password: str
    admin_level: Optional[str] = "admin"


class RevokeDocumentIn(Schema):
    reason: str


@router.get("/students/", auth=JWTAuth())
def list_admin_students(
    request,
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
):
    _require_admin(request)
    qs = StudentProfile.objects.select_related("user", "college").prefetch_related(
        "applications__internship_program",
        "applications__payments",
    )

    if search:
        q = search.strip()
        qs = qs.filter(
            Q(user__email__icontains=q)
            | Q(user__first_name__icontains=q)
            | Q(user__last_name__icontains=q)
            | Q(mobile_number__icontains=q)
        )

    if status and status != "all":
        qs = qs.filter(applications__status=status).distinct()

    total = qs.count()
    offset = max(page - 1, 0) * page_size
    students = qs.order_by("-created_at")[offset : offset + page_size]

    items = []
    for sp in students:
        app = sp.applications.first()
        first_pay = None
        second_pay = None
        if app:
            for p in app.payments.all():
                if p.installment_type == "first":
                    first_pay = p.status
                elif p.installment_type == "second":
                    second_pay = p.status

        items.append(
            {
                "id": str(sp.id),
                "name": f"{sp.user.first_name} {sp.user.last_name}".strip(),
                "email": sp.user.email,
                "mobile": sp.mobile_number,
                "college": sp.college.name if sp.college else "—",
                "program": app.internship_program.title if app else "—",
                "application_status": app.status if app else "no_application",
                "enrollment_status": app.status if app else "no_application",
                "first_payment": first_pay or "not_started",
                "second_payment": second_pay or "not_started",
                "created_at": sp.created_at.isoformat(),
            }
        )

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/students/{student_id}/", auth=JWTAuth())
def get_admin_student_detail(request, student_id: int):
    _require_admin(request)
    sp = (
        StudentProfile.objects.select_related("user", "college")
        .prefetch_related("applications__internship_program", "applications__payments")
        .filter(id=student_id)
        .first()
    )
    if not sp:
        raise HttpError(404, "Student not found")

    app = sp.applications.first()
    payments = []
    if app:
        for p in app.payments.all():
            payments.append(
                {
                    "id": p.id,
                    "installment_type": p.installment_type,
                    "amount": str(p.amount),
                    "status": p.status,
                    "razorpay_payment_id": p.razorpay_payment_id,
                    "created_at": p.created_at.isoformat(),
                }
            )

    return {
        "id": str(sp.id),
        "name": f"{sp.user.first_name} {sp.user.last_name}".strip(),
        "email": sp.user.email,
        "mobile": sp.mobile_number,
        "college": sp.college.name if sp.college else "—",
        "degree": sp.degree,
        "branch": sp.branch,
        "current_year": sp.current_year,
        "current_semester": sp.current_semester,
        "graduation_year": sp.graduation_year,
        "email_verified": sp.email_verified,
        "program": app.internship_program.title if app else "—",
        "application_status": app.status if app else "no_application",
        "payments": payments,
        "created_at": sp.created_at.isoformat(),
    }


@router.get("/colleges/", auth=JWTAuth())
def list_admin_colleges(
    request,
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
):
    _require_admin(request)
    qs = College.objects.annotate(student_count=Count("studentprofile"))
    if search:
        q = search.strip()
        qs = qs.filter(Q(name__icontains=q) | Q(code__icontains=q) | Q(city__icontains=q))
    if is_active is not None:
        qs = qs.filter(is_active=is_active)

    items = [
        {
            "id": c.id,
            "name": c.name,
            "code": c.code,
            "city": c.city,
            "state": c.state,
            "is_active": c.is_active,
            "student_count": c.student_count,
            "created_at": c.created_at.isoformat(),
        }
        for c in qs.order_by("name")
    ]
    return {"items": items, "total": len(items)}


@router.get("/schedules/", auth=JWTAuth())
def list_admin_schedules(
    request,
    college_id: Optional[int] = None,
):
    _require_admin(request)
    qs = CollegeInternshipSchedule.objects.select_related(
        "college", "internship_program"
    )
    if college_id is not None:
        qs = qs.filter(college_id=college_id)

    items = [
        {
            "id": s.id,
            "college_id": s.college_id,
            "college_name": s.college.name,
            "internship_program_id": s.internship_program_id,
            "program_title": s.internship_program.title,
            "start_date": s.start_date.isoformat(),
            "end_date": s.end_date.isoformat(),
            "max_students": s.max_students,
            "enrolled_count": s.enrolled_count,
            "is_active": s.is_active,
        }
        for s in qs.order_by("-start_date", "college__name")
    ]
    return {"items": items, "total": len(items)}


@router.get("/programs/", auth=JWTAuth())
def list_admin_programs(
    request,
    search: Optional[str] = None,
    is_published: Optional[bool] = None,
):
    _require_admin(request)
    qs = InternshipProgram.objects.annotate(
        student_count=Count("internshipapplication")
    )
    if search:
        q = search.strip()
        qs = qs.filter(Q(title__icontains=q) | Q(domain__icontains=q))
    if is_published is not None:
        qs = qs.filter(is_published=is_published)

    items = [
        {
            "id": p.id,
            "title": p.title,
            "slug": p.slug,
            "domain": p.domain,
            "first_installment": str(p.first_installment),
            "second_installment": str(p.second_installment),
            "total_fee": str(p.total_fee),
            "duration_weeks": p.duration_weeks,
            "is_published": p.is_published,
            "student_count": p.student_count,
            "created_at": p.created_at.isoformat(),
        }
        for p in qs.order_by("-created_at")
    ]
    return {"items": items, "total": len(items)}


@router.get("/schedules/", auth=JWTAuth())
def list_admin_schedules(
    request,
    college_id: Optional[int] = None,
):
    _require_admin(request)
    qs = CollegeInternshipSchedule.objects.select_related(
        "college", "internship_program"
    )
    if college_id is not None:
        qs = qs.filter(college_id=college_id)

    items = [
        {
            "id": s.id,
            "college_id": s.college_id,
            "college_name": s.college.name,
            "internship_program_id": s.internship_program_id,
            "program_title": s.internship_program.title,
            "start_date": s.start_date.isoformat(),
            "end_date": s.end_date.isoformat(),
            "max_students": s.max_students,
            "enrolled_count": s.enrolled_count,
            "is_active": s.is_active,
        }
        for s in qs.order_by("-start_date", "college__name")
    ]
    return {"items": items, "total": len(items)}


@router.get("/applications/", auth=JWTAuth())
def list_admin_applications(
    request,
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
):
    _require_admin(request)
    qs = InternshipApplication.objects.select_related(
        "student__user", "college", "internship_program"
    )
    if search:
        q = search.strip()
        qs = qs.filter(
            Q(student__user__email__icontains=q)
            | Q(student__user__first_name__icontains=q)
            | Q(student__user__last_name__icontains=q)
            | Q(internship_program__title__icontains=q)
        )
    if status and status != "all":
        qs = qs.filter(status=status)

    total = qs.count()
    offset = max(page - 1, 0) * page_size
    apps = qs.order_by("-created_at")[offset : offset + page_size]

    items = [
        {
            "id": a.id,
            "student_name": f"{a.student.user.first_name} {a.student.user.last_name}".strip(),
            "student_email": a.student.user.email,
            "college": a.college.name,
            "program": a.internship_program.title,
            "status": a.status,
            "total_fee": str(a.total_fee_amount),
            "created_at": a.created_at.isoformat(),
        }
        for a in apps
    ]
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/payments/", auth=JWTAuth())
def list_admin_payments(
    request,
    status: Optional[str] = None,
    installment_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
):
    _require_admin(request)
    qs = Payment.objects.select_related("application__student__user")
    if status and status != "all":
        qs = qs.filter(status=status)
    if installment_type and installment_type != "all":
        qs = qs.filter(installment_type=installment_type)

    total = qs.count()
    offset = max(page - 1, 0) * page_size
    payments = qs.order_by("-created_at")[offset : offset + page_size]

    items = [
        {
            "id": p.id,
            "student_name": f"{p.application.student.user.first_name} {p.application.student.user.last_name}".strip(),
            "student_email": p.application.student.user.email,
            "application_id": p.application_id,
            "installment_type": p.installment_type,
            "amount": str(p.amount),
            "status": p.status,
            "razorpay_payment_id": p.razorpay_payment_id,
            "created_at": p.created_at.isoformat(),
        }
        for p in payments
    ]
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/documents/", auth=JWTAuth())
def list_admin_documents(
    request,
    document_type: Optional[str] = None,
    is_valid: Optional[bool] = None,
):
    _require_admin(request)
    qs = Document.objects.select_related(
        "application__student__user", "application__internship_program"
    )
    if document_type and document_type != "all":
        qs = qs.filter(document_type=document_type)
    if is_valid is not None:
        qs = qs.filter(is_valid=is_valid)

    items = [
        {
            "id": d.id,
            "document_id": d.document_id,
            "document_type": d.document_type,
            "student_name": f"{d.application.student.user.first_name} {d.application.student.user.last_name}".strip(),
            "student_email": d.application.student.user.email,
            "program": d.application.internship_program.title,
            "is_valid": d.is_valid,
            "revoked_reason": d.revoked_reason or None,
            "issued_at": d.issued_at.isoformat(),
        }
        for d in qs.order_by("-issued_at")
    ]
    return {"items": items, "total": len(items)}


@router.get("/schedules/", auth=JWTAuth())
def list_admin_schedules(
    request,
    college_id: Optional[int] = None,
):
    _require_admin(request)
    qs = CollegeInternshipSchedule.objects.select_related(
        "college", "internship_program"
    )
    if college_id is not None:
        qs = qs.filter(college_id=college_id)

    items = [
        {
            "id": s.id,
            "college_id": s.college_id,
            "college_name": s.college.name,
            "internship_program_id": s.internship_program_id,
            "program_title": s.internship_program.title,
            "start_date": s.start_date.isoformat(),
            "end_date": s.end_date.isoformat(),
            "max_students": s.max_students,
            "enrolled_count": s.enrolled_count,
            "is_active": s.is_active,
        }
        for s in qs.order_by("-start_date", "college__name")
    ]
    return {"items": items, "total": len(items)}


@router.post("/documents/{document_id}/revoke/", auth=JWTAuth())
def revoke_admin_document(request, document_id: str, data: RevokeDocumentIn):
    _require_admin(request)
    doc = Document.objects.filter(document_id=document_id).first()
    if not doc:
        raise HttpError(404, "Document not found")
    doc.is_valid = False
    doc.revoked_at = timezone.now()
    doc.revoked_reason = data.reason.strip() or "Revoked by administrator"
    doc.save()
    return {"message": "Document revoked", "document_id": doc.document_id}


@router.post("/documents/{document_id}/reissue/", auth=JWTAuth())
def reissue_admin_document(request, document_id: str, data: RevokeDocumentIn):
    _require_admin(request)
    from apps.documents.services import reissue_document

    try:
        new_doc = reissue_document(
            document_id,
            reason=data.reason.strip() or "Reissued by administrator",
        )
    except Document.DoesNotExist:
        raise HttpError(404, "Document not found")

    return {
        "message": "Document reissued",
        "old_document_id": document_id,
        "new_document_id": new_doc.document_id,
    }


@router.get("/audit-logs/", auth=JWTAuth())
def list_admin_audit_logs(
    request,
    action: Optional[str] = None,
    page: int = 1,
    page_size: int = 30,
):
    _require_admin(request)
    events = []

    for app in InternshipApplication.objects.select_related(
        "student__user", "internship_program"
    ).order_by("-created_at")[:25]:
        events.append(
            {
                "id": f"app-{app.id}",
                "user": app.student.user.email,
                "action": "APPLICATION_CREATED",
                "description": f"Applied to {app.internship_program.title} ({app.status})",
                "ip_address": "—",
                "created_at": app.created_at.isoformat(),
            }
        )

    for pay in Payment.objects.select_related("application__student__user").order_by(
        "-updated_at"
    )[:25]:
        events.append(
            {
                "id": f"pay-{pay.id}",
                "user": pay.application.student.user.email,
                "action": f"PAYMENT_{pay.status.upper()}",
                "description": f"{pay.installment_type.title()} installment ₹{pay.amount} ({pay.status})",
                "ip_address": "—",
                "created_at": pay.updated_at.isoformat(),
            }
        )

    for doc in Document.objects.select_related("application__student__user").order_by(
        "-issued_at"
    )[:25]:
        events.append(
            {
                "id": f"doc-{doc.id}",
                "user": doc.application.student.user.email,
                "action": "DOCUMENT_ISSUED" if doc.is_valid else "DOCUMENT_REVOKED",
                "description": f"{doc.document_id} ({doc.document_type})",
                "ip_address": "—",
                "created_at": doc.issued_at.isoformat(),
            }
        )

    for ver in DocumentVerification.objects.select_related("document").order_by(
        "-verified_at"
    )[:20]:
        events.append(
            {
                "id": f"ver-{ver.id}",
                "user": "public",
                "action": "DOCUMENT_VERIFIED",
                "description": f"Verified {ver.document.document_id} (valid={ver.is_valid})",
                "ip_address": ver.ip_address or "—",
                "created_at": ver.verified_at.isoformat(),
            }
        )

    for camp in SecondInstallmentCampaign.objects.select_related(
        "published_by"
    ).order_by("-created_at")[:10]:
        events.append(
            {
                "id": f"camp-{camp.id}",
                "user": camp.published_by.email if camp.published_by else "admin",
                "action": "CAMPAIGN_PUBLISHED",
                "description": f"Published campaign: {camp.title}",
                "ip_address": "—",
                "created_at": camp.created_at.isoformat(),
            }
        )

    for log in EmailLog.objects.order_by("-created_at")[:15]:
        events.append(
            {
                "id": f"email-{log.id}",
                "user": log.to_email,
                "action": f"EMAIL_{log.status.upper()}",
                "description": f"{log.subject} ({log.template_name})",
                "ip_address": "—",
                "created_at": log.created_at.isoformat(),
            }
        )

    if action and action != "all":
        events = [e for e in events if e["action"] == action]

    events.sort(key=lambda e: e["created_at"], reverse=True)
    total = len(events)
    offset = max(page - 1, 0) * page_size
    return {
        "items": events[offset : offset + page_size],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/reports/preview/", auth=JWTAuth())
def preview_admin_report(
    request,
    report_type: str = "enrollments",
    college_id: Optional[int] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    _require_admin(request)
    from .reports import build_report_data

    try:
        report = build_report_data(
            report_type,
            college_id=college_id,
            status=status,
            date_from=date_from,
            date_to=date_to,
        )
    except ValueError as exc:
        raise HttpError(400, str(exc))

    return {
        **report,
        "rows": report["rows"][:50],
    }


@router.get("/reports/export/", auth=JWTAuth())
def export_admin_report(
    request,
    report_type: str = "enrollments",
    format: str = "csv",
    college_id: Optional[int] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    _require_admin(request)
    from .reports import build_report_data, render_report_csv, render_report_pdf

    fmt = format.lower().strip()
    if fmt not in ("csv", "pdf"):
        raise HttpError(400, "Unsupported format. Use 'csv' or 'pdf'.")

    try:
        report = build_report_data(
            report_type,
            college_id=college_id,
            status=status,
            date_from=date_from,
            date_to=date_to,
        )
    except ValueError as exc:
        raise HttpError(400, str(exc))

    stamp = timezone.now().strftime("%Y-%m-%d")
    filename = f"nexloop-{report_type}-{stamp}.{fmt}"
    if fmt == "csv":
        payload = render_report_csv(report)
        content_type = "text/csv; charset=utf-8"
    else:
        payload = render_report_pdf(report)
        content_type = "application/pdf"

    return FileResponse(
        BytesIO(payload),
        as_attachment=True,
        filename=filename,
        content_type=content_type,
    )


@router.get("/accounts/", auth=JWTAuth())
def list_admin_accounts(request):
    _require_admin(request)
    admins = User.objects.filter(role="admin").select_related("admin_profile").order_by(
        "-date_joined"
    )
    items = [
        {
            "id": str(u.id),
            "email": u.email,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "admin_level": u.admin_profile.admin_level
            if hasattr(u, "admin_profile")
            else "admin",
            "is_active": u.is_active,
            "created_at": u.date_joined.isoformat(),
        }
        for u in admins
    ]
    return {"items": items, "total": len(items)}


@router.get("/schedules/", auth=JWTAuth())
def list_admin_schedules(
    request,
    college_id: Optional[int] = None,
):
    _require_admin(request)
    qs = CollegeInternshipSchedule.objects.select_related(
        "college", "internship_program"
    )
    if college_id is not None:
        qs = qs.filter(college_id=college_id)

    items = [
        {
            "id": s.id,
            "college_id": s.college_id,
            "college_name": s.college.name,
            "internship_program_id": s.internship_program_id,
            "program_title": s.internship_program.title,
            "start_date": s.start_date.isoformat(),
            "end_date": s.end_date.isoformat(),
            "max_students": s.max_students,
            "enrolled_count": s.enrolled_count,
            "is_active": s.is_active,
        }
        for s in qs.order_by("-start_date", "college__name")
    ]
    return {"items": items, "total": len(items)}


@router.post("/accounts/", auth=JWTAuth())
def create_admin_account(request, data: AdminAccountCreateIn):
    _require_admin(request)
    if User.objects.filter(email=data.email).exists():
        raise HttpError(409, "User with this email already exists")

    user = User.objects.create_user(
        email=data.email,
        password=data.password,
        first_name=data.first_name,
        last_name=data.last_name,
        role="admin",
        is_staff=True,
    )
    AdminProfile.objects.create(
        user=user,
        admin_level=data.admin_level or "admin",
    )
    return {
        "id": str(user.id),
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "admin_level": data.admin_level or "admin",
        "is_active": user.is_active,
        "created_at": user.date_joined.isoformat(),
    }
