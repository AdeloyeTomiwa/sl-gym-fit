from datetime import datetime

from app.extensions import db
from app.models import Booking, GymClass


def get_confirmed_booking(user_id: int, class_id: int) -> Booking | None:
    return Booking.query.filter_by(user_id=user_id, class_id=class_id, status='confirmed').first()


def get_booking(user_id: int, class_id: int) -> Booking | None:
    return Booking.query.filter_by(user_id=user_id, class_id=class_id).first()


def count_user_confirmed_bookings_for_week(
    user_id: int, week_start: datetime, week_end: datetime
) -> int:
    return (
        Booking.query.join(GymClass, Booking.class_id == GymClass.id)
        .filter(
            Booking.user_id == user_id,
            Booking.status == 'confirmed',
            GymClass.start_time >= week_start,
            GymClass.start_time < week_end,
        )
        .count()
    )


def create_booking(user_id: int, class_id: int, status: str = 'confirmed') -> Booking:
    booking = Booking.query.filter_by(user_id=user_id, class_id=class_id).first()
    if booking is None:
        booking = Booking(user_id=user_id, class_id=class_id, status=status)
    else:
        booking.status = status
    db.session.add(booking)
    db.session.commit()
    return booking


def count_confirmed_bookings() -> int:
    return Booking.query.filter_by(status='confirmed').count()


def first_waitlisted_booking(class_id: int) -> Booking | None:
    return (
        Booking.query.filter_by(class_id=class_id, status='waitlisted')
        .order_by(Booking.created_at.asc(), Booking.id.asc())
        .first()
    )


def list_user_booking_history(user_id: int) -> list[Booking]:
    return (
        Booking.query.join(GymClass, Booking.class_id == GymClass.id)
        .filter(Booking.user_id == user_id)
        .order_by(GymClass.start_time.desc(), Booking.id.desc())
        .all()
    )


def list_upcoming_bookings_for_user(
    user_id: int, from_time: datetime, limit: int = 5
) -> list[Booking]:
    return (
        Booking.query.join(GymClass, Booking.class_id == GymClass.id)
        .filter(
            Booking.user_id == user_id,
            Booking.status.in_(('confirmed', 'waitlisted')),
            GymClass.status == 'scheduled',
            GymClass.start_time >= from_time,
            GymClass.deleted_at.is_(None),
        )
        .order_by(GymClass.start_time.asc())
        .limit(limit)
        .all()
    )
