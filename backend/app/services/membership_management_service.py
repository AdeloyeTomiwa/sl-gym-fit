from datetime import date, datetime, timedelta, timezone

from app.models import AuditLog, FreezeRequest, Membership
from app.repositories import freeze_repository, membership_repository
from app.services.payment_service import initialize_payment
from app.services.notification_service import notify_event


def _now() -> datetime:
    # MySQL DATETIME and SQLite both return persisted UTC values without tzinfo.
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _approved_freeze(membership: Membership, today: date) -> FreezeRequest | None:
    return next(
        (
            item
            for item in membership_freezes(membership.id)
            if item.status == 'approved' and item.start_date <= today <= item.end_date
        ),
        None,
    )


def membership_freezes(membership_id: int) -> list[FreezeRequest]:
    return [
        item
        for item in FreezeRequest.query.filter_by(membership_id=membership_id)
        .order_by(FreezeRequest.id.desc())
        .all()
    ]


def calculated_status(membership: Membership, now: datetime | None = None) -> str:
    now = now or _now()
    if membership.status in ('cancelled', 'suspended'):
        return membership.status
    if membership.end_date and membership.end_date <= now:
        return 'expired'
    if membership.start_date > now:
        return 'pending'
    if _approved_freeze(membership, now.date()):
        return 'frozen'
    return 'active'


def synchronize_user_memberships(user_id: int) -> list[Membership]:
    now = _now()
    records = membership_repository.list_memberships_for_user(user_id)
    changed = False
    for membership in records:
        status = calculated_status(membership, now)
        if membership.status != status:
            membership.status = status
            changed = True
    if changed:
        from app.extensions import db

        db.session.commit()
    return records


def _serialize_freeze(record: FreezeRequest) -> dict:
    return {
        'id': record.id,
        'membership_id': record.membership_id,
        'start_date': record.start_date.isoformat(),
        'end_date': record.end_date.isoformat(),
        'days': (record.end_date - record.start_date).days + 1,
        'reason': record.reason,
        'status': record.status,
        'review_notes': record.review_notes,
        'created_at': record.created_at.isoformat(),
        'reviewed_at': record.reviewed_at.isoformat() if record.reviewed_at else None,
        'reviewed_by': record.reviewer.full_name if record.reviewer else None,
    }


def _serialize_membership(membership: Membership) -> dict:
    plan = membership.plan
    return {
        'id': membership.id,
        'status': calculated_status(membership),
        'plan_id': plan.id,
        'plan_name': plan.name,
        'start_date': membership.start_date.isoformat(),
        'end_date': membership.end_date.isoformat() if membership.end_date else None,
        'home_branch_id': membership.home_branch_id,
        'home_branch': membership.home_branch.name if membership.home_branch else None,
        'access': {
            'allowed': calculated_status(membership) == 'active',
            'branch_scope': plan.branch_scope,
            'branch_ids': [branch.id for branch in plan.branches],
            'class_access': plan.class_access,
            'all_day_access': plan.all_day_access,
        },
        'freeze_benefit': {
            'enabled': plan.freeze_enabled,
            'minimum_days': plan.freeze_min_days,
            'maximum_days': plan.freeze_max_days,
        },
    }


def membership_account(user_id: int) -> dict:
    records = synchronize_user_memberships(user_id)
    current = next(
        (item for item in records if calculated_status(item) in ('active', 'frozen')), None
    )
    return {
        'current': _serialize_membership(current) if current else None,
        'history': [_serialize_membership(item) for item in records],
        'freeze_requests': [
            _serialize_freeze(item) for item in freeze_repository.list_for_user(user_id)
        ],
        'available_plans': [
            {
                'id': plan.id,
                'name': plan.name,
                'price_kobo': plan.price_kobo,
                'duration_days': plan.duration_days,
            }
            for plan in membership_repository.list_active_membership_plans()
        ],
    }


