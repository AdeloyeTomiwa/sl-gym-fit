from app.extensions import db
from app.models import Notification
from datetime import datetime, timezone


def create_notification(
    user_id: int, channel: str, title: str, message: str, status: str = 'queued'
) -> Notification:
    notification = Notification(
        user_id=user_id,
        channel=channel,
        title=title,
        message=message,
        status=status,
    )
    db.session.add(notification)
    db.session.commit()
    return notification


def notification_exists_since(user_id: int, title: str, since: datetime) -> bool:
    return (
        Notification.query.filter(
            Notification.user_id == user_id,
            Notification.title == title,
            Notification.created_at >= since,
        ).first()
        is not None
    )


def list_notifications_for_user(user_id: int, limit: int | None = None) -> list[Notification]:
    query = Notification.query.filter_by(user_id=user_id, channel='in_app').order_by(
        Notification.created_at.desc()
    )
    return query.limit(limit).all() if limit is not None else query.all()


def count_unread_notifications_for_user(user_id: int) -> int:
    return Notification.query.filter(
        Notification.user_id == user_id,
        Notification.channel == 'in_app',
        Notification.read_at.is_(None),
        Notification.status != 'read',
    ).count()


def mark_notification_read(notification_id: int, user_id: int) -> Notification | None:
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
    if notification is None:
        return None
    if notification.read_at is None:
        notification.read_at = datetime.now(timezone.utc).replace(tzinfo=None)
        notification.status = 'read'
        db.session.commit()
    return notification


def mark_all_notifications_read(user_id: int) -> int:
    now_value = datetime.now(timezone.utc).replace(tzinfo=None)
    result = (
        db.session.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.channel == 'in_app',
            Notification.read_at.is_(None),
        )
        .update({'read_at': now_value, 'status': 'read'}, synchronize_session=False)
    )
    db.session.commit()
    return result


def delete_notification(notification_id: int, user_id: int) -> bool:
    notification = Notification.query.filter_by(
        id=notification_id, user_id=user_id, channel='in_app'
    ).first()
    if notification is None:
        return False
    db.session.delete(notification)
    db.session.commit()
    return True


def delete_all_notifications(user_id: int) -> int:
    count = Notification.query.filter_by(user_id=user_id, channel='in_app').delete(
        synchronize_session=False
    )
    db.session.commit()
    return count
