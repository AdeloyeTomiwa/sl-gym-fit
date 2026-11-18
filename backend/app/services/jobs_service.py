from datetime import datetime

from flask import current_app
from redis import Redis
from rq import Queue


def get_queue(name: str = 'default') -> Queue:
    return Queue(name=name, connection=Redis.from_url(current_app.config['REDIS_URL']))


def enqueue_expiry_reminders(days: int = 7) -> str:
    job = get_queue('notifications').enqueue(
        'app.background_jobs.membership_expiry_reminders', days, job_timeout=300
    )
    return job.id


def enqueue_notification_job(notification_id: int) -> str:
    job = get_queue('notifications').enqueue(
        'app.background_jobs.deliver_queued_notification', notification_id, job_timeout=60
    )
    return job.id


def schedule_announcement(
    run_at: datetime, title: str, message: str, audience: str, channels: list[str]
) -> str:
    job = get_queue('notifications').enqueue_at(
        run_at,
        'app.background_jobs.deliver_scheduled_announcement',
        title,
        message,
        audience,
        channels,
        job_timeout=300,
    )
    return job.id


def enqueue_cleanup(retention_days: int = 90) -> str:
    job = get_queue('maintenance').enqueue(
        'app.background_jobs.cleanup_expired_records', retention_days, job_timeout=300
    )
    return job.id


def enqueue_payment_reconciliation(age_minutes: int = 5, limit: int = 100) -> str:
    job = get_queue('payments').enqueue(
        'app.background_jobs.reconcile_pending_payments',
        age_minutes,
        limit,
        job_timeout=600,
    )
    return job.id