def initialize_membership_action(
    user_id: int, action: str, plan_id: int | None, billing_email: str | None
):
    records = synchronize_user_memberships(user_id)
    current = next(
        (item for item in records if calculated_status(item) in ('active', 'frozen')), None
    )
    if current is None:
        raise ValueError('No current membership to renew or change')
    target_plan_id = plan_id or current.plan_id
    if action == 'plan_change' and target_plan_id == current.plan_id:
        raise ValueError('Choose a different membership plan')
    target = membership_repository.get_membership_plan(target_plan_id)
    if target is None:
        raise ValueError('Membership plan not found')
    if (
        current.home_branch_id
        and target.branch_scope != 'all'
        and current.home_branch_id not in {branch.id for branch in target.branches}
    ):
        raise ValueError('Selected plan does not include your home branch')
    return initialize_payment(
        user_id=user_id,
        plan_id=target_plan_id,
        branch_id=current.home_branch_id,
        billing_email=billing_email,
        membership_action=action,
        source_membership_id=current.id,
    )


def request_freeze(
    user_id: int, start_date: date, end_date: date, reason: str | None
) -> FreezeRequest:
    records = synchronize_user_memberships(user_id)
    membership = next((item for item in records if calculated_status(item) == 'active'), None)
    if membership is None:
        raise ValueError('An active membership is required')
    plan = membership.plan
    if not plan.freeze_enabled:
        raise ValueError('Your membership plan does not include freezes')
    if start_date < date.today():
        raise ValueError('Freeze start date cannot be in the past')
    if membership.end_date and end_date > membership.end_date.date():
        raise ValueError('Freeze cannot end after membership expiry')
    days = (end_date - start_date).days + 1
    if days < plan.freeze_min_days or days > plan.freeze_max_days:
        raise ValueError(
            f'Freeze must be between {plan.freeze_min_days} and {plan.freeze_max_days} days'
        )
    if freeze_repository.pending_for_membership(membership.id):
        raise ValueError('A freeze request is already pending')
    return freeze_repository.create(membership.id, start_date, end_date, reason)


def review_freeze(
    request_id: int,
    reviewer_user_id: int,
    reviewer_branch_id: int | None,
    decision: str,
    notes: str | None,
) -> FreezeRequest:
    record = freeze_repository.get_by_id(request_id)
    if record is None:
        raise ValueError('Freeze request not found')
    if record.status != 'pending':
        raise ValueError('Freeze request has already been reviewed')
    if reviewer_branch_id is not None and record.membership.home_branch_id != reviewer_branch_id:
        raise PermissionError('Freeze request is outside your branch')
    record.status = decision
    record.review_notes = notes
    record.reviewed_by_user_id = reviewer_user_id
    record.reviewed_at = _now()
    if decision == 'approved' and record.membership.end_date:
        days = (record.end_date - record.start_date).days + 1
        record.membership.end_date += timedelta(days=days)
    saved = freeze_repository.save(record)
    notify_event(
        record.membership.user_id,
        f'Freeze request {decision}',
        f'Your membership freeze from {record.start_date.isoformat()} to '
        f'{record.end_date.isoformat()} was {decision}.' + (f' Note: {notes}' if notes else ''),
    )
    return saved


def serialize_freeze(record: FreezeRequest) -> dict:
    result = _serialize_freeze(record)
    result['member_name'] = record.membership.user.full_name
    result['plan_name'] = record.membership.plan.name
    result['branch'] = record.membership.home_branch.name if record.membership.home_branch else None
    result['membership_end_date'] = (
        record.membership.end_date.isoformat() if record.membership.end_date else None
    )
    result['audit_history'] = [
        {
            'action': item.action,
            'actor': item.actor.full_name if item.actor else 'System',
            'metadata': item.metadata_json or {},
            'created_at': item.created_at.isoformat(),
        }
        for item in AuditLog.query.filter_by(entity_type='freeze_request', entity_id=str(record.id))
        .order_by(AuditLog.id.asc())
        .all()
    ]
    return result


def pending_freezes(branch_id: int | None) -> list[dict]:
    return [serialize_freeze(item) for item in freeze_repository.list_all(branch_id)]
