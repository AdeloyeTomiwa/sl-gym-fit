import json
import logging
import os
import time
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from flask import Flask, abort, g, has_request_context, request, send_from_directory
from sqlalchemy.exc import OperationalError
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.exceptions import HTTPException

from app.api.v1 import api_v1
from app.config import Config, ProductionConfig
from app.extensions import db, init_redis, jwt, migrate


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'level': record.levelname,
            'logger': record.name,
            'message': record.getMessage(),
        }
        request_id = getattr(g, 'request_id', None) if has_request_context() else None
        if request_id:
            payload['request_id'] = request_id
        if record.exc_info:
            payload['exception'] = self.formatException(record.exc_info)
        return json.dumps(payload)


def create_app(config_object: type[Config] | None = None) -> Flask:
    if config_object is None:
        config_object = (
            ProductionConfig if os.getenv('APP_ENV', '').lower() == 'production' else Config
        )
    app = Flask(__name__)
    app.config.from_object(config_object)

    _validate_security_configuration(app)
    _configure_logging(app)
    if app.config.get('TRUST_PROXY_HEADERS'):
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    init_redis(app.config['REDIS_URL'])

    from app.auth_commands import register_auth_commands
    from app.public_commands import register_public_commands
    from app.notification_commands import register_notification_commands

    register_auth_commands(app)
    register_public_commands(app)
    register_notification_commands(app)
    app.register_blueprint(api_v1)

    @app.before_request
    def begin_request():
        g.request_id = request.headers.get('X-Request-ID', '')[:100] or uuid4().hex
        g.request_started_at = time.monotonic()

    @app.errorhandler(OperationalError)
    def database_unavailable(error: OperationalError):
        app.logger.error('Database operation failed', exc_info=True)
        db.session.rollback()
        return {
            'error': 'The database service is temporarily unavailable. Please try again shortly.'
        }, 503

    @app.errorhandler(HTTPException)
    def http_error(error: HTTPException):
        return {'error': error.description or error.name}, error.code

    @app.errorhandler(Exception)
    def unexpected_error(error: Exception):
        if app.testing:
            raise error
        app.logger.error('Unhandled application error', exc_info=True)
        db.session.rollback()
        return {'error': 'An unexpected server error occurred.'}, 500

    @app.after_request
    def apply_security_headers(response):
        if response.status_code >= 400 and response.is_json:
            body = response.get_json(silent=True)
            if isinstance(body, dict):
                if 'msg' in body and 'error' not in body:
                    body['error'] = body.pop('msg')
                if 'errors' in body and 'error' not in body:
                    body['error'] = 'Validation failed'
                    body['details'] = body.pop('errors')
                if 'error' in body:
                    default_codes = {
                        400: 'bad_request',
                        401: 'unauthorized',
                        403: 'forbidden',
                        404: 'not_found',
                        405: 'method_not_allowed',
                        409: 'conflict',
                        413: 'payload_too_large',
                        415: 'unsupported_media_type',
                        429: 'rate_limited',
                        500: 'internal_error',
                        502: 'upstream_error',
                        503: 'service_unavailable',
                    }
                    body.setdefault(
                        'code', default_codes.get(response.status_code, 'request_error')
                    )
                    response.set_data(app.json.dumps(body))
                    response.content_type = 'application/json'
        response.headers['X-Request-ID'] = getattr(g, 'request_id', '')
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
        if request.path.startswith('/api/') or not app.config.get('FRONTEND_DIST_DIR'):
            response.headers['Content-Security-Policy'] = (
                "default-src 'none'; frame-ancestors 'none'"
            )
        else:
            response.headers['Content-Security-Policy'] = (
                "default-src 'self'; base-uri 'self'; object-src 'none'; "
                "frame-ancestors 'none'; form-action 'self'; "
                "script-src 'self' https://www.googletagmanager.com; "
                "style-src 'self'; font-src 'self'; "
                "img-src 'self' data: blob: https://www.google-analytics.com; "
                "connect-src 'self' https://www.google-analytics.com "
                "https://region1.google-analytics.com https://www.googletagmanager.com"
            )
        if request.path.startswith('/api/'):
            response.headers.setdefault('Cache-Control', 'no-store')
        if request.is_secure:
            response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
        if app.config.get('APP_ENV') == 'production':
            elapsed_ms = round((time.monotonic() - g.request_started_at) * 1000, 2)
            app.logger.info(
                '%s %s status=%s duration_ms=%s',
                request.method,
                request.path,
                response.status_code,
                elapsed_ms,
            )
        return response

    @app.get('/')
    def index():
        frontend_dist = _frontend_dist(app)
        if frontend_dist is not None:
            return send_from_directory(frontend_dist, 'index.html')
        return {'service': 'sl-gym-backend', 'version': 'v1'}

    @app.get('/<path:frontend_path>')
    def frontend(frontend_path: str):
        if frontend_path.startswith('api/'):
            abort(404)
        frontend_dist = _frontend_dist(app)
        if frontend_dist is None:
            abort(404)
        requested_file = frontend_dist / frontend_path
        if requested_file.is_file():
            return send_from_directory(frontend_dist, frontend_path)
        if Path(frontend_path).suffix:
            abort(404)
        return send_from_directory(frontend_dist, 'index.html')

    return app


