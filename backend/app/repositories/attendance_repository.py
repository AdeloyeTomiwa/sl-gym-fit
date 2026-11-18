from datetime import datetime

from sqlalchemy import func

from app.extensions import db
from app.models import Attendance


def get_attendance(user_id: int, class_id: int) -> Attendance | None:
    return Attendance.query.filter_by(user_id=user_id, class_id=class_id).first()


def create_attendance(
    user_id: int,
    validated_by_user_id: int,
    class_id: int | None = None,
    branch_id: int | None = None,
    method: str = 'staff',
) -> Attendance:
    attendance = Attendance(
        user_id=user_id,
        class_id=class_id,
        validated_by_user_id=validated_by_user_id,
        branch_id=branch_id,
        method=method,
    )
    db.session.add(attendance)
    db.session.commit()
    return attendance


def latest_gym_visit(user_id: int) -> Attendance | None:
    return (
        Attendance.query.filter(Attendance.user_id == user_id, Attendance.branch_id.is_not(None))
        .order_by(Attendance.checked_in_at.desc(), Attendance.id.desc())
        .first()
    )


def get_by_id(attendance_id: int) -> Attendance | None:
    return db.session.get(Attendance, attendance_id)


def save(attendance: Attendance) -> Attendance:
    db.session.add(attendance)
    db.session.commit()
    return attendance


def list_for_user(user_id: int) -> list[Attendance]:
    return (
        Attendance.query.filter_by(user_id=user_id).order_by(Attendance.checked_in_at.desc()).all()
    )


def list_for_branch_between(branch_id: int, start: datetime, end: datetime) -> list[Attendance]:
    return (
        Attendance.query.filter(
            Attendance.branch_id == branch_id,
            Attendance.checked_in_at >= start,
            Attendance.checked_in_at < end,
        )
        .order_by(Attendance.checked_in_at.desc())
        .all()
    )


def daily_counts(branch_id: int, start: datetime, end: datetime) -> list[tuple]:
    return (
        db.session.query(
            func.date(Attendance.checked_in_at).label('day'),
            func.count(Attendance.id).label('visits'),
            func.count(func.distinct(Attendance.user_id)).label('unique_members'),
        )
        .filter(
            Attendance.branch_id == branch_id,
            Attendance.checked_in_at >= start,
            Attendance.checked_in_at < end,
        )
        .group_by(func.date(Attendance.checked_in_at))
        .order_by(func.date(Attendance.checked_in_at))
        .all()
    )


def attendance_summary_for_user(user_id: int, month_start: datetime) -> dict:
    base_query = Attendance.query.filter_by(user_id=user_id)
    return {
        'total_visits': base_query.count(),
        'visits_this_month': base_query.filter(Attendance.checked_in_at >= month_start).count(),
        'last_check_in': base_query.with_entities(func.max(Attendance.checked_in_at)).scalar(),
    }
