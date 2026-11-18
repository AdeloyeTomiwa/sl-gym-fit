from datetime import datetime, timezone

from app.extensions import db
from app.models import Booking, GymClass, Trainer
from app.repositories import booking_repository, branch_repository, class_repository
from app.services.membership_rules import can_book_class
from app.services.notification_service import notify_event


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _naive(value: datetime) -> datetime:
    return value.replace(tzinfo=None) if value.tzinfo else value


def serialize_class(gym_class: GymClass, user_id: int | None = None) -> dict:
    confirmed = class_repository.count_confirmed_bookings_for_class(gym_class.id)
    booking = booking_repository.get_booking(user_id, gym_class.id) if user_id else None
    return {
        'id': gym_class.id,
        'title': gym_class.title,
        'trainer_id': gym_class.trainer_id,
        'trainer_name': gym_class.trainer_name,
        'branch_id': gym_class.branch_id,
        'branch_name': gym_class.branch.name,
        'start_time': gym_class.start_time.isoformat(),
        'end_time': gym_class.end_time.isoformat() if gym_class.end_time else None,
        'capacity': gym_class.capacity,
        'confirmed_count': confirmed,
        'available_spots': max(gym_class.capacity - confirmed, 0),
        'status': gym_class.status,
        'booking_status': booking.status if booking else None,
    }


def list_class_schedule(user_id: int | None = None) -> list[dict]:
    return [serialize_class(item, user_id) for item in class_repository.list_classes()]


def list_managed_classes(branch_id: int | None = None) -> list[dict]:
    return [serialize_class(item) for item in class_repository.list_managed_classes(branch_id)]


def _trainer(trainer_id: int | None, branch_id: int, trainer_name: str | None):
    if trainer_id is None:
        if not trainer_name or not trainer_name.strip():
            raise ValueError('Select a trainer or provide a trainer name')
        return None, trainer_name.strip()
    trainer = db.session.get(Trainer, trainer_id)
    if trainer is None or trainer.deleted_at is not None or trainer.status != 'active':
        raise ValueError('Trainer not found or inactive')
    if trainer.branch_id is not None and trainer.branch_id != branch_id:
        raise ValueError('Trainer is assigned to another branch')
    if not trainer.user.is_active or trainer.user.deleted_at is not None:
        raise ValueError('Trainer account is inactive')
    return trainer, trainer.user.full_name


def create_scheduled_class(payload: dict) -> GymClass:
    if branch_repository.get_branch_by_id(payload['branch_id']) is None:
        raise ValueError('Branch not found or inactive')
    start = _naive(payload['start_time'])
    end = _naive(payload['end_time']) if payload.get('end_time') else None
    if start <= _now():
        raise ValueError('Class must be scheduled in the future')
    if end is not None and end <= start:
        raise ValueError('Class end time must be after its start time')
    trainer, name = _trainer(
        payload.get('trainer_id'), payload['branch_id'], payload.get('trainer_name')
    )
    return class_repository.create_class(
        title=payload['title'].strip(),
        trainer_name=name,
        trainer_id=trainer.id if trainer else None,
        branch_id=payload['branch_id'],
        start_time=start,
        end_time=end,
        capacity=payload['capacity'],
    )


