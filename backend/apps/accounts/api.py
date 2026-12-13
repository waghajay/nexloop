from django.contrib.auth import authenticate
from django.contrib.auth.tokens import default_token_generator
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from datetime import timedelta
import secrets
from apps.core.auth import JWTAuth
from ninja import Router
from ninja.errors import HttpError
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings

from .models import User, StudentProfile
from .schemas import RegistrationIn, LoginIn, TokenOut, UserOut, VerificationIn
from apps.colleges.models import College
from apps.internships.models import InternshipProgram, CollegeInternshipSchedule
from apps.applications.models import InternshipApplication

router = Router(tags=["auth"])

def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}

@router.post("/register/", auth=None)
def register(request, data: RegistrationIn):
    if User.objects.filter(email=data.email).exists():
        raise HttpError(409, "Email already registered")

    # 1. Validate College
    try:
        college = College.objects.get(id=data.college_id, is_active=True)
    except College.DoesNotExist:
        raise HttpError(400, "Invalid or inactive college")

    # 2. Validate Program
    try:
        program = InternshipProgram.objects.get(id=data.internship_program_id, is_published=True)
    except InternshipProgram.DoesNotExist:
        raise HttpError(400, "Invalid or unpublished internship program")

    # 3. Validate Schedule
    try:
        schedule = CollegeInternshipSchedule.objects.get(college=college, internship_program=program, is_active=True)
    except CollegeInternshipSchedule.DoesNotExist:
        raise HttpError(400, "No active schedule for this college and program combination")

    # Create User, Profile, Application, and optional Referral atomically
    from django.db import transaction
    from apps.referrals.services import ensure_student_referral_code, register_referral_for_user

    token = secrets.token_urlsafe(32)
    expires_at = timezone.now() + timedelta(hours=24)

    with transaction.atomic():
        user = User.objects.create_user(
            email=data.email,
            password=data.password,
            first_name=data.first_name,
            last_name=data.last_name,
            role="student"
        )

        student_profile = StudentProfile.objects.create(
            user=user,
            mobile_number=data.mobile_number,
            college=college,
            degree=data.degree,
            branch=data.branch,
            current_year=data.current_year,
            current_semester=data.current_semester,
            graduation_year=data.graduation_year,
            verification_token=token,
            verification_token_expires=expires_at
        )
        ensure_student_referral_code(student_profile)
        register_referral_for_user(user, data.referral_code)

        # Create Application
        InternshipApplication.objects.create(
            student=student_profile,
            internship_program=program,
            college=college,
            college_schedule=schedule,
            first_installment_amount=program.first_installment,
            second_installment_amount=program.second_installment,
            total_fee_amount=program.total_fee,
            status="pending"
        )
    
        # Send Verification Email
    from apps.notifications.services import create_and_send_email
    verify_link = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    create_and_send_email(
        to_email=data.email,
        to_name=data.first_name,
        subject="Verify your NEXLOOP EduTech Account",
        body=f"Welcome to NEXLOOP EduTech!\n\nPlease verify your email address to activate your student portal and proceed with your internship enrollment:\n{verify_link}",
        template_name="verification_email",
        content_object=student_profile,
        cta_url=verify_link,
        cta_label="Verify Email Address",
        badge_text="Email Verification",
    )

    return {"message": "Registration successful. Please check your email to verify your account."}


@router.post("/verify-email/", auth=None)
def verify_email(request, data: VerificationIn):
    try:
        profile = StudentProfile.objects.get(verification_token=data.token)
    except StudentProfile.DoesNotExist:
        raise HttpError(400, "Invalid token")

    if profile.email_verified:
        raise HttpError(400, "Email already verified")

    if profile.verification_token_expires < timezone.now():
        raise HttpError(400, "Token expired")

    profile.email_verified = True
    profile.email_verified_at = timezone.now()
    profile.verification_token = None
    profile.save()

    # Update Application Status
    application = profile.applications.first()
    if application:
        application.status = "email_verified"
        application.save()

    return {"message": "Email verified successfully"}

@router.post("/login/", auth=None, response=TokenOut)
def login(request, data: LoginIn):
    user = authenticate(email=data.email, password=data.password)
    if not user:
        raise HttpError(401, "Invalid credentials")
    if not user.is_active:
        raise HttpError(401, "Account is inactive")
    
    # Check email verification for students
    if user.role == "student":
        if hasattr(user, "student_profile") and not user.student_profile.email_verified:
            raise HttpError(403, "Email not verified. Please verify your email before logging in.")

    return get_tokens_for_user(user)



from pydantic import EmailStr, Field
from typing import Optional
from ninja import Schema

# --- Schemas for Profile & Resend ---
class ProfileOut(Schema):
    email: str
    first_name: str
    last_name: str
    mobile_number: str
    college_name: str
    degree: str
    branch: str
    current_year: int
    current_semester: int
    graduation_year: int
    email_verified: bool

