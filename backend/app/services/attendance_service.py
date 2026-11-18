from datetime import date, datetime, time, timedelta, timezone

from flask import current_app

from app.models import Attendance
from app.repositories import (
    attendance_repository,
    booking_repository,
    branch_repository,
    class_repository,
    user_repository,
)
from app.services.membership_management_service import (
    calculated_status,
    synchronize_user_memberships,
)
from app.services.membership_rules import get_active_membership

LAGOS = timezone(timedelta(hours=1), name='Africa/Lagos')


def _utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _parse_time(value: str) -> time:
    normalized = value.strip().lower().replace(' ', '')
    for pattern in ('%H:%M', '%I:%M%p', '%I%p'):
        try:
            return datetime.strptime(normalized, pattern).time()
        except ValueError:
            continue
    raise ValueError('Branch opening hours are invalid')


def _branch_is_open(branch, at: datetime) -> bool:
    hours = branch.opening_hours or {}
    if not hours:
        return True
    local = at.replace(tzinfo=timezone.utc).astimezone(LAGOS)
    weekday = local.strftime('%A').lower()
    candidates = [weekday]
    if weekday in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday'):
        candidates.extend(['weekdays', 'mon-fri'])
    entry = next(
        (value for key, value in hours.items() if key.lower() in candidates),
        None,
    )
    if not entry:
        return False
    if entry.strip().lower() in ('closed', 'unavailable'):
        return False
    parts = entry.replace('–', '-').replace('—', '-').split('-', 1)
    if len(parts) != 2:
        raise ValueError('Branch opening hours are invalid')
    opens, closes = (_parse_time(part) for part in parts)
    current = local.time().replace(tzinfo=None)
    return opens <= current <= closes if opens <= closes else current >= opens or current <= closes


def _eligible_membership(user_id: int, branch_id: int):
    user = user_repository.get_user_by_id(user_id)
    if user is None or user.role != 'member' or not user.is_active:
        raise ValueError('Member not found or inactive')
    records = synchronize_user_memberships(user_id)
    membership = next((item for item in records if calculated_status(item) == 'active'), None)
    if membership is None:
        raise ValueError('Membership is not active')
    plan = membership.plan
    if plan.status != 'active' or plan.deleted_at is not None:
        raise ValueError('Membership plan is inactive')
    if plan.branch_scope != 'all' and branch_id not in {branch.id for branch in plan.branches}:
        raise ValueError('Membership does not permit access to this branch')
    return membership


def gym_check_in(user_id: int, branch_id: int, validator_user_id: int, method: str) -> Attendance:
    branch = branch_repository.get_branch_by_id(branch_id)
    if branch is None:
        raise ValueError('Branch not found or inactive')
    _eligible_membership(user_id, branch_id)
    now = _utc_now()
    if not _branch_is_open(branch, now):
        raise ValueError('Check-in is not allowed outside branch opening hours')
    latest = attendance_repository.latest_gym_visit(user_id)
    if latest is not None and latest.status == 'checked_in':
        raise ValueError('Member is already checked in')
    cooldown = timedelta(minutes=current_app.config['ATTENDANCE_COOLDOWN_MINUTES'])
    if latest is not None and latest.checked_out_at and now - latest.checked_out_at < cooldown:
        remaining = int((cooldown - (now - latest.checked_out_at)).total_seconds() // 60) + 1
        raise ValueError(f'Check-in cooldown active for {remaining} more minutes')
    return attendance_repository.create_attendance(
        user_id=user_id,
        branch_id=branch_id,
        validated_by_user_id=validator_user_id,
        method=method,
    )


def check_out(attendance_id: int, actor, managed_branch_id: int | None = None) -> Attendance:
    attendance = attendance_repository.get_by_id(attendance_id)
    if attendance is None:
        raise LookupError('Attendance record not found')
    if actor.role == 'member' and attendance.user_id != actor.id:
        raise PermissionError('Forbidden')
    if actor.role == 'branch_manager' and attendance.branch_id != managed_branch_id:
        raise PermissionError('Attendance record is outside your branch')
    if attendance.status != 'checked_in':
        raise ValueError('Member is already checked out')
    attendance.status = 'checked_out'
    attendance.checked_out_at = _utc_now()
    return attendance_repository.save(attendance)


def serialize_attendance(item: Attendance) -> dict:
    branch = item.branch or (item.gym_class.branch if item.gym_class else None)
    return {
        'id': item.id,
        'member_id': item.user_id,
        'member_name': item.user.full_name,
        'branch_id': branch.id if branch else None,
        'branch_name': branch.name if branch else None,
        'class_id': item.class_id,
        'class_name': item.gym_class.title if item.gym_class else None,
        'method': item.method,
        'status': item.status,
        'checked_in_at': item.checked_in_at.isoformat(),
        'checked_out_at': item.checked_out_at.isoformat() if item.checked_out_at else None,
    }


def member_attendance_history(user_id: int) -> list[dict]:
    return [serialize_attendance(item) for item in attendance_repository.list_for_user(user_id)]


def _bounds(day: date) -> tuple[datetime, datetime]:
    local_start = datetime.combine(day, time.min, tzinfo=LAGOS)
    local_end = local_start + timedelta(days=1)
    return (
        local_start.astimezone(timezone.utc).replace(tzinfo=None),
        local_end.astimezone(timezone.utc).replace(tzinfo=None),
    )


def branch_daily_attendance(branch_id: int, day: date) -> list[dict]:
    start, end = _bounds(day)
    return [
        serialize_attendance(item)
        for item in attendance_repository.list_for_branch_between(branch_id, start, end)
    ]


def attendance_report(branch_id: int, date_from: date, date_to: date) -> dict:
    start, _ = _bounds(date_from)
    _, end = _bounds(date_to)
    rows = attendance_repository.daily_counts(branch_id, start, end)
    daily = [
        {'date': str(day), 'visits': int(visits), 'unique_members': int(unique_members)}
        for day, visits, unique_members in rows
    ]
    return {
        'branch_id': branch_id,
        'date_from': date_from.isoformat(),
        'date_to': date_to.isoformat(),
        'total_visits': sum(item['visits'] for item in daily),
        'daily': daily,
    }


def validate_and_check_in(user_id: int, class_id: int, validator_user_id: int) -> Attendance:
    booking = booking_repository.get_confirmed_booking(user_id=user_id, class_id=class_id)
    if booking is None:
        raise ValueError('No valid booking for this class')
    gym_class = class_repository.get_class_by_id(class_id)
    if gym_class is None:
        raise ValueError('Class not found')
    membership = get_active_membership(user_id)
    if membership is None:
        raise ValueError('No active membership')
    if membership.plan.status != 'active' or membership.plan.deleted_at is not None:
        raise ValueError('Membership plan not found')
    if membership.plan.branch_scope != 'all' and gym_class.branch_id not in {
        branch.id for branch in membership.plan.branches
    }:
        raise ValueError('Membership plan does not include this branch')
    if _utc_now() < gym_class.start_time:
        raise ValueError('Cannot check in before class start time')
    existing = attendance_repository.get_attendance(user_id=user_id, class_id=class_id)
    if existing is not None:
        return existing
    return attendance_repository.create_attendance(
        user_id=user_id, class_id=class_id, validated_by_user_id=validator_user_id
    )
