from app.models import AuditLog


def test_register_and_login(client):
    register_payload = {
        'email': 'member@example.com',
        'full_name': 'Test Member',
        'password': 'securepass123',
        'role': 'member',
        'terms_accepted': True,
    }
    register_res = client.post('/api/v1/auth/register', json=register_payload)
    assert register_res.status_code == 201
    registration_audit = AuditLog.query.filter_by(action='member.created').one()
    assert registration_audit.metadata_json['terms_accepted'] is True
    assert registration_audit.metadata_json['terms_version'] == '2026-10-20'

    login_res = client.post(
        '/api/v1/auth/login',
        json={'email': 'member@example.com', 'password': 'securepass123'},
    )
    assert login_res.status_code == 200
    body = login_res.get_json()
    assert 'access_token' in body


def test_registration_requires_terms_acceptance(client):
    payload = {
        'email': 'member@example.com',
        'full_name': 'Test Member',
        'password': 'securepass123',
    }
    missing = client.post('/api/v1/auth/register', json=payload)
    declined = client.post('/api/v1/auth/register', json={**payload, 'terms_accepted': False})
    assert missing.status_code == 400
    assert declined.status_code == 400
