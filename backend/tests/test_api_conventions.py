from app import extensions


def test_canonical_resource_routes_are_registered(app):
    rules = {(method, str(rule)) for rule in app.url_map.iter_rules() for method in rule.methods}
    expected = {
        ('POST', '/api/v1/auth/login'),
        ('PATCH', '/api/v1/users/<int:user_id>'),
        ('GET', '/api/v1/members/me/dashboard'),
        ('GET', '/api/v1/branches'),
        ('GET', '/api/v1/plans'),
        ('GET', '/api/v1/memberships/me'),
        ('POST', '/api/v1/payments'),
        ('GET', '/api/v1/invoices/<string:reference>'),
        ('GET', '/api/v1/classes'),
        ('GET', '/api/v1/attendance'),
        ('GET', '/api/v1/trainers/me/profile'),
        ('GET', '/api/v1/personal-training/sessions'),
        ('GET', '/api/v1/guest-passes'),
        ('GET', '/api/v1/freezes'),
        ('GET', '/api/v1/notifications'),
        ('GET', '/api/v1/reports/overview'),
    }
    assert expected <= rules


def test_errors_have_message_code_and_validation_details(client):
    validation = client.post('/api/v1/auth/register', json={})
    assert validation.status_code == 400
    assert validation.get_json()['error'] == 'Validation failed'
    assert validation.get_json()['code'] == 'validation_error'
    assert validation.get_json()['details']['email']

    missing = client.get('/api/v1/does-not-exist')
    assert missing.status_code == 404
    assert missing.get_json()['code'] == 'not_found'

    unauthorized = client.get('/api/v1/members/me/dashboard')
    assert unauthorized.status_code == 401
    assert unauthorized.get_json()['error']
    assert unauthorized.get_json()['code'] == 'unauthorized'


def test_readiness_retains_status_details_when_dependency_is_required(client):
    extensions.redis_client = None
    client.application.config['READINESS_REQUIRE_REDIS'] = True
    response = client.get('/api/v1/ready')
    assert response.status_code == 503
    assert response.get_json()['status'] == 'not_ready'
    assert response.get_json()['code'] == 'service_unavailable'
