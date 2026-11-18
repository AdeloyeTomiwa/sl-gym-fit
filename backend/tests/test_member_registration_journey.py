from datetime import date, datetime, timedelta, timezone

from app.extensions import db
from app.models import Attendance, Booking, Branch, GymClass, MembershipPlan, Notification, User


def setup_catalog():
    branch = Branch(name='Enugu Central', city='Enugu', state='Enugu', address='1 Okpara Avenue')
    other = Branch(name='Ibadan Central', city='Ibadan', state='Oyo', address='2 Ring Road')
    plan = MembershipPlan(
        name='Enugu Starter',
        price_kobo=2500000,
        joining_fee_kobo=100000,
        duration_days=30,
        booking_limit_per_week=3,
        branch_scope='single',
    )
    plan.branches.append(branch)
    db.session.add_all([branch, other, plan])
    db.session.commit()
    return branch, other, plan


def register_and_login(client):
    response = client.post(
        '/api/v1/auth/register',
        json={
            'email': 'newmember@example.com',
            'full_name': 'New Member',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    assert response.status_code == 201
    login = client.post(
        '/api/v1/auth/login', json={'email': 'newmember@example.com', 'password': 'securepass123'}
    )
    return {'Authorization': f'Bearer {login.get_json()["access_token"]}'}


def profile_payload(branch_id):
    return {
        'phone': '+2348012345678',
        'date_of_birth': '1995-05-10',
        'emergency_contact_name': 'Ada Contact',
        'emergency_contact_phone': '+2348098765432',
        'preferred_branch_id': branch_id,
        'fitness_goals': 'Improve strength and mobility',
    }


def test_complete_registration_payment_activation_and_dashboard(client, app):
    app.config['PAYSTACK_ALLOW_MOCK'] = True
    branch, _, plan = setup_catalog()
    headers = register_and_login(client)
    profile = client.put('/api/v1/member/profile', headers=headers, json=profile_payload(branch.id))
    assert profile.status_code == 200
    assert profile.get_json()['membership_number'].startswith('SLG-')

    initialized = client.post(
        '/api/v1/payments/initialize',
        headers=headers,
        json={
            'plan_id': plan.id,
            'branch_id': branch.id,
            'billing_email': 'receipts@example.com',
        },
    )
    assert initialized.status_code == 201
    body = initialized.get_json()
    assert body['amount_kobo'] == 2600000
    assert body['home_branch_id'] == branch.id
    assert body['billing_email'] == 'receipts@example.com'

    verified = client.post(f'/api/v1/payments/verify/{body["paystack_reference"]}', headers=headers)
    assert verified.status_code == 200
    dashboard = client.get('/api/v1/member/dashboard', headers=headers).get_json()
    assert dashboard['profile']['preferred_branch'] == branch.name
    assert dashboard['membership']['plan_name'] == plan.name
    assert dashboard['membership']['home_branch'] == branch.name
    assert dashboard['membership']['end_date'] is not None
    assert dashboard['latest_payment']['status'] == 'paid'


def test_profile_and_branch_restrictions_are_validated(client):
    branch, other, plan = setup_catalog()
    headers = register_and_login(client)
    future = profile_payload(branch.id)
    future['date_of_birth'] = date.today().isoformat()
    assert client.put('/api/v1/member/profile', headers=headers, json=future).status_code == 400

    assert (
        client.put(
            '/api/v1/member/profile', headers=headers, json=profile_payload(branch.id)
        ).status_code
        == 200
    )
    mismatch = client.post(
        '/api/v1/payments/initialize',
        headers=headers,
        json={
            'plan_id': plan.id,
            'branch_id': other.id,
        },
    )
    assert mismatch.status_code == 400
    assert mismatch.get_json()['error'] == 'Selected branch does not match your member profile'


def test_payment_with_selected_branch_requires_member_information(client):
    branch, _, plan = setup_catalog()
    headers = register_and_login(client)
    response = client.post(
        '/api/v1/payments/initialize',
        headers=headers,
        json={
            'plan_id': plan.id,
            'branch_id': branch.id,
        },
    )
    assert response.status_code == 400
    assert response.get_json()['error'] == 'Complete your member information before payment'


def test_pending_paystack_result_does_not_activate_membership(client, app, monkeypatch):
    app.config['PAYSTACK_ALLOW_MOCK'] = True
    branch, _, plan = setup_catalog()
    headers = register_and_login(client)
    client.put('/api/v1/member/profile', headers=headers, json=profile_payload(branch.id))
    initialized = client.post(
        '/api/v1/payments/initialize',
        headers=headers,
        json={
            'plan_id': plan.id,
            'branch_id': branch.id,
        },
    ).get_json()

    monkeypatch.setattr(
        'app.services.paystack_service.PaystackClient.verify_transaction',
        lambda _self, reference: {
            'reference': reference,
            'status': 'pending',
            'amount': initialized['amount_kobo'],
            'currency': 'NGN',
        },
    )
    verified = client.post(
        f'/api/v1/payments/verify/{initialized["paystack_reference"]}', headers=headers
    )
    assert verified.status_code == 200
    assert verified.get_json()['status'] == 'pending'
    dashboard = client.get('/api/v1/member/dashboard', headers=headers).get_json()
    assert dashboard['membership'] is None


def test_member_dashboard_summarizes_activity_bookings_payments_and_notifications(client, app):
    app.config['PAYSTACK_ALLOW_MOCK'] = True
    branch, _, plan = setup_catalog()
    headers = register_and_login(client)
    client.put('/api/v1/member/profile', headers=headers, json=profile_payload(branch.id))
    payment = client.post(
        '/api/v1/payments/initialize',
        headers=headers,
        json={'plan_id': plan.id, 'branch_id': branch.id},
    ).get_json()
    client.post(f'/api/v1/payments/verify/{payment["paystack_reference"]}', headers=headers)

    user = User.query.filter_by(email='newmember@example.com').one()
    gym_class = GymClass(
        title='Saturday Strength',
        trainer_name='Ada Coach',
        branch_id=branch.id,
        start_time=datetime.now(timezone.utc) + timedelta(days=2),
        capacity=20,
    )
    db.session.add(gym_class)
    db.session.flush()
    db.session.add_all(
        [
            Booking(user_id=user.id, class_id=gym_class.id, status='confirmed'),
            Attendance(
                user_id=user.id,
                class_id=gym_class.id,
                validated_by_user_id=user.id,
                checked_in_at=datetime.now(timezone.utc),
            ),
            Notification(
                user_id=user.id,
                channel='in_app',
                title='Class confirmed',
                message='Your Saturday Strength place is reserved.',
                status='sent',
            ),
            Notification(
                user_id=user.id,
                channel='email',
                title='Email delivered',
                message='This delivery record is not an in-app unread item.',
                status='sent',
            ),
        ]
    )
    db.session.commit()

    dashboard = client.get('/api/v1/member/dashboard', headers=headers).get_json()
    assert dashboard['membership']['days_remaining'] >= 0
    assert dashboard['attendance']['total_visits'] == 1
    assert dashboard['attendance']['visits_this_month'] == 1
    assert dashboard['upcoming_classes'][0]['title'] == 'Saturday Strength'
    assert dashboard['upcoming_classes'][0]['booking_status'] == 'confirmed'
    assert dashboard['payments']['total_paid_kobo'] == payment['amount_kobo']
    assert dashboard['payments']['recent'][0]['status'] == 'paid'
    assert dashboard['notifications']['unread_count'] == 2
    assert dashboard['notifications']['items'][0]['title'] == 'Class confirmed'
    assert {item['title'] for item in dashboard['notifications']['items']} == {
        'Class confirmed',
        'Payment successful',
    }
    notification_id = dashboard['notifications']['items'][0]['id']
    marked = client.patch(f'/api/v1/notifications/{notification_id}/read', headers=headers)
    assert marked.status_code == 200
    assert marked.get_json()['status'] == 'read'
    assert marked.get_json()['read_at'] is not None
    refreshed = client.get('/api/v1/member/dashboard', headers=headers).get_json()
    assert refreshed['notifications']['unread_count'] == 1
    assert client.patch('/api/v1/notifications/read-all', headers=headers).get_json() == {
        'status': 'read',
        'updated': 1,
    }
    assert client.delete(
        f'/api/v1/notifications/{notification_id}', headers=headers
    ).get_json() == {'status': 'deleted'}
    db.session.add(
        Notification(
            user_id=user.id,
            channel='in_app',
            title='Another update',
            message='Delete all coverage.',
            status='sent',
        )
    )
    db.session.commit()
    cleared = client.delete('/api/v1/notifications/all', headers=headers).get_json()
    assert cleared == {'status': 'deleted', 'deleted': 2}
    assert Notification.query.filter_by(user_id=user.id, channel='email').count() == 1
