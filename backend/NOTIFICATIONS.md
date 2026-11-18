# Notification Infrastructure

Phase 20 uses a provider-neutral notification service. Business workflows call `notify_event`; they do not import an email, SMS, or WhatsApp SDK.

## Current delivery

- In-app notifications are persisted and immediately marked sent.
- Email notifications use the configured SMTP account and are marked `sent` only after the SMTP server accepts the message; missing configuration or delivery errors are recorded as `failed`. Bulk announcements reuse one authenticated SMTP connection for all recipients to avoid repeated connection latency.
- Members can open, mark read, mark all read, delete one, or delete all from their dashboard.
- Payment success/failure, booking confirmation/cancellation/waitlist promotion, freeze decisions, membership-expiry reminders, and administrator announcements create in-app notifications.
- Super administrators can send audience-targeted in-app and email announcements at `/admin/announcements` through `POST /api/v1/admin/notifications/announcements`. The response reports recipient, in-app, email-success and email-failure counts separately.

## Expiry reminders

Run `flask --app backend/manage.py send-expiry-reminders --days 7` synchronously, or `queue-expiry-reminders --days 7` with an RQ worker. The command creates at most one reminder per eligible member per day.

## Future providers

Implement the `NotificationProvider` protocol and call `register_provider()` during application startup. Channels without a registered provider remain queued. The existing RQ worker calls the same delivery service, so SMS and WhatsApp adapters can be added without changing payment, booking, freeze, or membership code.
