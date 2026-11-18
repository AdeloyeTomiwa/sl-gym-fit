from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import Branch, MembershipPlan, User


def _auth_header(client, email: str, password: str = 'securepass123') -> dict[str, str]:
    response = client.post('/api/v1/auth/login', json={'email': email, 'password': password})
    assert response.status_code == 200
    return {'Authorization': f'Bearer {response.get_json()["access_token"]}'}


def test_core_member_and_admin_journeys_work_together(client, app):
    """Exercise the submission-critical workflows through HTTP and persisted state."""
    app.config['PAYSTACK_ALLOW_MOCK'] = True
    branch = Branch(
        name='Acceptance Central',
        city='Akure',
        state='Ondo',
        address='1 Fitness Avenue',
    )
    plan = MembershipPlan(
        name='Acceptance Monthly',
        price_kobo=1500000,
        joining_fee_kobo=100000,
        duration_days=30,
        booking_limit_per_week=2,
        branch_scope='all',
        class_access=True,
    )
    db.session.add_all([branch, plan])
    db.session.commit()

    registered = client.post(
        '/api/v1/auth/register',
        json={
            'email': 'journey-member@example.com',
            'full_name': 'Journey Member',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    assert registered.status_code == 201
    member_id = registered.get_json()['id']
    member_headers = _auth_header(client, 'journey-member@example.com')

    invalid_profile = client.put(
        '/api/v1/member/profile',
        headers=member_headers,
        json={
            'phone': '08012345678',
            'date_of_birth': '1995-05-10',
            'emergency_contact_name': 'Journey Contact',
            'emergency_contact_phone': '+2348098765432',
            'preferred_branch_id': branch.id,
            'fitness_goals': 'Strength',
        },
    )
    assert invalid_profile.status_code == 400

    profile = client.put(
        '/api/v1/member/profile',
        headers=member_headers,
        json={
            'phone': '+2348012345678',
            'date_of_birth': '1995-05-10',
            'emergency_contact_name': 'Journey Contact',
            'emergency_contact_phone': '+2348098765432',
            'preferred_branch_id': branch.id,
            'fitness_goals': 'Strength',
        },
    )
    assert profile.status_code == 200

    initialized = client.post(
        '/api/v1/payments/initialize',
        headers=member_headers,
        json={'plan_id': plan.id, 'branch_id': branch.id},
    )
    assert initialized.status_code == 201
    payment = initialized.get_json()
    assert payment['amount_kobo'] == plan.price_kobo + plan.joining_fee_kobo

    activated = client.post(
        f'/api/v1/payments/verify/{payment["paystack_reference"]}',
        headers=member_headers,
    )
    assert activated.status_code == 200
    assert activated.get_json()['status'] == 'paid'
    receipt = client.get(
        f'/api/v1/payments/receipt/{payment["paystack_reference"]}',
        headers=member_headers,
    )
    assert receipt.status_code == 200
    assert receipt.get_json()['receipt_number'].startswith('RCPT-')
    dashboard = client.get('/api/v1/member/dashboard', headers=member_headers).get_json()
    assert dashboard['membership']['status'] == 'active'
    assert dashboard['membership']['plan_name'] == plan.name

    client.post(
        '/api/v1/auth/register',
        json={
            'email': 'journey-admin@example.com',
            'full_name': 'Journey Administrator',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    admin = User.query.filter_by(email='journey-admin@example.com').one()
    admin.role = 'super_admin'
    db.session.commit()
    admin_headers = _auth_header(client, admin.email)

    starts = datetime.now(timezone.utc) + timedelta(days=2)
    created_class = client.post(
        '/api/v1/classes',
        headers=admin_headers,
        json={
            'title': 'Acceptance Strength',
            'trainer_name': 'Coach Test',
            'branch_id': branch.id,
            'start_time': starts.isoformat(),
            'end_time': (starts + timedelta(hours=1)).isoformat(),
            'capacity': 1,
        },
    )
    assert created_class.status_code == 201
    class_id = created_class.get_json()['id']

    booked = client.post(
        '/api/v1/classes/book', headers=member_headers, json={'class_id': class_id}
    )
    assert booked.status_code == 201
    assert booked.get_json()['status'] == 'confirmed'
    duplicate = client.post(
        '/api/v1/classes/book', headers=member_headers, json={'class_id': class_id}
    )
    assert duplicate.status_code == 400

    checked_in = client.post(
        '/api/v1/attendance/check-in',
        headers=member_headers,
        json={'branch_id': branch.id},
    )
    assert checked_in.status_code == 201
    assert checked_in.get_json()['status'] == 'checked_in'
    repeated = client.post(
        '/api/v1/attendance/check-in',
        headers=member_headers,
        json={'branch_id': branch.id},
    )
    assert repeated.status_code == 400
    checked_out = client.post(
        f'/api/v1/attendance/{checked_in.get_json()["id"]}/check-out',
        headers=member_headers,
    )
    assert checked_out.status_code == 200
    assert checked_out.get_json()['status'] == 'checked_out'

    renewal = client.post('/api/v1/memberships/renew', headers=member_headers, json={})
    assert renewal.status_code == 201
    renewal_payment = renewal.get_json()
    assert renewal_payment['amount_kobo'] == plan.price_kobo
    assert renewal_payment['membership_action'] == 'renewal'
    assert (
        client.post(
            f'/api/v1/payments/verify/{renewal_payment["paystack_reference"]}',
            headers=member_headers,
        ).status_code
        == 200
    )
    membership = client.get('/api/v1/memberships/me', headers=member_headers).get_json()
    assert len(membership['history']) == 2

    suspended = client.patch(
        f'/api/v1/admin/users/{member_id}',
        headers=admin_headers,
        json={'is_active': False},
    )
    assert suspended.status_code == 200
    assert suspended.get_json()['is_active'] is False
    assert client.get('/api/v1/auth/me', headers=member_headers).status_code == 401
