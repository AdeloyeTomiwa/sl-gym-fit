from datetime import timedelta
import hashlib

import pytest
from flask_jwt_extended import create_access_token

from app.extensions import db
from app.models import AuditLog, AuthSession, Branch, Notification, PasswordReset, User
from app.services.session_service import issue_reset, now, start_session


def account(client, email='secure@example.com'):
    result = client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': 'Secure Member',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    assert result.status_code == 201
    return db.session.get(User, result.json['id'])


def login(client, email='secure@example.com', password='securepass123'):
    result = client.post('/api/v1/auth/login', json={'email': email, 'password': password})
    assert result.status_code == 200
    return {'Authorization': 'Bearer ' + result.json['access_token']}


def test_public_registration_cannot_choose_privileged_roles(client):
    for role in (
        'visitor',
        'trainer',
        'branch_manager',
        'finance_admin',
        'super_admin',
        'admin',
        'manager',
    ):
        result = client.post(
            '/api/v1/auth/register',
            json={
                'email': role + '@example.com',
                'full_name': 'Attack',
                'password': 'securepass123',
                'role': role,
                'terms_accepted': True,
            },
        )
        assert result.status_code == 400
    assert User.query.count() == 0


def test_session_logout_revokes_token_and_checks_live_role(client):
    user = account(client)
    assert user.password_hash.startswith('$2b$')
    headers = login(client)
    assert client.get('/api/v1/auth/me', headers=headers).json['user']['role'] == 'member'
    assert client.get('/api/v1/audit-logs', headers=headers).status_code == 403
    user.role = 'super_admin'
    db.session.commit()
    assert client.get('/api/v1/audit-logs', headers=headers).status_code == 200
    user.role = 'member'
    db.session.commit()
    assert client.get('/api/v1/audit-logs', headers=headers).status_code == 403
    assert client.post('/api/v1/auth/logout', headers=headers).status_code == 200
    assert client.get('/api/v1/auth/me', headers=headers).status_code == 401
    assert client.get('/api/v1/auth/me').status_code == 401


def test_staff_login_notifies_super_admin_with_device_and_ip(client):
    client.application.config['TRUST_PROXY_HEADERS'] = True
    admin = account(client, 'owner@example.com')
    admin.role = 'super_admin'
    manager = account(client, 'manager@example.com')
    manager.role = 'branch_manager'
    db.session.commit()

    response = client.post(
        '/api/v1/auth/login',
        json={'email': manager.email, 'password': 'securepass123'},
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0',
            'X-Forwarded-For': '203.0.113.9',
        },
    )

    assert response.status_code == 200
    notice = Notification.query.filter_by(user_id=admin.id).one()
    assert notice.title == 'Administrator login detected'
    assert '203.0.113.9' in notice.message
    audit = AuditLog.query.filter_by(action='auth.staff_login').one()
    assert audit.metadata_json['device'] == 'Windows / Chrome'
    assert 'location' not in audit.metadata_json


def test_cookie_csrf_and_expiry(client):
    account(client)
    login(client)
    assert client.get('/api/v1/auth/me').status_code == 200
    assert client.post('/api/v1/auth/logout').status_code == 401
    csrf = client.get_cookie('csrf_access_token').value
    assert client.post('/api/v1/auth/logout', headers={'X-CSRF-TOKEN': csrf}).status_code == 200
    headers = login(client)
    session = AuthSession.query.filter_by(revoked=False).one()
    session.expires_at = now() - timedelta(seconds=1)
    db.session.commit()
    assert client.get('/api/v1/auth/me', headers=headers).status_code == 401


@pytest.mark.parametrize('change', ['inactive', 'deleted', 'unknown_role'])
def test_unavailable_accounts_lose_access(client, change):
    user = account(client)
    headers = login(client)
    if change == 'inactive':
        user.is_active = False
    elif change == 'deleted':
        user.deleted_at = now()
    else:
        user.role = 'visitor'
    db.session.commit()
    assert client.get('/api/v1/classes', headers=headers).status_code == 401


def test_reset_is_private_single_use_and_revokes_all_sessions(client, app):
    user = account(client)
    first = login(client)
    second = login(client)
    sent = []
    app.config['PASSWORD_RESET_SENDER'] = lambda email, token: sent.append((email, token))
    existing = client.post('/api/v1/auth/forgot-password', json={'email': user.email})
    missing = client.post('/api/v1/auth/forgot-password', json={'email': 'missing@example.com'})
    assert existing.status_code == missing.status_code == 202
    assert existing.json == missing.json
    token = sent[0][1]
    assert token not in str(existing.json)
    assert db.session.get(PasswordReset, hashlib.sha256(token.encode()).hexdigest())
    payload = {'token': token, 'password': 'replacement123'}
    assert client.post('/api/v1/auth/reset-password', json=payload).status_code == 200
    assert client.post('/api/v1/auth/reset-password', json=payload).status_code == 400
    for headers in (first, second):
        assert client.get('/api/v1/auth/me', headers=headers).status_code == 401
    assert (
        client.post(
            '/api/v1/auth/login', json={'email': user.email, 'password': 'securepass123'}
        ).status_code
        == 401
    )
    login(client, password='replacement123')


