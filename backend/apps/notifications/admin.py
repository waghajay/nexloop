from django.contrib import admin
from .models import EmailLog, Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "title", "notification_type", "is_read", "created_at")
    list_filter = ("notification_type", "is_read")
    search_fields = ("user__email", "title", "message")


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = ("id", "to_email", "subject", "template_name", "status", "sent_at", "created_at")
    list_filter = ("status", "template_name")
    search_fields = ("to_email", "to_name", "subject", "error_message")
