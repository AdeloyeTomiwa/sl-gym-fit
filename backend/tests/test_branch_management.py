from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import Branch, GymClass, Membership, MembershipPlan, User
from app.services.booking_service import create_booking


def login_as(client, email, role, managed_branch_id=None):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': 'Test Operator',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    user = User.query.filter_by(email=email).one()
    user.role = role
    user.managed_branch_id = managed_branch_id
    db.session.commit()
    response = client.post('/api/v1/auth/login', json={'email': email, 'password': 'securepass123'})
    return user, {'Authorization': f'Bearer {response.get_json()["access_token"]}'}


def make_plan(name='Nationwide', scope='all'):
    plan = MembershipPlan(
        name=name,
        price_kobo=100000,
        duration_days=30,
        booking_limit_per_week=3,
        branch_scope=scope,
    )
    db.session.add(plan)
    db.session.commit()
    return plan


def branch_payload(plan_id):
    return {
        'name': 'Garden City Fitness',
        'city': 'Port Harcourt',
        'state': 'Rivers',
        'address': '12 Aba Road, Port Harcourt',
        'phone': '+234 800 000 0000',
        'opening_hours': {'weekdays': '05:30-22:00'},
        'facilities': ['Pool', 'Strength floor'],
        'status': 'active',
        'available_plan_ids': [plan_id],
    }


def test_super_admin_creates_and_updates_branch_outside_lagos(client):
    plan = make_plan()
    _, headers = login_as(client, 'admin@example.com', 'super_admin')

    created = client.post('/api/v1/admin/branches', headers=headers, json=branch_payload(plan.id))
    assert created.status_code == 201
    branch_id = created.get_json()['id']
    assert created.get_json()['state'] == 'Rivers'
    assert created.get_json()['country_code'] == 'NG'
    assert created.get_json()['available_plan_ids'] == [plan.id]

    updated = client.patch(
        f'/api/v1/admin/branches/{branch_id}',
        headers=headers,
        json={'city': 'Port Harcourt', 'status': 'inactive', 'available_plan_ids': []},
    )
    assert updated.status_code == 200
    assert updated.get_json()['status'] == 'inactive'
    assert client.get(f'/api/v1/public/branches/{branch_id}').status_code == 404


def test_branch_manager_scope_and_permissions_are_enforced(client):
    assigned = Branch(name='Abuja Central', city='Abuja', state='FCT', address='1 Aminu Kano')
    other = Branch(name='Kano Central', city='Kano', state='Kano', address='2 Murtala Way')
    db.session.add_all([assigned, other])
    db.session.commit()
    _, headers = login_as(client, 'manager@example.com', 'branch_manager', assigned.id)

    listed = client.get('/api/v1/admin/branches', headers=headers)
    assert [item['id'] for item in listed.get_json()['items']] == [assigned.id]
    changed = client.patch(
        f'/api/v1/admin/branches/{assigned.id}',
        headers=headers,
        json={'phone': '+234 801 234 5678', 'facilities': ['Studio']},
    )
    assert changed.status_code == 200
    assert changed.get_json()['status'] == 'active'
    assert (
        client.patch(
            f'/api/v1/admin/branches/{assigned.id}', headers=headers, json={'status': 'inactive'}
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f'/api/v1/admin/branches/{other.id}', headers=headers, json={'phone': '123'}
        ).status_code
        == 403
    )
    assert client.post('/api/v1/admin/branches', headers=headers, json={}).status_code == 403


def test_selected_branch_plan_rejects_booking_at_another_branch(app):
    allowed = Branch(name='Allowed', city='Enugu', state='Enugu', address='1 Okpara Avenue')
    excluded = Branch(name='Excluded', city='Ibadan', state='Oyo', address='2 Ring Road')
    plan = make_plan('Selected Access', 'selected')
    plan.branches.append(allowed)
    member = User(
        email='member@example.com', full_name='Member User', password_hash='unused', role='member'
    )
    gym_class = GymClass(
        title='Yoga',
        trainer_name='Coach',
        branch=excluded,
        start_time=datetime.now(timezone.utc) + timedelta(days=1),
        capacity=10,
    )
    db.session.add_all([allowed, excluded, member, gym_class])
    db.session.flush()
    db.session.add(Membership(user_id=member.id, plan_id=plan.id, status='active'))
    db.session.commit()

    try:
        create_booking(member.id, gym_class.id)
    except ValueError as exc:
        assert str(exc) == 'Membership plan does not include this branch'
    else:
        raise AssertionError('Expected branch access validation to reject the booking')


def test_public_branch_includes_nationwide_plan_without_explicit_link(client):
    branch = Branch(name='Calabar Central', city='Calabar', state='Cross River', address='1 Marian')
    plan = make_plan()
    db.session.add(branch)
    db.session.commit()
    response = client.get(f'/api/v1/public/branches/{branch.id}')
    assert [item['id'] for item in response.get_json()['plans']] == [plan.id]
