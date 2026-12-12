from django.contrib import admin
from .models import InternshipApplication


@admin.register(InternshipApplication)
class InternshipApplicationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "student",
        "internship_program",
        "college",
        "status",
        "total_fee_amount",
        "created_at",
    )
    list_filter = ("status", "college", "internship_program")
    search_fields = (
        "student__user__email",
        "student__user__first_name",
        "student__user__last_name",
        "internship_program__title",
    )
