from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.extensions import db
from app.models import AuthSession, AuthThrottle, MembershipPlan, PasswordReset, Payment, User
from app.services import jobs_service
from app.services.background_task_service import cleanup_expired_records, reconcile_pending_payments


def test_rq_jobs_use_named_queues_and_serializable_task_paths(app, monkeypatch):
    calls = []

    class Queue:
        def enqueue(self, path, *args, **kwargs):
            calls.append(('enqueue', self.name, path, args, kwargs))
            return SimpleNamespace(id='job-1')

        def enqueue_at(self, run_at, path, *args, **kwargs):
            calls.append(('at', self.name, path, args, kwargs))
            return SimpleNamespace(id='job-2')

    def queue(name):
        item = Queue()
        item.name = name
        return item

    monkeypatch.setattr(jobs_service, 'get_queue', queue)
    now = datetime.now(timezone.utc)
    assert jobs_service.enqueue_expiry_reminders(10) == 'job-1'
    assert jobs_service.enqueue_cleanup(90) == 'job-1'
    assert jobs_service.enqueue_payment_reconciliation(5, 20) == 'job-1'
    assert (
        jobs_service.schedule_announcement(now, 'Title', 'Message', 'member', ['in_app']) == 'job-2'
    )
    assert [call[1] for call in calls] == [
        'notifications',
        'maintenance',
        'payments',
        'notifications',
    ]
    assert all(call[2].startswith('app.background_jobs.') for call in calls)


def test_cleanup_removes_only_expired_operational_records(app):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    user = User(
        email='cleanup@example.com', full_name='Cleanup User', password_hash='unused', role='member'
    )
    db.session.add(user)
    db.session.flush()
    db.session.add_all(
        [
            AuthSession(id='expired-session', user_id=user.id, expires_at=now - timedelta(days=1)),
            AuthSession(id='future-session', user_id=user.id, expires_at=now + timedelta(days=1)),
            PasswordReset(
                token_hash='a' * 64, user_id=user.id, expires_at=now - timedelta(minutes=1)
            ),
            AuthThrottle(key='expired-throttle', attempts=1, expires_at=now - timedelta(minutes=1)),
        ]
    )
    db.session.commit()
    result = cleanup_expired_records()
    assert result['auth_sessions'] == 1
    assert result['password_resets'] == 1
    assert result['auth_throttles'] == 1
    assert db.session.get(AuthSession, 'future-session') is not None


def test_reconciliation_limits_work_to_older_pending_payments(app, monkeypatch):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    user = User(
        email='reconcile@example.com',
        full_name='Reconcile User',
        password_hash='unused',
        role='member',
    )
    plan = MembershipPlan(
        name='Reconcile Plan', price_kobo=100000, duration_days=30, booking_limit_per_week=2
    )
    db.session.add_all([user, plan])
    db.session.flush()
    db.session.add_all(
        [
            Payment(
                user_id=user.id,
                plan_id=plan.id,
                amount_kobo=100000,
                status='pending',
                paystack_reference='old-paid',
                created_at=now - timedelta(minutes=10),
            ),
            Payment(
                user_id=user.id,
                plan_id=plan.id,
                amount_kobo=100000,
                status='pending',
                paystack_reference='old-error',
                created_at=now - timedelta(minutes=9),
            ),
            Payment(
                user_id=user.id,
                plan_id=plan.id,
                amount_kobo=100000,
                status='pending',
                paystack_reference='new-pending',
                created_at=now,
            ),
        ]
    )
    db.session.commit()

    def verify(reference):
        if reference == 'old-error':
            raise RuntimeError('gateway unavailable')
        return SimpleNamespace(status='paid')

    monkeypatch.setattr('app.services.background_task_service.verify_payment', verify)
    result = reconcile_pending_payments(age_minutes=5, limit=10)
    assert result == {'checked': 2, 'paid': 1, 'pending': 0, 'failed': 0, 'errors': 1}
