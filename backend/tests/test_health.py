from sqlalchemy.exc import OperationalError

from app import extensions


def test_health(client):
    response = client.get('/api/v1/health')
    assert response.status_code == 200
    body = response.get_json()
    assert body['status'] == 'ok'
    assert body['version'] == 'v1'


def test_readiness_reports_database_and_optional_redis(client):
    extensions.redis_client = None
    response = client.get('/api/v1/ready')
    assert response.status_code == 200
    assert response.get_json() == {
        'status': 'ready',
        'checks': {'database': 'ok', 'redis': 'unavailable'},
    }

    client.application.config['READINESS_REQUIRE_REDIS'] = True
    required = client.get('/api/v1/ready')
    assert required.status_code == 503
    assert required.get_json()['status'] == 'not_ready'


def test_database_outage_returns_service_unavailable(client, monkeypatch):
    def unavailable(*_args, **_kwargs):
        raise OperationalError('SELECT 1', {}, ConnectionError('database unavailable'))

    monkeypatch.setattr('app.modules.auth.routes.allow_attempt', unavailable)
    response = client.post(
        '/api/v1/auth/login',
        json={'email': 'member@example.com', 'password': 'password123'},
    )

    assert response.status_code == 503
    assert response.get_json() == {
        'error': 'The database service is temporarily unavailable. Please try again shortly.',
        'code': 'service_unavailable',
    }
