from datetime import datetime, timezone

from app.extensions import db
from app.models import Booking, GymClass


def create_class(
    title: str,
    trainer_name: str,
    branch_id: int,
    start_time: datetime,
    capacity: int,
    trainer_id: int | None = None,
    end_time: datetime | None = None,
) -> GymClass:
    gym_class = GymClass(
        title=title,
        trainer_name=trainer_name,
        branch_id=branch_id,
        start_time=start_time,
        capacity=capacity,
        trainer_id=trainer_id,
        end_time=end_time,
    )
    db.session.add(gym_class)
    db.session.commit()
    return gym_class


def list_classes() -> list[GymClass]:
    return (
        GymClass.query.filter(
            GymClass.status == 'scheduled',
            GymClass.deleted_at.is_(None),
            GymClass.start_time > datetime.now(timezone.utc),
        )
        .order_by(GymClass.start_time.asc())
        .all()
    )


def list_managed_classes(branch_id: int | None = None) -> list[GymClass]:
    query = GymClass.query.filter(GymClass.deleted_at.is_(None))
    if branch_id is not None:
        query = query.filter(GymClass.branch_id == branch_id)
    return query.order_by(GymClass.start_time.desc()).all()


def get_class_by_id(class_id: int) -> GymClass | None:
    return GymClass.query.filter_by(id=class_id, deleted_at=None).first()


def get_class_for_update(class_id: int) -> GymClass | None:
    return GymClass.query.filter_by(id=class_id, deleted_at=None).with_for_update().first()


def save_class(gym_class: GymClass) -> GymClass:
    db.session.add(gym_class)
    db.session.commit()
    return gym_class


def count_confirmed_bookings_for_class(class_id: int) -> int:
    return Booking.query.filter_by(class_id=class_id, status='confirmed').count()