def _frontend_dist(app: Flask) -> Path | None:
    configured = str(app.config.get('FRONTEND_DIST_DIR', '')).strip()
    if not configured:
        return None
    directory = Path(configured).expanduser().resolve()
    if not (directory / 'index.html').is_file():
        return None
    return directory


def _validate_security_configuration(app: Flask) -> None:
    weak_values = {'dev-secret', 'change-me', ''}
    problems = []
    for name in ('SECRET_KEY', 'JWT_SECRET_KEY'):
        value = str(app.config.get(name, ''))
        if value in weak_values or 'change-me' in value.lower() or len(value) < 32:
            problems.append(name)
    missing = app.config.get('MISSING_SECURITY_SECRETS', False)
    if app.config.get('SECURITY_STRICT_MODE') and (problems or missing):
        raise RuntimeError('Strong SECRET_KEY and JWT_SECRET_KEY values are required')
    if app.config.get('APP_ENV') == 'production':
        production_problems = []
        database_uri = str(app.config.get('SQLALCHEMY_DATABASE_URI', ''))
        sqlite_allowed = app.config.get('ALLOW_SQLITE_IN_PRODUCTION') and (
            database_uri.startswith('sqlite:////')
        )
        if not (database_uri.startswith('mysql+') or sqlite_allowed):
            production_problems.append('SQLALCHEMY_DATABASE_URI must use MySQL')
        if app.config.get('PAYSTACK_ALLOW_MOCK'):
            production_problems.append('PAYSTACK_ALLOW_MOCK must be false')
        paystack_mode = app.config.get('PAYSTACK_MODE')
        paystack_key = str(app.config.get('PAYSTACK_SECRET_KEY', ''))
        expected_prefix = 'sk_live_' if paystack_mode == 'live' else 'sk_test_'
        if not paystack_key.startswith(expected_prefix):
            production_problems.append('PAYSTACK_SECRET_KEY does not match PAYSTACK_MODE')
        if not app.config.get('PAYSTACK_WEBHOOK_SECRET'):
            production_problems.append('PAYSTACK_WEBHOOK_SECRET is required')
        if not str(app.config.get('PAYSTACK_CALLBACK_URL', '')).startswith('https://'):
            production_problems.append('PAYSTACK_CALLBACK_URL must use HTTPS')
        if production_problems:
            raise RuntimeError(
                'Invalid production configuration: ' + '; '.join(production_problems)
            )
    if (problems or missing) and not app.testing:
        names = problems or ['ephemeral signing keys']
        app.logger.warning('Development security configuration detected: %s', ', '.join(names))


def _configure_logging(app: Flask) -> None:
    if app.config.get('APP_ENV') != 'production':
        return
    handler = logging.StreamHandler()
    handler.setFormatter(JsonFormatter())
    app.logger.handlers.clear()
    app.logger.addHandler(handler)
    app.logger.setLevel(logging.INFO)
