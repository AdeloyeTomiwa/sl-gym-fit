from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import Branch, MemberProfile, Membership, MembershipPlan, User


def _login(client, email):
    response = client.post('/api/v1/auth/login', json={'email': email, 'password': 'securepass123'})
    assert response.status_code == 200
    return {'Authorization': f'Bearer {response.get_json()["access_token"]}'}


def _user(client, email, name, role='member', branch_id=None, active=True):
    response = client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': name,
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    assert response.status_code == 201
    user = db.session.get(User, response.get_json()['id'])
    user.role = role
    user.managed_branch_id = branch_id
    user.is_active = active
    db.session.commit()
    return user


def _setup(client):
    lagos = Branch(name='Lagos Central', city='Lagos', state='Lagos')
    abuja = Branch(name='Abuja Central', city='Abuja', state='FCT')
    plan = MembershipPlan(
        name='Directory Plan',
        price_kobo=100000,
        duration_days=30,
        booking_limit_per_week=3,
    )
    db.session.add_all([lagos, abuja, plan])
    db.session.commit()
    ada = _user(client, 'ada@example.com', 'Ada Member')
    bola = _user(client, 'bola@example.com', 'Bola Member', active=False)
    db.session.add_all(
        [
            MemberProfile(
                user_id=ada.id,
                membership_number='SLG-ADA',
                phone='+2348011111111',
                preferred_branch_id=lagos.id,
            ),
            MemberProfile(
                user_id=bola.id,
                membership_number='SLG-BOLA',
                phone='+2348022222222',
                preferred_branch_id=abuja.id,
            ),
            Membership(
                user_id=ada.id,
                plan_id=plan.id,
                status='active',
                home_branch_id=lagos.id,
                start_date=datetime.now(timezone.utc) - timedelta(days=1),
                end_date=datetime.now(timezone.utc) + timedelta(days=29),
            ),
        ]
    )
    db.session.commit()
    return lagos, abuja, ada, bola


def test_super_admin_member_directory_filters_and_details(client, app):
    lagos, _, ada, _ = _setup(client)
    admin = _user(client, 'admin@example.com', 'Directory Admin', 'super_admin')
    headers = _login(client, admin.email)

    response = client.get('/api/v1/members?search=SLG-ADA&per_page=1', headers=headers)
    assert response.status_code == 200
    body = response.get_json()
    assert body['total'] == 1
    assert body['items'][0]['email'] == ada.email
    assert body['items'][0]['profile']['preferred_branch'] == lagos.name
    assert body['items'][0]['membership']['status'] == 'active'

    suspended = client.get('/api/v1/members?account_status=suspended', headers=headers)
    assert suspended.status_code == 200
    assert [item['email'] for item in suspended.get_json()['items']] == ['bola@example.com']

    detail = client.get(f'/api/v1/members/{ada.id}', headers=headers)
    assert detail.status_code == 200
    assert detail.get_json()['membership']['plan_name'] == 'Directory Plan'
    assert client.get('/api/v1/members?per_page=101', headers=headers).status_code == 400


def test_member_directory_enforces_role_and_manager_branch_scope(client, app):
    lagos, _, ada, bola = _setup(client)
    manager = _user(client, 'manager@example.com', 'Lagos Manager', 'branch_manager', lagos.id)
    manager_headers = _login(client, manager.email)
    member_headers = _login(client, ada.email)

    assert client.get('/api/v1/members', headers=member_headers).status_code == 403
    scoped = client.get('/api/v1/members', headers=manager_headers)
    assert scoped.status_code == 200
    assert [item['id'] for item in scoped.get_json()['items']] == [ada.id]
    assert client.get(f'/api/v1/members/{bola.id}', headers=manager_headers).status_code == 404
