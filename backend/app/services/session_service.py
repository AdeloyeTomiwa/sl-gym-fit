from datetime import datetime, timedelta, timezone
import hashlib
import secrets
from urllib.parse import urlencode

from flask import current_app
from flask_jwt_extended import create_access_token, decode_token
from sqlalchemy import update

from app.extensions import db, jwt
from app.models import AuditLog, AuthSession, Notification, PasswordReset, User
from app.services.auth_service import _hash_password
from app.services.authorization import ROLES
from app.services.email_service import send_security_email


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def public_user(user):
    from app.modules.members.profile_photos import profile_photo_url

    return {
        'id': user.id,
        'email': user.email,
        'full_name': user.full_name,
        'role': user.role,
        'managed_branch_id': user.managed_branch_id,
        'photo_url': profile_photo_url(user.member_profile),
    }


def start_session(user, login_details: dict | None = None):
    token = create_access_token(identity=str(user.id))
    claims = decode_token(token)
    session = AuthSession(
        id=claims['jti'],
        user_id=user.id,
        expires_at=datetime.fromtimestamp(claims['exp'], timezone.utc).replace(tzinfo=None),
    )
    db.session.add(session)
    staff_roles = {'branch_manager', 'finance_admin', 'super_admin'}
    if user.role in staff_roles and login_details:
        db.session.add(
            AuditLog(
                actor_user_id=user.id,
                action='auth.staff_login',
                entity_type='auth_session',
                entity_id=claims['jti'],
                metadata_json=login_details,
            )
        )
        message = (
            f'{user.full_name} ({user.email}) logged in at {login_details["time"]} '
            f'using {login_details["device"]}. IP: {login_details["ip"]}.'
        )
        super_admins = User.query.filter_by(
            role='super_admin', is_active=True, deleted_at=None
        ).all()
        db.session.add_all(
            [
                Notification(
                    user_id=admin.id,
                    channel='in_app',
                    title='Administrator login detected',
                    message=message,
                    status='queued',
                )
                for admin in super_admins
            ]
        )
    db.session.commit()
    if user.role in staff_roles and login_details:
        recipient = current_app.config.get('SECURITY_ALERT_EMAIL', '')
        if recipient:
            sent = send_security_email(
                recipient, 'SL Gym/FIT administrator login detected', message
            )
            db.session.add(
                Notification(
                    user_id=super_admins[0].id if super_admins else user.id,
                    channel='email',
                    title='Administrator login detected',
                    message=message,
                    status='sent' if sent else 'failed',
                    sent_at=now() if sent else None,
                )
            )
            db.session.commit()
    return token


@jwt.token_in_blocklist_loader
def revoked(header, claims):
    session = db.session.get(AuthSession, claims['jti'])
    return (
        session is None
        or session.revoked
        or session.expires_at <= now()
        or str(session.user_id) != claims['sub']
    )


@jwt.user_lookup_loader
def load_user(header, claims):
    try:
        user = db.session.get(User, int(claims['sub']))
    except (ValueError, TypeError):
        return None
    if user and user.is_active and not user.deleted_at and user.role in ROLES[1:]:
        return user
    return None


@jwt.user_lookup_error_loader
def missing_user(header, claims):
    return {'error': 'Account unavailable'}, 401


def revoke_session(jti):
    db.session.execute(update(AuthSession).where(AuthSession.id == jti).values(revoked=True))
    db.session.commit()


def issue_reset(email):
    user = User.query.filter_by(
        email=email.strip().lower(), is_active=True, deleted_at=None
    ).first()
    if not user:
        return None
    raw = secrets.token_urlsafe(32)
    db.session.execute(
        update(PasswordReset).where(PasswordReset.user_id == user.id).values(used=True)
    )
    db.session.add(
        PasswordReset(
            token_hash=hashlib.sha256(raw.encode()).hexdigest(),
            user_id=user.id,
            expires_at=now() + timedelta(minutes=20),
        )
    )
    db.session.commit()
    return raw


def request_reset(email):
    # Tests and alternative providers may inject a trusted adapter. Production
    # falls back to the configured SMTP provider without exposing the token.
    sender = current_app.config.get('PASSWORD_RESET_SENDER')
    token = issue_reset(email)
    if not token:
        return
    if sender:
        try:
            sender(email, token)
        except Exception:
            current_app.logger.error(
                'Password reset delivery failed; check the configured adapter'
            )
        return
    reset_url = (
        f"{current_app.config['PUBLIC_SITE_URL']}/reset-password?"
        + urlencode({'token': token})
    )
    try:
        delivered = send_security_email(
            email,
            'Reset your SL Gym/FIT password',
            'A password reset was requested for your SL Gym/FIT account. '
            'Use this secure link within 20 minutes:\n\n'
            f'{reset_url}\n\n'
            'If you did not request this change, you can ignore this email.',
        )
        if not delivered:
            current_app.logger.error('Password reset email delivery failed')
    except Exception:
        current_app.logger.error('Password reset email delivery failed', exc_info=True)


def reset_password(token, password):
    if not 8 <= len(password) <= 128 or len(password.encode('utf-8')) > 72:
        raise ValueError('Password must be 8-128 characters and at most 72 UTF-8 bytes')
    digest = hashlib.sha256(token.encode()).hexdigest()
    record = db.session.get(PasswordReset, digest)
    if record is None:
        raise ValueError('Invalid or expired reset token')
    user = db.session.get(User, record.user_id)
    if not user or not user.is_active or user.deleted_at:
        raise ValueError('Invalid or expired reset token')
    hashed = _hash_password(password)
    result = db.session.execute(
        update(PasswordReset)
        .where(
            PasswordReset.token_hash == digest,
            PasswordReset.used.is_(False),
            PasswordReset.expires_at > now(),
        )
        .values(used=True)
    )
    if result.rowcount != 1:
        db.session.rollback()
        raise ValueError('Invalid or expired reset token')
    user.password_hash = hashed
    db.session.execute(
        update(PasswordReset).where(PasswordReset.user_id == user.id).values(used=True)
    )
    db.session.execute(
        update(AuthSession).where(AuthSession.user_id == user.id).values(revoked=True)
    )
    db.session.commit()
