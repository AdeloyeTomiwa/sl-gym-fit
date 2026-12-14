from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import (
    current_user,
    get_jwt,
    jwt_required,
    set_access_cookies,
    unset_jwt_cookies,
)
from marshmallow import Schema, fields, validate

from app.services.auth_throttle import allow_attempt
from app.schemas import RegisterSchema, LoginSchema, load_or_400
from app.services.auth_service import authenticate_user, register_user
from app.services.audit_service import log_action
from app.services.request_security import client_ip
from app.services.session_service import (
    public_user,
    start_session,
    revoke_session,
    request_reset,
    reset_password,
)

bp = Blueprint('auth', __name__)


@bp.before_request
def throttle_auth():
    if request.method == 'POST' and request.endpoint != 'api_v1.auth.logout':
        if not allow_attempt(request.path, request.remote_addr or 'unknown'):
            return {'error': 'Too many attempts. Try again in five minutes.'}, 429


class ForgotSchema(Schema):
    email = fields.Email(required=True)


class ResetSchema(Schema):
    token = fields.String(required=True, validate=validate.Length(min=20, max=200))
    password = fields.String(required=True, validate=validate.Length(min=8, max=128))


def register_routes(api_v1):
    api_v1.register_blueprint(bp)


@bp.post('/auth/register')
def register():
    payload, error = load_or_400(RegisterSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    payload.pop('terms_accepted')
    try:
        user = register_user(**payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action(
        'member.created',
        'user',
        str(user.id),
        actor_user_id=user.id,
        metadata_json={
            'terms_accepted': True,
            'terms_version': '2026-10-20',
            'privacy_version': '2026-10-20',
        },
    )
    return public_user(user), 201


ADMIN_PORTAL_ROLES = frozenset({'super_admin', 'branch_manager', 'finance_admin', 'trainer'})


@bp.post('/auth/login')
def login():
    payload, error = load_or_400(LoginSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    user = authenticate_user(**payload)
    if user is None:
        return {'error': 'Invalid credentials'}, 401
    return _issue_session(user)


@bp.post('/auth/admin/login')
def admin_login():
    """Separate administrator sign-in: only staff roles ever receive a session here."""
    payload, error = load_or_400(LoginSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    user = authenticate_user(**payload)
    if user is None:
        return {'error': 'Invalid credentials'}, 401
    if user.role not in ADMIN_PORTAL_ROLES:
        log_action(
            'auth.admin_login_denied',
            'user',
            str(user.id),
            actor_user_id=user.id,
            metadata_json={'role': user.role},
        )
        return {'error': 'This account does not have administrator access.'}, 403
    return _issue_session(user)


def _issue_session(user):
    ip = client_ip()
    raw_agent = request.headers.get('User-Agent', '')
    agent = raw_agent.lower()
    platform = next(
        (
            name
            for marker, name in (
                ('windows', 'Windows'),
                ('iphone', 'iPhone'),
                ('android', 'Android'),
                ('macintosh', 'macOS'),
                ('linux', 'Linux'),
            )
            if marker in agent
        ),
        'Unknown device',
    )
    browser = next(
        (
            name
            for marker, name in (
                ('edg/', 'Edge'),
                ('chrome/', 'Chrome'),
                ('firefox/', 'Firefox'),
                ('safari/', 'Safari'),
            )
            if marker in agent
        ),
        'Unknown browser',
    )
    token = start_session(
        user,
        {
            'time': datetime.now(timezone.utc).isoformat(),
            'ip': ip,
            'device': f'{platform} / {browser}',
            'user_agent': raw_agent[:500],
        },
    )
    response = jsonify(access_token=token, user=public_user(user))
    set_access_cookies(response, token)
    response.headers['Cache-Control'] = 'no-store'
    return response


@bp.get('/auth/me')
@jwt_required()
def me():
    response = jsonify(user=public_user(current_user), expires_at=get_jwt()['exp'])
    response.headers['Cache-Control'] = 'no-store'
    return response


@bp.post('/auth/logout')
@jwt_required()
def logout():
    revoke_session(get_jwt()['jti'])
    response = jsonify(message='Logged out')
    unset_jwt_cookies(response)
    return response


@bp.post('/auth/forgot-password')
def forgot():
    payload, error = load_or_400(ForgotSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    request_reset(payload['email'])
    return {'message': 'If the account exists, reset instructions will be sent.'}, 202


@bp.post('/auth/reset-password')
def reset():
    payload, error = load_or_400(ResetSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    try:
        reset_password(**payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    response = jsonify(message='Password updated. Please log in.')
    unset_jwt_cookies(response)
    return response
