from django.contrib import admin
from .models import College, CollegeRequest


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "code", "city", "state", "is_active", "created_at")
    list_filter = ("is_active", "state")
    search_fields = ("name", "code", "city")


@admin.register(CollegeRequest)
class CollegeRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "code", "city", "state", "status", "requester_email", "created_at")
    list_filter = ("status", "state")
    search_fields = ("name", "code", "city", "requester_email")
