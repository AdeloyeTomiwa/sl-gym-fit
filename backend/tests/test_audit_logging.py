from app.extensions import db
from app.models import AuditLog, User


def _register_login(client, email, role='member'):
    payload = {
        'email': email,
        'full_name': email.split('@')[0].title(),
        'password': 'securepass123',
        'role': 'member',
        'terms_accepted': True,
    }
    client.post('/api/v1/auth/register', json=payload)
    user = User.query.filter_by(email=email).one()
    if role != 'member':
        user.role = role
        db.session.commit()
    login = client.post(
        '/api/v1/auth/login', json={'email': email, 'password': payload['password']}
    )
    return user, {'Authorization': f'Bearer {login.get_json()["access_token"]}'}


def test_sensitive_user_changes_capture_actor_request_and_metadata(client, app):
    app.config['TRUST_PROXY_HEADERS'] = True
    admin, headers = _register_login(client, 'audit-admin@example.com', 'super_admin')
    target, _ = _register_login(client, 'audit-target@example.com')
    response = client.patch(
        f'/api/v1/admin/users/{target.id}',
        headers={**headers, 'User-Agent': 'Audit Browser/1.0', 'X-Forwarded-For': '203.0.113.9'},
        json={'role': 'trainer', 'is_active': False},
    )
    assert response.status_code == 200
    assert response.get_json()['role'] == 'trainer'
    assert response.get_json()['is_active'] is False
    role_log = AuditLog.query.filter_by(action='user.role_changed', entity_id=str(target.id)).one()
    suspended = AuditLog.query.filter_by(action='user.suspended', entity_id=str(target.id)).one()
    assert role_log.actor_user_id == admin.id
    assert role_log.metadata_json['before'] == 'member'
    assert role_log.metadata_json['after'] == 'trainer'
    assert role_log.metadata_json['request']['ip'] == '203.0.113.9'
    assert role_log.metadata_json['request']['user_agent'] == 'Audit Browser/1.0'
    assert role_log.metadata_json['request']['method'] == 'PATCH'
    assert suspended.created_at is not None


def test_audit_view_is_super_admin_only_filtered_and_paginated(client, app):
    _, admin_headers = _register_login(client, 'audit-viewer@example.com', 'super_admin')
    _, member_headers = _register_login(client, 'audit-member@example.com')
    assert client.get('/api/v1/admin/audit-logs', headers=member_headers).status_code == 403
    response = client.get(
        '/api/v1/admin/audit-logs?action=member.created&entity_type=user&per_page=1',
        headers=admin_headers,
    )
    assert response.status_code == 200
    body = response.get_json()
    assert len(body['items']) == 1
    assert body['items'][0]['action'] == 'member.created'
    assert body['items'][0]['actor_name']
    assert body['items'][0]['created_at']
    assert body['pagination']['total'] == 2
    assert (
        client.get(
            '/api/v1/admin/audit-logs?date_from=2026-10-02&date_to=2026-10-01',
            headers=admin_headers,
        ).status_code
        == 400
    )


def test_super_admin_cannot_change_own_role_or_suspend_self(client, app):
    admin, headers = _register_login(client, 'audit-self@example.com', 'super_admin')
    response = client.patch(
        f'/api/v1/admin/users/{admin.id}', headers=headers, json={'is_active': False}
    )
    assert response.status_code == 400
    assert db.session.get(User, admin.id).is_active is True
