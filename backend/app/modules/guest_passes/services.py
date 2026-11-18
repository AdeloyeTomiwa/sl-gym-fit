import hashlib
import secrets
from base64 import urlsafe_b64encode
from datetime import date, datetime, time, timedelta, timezone

from cryptography.fernet import Fernet, InvalidToken
from flask import current_app

from app.extensions import db
from app.models import Membership
from app.modules.guest_passes import repositories
from app.repositories import branch_repository
from app.services.membership_management_service import (
    calculated_status,
    synchronize_user_memberships,
)

LAGOS = timezone(timedelta(hours=1), name='Africa/Lagos')


def _now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _month_bounds(now: datetime):
    local = now.replace(tzinfo=timezone.utc).astimezone(LAGOS)
    start = datetime(local.year, local.month, 1, tzinfo=LAGOS)
    next_month = (start.replace(day=28) + timedelta(days=4)).replace(day=1)
    return (
        start.astimezone(timezone.utc).replace(tzinfo=None),
        next_month.astimezone(timezone.utc).replace(tzinfo=None),
    )


def _refresh_status(item, now=None):
    now = now or _now()
    if item.status == 'issued' and item.expires_at <= now:
        item.status = 'expired'
        repositories.save(item)
    return item


def _cipher():
    key = hashlib.sha256(current_app.config['SECRET_KEY'].encode()).digest()
    return Fernet(urlsafe_b64encode(key))


def _stored_token(item):
    if not item.token_ciphertext:
        return None
    try:
        return _cipher().decrypt(item.token_ciphertext.encode()).decode()
    except InvalidToken:
        return None


def serialize_guest_pass(item, token: str | None = None, include_token: bool = False):
    _refresh_status(item)
    result = {
        'id': item.id,
        'membership_id': item.membership_id,
        'member_id': item.membership.user_id,
        'member_name': item.membership.user.full_name,
        'branch_id': item.branch_id,
        'branch_name': item.branch.name,
        'guest_name': item.guest_name,
        'guest_phone': item.guest_phone,
        'valid_from': item.valid_from.isoformat(),
        'expires_at': item.expires_at.isoformat(),
        'used_at': item.used_at.isoformat() if item.used_at else None,
        'status': item.status,
    }
    if include_token:
        result['token'] = token or _stored_token(item)
    return result


def entitlement(user_id: int):
    memberships = synchronize_user_memberships(user_id)
    membership = next((item for item in memberships if calculated_status(item) == 'active'), None)
    if membership is None:
        return {'allowed': 0, 'used': 0, 'remaining': 0, 'membership_id': None}
    start, end = _month_bounds(_now())
    used = repositories.count_created(membership.id, start, end)
    allowed = membership.plan.guest_passes_per_month
    return {
        'allowed': allowed,
        'used': used,
        'remaining': max(0, allowed - used),
        'membership_id': membership.id,
    }


def create_guest_pass(user_id: int, payload: dict):
    memberships = synchronize_user_memberships(user_id)
    membership = next((item for item in memberships if calculated_status(item) == 'active'), None)
    if membership is None:
        raise ValueError('An active membership is required')
    membership = db.session.get(Membership, membership.id, with_for_update=True)
    limit = membership.plan.guest_passes_per_month
    start, end = _month_bounds(_now())
    if limit <= 0 or repositories.count_created(membership.id, start, end) >= limit:
        raise ValueError('Monthly guest pass entitlement has been used')
    branch = branch_repository.get_branch_by_id(payload['branch_id'])
    if branch is None:
        raise ValueError('Branch not found or inactive')
    if membership.plan.branch_scope != 'all' and branch.id not in {
        item.id for item in membership.plan.branches
    }:
        raise ValueError('Membership does not permit guest access to this branch')
    valid_date: date = payload['valid_date']
    today = datetime.now(LAGOS).date()
    if valid_date < today:
        raise ValueError('Guest pass date cannot be in the past')
    valid_from = datetime.combine(valid_date, time.min, tzinfo=LAGOS).astimezone(timezone.utc)
    expires_at = valid_from + timedelta(days=1)
    valid_from = valid_from.replace(tzinfo=None)
    expires_at = expires_at.replace(tzinfo=None)
    if membership.end_date and expires_at > membership.end_date:
        raise ValueError('Guest pass cannot outlive the membership')
    token = secrets.token_urlsafe(24)
    item = repositories.create(
        membership_id=membership.id,
        branch_id=branch.id,
        guest_name=payload['guest_name'].strip(),
        guest_phone=payload.get('guest_phone') or None,
        token_hash=hashlib.sha256(token.encode()).hexdigest(),
        token_ciphertext=_cipher().encrypt(token.encode()).decode(),
        valid_from=valid_from,
        expires_at=expires_at,
    )
    return serialize_guest_pass(item, token, include_token=True)


def member_guest_passes(user_id: int):
    return {
        'entitlement': entitlement(user_id),
        'items': [
            serialize_guest_pass(item, include_token=True)
            for item in repositories.list_for_member(user_id)
        ],
    }


def admin_guest_passes(branch_id: int | None):
    return [serialize_guest_pass(item) for item in repositories.list_for_branch(branch_id)]


def use_guest_pass(token: str, branch_id: int):
    digest = hashlib.sha256(token.encode()).hexdigest()
    item = repositories.get_by_token_hash(digest)
    if item is None:
        raise LookupError('Guest pass not found')
    _refresh_status(item)
    if item.branch_id != branch_id:
        raise ValueError('Guest pass is restricted to another branch')
    now = _now()
    if item.status != 'issued':
        raise ValueError(f'Guest pass is {item.status}')
    if now < item.valid_from:
        raise ValueError('Guest pass is not valid yet')
    if now >= item.expires_at:
        item.status = 'expired'
        repositories.save(item)
        raise ValueError('Guest pass has expired')
    item.status = 'used'
    item.used_at = now
    return repositories.save(item)
