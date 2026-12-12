from django.contrib import admin
from .models import CollegeInternshipSchedule, InternshipProgram


@admin.register(InternshipProgram)
class InternshipProgramAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "domain",
        "duration_weeks",
        "total_fee",
        "is_published",
        "created_at",
    )
    list_filter = ("is_published", "domain")
    search_fields = ("title", "slug", "domain")
    prepopulated_fields = {"slug": ("title",)}


@admin.register(CollegeInternshipSchedule)
class CollegeInternshipScheduleAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "college",
        "internship_program",
        "start_date",
        "end_date",
        "enrolled_count",
        "max_students",
        "is_active",
    )
    list_filter = ("is_active", "college", "internship_program")
    search_fields = ("college__name", "internship_program__title")
