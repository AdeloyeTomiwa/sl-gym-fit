def _run(callback):
    from app import create_app

    app = create_app()
    with app.app_context():
        return callback()


def membership_expiry_reminders(days: int = 7) -> dict:
    from app.services.notification_service import send_membership_expiry_reminders

    return _run(lambda: {'created': send_membership_expiry_reminders(days)})


def deliver_queued_notification(notification_id: int) -> dict:
    from app.services.notification_service import deliver_notification

    return _run(lambda: {'delivered': deliver_notification(notification_id)})


def deliver_scheduled_announcement(
    title: str, message: str, audience: str, channels: list[str]
) -> dict:
    from app.services.notification_service import announce

    return _run(
        lambda: {'notification_records': len(announce(title, message, audience, tuple(channels)))}
    )


def cleanup_expired_records(retention_days: int = 90) -> dict:
    from app.services.background_task_service import cleanup_expired_records as cleanup

    return _run(lambda: cleanup(retention_days))


def reconcile_pending_payments(age_minutes: int = 5, limit: int = 100) -> dict:
    from app.services.background_task_service import reconcile_pending_payments as reconcile

    return _run(lambda: reconcile(age_minutes, limit))