def test_default_reset_delivery_uses_public_email_link(client, app, monkeypatch):
    user = account(client, 'reset-link@example.com')
    delivered = []
    app.config['PUBLIC_SITE_URL'] = 'https://gym.example'
    app.config.pop('PASSWORD_RESET_SENDER', None)
    monkeypatch.setattr(
        'app.services.session_service.send_security_email',
        lambda recipient, subject, message: delivered.append(
            (recipient, subject, message)
        )
        or True,
    )

    response = client.post('/api/v1/auth/forgot-password', json={'email': user.email})

    assert response.status_code == 202
    assert len(delivered) == 1
    recipient, subject, message = delivered[0]
    assert recipient == user.email
    assert subject == 'Reset your SL Gym/FIT password'
    assert 'https://gym.example/reset-password?token=' in message
    assert 'token=' not in str(response.json)


def test_reset_expiry_reissue_and_password_byte_limit(client):
    user = account(client)
    old = issue_reset(user.email)
    token = issue_reset(user.email)
    assert (
        client.post(
            '/api/v1/auth/reset-password', json={'token': old, 'password': 'replacement123'}
        ).status_code
        == 400
    )
    record = db.session.get(PasswordReset, hashlib.sha256(token.encode()).hexdigest())
    record.expires_at = now() - timedelta(seconds=1)
    db.session.commit()
    assert (
        client.post(
            '/api/v1/auth/reset-password', json={'token': token, 'password': 'replacement123'}
        ).status_code
        == 400
    )
    assert (
        client.post(
            '/api/v1/auth/register',
            json={
                'email': 'long@example.com',
                'full_name': 'Long Name',
                'password': 'a' * 73,
                'terms_accepted': True,
            },
        ).status_code
        == 400
    )


def test_login_throttle_without_redis(client):
    for _ in range(10):
        assert (
            client.post(
                '/api/v1/auth/login', json={'email': 'missing@example.com', 'password': 'wrong'}
            ).status_code
            == 401
        )
    assert (
        client.post(
            '/api/v1/auth/login', json={'email': 'missing@example.com', 'password': 'wrong'}
        ).status_code
        == 429
    )


def test_forged_or_unregistered_tokens_are_rejected(client):
    user = account(client)
    token = create_access_token(identity=str(user.id), additional_claims={'role': 'super_admin'})
    assert (
        client.get('/api/v1/audit-logs', headers={'Authorization': 'Bearer ' + token}).status_code
        == 401
    )
    assert client.get(
        '/api/v1/auth/me', headers={'Authorization': 'Bearer invalid'}
    ).status_code in (401, 422)


@pytest.mark.parametrize(
    'role', ['member', 'trainer', 'branch_manager', 'finance_admin', 'super_admin']
)
def test_backend_role_matrix_and_branch_scope(client, role):
    user = account(client)
    own = Branch(name='Own', city='Lagos')
    other = Branch(name='Other', city='Abuja')
    db.session.add_all([own, other])
    db.session.flush()
    user.role = role
    user.managed_branch_id = own.id if role == 'branch_manager' else None
    db.session.commit()
    headers = {'Authorization': 'Bearer ' + start_session(user)}
    assert client.get('/api/v1/classes', headers=headers).status_code == 200
    assert client.get('/api/v1/audit-logs', headers=headers).status_code == (
        200 if role == 'super_admin' else 403
    )
    for branch in (own, other):
        response = client.post(
            '/api/v1/classes',
            headers=headers,
            json={
                'title': 'Workout',
                'trainer_name': 'Coach',
                'branch_id': branch.id,
                'start_time': '2026-12-01T10:00:00',
                'capacity': 10,
            },
        )
        allowed = role == 'super_admin' or (role == 'branch_manager' and branch == own)
        assert response.status_code == (201 if allowed else 403)


def test_payment_ownership_before_gateway_request(client, monkeypatch):
    from app.models import MembershipPlan, Payment

    user = account(client)
    plan = MembershipPlan(name='Test', price_kobo=100, duration_days=30, booking_limit_per_week=3)
    db.session.add(plan)
    db.session.flush()
    db.session.add(
        Payment(
            user_id=user.id,
            plan_id=plan.id,
            amount_kobo=100,
            currency='NGN',
            status='pending',
            paystack_reference='private-ref',
        )
    )
    db.session.commit()
    other = account(client, 'other@example.com')
    headers = login(client, 'other@example.com')

    def forbidden_call(*args):
        raise AssertionError('Unauthorized request must not reach payment verification')

    monkeypatch.setattr('app.api.v1.verify_payment', forbidden_call)
    assert client.post('/api/v1/payments/verify/private-ref', headers=headers).status_code == 404
    assert client.get('/api/v1/payments/receipt/private-ref', headers=headers).status_code == 404
    assert other.id != user.id


def test_admin_login_only_issues_sessions_to_staff_roles(client):
    member = account(client, 'member.only@example.com')
    credentials = {'email': 'member.only@example.com', 'password': 'securepass123'}

    denied = client.post('/api/v1/auth/admin/login', json=credentials)
    assert denied.status_code == 403
    assert 'access_token' not in (denied.get_json() or {})
    assert 'Set-Cookie' not in denied.headers
    assert AuthSession.query.filter_by(user_id=member.id).count() == 0
    assert AuditLog.query.filter_by(action='auth.admin_login_denied').count() == 1

    wrong = client.post(
        '/api/v1/auth/admin/login',
        json={**credentials, 'password': 'not-the-password'},
    )
    assert wrong.status_code == 401

    member.role = 'super_admin'
    db.session.commit()
    allowed = client.post('/api/v1/auth/admin/login', json=credentials)
    assert allowed.status_code == 200
    assert allowed.get_json()['user']['role'] == 'super_admin'
    assert 'access_token_cookie' in allowed.headers.get('Set-Cookie', '')
