from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import Branch, GymClass, Membership, MembershipPlan, Notification, User
from app.services.booking_service import cancel_booking, create_booking
from app.services.notification_service import (
    announce,
    queue_notification,
    register_provider,
    send_membership_expiry_reminders,
)


def _user(email='notify-member@example.com', role='member'):
    user = User(email=email, full_name='Notify Member', password_hash='unused', role=role)
    db.session.add(user)
    db.session.commit()
    return user


def _eligible_member():
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    user = _user()
    branch = Branch(name='Notify Abuja', city='Abuja', state='FCT')
    plan = MembershipPlan(
        name='Notify Plan', price_kobo=100000, duration_days=30, booking_limit_per_week=4
    )
    db.session.add_all([branch, plan])
    db.session.flush()
    membership = Membership(
        user_id=user.id,
        plan_id=plan.id,
        home_branch_id=branch.id,
        status='active',
        start_date=now - timedelta(days=20),
        end_date=now + timedelta(days=5),
    )
    gym_class = GymClass(
        title='Notify Class',
        trainer_name='Coach',
        branch_id=branch.id,
        start_time=now + timedelta(days=2),
        capacity=5,
    )
    db.session.add_all([membership, gym_class])
    db.session.commit()
    return user, branch, plan, gym_class


def test_in_app_and_extensible_provider_delivery(app):
    user = _user()
    record = queue_notification(user.id, 'in_app', 'Hello', 'Welcome')
    assert record.status == 'sent'
    assert record.sent_at is not None

    delivered = []

    class WhatsAppProvider:
        channel = 'whatsapp'

        def deliver(self, notification):
            delivered.append(notification.id)
            return True

    register_provider(WhatsAppProvider())
    external = queue_notification(user.id, 'whatsapp', 'Future channel', 'Adapter test')
    assert external.status == 'sent'
    assert delivered == [external.id]


def test_booking_confirmation_cancellation_and_expiry_are_in_app_and_deduplicated(app):
    user, _, _, gym_class = _eligible_member()
    booking = create_booking(user.id, gym_class.id)
    assert booking.status == 'confirmed'
    cancel_booking(user.id, gym_class.id)
    titles = [
        item.title
        for item in Notification.query.filter_by(user_id=user.id).order_by(Notification.id).all()
    ]
    assert titles == ['Class confirmed', 'Class booking cancelled']
    assert send_membership_expiry_reminders(7) == 1
    assert send_membership_expiry_reminders(7) == 0
    assert (
        Notification.query.filter_by(user_id=user.id, title='Membership expiry reminder').count()
        == 1
    )


def test_admin_announcement_targets_active_audience(app):
    member = _user('announcement-member@example.com')
    _user('announcement-trainer@example.com', 'trainer')
    inactive = _user('announcement-inactive@example.com')
    inactive.is_active = False
    db.session.commit()
    records = announce('Gym update', 'Opening time changed.', audience='member')
    assert [record.user_id for record in records] == [member.id]


def test_email_provider_delivers_to_the_notification_owner(app, monkeypatch):
    _user('member-mail@example.com')
    _user('second-member-mail@example.com')
    batches = []

    def deliver_batch(messages):
        batches.append(messages)
        return [True] * len(messages)

    monkeypatch.setattr(
        'app.services.notification_service.send_emails',
        deliver_batch,
    )

    records = announce(
        'Holiday hours',
        'The gym closes at 8 PM.',
        audience='member',
        channels=('in_app', 'email'),
    )

    assert [(record.channel, record.status) for record in records] == [
        ('in_app', 'sent'),
        ('email', 'sent'),
        ('in_app', 'sent'),
        ('email', 'sent'),
    ]
    assert batches == [
        [
            ('member-mail@example.com', 'Holiday hours', 'The gym closes at 8 PM.'),
            ('second-member-mail@example.com', 'Holiday hours', 'The gym closes at 8 PM.'),
        ]
    ]


def test_announcement_endpoint_requires_super_admin_and_can_schedule(client, app, monkeypatch):
    payload = {
        'email': 'announce-admin@example.com',
        'full_name': 'Announce Admin',
        'password': 'securepass123',
        'role': 'member',
        'terms_accepted': True,
    }
    client.post('/api/v1/auth/register', json=payload)
    user = User.query.filter_by(email=payload['email']).one()
    member_login = client.post(
        '/api/v1/auth/login', json={'email': payload['email'], 'password': payload['password']}
    )
    member_headers = {'Authorization': f'Bearer {member_login.get_json()["access_token"]}'}
    message = {'title': 'Service update', 'message': 'The gym opens at six.', 'audience': 'member'}
    assert (
        client.post(
            '/api/v1/admin/notifications/announcements', headers=member_headers, json=message
        ).status_code
        == 403
    )
    user.role = 'super_admin'
    db.session.commit()
    admin_login = client.post(
        '/api/v1/auth/login', json={'email': payload['email'], 'password': payload['password']}
    )
    admin_headers = {'Authorization': f'Bearer {admin_login.get_json()["access_token"]}'}
    response = client.post(
        '/api/v1/admin/notifications/announcements', headers=admin_headers, json=message
    )
    assert response.status_code == 201
    assert response.get_json()['notification_records'] == 0
    _user('announcement-recipient@example.com')
    monkeypatch.setattr(
        'app.services.notification_service.send_emails', lambda messages: [True] * len(messages)
    )
    delivered = client.post(
        '/api/v1/admin/notifications/announcements',
        headers=admin_headers,
        json={**message, 'channels': ['in_app', 'email']},
    )
    assert delivered.status_code == 201
    assert delivered.get_json() == {
        'status': 'sent',
        'notification_records': 2,
        'recipient_accounts': 1,
        'in_app_sent': 1,
        'email_sent': 1,
        'email_failed': 0,
    }
    monkeypatch.setattr('app.api.v1.schedule_announcement', lambda *args: 'scheduled-job-1')
    scheduled = client.post(
        '/api/v1/admin/notifications/announcements',
        headers=admin_headers,
        json={**message, 'scheduled_for': '2099-01-01T12:00:00Z'},
    )
    assert scheduled.status_code == 202
    assert scheduled.get_json()['job_id'] == 'scheduled-job-1'
