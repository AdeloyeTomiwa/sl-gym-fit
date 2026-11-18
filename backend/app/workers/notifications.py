from app.services.notification_service import deliver_notification as deliver


def deliver_notification(notification_id: int) -> None:
    deliver(notification_id)
