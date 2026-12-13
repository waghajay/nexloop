import re
from email.utils import parseaddr
import requests
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.html import escape

from .models import EmailLog, Notification


def _extract_first_url(text: str) -> str | None:
    match = re.search(r"https?://\S+", text)
    return match.group(0) if match else None


def render_nexloop_email_html(
    *,
    to_name: str,
    subject: str,
    body: str,
    badge_text: str | None = None,
    cta_url: str | None = None,
    cta_label: str | None = None,
) -> str:
    """Render a NEXLOOP-branded HTML email with inline styles for email-client compatibility."""
    safe_name = escape(to_name or "Student")
    safe_subject = escape(subject)
    safe_badge = escape(badge_text or "NEXLOOP Notification")

    resolved_url = cta_url or _extract_first_url(body)
    resolved_label = escape(cta_label or "Open NEXLOOP Portal")
    base_url = settings.FRONTEND_URL.rstrip("/")
    logo_url = f"{base_url}/nexloop-logo.png"
    pinnacle_logo_url = f"{base_url}/brand/pinnacle-logo.png"

    # Convert plain-text body paragraphs into clean HTML paragraphs, stripping raw URLs if we render a CTA button
    lines = [line.strip() for line in body.strip().splitlines() if line.strip()]
    filtered_lines = [
        line for line in lines
        if not (resolved_url and line == resolved_url)
    ]
    paragraphs_html = "".join(
        f'<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">{escape(line)}</p>'
        for line in filtered_lines
    )

    cta_html = ""
    if resolved_url:
        safe_url = escape(resolved_url)
        cta_html = f"""
        <div style="margin:26px 0 18px;">
          <a href="{safe_url}"
             style="display:inline-block;background-color:#6d28d9;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
            {resolved_label}
          </a>
        </div>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;word-break:break-all;">
          Or copy and paste this link into your browser:<br />
          <a href="{safe_url}" style="color:#6d28d9;text-decoration:underline;">{safe_url}</a>
        </p>
        """

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{safe_subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 12px rgba(15,23,42,0.06);">
          <!-- Header -->
          <tr>
            <td style="background-color:#ffffff;border-top:4px solid #0f172a;border-bottom:1px solid #e2e8f0;padding:20px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="{logo_url}" alt="NEXLOOP EduTech" height="34" style="display:block;height:34px;width:auto;border:0;" />
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <img src="{pinnacle_logo_url}" alt="Pinnacle Technologies" height="38" style="display:inline-block;height:38px;width:auto;border:0;vertical-align:middle;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Badge + Title -->
          <tr>
            <td style="padding:28px 28px 8px;">
              <span style="display:inline-block;background-color:#f3e8ff;color:#6d28d9;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;padding:4px 10px;border-radius:999px;">
                {safe_badge}
              </span>
              <h1 style="margin:14px 0 0;font-size:20px;line-height:1.35;font-weight:700;color:#0f172a;">
                {safe_subject}
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:16px 28px 28px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#0f172a;font-weight:600;">
                Hi {safe_name},
              </p>
              {paragraphs_html}
              {cta_html}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
                This is an automated message from <strong>NEXLOOP EduTech</strong> &amp; <strong>Pinnacle Technologies</strong>.
                If you did not expect this email, you can safely ignore it.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def create_and_send_email(
    to_email,
    to_name,
    subject,
    body,
    template_name,
    content_object=None,
    cta_url=None,
    cta_label=None,
    badge_text=None,
):
    """Creates an EmailLog and sends a branded HTML + plain-text email synchronously."""
    log = EmailLog.objects.create(
        to_email=to_email,
        to_name=to_name,
        subject=subject,
        template_name=template_name,
        content_object=content_object,
    )

    html_body = render_nexloop_email_html(
        to_name=to_name,
        subject=subject,
        body=body,
        badge_text=badge_text,
        cta_url=cta_url,
        cta_label=cta_label,
    )

    try:
        brevo_api_key = getattr(settings, "BREVO_API_KEY", "")
        if brevo_api_key:
            sender_name, sender_email = parseaddr(settings.DEFAULT_FROM_EMAIL)
            payload = {
                "sender": {
                    "name": sender_name or "NEXLOOP EduTech",
                    "email": sender_email or settings.DEFAULT_FROM_EMAIL,
                },
                "to": [{"email": to_email, "name": to_name or to_email}],
                "subject": subject,
                "htmlContent": html_body,
                "textContent": body,
            }
            resp = requests.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={
                    "api-key": brevo_api_key,
                    "Content-Type": "application/json",
                },
                json=payload,
                timeout=10,
            )
            resp.raise_for_status()
        else:
            send_mail(
                subject=subject,
                message=body,
                html_message=html_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[to_email],
                fail_silently=False,
            )
        log.status = "sent"
        log.sent_at = timezone.now()
        log.save()
    except Exception as exc:
        log.status = "failed"
        log.error_message = str(exc)
        log.save()
        print(f"Email failed: {exc}")

    return log


def create_in_app_notification(user, title, message, notification_type="general", content_object=None):
    """Creates an in-app notification for the student dashboard."""
    return Notification.objects.create(
        user=user,
        title=title,
        message=message,
        notification_type=notification_type,
        content_object=content_object,
    )
