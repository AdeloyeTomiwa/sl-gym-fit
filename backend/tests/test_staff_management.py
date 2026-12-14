from app.extensions import db
from app.models import AuditLog, Branch, Trainer, User


def _register(client, email, password='securepass123'):
    result = client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': 'Staff Test',
            'password': password,
            'terms_accepted': True,
        },
    )
    assert result.status_code == 201
    return db.session.get(User, result.json['id'])


def _headers(client, email, password='securepass123'):
    result = client.post('/api/v1/auth/login', json={'email': email, 'password': password})
    assert result.status_code == 200
    return {'Authorization': 'Bearer ' + result.json['access_token']}


def _super_admin(client):
    owner = _register(client, 'owner@example.com')
    owner.role = 'super_admin'
    db.session.commit()
    return _headers(client, 'owner@example.com')


def test_super_admin_creates_staff_who_can_use_admin_sign_in(client):
    headers = _super_admin(client)
    branch = Branch(name='Lekki', city='Lagos', state='Lagos', address='1 Admiralty Way')
    db.session.add(branch)
    db.session.commit()

    created = client.post(
        '/api/v1/admin/staff',
        headers=headers,
        json={
            'full_name': 'Bola Manager',
            'email': 'Bola@Example.com',
            'password': 'temporary-pass-1',
            'role': 'branch_manager',
            'branch_id': branch.id,
        },
    )
    assert created.status_code == 201
    assert created.json['email'] == 'bola@example.com'
    assert created.json['branch_name'] == 'Lekki'
    assert AuditLog.query.filter_by(action='staff.created').count() == 1

    signed_in = client.post(
        '/api/v1/auth/admin/login',
        json={'email': 'bola@example.com', 'password': 'temporary-pass-1'},
    )
    assert signed_in.status_code == 200
    assert signed_in.json['user']['role'] == 'branch_manager'

    listing = client.get('/api/v1/admin/staff', headers=headers)
    assert listing.status_code == 200
    assert {item['email'] for item in listing.json['items']} == {
        'owner@example.com',
        'bola@example.com',
    }


def test_trainer_accounts_get_a_trainer_profile(client):
    headers = _super_admin(client)
    created = client.post(
        '/api/v1/admin/staff',
        headers=headers,
        json={
            'full_name': 'Tola Coach',
            'email': 'tola@example.com',
            'password': 'temporary-pass-1',
            'role': 'trainer',
        },
    )
    assert created.status_code == 201
    assert Trainer.query.filter_by(user_id=created.json['id']).count() == 1


def test_staff_creation_validates_input(client):
    headers = _super_admin(client)
    base = {
        'full_name': 'New Person',
        'email': 'new@example.com',
        'password': 'temporary-pass-1',
    }
    assert (
        client.post(
            '/api/v1/admin/staff', headers=headers, json={**base, 'role': 'branch_manager'}
        ).status_code
        == 400
    )
    assert (
        client.post(
            '/api/v1/admin/staff', headers=headers, json={**base, 'role': 'member'}
        ).status_code
        == 400
    )
    assert (
        client.post(
            '/api/v1/admin/staff',
            headers=headers,
            json={**base, 'email': 'owner@example.com', 'role': 'finance_admin'},
        ).status_code
        == 400
    )


def test_only_super_admins_manage_staff(client):
    _register(client, 'member@example.com')
    member = _headers(client, 'member@example.com')
    assert client.get('/api/v1/admin/staff', headers=member).status_code == 403
    assert (
        client.post(
            '/api/v1/admin/staff',
            headers=member,
            json={
                'full_name': 'Sneaky',
                'email': 'sneaky@example.com',
                'password': 'temporary-pass-1',
                'role': 'super_admin',
            },
        ).status_code
        == 403
    )
    anonymous = client.application.test_client()
    assert anonymous.get('/api/v1/admin/staff').status_code == 401
