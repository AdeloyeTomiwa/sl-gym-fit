from datetime import datetime, time, timedelta, timezone
from typing import Protocol

from app.models import Membership, Notification, User
from app.repositories import notification_repository
from app.services.email_service import send_email, send_emails


class NotificationProvider(Protocol):
    channel: str

    def deliver(self, notification: Notification) -> bool: ...


class InAppProvider:
    channel = 'in_app'

    def deliver(self, notification: Notification) -> bool:
        # Persistence is the delivery mechanism for the in-app inbox.
        return True


class EmailProvider:
    channel = 'email'

    def deliver(self, notification: Notification) -> bool:
        if notification.user is None or not notification.user.email:
            return False
        return send_email(notification.user.email, notification.title, notification.message)

    def deliver_many(self, notifications: list[Notification]) -> list[bool]:
        return send_emails(
            [
                (
                    notification.user.email if notification.user else '',
                    notification.title,
                    notification.message,
                )
                for notification in notifications
            ]
        )


_providers: dict[str, NotificationProvider] = {
    'in_app': InAppProvider(),
    'email': EmailProvider(),
}


def register_provider(provider: NotificationProvider) -> None:
    """Register an email, SMS, WhatsApp, or other provider at app startup."""
    _providers[provider.channel] = provider


def deliver_notification(notification_id: int) -> bool:
    from app.extensions import db

    notification = db.session.get(Notification, notification_id)
    if notification is None:
        return False
    provider = _providers.get(notification.channel)
    if provider is None:
        return False
    delivered = provider.deliver(notification)
    notification.status = 'sent' if delivered else 'failed'
    notification.sent_at = datetime.now(timezone.utc).replace(tzinfo=None) if delivered else None
    db.session.commit()
    return delivered


def deliver_notifications(notifications: list[Notification]) -> None:
    from app.extensions import db

    sent_at = datetime.now(timezone.utc).replace(tzinfo=None)
    channels = {record.channel for record in notifications}
    for channel in channels:
        records = [record for record in notifications if record.channel == channel]
        provider = _providers.get(channel)
        if provider is None:
            continue
        batch_delivery = getattr(provider, 'deliver_many', None)
        results = (
            batch_delivery(records)
            if callable(batch_delivery)
            else [provider.deliver(record) for record in records]
        )
        for record, delivered in zip(records, results, strict=True):
            record.status = 'sent' if delivered else 'failed'
            record.sent_at = sent_at if delivered else None
    db.session.commit()


def queue_notification(
    user_id: int,
    channel: str,
    title: str,
    message: str,
    *,
    deliver: bool = True,
) -> Notification:
    provider = _providers.get(channel)
    notification = notification_repository.create_notification(
        user_id=user_id,
        channel=channel,
        title=title,
        message=message,
        status='queued',
    )
    if deliver and provider is not None:
        deliver_notification(notification.id)
    return notification


def notify_event(
    user_id: int, title: str, message: str, channels: tuple[str, ...] = ('in_app',)
) -> list[Notification]:
    return [queue_notification(user_id, channel, title, message) for channel in channels]


def announce(
    title: str,
    message: str,
    audience: str = 'all',
    channels: tuple[str, ...] = ('in_app',),
) -> list[Notification]:
    query = User.query.filter_by(is_active=True, deleted_at=None)
    if audience != 'all':
        query = query.filter(User.role == audience)
    records = []
    for user in query.order_by(User.id.asc()).all():
        records.extend(
            [
                queue_notification(user.id, channel, title, message, deliver=False)
                for channel in channels
            ]
        )
    deliver_notifications(records)
    return records


def send_membership_expiry_reminders(days: int = 7) -> int:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    start = datetime.combine(now.date(), time.min)
    cutoff = now + timedelta(days=days)
    memberships = Membership.query.filter(
        Membership.status.in_(('active', 'frozen', 'suspended')),
        Membership.end_date.isnot(None),
        Membership.end_date >= now,
        Membership.end_date <= cutoff,
    ).all()
    sent = 0
    for membership in memberships:
        remaining = max(0, (membership.end_date.date() - now.date()).days)
        title = 'Membership expiry reminder'
        if notification_repository.notification_exists_since(membership.user_id, title, start):
            continue
        notify_event(
            membership.user_id,
            title,
            f'Your {membership.plan.name} membership expires in {remaining} day(s) on '
            f'{membership.end_date.date().isoformat()}. Renew to keep your access active.',
        )
        sent += 1
    return sent


def list_notifications(user_id: int) -> list[Notification]:
    return notification_repository.list_notifications_for_user(user_id)


def mark_notification_read(notification_id: int, user_id: int) -> Notification | None:
    return notification_repository.mark_notification_read(notification_id, user_id)


def mark_all_notifications_read(user_id: int) -> int:
    return notification_repository.mark_all_notifications_read(user_id)


def delete_notification(notification_id: int, user_id: int) -> bool:
    return notification_repository.delete_notification(notification_id, user_id)


def delete_all_notifications(user_id: int) -> int:
    return notification_repository.delete_all_notifications(user_id)
