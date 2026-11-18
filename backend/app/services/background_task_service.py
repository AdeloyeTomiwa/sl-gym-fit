from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import AuthSession, AuthThrottle, PasswordReset, WebhookEvent
from app.repositories import payment_repository
from app.services.payment_service import verify_payment


def cleanup_expired_records(retention_days: int = 90) -> dict:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    webhook_cutoff = now - timedelta(days=retention_days)
    counts = {
        'auth_sessions': AuthSession.query.filter(AuthSession.expires_at < now).delete(
            synchronize_session=False
        ),
        'password_resets': PasswordReset.query.filter(PasswordReset.expires_at < now).delete(
            synchronize_session=False
        ),
        'auth_throttles': AuthThrottle.query.filter(AuthThrottle.expires_at < now).delete(
            synchronize_session=False
        ),
        'webhook_events': WebhookEvent.query.filter(
            WebhookEvent.status == 'processed', WebhookEvent.created_at < webhook_cutoff
        ).delete(synchronize_session=False),
    }
    db.session.commit()
    return counts


def reconcile_pending_payments(age_minutes: int = 5, limit: int = 100) -> dict:
    cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=age_minutes)
    payments = payment_repository.list_pending_before(cutoff, limit)
    result = {'checked': len(payments), 'paid': 0, 'pending': 0, 'failed': 0, 'errors': 0}
    for payment in payments:
        try:
            status = verify_payment(payment.paystack_reference).status
            result[status if status in ('paid', 'pending') else 'failed'] += 1
        except (RuntimeError, ValueError):
            result['errors'] += 1
    return result
