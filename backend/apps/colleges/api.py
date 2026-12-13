import re
from typing import List, Optional
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError
from pydantic import EmailStr
from .models import College, CollegeRequest
from .schemas import CollegeIn, CollegeOut

router = Router(tags=["Colleges"])


class CollegeRequestIn(Schema):
    name: str
    code: str = ""
    city: str
    state: str
    requester_name: str = ""
    requester_email: Optional[EmailStr] = None


class CollegeRequestApproveIn(Schema):
    code: Optional[str] = None
    admin_notes: str = ""


class CollegeRequestRejectIn(Schema):
    admin_notes: str = ""


@router.get("/", response=List[CollegeOut], auth=None)
def list_colleges(request):
    """Public endpoint to list all active colleges."""
    return College.objects.filter(is_active=True)


@router.post("/", response=CollegeOut)
def create_college(request, data: CollegeIn):
    """Admin only: Create a new college."""
    if request.auth.role != "admin":
        raise HttpError(403, "Only admins can perform this action")
    if College.objects.filter(code=data.code).exists():
        raise HttpError(409, "College with this code already exists")

    college = College.objects.create(**data.dict())
    return college


@router.post("/request/", auth=None)
def submit_college_request(request, data: CollegeRequestIn):
    """Public endpoint allowing students to request adding a missing college."""
    name = data.name.strip()
    city = data.city.strip()
    state = data.state.strip()
    if len(name) < 3 or len(city) < 2 or len(state) < 2:
        raise HttpError(400, "Please provide valid college name, city, and state")

    if College.objects.filter(name__iexact=name).exists():
        raise HttpError(409, "This college already exists in our list")

    existing_pending = CollegeRequest.objects.filter(
        name__iexact=name, city__iexact=city, status="pending"
    ).first()
    if existing_pending:
        return {
            "id": existing_pending.id,
            "message": "A request for this college is already pending admin review.",
        }

    suggested_code = re.sub(r"[^A-Z0-9]", "", data.code.strip().upper())[:20]
    req_obj = CollegeRequest.objects.create(
        name=name,
        code=suggested_code,
        city=city,
        state=state,
        requester_name=data.requester_name.strip(),
        requester_email=str(data.requester_email or ""),
    )
    return {
        "id": req_obj.id,
        "message": "College request submitted! Our admin team will review and add it shortly.",
    }


@router.get("/requests/")
def list_college_requests(request, status: Optional[str] = None):
    if not request.auth or getattr(request.auth, "role", None) != "admin":
        raise HttpError(403, "Only admins can perform this action")

    qs = CollegeRequest.objects.select_related("created_college").all()
    if status and status != "all":
        qs = qs.filter(status=status)

    items = [
        {
            "id": r.id,
            "name": r.name,
            "code": r.code,
            "city": r.city,
            "state": r.state,
            "requester_name": r.requester_name,
            "requester_email": r.requester_email,
            "status": r.status,
            "admin_notes": r.admin_notes,
            "created_college_id": r.created_college_id,
            "created_at": r.created_at.isoformat(),
        }
        for r in qs
    ]
    return {"items": items, "total": len(items)}


@router.post("/requests/{request_id}/approve/")
def approve_college_request(request, request_id: int, data: CollegeRequestApproveIn):
    if not request.auth or getattr(request.auth, "role", None) != "admin":
        raise HttpError(403, "Only admins can perform this action")

    req_obj = CollegeRequest.objects.filter(id=request_id).first()
    if not req_obj:
        raise HttpError(404, "College request not found")
    if req_obj.status == "approved" and req_obj.created_college:
        return {
            "message": "Already approved",
            "college_id": req_obj.created_college_id,
        }

    base_code = (
        re.sub(r"[^A-Z0-9]", "", (data.code or req_obj.code or "").upper())[:20]
        or re.sub(r"[^A-Z0-9]", "", req_obj.name.upper())[:8]
        or f"CLG{req_obj.id}"
    )
    code = base_code
    suffix = 1
    while College.objects.filter(code=code).exists():
        code = f"{base_code[:16]}{suffix}"
        suffix += 1

    college = College.objects.filter(name__iexact=req_obj.name).first()
    if not college:
        college = College.objects.create(
            name=req_obj.name,
            code=code,
            city=req_obj.city,
            state=req_obj.state,
            is_active=True,
        )

    req_obj.status = "approved"
    req_obj.code = college.code
    req_obj.created_college = college
    req_obj.admin_notes = data.admin_notes.strip()
    req_obj.reviewed_by = request.auth
    req_obj.reviewed_at = timezone.now()
    req_obj.save()

    return {
        "message": "College approved and added",
        "college_id": college.id,
        "code": college.code,
    }


@router.post("/requests/{request_id}/reject/")
def reject_college_request(request, request_id: int, data: CollegeRequestRejectIn):
    if not request.auth or getattr(request.auth, "role", None) != "admin":
        raise HttpError(403, "Only admins can perform this action")

    req_obj = CollegeRequest.objects.filter(id=request_id).first()
    if not req_obj:
        raise HttpError(404, "College request not found")

    req_obj.status = "rejected"
    req_obj.admin_notes = data.admin_notes.strip()
    req_obj.reviewed_by = request.auth
    req_obj.reviewed_at = timezone.now()
    req_obj.save()
    return {"message": "College request rejected", "id": req_obj.id}
