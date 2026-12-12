import json

import pytest

from app import create_app
from app.config import ProductionConfig, TestingConfig
from app.extensions import db
from app.services.audit_service import log_action


def test_api_security_headers_same_origin_and_request_limit(client):
    response = client.get('/api/v1/health', headers={'Origin': 'https://attacker.example'})
    assert response.status_code == 200
    assert response.headers['X-Content-Type-Options'] == 'nosniff'
    assert response.headers['X-Frame-Options'] == 'DENY'
    assert response.headers['Cache-Control'] == 'no-store'
    assert 'Access-Control-Allow-Origin' not in response.headers

    client.application.config['MAX_CONTENT_LENGTH'] = 32
    oversized = client.post(
        '/api/v1/auth/login',
        data=json.dumps({'email': 'long-address@example.com', 'password': 'x' * 100}),
        content_type='application/json',
    )
    assert oversized.status_code == 413
    assert oversized.json['error']


def test_forwarded_ip_is_ignored_until_proxy_is_trusted(app):
    with app.test_request_context(
        '/api/v1/health',
        headers={'X-Forwarded-For': '203.0.113.9'},
        environ_base={'REMOTE_ADDR': '127.0.0.1'},
    ):
        record = log_action('security.ip_test', 'test', '1')
        db.session.commit()
        assert record.metadata_json['request']['ip'] == '127.0.0.1'


def test_webhook_requires_json_content_type(client):
    response = client.post('/api/v1/webhooks/paystack', data='{}', content_type='text/plain')
    assert response.status_code == 415


def test_strict_mode_rejects_weak_signing_secrets():
    class WeakConfig(TestingConfig):
        TESTING = False
        SECURITY_STRICT_MODE = True
        SECRET_KEY = 'short'
        JWT_SECRET_KEY = 'short'

    with pytest.raises(RuntimeError, match='Strong SECRET_KEY'):
        create_app(WeakConfig)


def test_production_configuration_rejects_unsafe_runtime_values():
    class UnsafeProduction(ProductionConfig):
        MISSING_SECURITY_SECRETS = False
        SECRET_KEY = 'a' * 48
        JWT_SECRET_KEY = 'b' * 48
        SQLALCHEMY_DATABASE_URI = 'sqlite:///production.db'
        PAYSTACK_ALLOW_MOCK = True
        PAYSTACK_SECRET_KEY = 'sk_test_example'
        PAYSTACK_WEBHOOK_SECRET = ''
        PAYSTACK_CALLBACK_URL = 'http://example.test/payment/verify'

    with pytest.raises(RuntimeError, match='Invalid production configuration'):
        create_app(UnsafeProduction)


def test_production_configuration_accepts_external_services():
    class SafeProduction(ProductionConfig):
        TESTING = True
        MISSING_SECURITY_SECRETS = False
        SECRET_KEY = 'a' * 48
        JWT_SECRET_KEY = 'b' * 48
        SQLALCHEMY_DATABASE_URI = 'mysql+pymysql://user:password@mysql/sl_gym'
        PAYSTACK_ALLOW_MOCK = False
        PAYSTACK_MODE = 'test'
        PAYSTACK_SECRET_KEY = 'sk_test_example'
        PAYSTACK_WEBHOOK_SECRET = 'webhook-secret'
        PAYSTACK_CALLBACK_URL = 'https://gym.example/payment/verify'

    app = create_app(SafeProduction)
    assert app.config['JWT_COOKIE_SECURE'] is True
    assert app.config['READINESS_REQUIRE_REDIS'] is True


def _demo_production(database_uri, allow_sqlite):
    class DemoProduction(ProductionConfig):
        TESTING = True
        MISSING_SECURITY_SECRETS = False
        SECRET_KEY = 'a' * 48
        JWT_SECRET_KEY = 'b' * 48
        SQLALCHEMY_DATABASE_URI = database_uri
        ALLOW_SQLITE_IN_PRODUCTION = allow_sqlite
        PAYSTACK_ALLOW_MOCK = False
        PAYSTACK_MODE = 'test'
        PAYSTACK_SECRET_KEY = 'sk_test_example'
        PAYSTACK_WEBHOOK_SECRET = 'webhook-secret'
        PAYSTACK_CALLBACK_URL = 'https://gym.example/payment/verify'

    return DemoProduction


def test_production_accepts_absolute_sqlite_only_when_explicitly_allowed():
    uri = 'sqlite:////srv/sl_gym/demo.db'
    with pytest.raises(RuntimeError, match='must use MySQL'):
        create_app(_demo_production(uri, False))
    with pytest.raises(RuntimeError, match='must use MySQL'):
        create_app(_demo_production('sqlite:///relative.db', True))
    assert create_app(_demo_production(uri, True)).config['APP_ENV'] == 'production'
