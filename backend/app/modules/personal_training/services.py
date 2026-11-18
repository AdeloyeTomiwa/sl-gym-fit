from datetime import datetime, timedelta, timezone

from app.models import Trainer
from app.modules.personal_training import repositories
from app.services.membership_management_service import (
    calculated_status,
    synchronize_user_memberships,
)

LAGOS = timezone(timedelta(hours=1), name='Africa/Lagos')


def _utc_naive(value: datetime) -> datetime:
    if value.tzinfo is None:
        value = value.replace(tzinfo=LAGOS)
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def serialize_session(item) -> dict:
    return {
        'id': item.id,
        'member_id': item.user_id,
        'member_name': item.user.full_name,
        'trainer_id': item.trainer_id,
        'trainer_name': item.trainer.user.full_name,
        'branch_id': item.branch_id,
        'branch_name': item.branch.name,
        'start_time': item.start_time.isoformat(),
        'end_time': item.end_time.isoformat(),
        'status': item.status,
        'notes': item.notes,
    }


def _member_access(user_id: int, branch_id: int):
    records = synchronize_user_memberships(user_id)
    membership = next((item for item in records if calculated_status(item) == 'active'), None)
    if membership is None:
        raise ValueError('An active membership is required')
    if membership.plan.branch_scope != 'all' and branch_id not in {
        branch.id for branch in membership.plan.branches
    }:
        raise ValueError('Membership does not permit this branch')


def _available(trainer: Trainer, start_time: datetime, end_time: datetime) -> bool:
    local_start = start_time.replace(tzinfo=timezone.utc).astimezone(LAGOS)
    local_end = end_time.replace(tzinfo=timezone.utc).astimezone(LAGOS)
    return local_start.date() == local_end.date() and any(
        slot.weekday == local_start.weekday()
        and slot.start_time <= local_start.time().replace(tzinfo=None)
        and slot.end_time >= local_end.time().replace(tzinfo=None)
        for slot in trainer.availability
    )


def book_session(user_id: int, payload: dict):
    start_time = _utc_naive(payload['start_time'])
    end_time = _utc_naive(payload['end_time'])
    if end_time <= start_time:
        raise ValueError('Session end time must follow start time')
    if start_time <= datetime.now(timezone.utc).replace(tzinfo=None):
        raise ValueError('Personal training sessions must be in the future')
    trainer = Trainer.query.filter_by(id=payload['trainer_id'], status='active').first()
    if trainer is None or trainer.deleted_at is not None or not trainer.user.is_active:
        raise ValueError('Trainer is unavailable')
    if trainer.branch_id is not None and trainer.branch_id != payload['branch_id']:
        raise ValueError('Trainer is not assigned to this branch')
    _member_access(user_id, payload['branch_id'])
    if not _available(trainer, start_time, end_time):
        raise ValueError('Trainer is not available at this time')
    if repositories.overlapping(trainer.id, user_id, start_time, end_time):
        raise ValueError('This time conflicts with an existing session')
    return repositories.create(
        user_id=user_id,
        trainer_id=trainer.id,
        branch_id=payload['branch_id'],
        start_time=start_time,
        end_time=end_time,
        notes=payload.get('notes'),
    )


def list_sessions(actor):
    if actor.role == 'member':
        records = repositories.for_member(actor.id)
    elif actor.role == 'trainer':
        if actor.trainer_profile is None:
            records = []
        else:
            records = repositories.for_trainer(actor.trainer_profile.id)
    elif actor.role == 'branch_manager':
        records = (
            repositories.for_branch(actor.managed_branch_id) if actor.managed_branch_id else []
        )
    else:
        from app.models import PersonalTrainingSession

        records = PersonalTrainingSession.query.order_by(
            PersonalTrainingSession.start_time.desc()
        ).all()
    return [serialize_session(item) for item in records]


def cancel_session(session_id: int, actor):
    session = repositories.get(session_id)
    if session is None:
        raise LookupError('Personal training session not found')
    permitted = (
        (actor.role == 'member' and session.user_id == actor.id)
        or (
            actor.role == 'trainer'
            and actor.trainer_profile
            and session.trainer_id == actor.trainer_profile.id
        )
        or actor.role == 'super_admin'
        or (actor.role == 'branch_manager' and session.branch_id == actor.managed_branch_id)
    )
    if not permitted:
        raise PermissionError('Forbidden')
    if session.status != 'scheduled':
        raise ValueError('Only scheduled sessions can be cancelled')
    if session.start_time <= datetime.now(timezone.utc).replace(tzinfo=None):
        raise ValueError('Past sessions cannot be cancelled')
    session.status = 'cancelled'
    return repositories.save(session)
