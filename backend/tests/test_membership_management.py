from datetime import date, timedelta

from app.extensions import db
from app.models import Branch, MembershipPlan, User


def register_login(client, email='member@example.com'):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': 'Member User',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    login = client.post(
        '/api/v1/auth/login', json={'email': email, 'password': 'securepass123'}
    ).get_json()
    return {'Authorization': f'Bearer {login["access_token"]}'}


def setup_member_with_membership(client, app):
    app.config['PAYSTACK_ALLOW_MOCK'] = True
    branch = Branch(name='Abuja Central', city='Abuja', state='FCT', address='1 Central Way')
    current_plan = MembershipPlan(
        name='Core Monthly',
        price_kobo=2000000,
        joining_fee_kobo=100000,
        duration_days=30,
        booking_limit_per_week=3,
        branch_scope='all',
        freeze_enabled=True,
        freeze_min_days=2,
        freeze_max_days=10,
    )
    upgrade_plan = MembershipPlan(
        name='Core Premium',
        price_kobo=3500000,
        joining_fee_kobo=100000,
        duration_days=30,
        booking_limit_per_week=5,
        branch_scope='all',
    )
    db.session.add_all([branch, current_plan, upgrade_plan])
    db.session.commit()
    headers = register_login(client)
    client.put(
        '/api/v1/member/profile',
        headers=headers,
        json={
            'phone': '+2348012345678',
            'date_of_birth': '1995-05-10',
            'emergency_contact_name': 'Ada Contact',
            'emergency_contact_phone': '+2348098765432',
            'preferred_branch_id': branch.id,
            'fitness_goals': 'Strength',
        },
    )
    payment = client.post(
        '/api/v1/payments/initialize',
        headers=headers,
        json={'plan_id': current_plan.id, 'branch_id': branch.id},
    ).get_json()
    client.post(f'/api/v1/payments/verify/{payment["paystack_reference"]}', headers=headers)
    return headers, current_plan, upgrade_plan


def test_renewal_creates_paid_future_membership_without_joining_fee(client, app):
    headers, current_plan, _ = setup_member_with_membership(client, app)
    initialized = client.post('/api/v1/memberships/renew', headers=headers, json={})
    assert initialized.status_code == 201
    payment = initialized.get_json()
    assert payment['membership_action'] == 'renewal'
    assert payment['amount_kobo'] == current_plan.price_kobo

    client.post(f'/api/v1/payments/verify/{payment["paystack_reference"]}', headers=headers)
    account = client.get('/api/v1/memberships/me', headers=headers).get_json()
    assert len(account['history']) == 2
    assert {item['status'] for item in account['history']} == {'active', 'pending'}
    assert account['history'][0]['start_date'] == account['history'][1]['end_date']


def test_verified_plan_change_preserves_history_and_changes_access_plan(client, app):
    headers, current_plan, upgrade_plan = setup_member_with_membership(client, app)
    initialized = client.post(
        '/api/v1/memberships/change-plan',
        headers=headers,
        json={'plan_id': upgrade_plan.id},
    ).get_json()
    client.post(f'/api/v1/payments/verify/{initialized["paystack_reference"]}', headers=headers)

    account = client.get('/api/v1/memberships/me', headers=headers).get_json()
    assert account['current']['plan_id'] == upgrade_plan.id
    assert account['current']['access']['allowed'] is True
    old = next(item for item in account['history'] if item['plan_id'] == current_plan.id)
    assert old['status'] == 'cancelled'


def test_freeze_request_requires_benefit_and_approval_restricts_access(client, app):
    headers, _, _ = setup_member_with_membership(client, app)
    original_end = client.get('/api/v1/memberships/me', headers=headers).get_json()['current'][
        'end_date'
    ]
    start = date.today()
    end = start + timedelta(days=2)
    created = client.post(
        '/api/v1/memberships/freeze-requests',
        headers=headers,
        json={'start_date': start.isoformat(), 'end_date': end.isoformat(), 'reason': 'Travel'},
    )
    assert created.status_code == 201
    request_id = created.get_json()['id']

    admin_headers = register_login(client, 'admin@example.com')
    admin = User.query.filter_by(email='admin@example.com').one()
    admin.role = 'super_admin'
    db.session.commit()
    admin_headers = client.post(
        '/api/v1/auth/login',
        json={'email': 'admin@example.com', 'password': 'securepass123'},
    ).get_json()
    admin_headers = {'Authorization': f'Bearer {admin_headers["access_token"]}'}
    reviewed = client.patch(
        f'/api/v1/admin/freeze-requests/{request_id}',
        headers=admin_headers,
        json={'decision': 'approved', 'notes': 'Approved'},
    )
    assert reviewed.status_code == 200
    reviewed_body = reviewed.get_json()
    assert reviewed_body['reviewed_by'] == 'Member User'
    assert [entry['action'] for entry in reviewed_body['audit_history']] == [
        'membership.freeze_requested',
        'membership.freeze_approved',
    ]

    account = client.get('/api/v1/memberships/me', headers=headers).get_json()
    assert account['current']['status'] == 'frozen'
    assert account['current']['access']['allowed'] is False
    assert account['freeze_requests'][0]['status'] == 'approved'
    assert account['current']['end_date'] > original_end

    history = client.get('/api/v1/admin/freeze-requests', headers=admin_headers).get_json()['items']
    assert history[0]['status'] == 'approved'