def update_scheduled_class(class_id: int, payload: dict) -> GymClass:
    gym_class = class_repository.get_class_for_update(class_id)
    if gym_class is None:
        raise LookupError('Class not found')
    branch_id = payload.get('branch_id', gym_class.branch_id)
    if branch_repository.get_branch_by_id(branch_id) is None:
        raise ValueError('Branch not found or inactive')
    start = _naive(payload.get('start_time', gym_class.start_time))
    end_value = payload.get('end_time', gym_class.end_time)
    end = _naive(end_value) if end_value else None
    if end is not None and end <= start:
        raise ValueError('Class end time must be after its start time')
    confirmed = class_repository.count_confirmed_bookings_for_class(class_id)
    if payload.get('capacity', gym_class.capacity) < confirmed:
        raise ValueError('Capacity cannot be lower than confirmed bookings')
    trainer_id = payload.get('trainer_id', gym_class.trainer_id)
    trainer, name = _trainer(
        trainer_id, branch_id, payload.get('trainer_name', gym_class.trainer_name)
    )
    for field in ('title', 'capacity', 'status'):
        if field in payload:
            setattr(
                gym_class, field, payload[field].strip() if field == 'title' else payload[field]
            )
    gym_class.branch_id = branch_id
    gym_class.start_time = start
    gym_class.end_time = end
    gym_class.trainer_id = trainer.id if trainer else None
    gym_class.trainer_name = name
    if gym_class.status == 'cancelled':
        Booking.query.filter(
            Booking.class_id == gym_class.id,
            Booking.status.in_(('confirmed', 'waitlisted')),
        ).update({'status': 'cancelled'}, synchronize_session=False)
    return class_repository.save_class(gym_class)


def create_booking(user_id: int, class_id: int) -> Booking:
    gym_class = class_repository.get_class_for_update(class_id)
    if gym_class is None:
        raise ValueError('Class not found')
    if gym_class.status != 'scheduled' or _naive(gym_class.start_time) <= _now():
        raise ValueError('Class is not available for booking')
    existing = booking_repository.get_booking(user_id, class_id)
    if existing is not None and existing.status in ('confirmed', 'waitlisted', 'attended'):
        raise ValueError(f'Class already {existing.status}')
    allowed, reason = can_book_class(user_id, gym_class)
    if not allowed:
        raise ValueError(reason)
    confirmed = class_repository.count_confirmed_bookings_for_class(class_id)
    status = 'confirmed' if confirmed < gym_class.capacity else 'waitlisted'
    if existing is None:
        existing = Booking(user_id=user_id, class_id=class_id, status=status)
    else:
        existing.status = status
    db.session.add(existing)
    db.session.commit()
    notify_event(
        user_id,
        'Class confirmed' if status == 'confirmed' else 'Class waitlist update',
        (
            f'Your place in {gym_class.title} at {gym_class.branch.name} is confirmed for '
            f'{gym_class.start_time.isoformat()}.'
            if status == 'confirmed'
            else f'You joined the waitlist for {gym_class.title}. We will notify you if a place opens.'
        ),
    )
    return existing


def cancel_booking(user_id: int, class_id: int) -> tuple[Booking, Booking | None]:
    gym_class = class_repository.get_class_for_update(class_id)
    if gym_class is None:
        raise ValueError('Class not found')
    if _naive(gym_class.start_time) <= _now():
        raise ValueError('Past classes cannot be cancelled')
    booking = booking_repository.get_booking(user_id, class_id)
    if booking is None or booking.status not in ('confirmed', 'waitlisted'):
        raise ValueError('No active booking found')
    was_confirmed = booking.status == 'confirmed'
    booking.status = 'cancelled'
    promoted = booking_repository.first_waitlisted_booking(class_id) if was_confirmed else None
    if promoted is not None:
        promoted.status = 'confirmed'
    db.session.commit()
    notify_event(
        user_id,
        'Class booking cancelled',
        f'Your booking for {gym_class.title} on {gym_class.start_time.isoformat()} was cancelled.',
    )
    if promoted is not None:
        notify_event(
            promoted.user_id,
            'Class place confirmed',
            f'A place opened in {gym_class.title}; your waitlisted booking is now confirmed.',
        )
    return booking, promoted


def booking_history(user_id: int) -> list[dict]:
    return [
        {
            'id': item.id,
            'status': item.status,
            'booked_at': item.created_at.isoformat(),
            'class': serialize_class(item.gym_class, user_id),
        }
        for item in booking_repository.list_user_booking_history(user_id)
    ]