class ProfileUpdateIn(Schema):
    mobile_number: Optional[str] = None
    current_year: Optional[int] = None
    current_semester: Optional[int] = None

class ResendVerificationIn(Schema):
    email: EmailStr


# --- New Endpoints ---

@router.get("/student/profile/", auth=JWTAuth(), response=ProfileOut)
def get_student_profile(request):
    user = request.auth
    if user.role != "student":
        raise HttpError(403, "Only students can access this endpoint")
    
    profile = user.student_profile
    return {
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "mobile_number": profile.mobile_number,
        "college_name": profile.college.name if profile.college else "",
        "degree": profile.degree,
        "branch": profile.branch,
        "current_year": profile.current_year,
        "current_semester": profile.current_semester,
        "graduation_year": profile.graduation_year,
        "email_verified": profile.email_verified,
    }

@router.put("/student/profile/", auth=JWTAuth())
def update_student_profile(request, data: ProfileUpdateIn):
    user = request.auth
    if user.role != "student":
        raise HttpError(403, "Only students can access this endpoint")
    
    profile = user.student_profile
    
    if data.mobile_number is not None:
        profile.mobile_number = data.mobile_number
    if data.current_year is not None:
        profile.current_year = data.current_year
    if data.current_semester is not None:
        profile.current_semester = data.current_semester
        
    profile.save()
    return {"message": "Profile updated successfully"}

@router.post("/resend-verification/", auth=None)
def resend_verification(request, data: ResendVerificationIn):
    try:
        user = User.objects.get(email=data.email, role="student")
    except User.DoesNotExist:
        raise HttpError(404, "Student with this email does not exist")
    
    profile = user.student_profile
    if profile.email_verified:
        raise HttpError(400, "Email is already verified")
    
    # Generate new token
    token = secrets.token_urlsafe(32)
    expires_at = timezone.now() + timedelta(hours=24)
    
    profile.verification_token = token
    profile.verification_token_expires = expires_at
    profile.save()
    
    # Send email
    from apps.notifications.services import create_and_send_email
    verify_link = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    create_and_send_email(
        to_email=user.email,
        to_name=user.first_name,
        subject="Verify your NEXLOOP EduTech Account",
        body=f"Here is your fresh email verification link to activate your NEXLOOP EduTech student portal:\n{verify_link}",
        template_name="verification_email",
        content_object=profile,
        cta_url=verify_link,
        cta_label="Verify Email Address",
        badge_text="Email Verification",
    )
    
    return {"message": "Verification email resent successfully"}


class ForgotPasswordIn(Schema):
    email: EmailStr


class ResetPasswordIn(Schema):
    token: str
    new_password: str = Field(min_length=8)


class ChangePasswordIn(Schema):
    current_password: str
    new_password: str = Field(min_length=8)


@router.post("/forgot-password/", auth=None)
def forgot_password(request, data: ForgotPasswordIn):
    user = User.objects.filter(email=data.email, is_active=True).first()
    if user:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        reset_link = f"{settings.FRONTEND_URL}/reset-password?token={uid}.{token}"

        from apps.notifications.services import create_and_send_email

        create_and_send_email(
            to_email=user.email,
            to_name=user.first_name,
            subject="Reset your NEXLOOP EduTech Password",
            body=(
                f"We received a request to reset your NEXLOOP EduTech password.\n\n"
                f"Click the button below to choose a new password:\n{reset_link}"
            ),
            template_name="password_reset",
            content_object=user,
            cta_url=reset_link,
            cta_label="Reset Password",
            badge_text="Password Reset",
        )

    return {
        "message": "If an account with that email exists, a password reset link has been sent."
    }


@router.post("/reset-password/", auth=None)
def reset_password(request, data: ResetPasswordIn):
    try:
        uidb64, reset_token = data.token.split(".", 1)
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid, is_active=True)
    except (ValueError, TypeError, OverflowError, User.DoesNotExist):
        raise HttpError(400, "Invalid or expired reset token")

    if not default_token_generator.check_token(user, reset_token):
        raise HttpError(400, "Invalid or expired reset token")

    user.set_password(data.new_password)
    user.save()
    return {"message": "Password reset successfully. You can now sign in."}


@router.post("/change-password/", auth=JWTAuth())
def change_password(request, data: ChangePasswordIn):
    user = request.auth
    if not user.check_password(data.current_password):
        raise HttpError(400, "Current password is incorrect")

    user.set_password(data.new_password)
    user.save()
    return {"message": "Password updated successfully"}


class RefreshIn(Schema):
    refresh: str


class RefreshOut(Schema):
    access: str


@router.post("/refresh/", auth=None, response=RefreshOut)
def refresh_access_token(request, data: RefreshIn):
    try:
        token = RefreshToken(data.refresh)
        user_id = token["user_id"]
        User.objects.get(pk=user_id, is_active=True)
    except (TokenError, KeyError, User.DoesNotExist):
        raise HttpError(401, "Invalid or expired refresh token")

    return {"access": str(token.access_token)}