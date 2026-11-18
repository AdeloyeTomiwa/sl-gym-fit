from datetime import datetime

from sqlalchemy import func, or_
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import (
    Attendance,
    Branch,
    FreezeRequest,
    GymClass,
    Membership,
    Payment,
    PersonalTrainingSession,
    Trainer,
    User,
)


def report_records(report: str, start: datetime, end: datetime, branch_id: int | None):
    """Return report rows as models; aggregation stays in the reporting service."""
    if report in ('membership', 'membership_expiry'):
        query = Membership.query
        if branch_id is not None:
            query = query.filter(Membership.home_branch_id == branch_id)
        return query.order_by(Membership.end_date.asc()).all()
    if report in ('revenue', 'payment_status'):
        query = Payment.query.filter(Payment.created_at >= start, Payment.created_at < end)
        if report == 'revenue':
            query = query.filter(Payment.status == 'paid')
        if branch_id is not None:
            query = query.filter(Payment.home_branch_id == branch_id)
        return query.order_by(Payment.created_at.desc()).all()
    if report == 'attendance':
        query = Attendance.query.filter(
            Attendance.checked_in_at >= start, Attendance.checked_in_at < end
        )
        if branch_id is not None:
            query = query.filter(Attendance.branch_id == branch_id)
        return query.order_by(Attendance.checked_in_at.desc()).all()
    if report == 'class_utilization':
        query = GymClass.query.filter(
            GymClass.start_time >= start,
            GymClass.start_time < end,
            GymClass.deleted_at.is_(None),
        )
        if branch_id is not None:
            query = query.filter(GymClass.branch_id == branch_id)
        return query.order_by(GymClass.start_time.desc()).all()
    if report == 'branch_performance':
        query = Branch.query.filter(Branch.deleted_at.is_(None))
        if branch_id is not None:
            query = query.filter(Branch.id == branch_id)
        return query.order_by(Branch.name.asc()).all()
    if report == 'trainer_performance':
        query = Trainer.query.filter(Trainer.deleted_at.is_(None))
        if branch_id is not None:
            query = query.filter(Trainer.branch_id == branch_id)
        return query.order_by(Trainer.id.asc()).all()
    raise ValueError('Unknown report')


def trainer_session_counts(trainer_id: int, start: datetime, end: datetime) -> dict:
    rows = PersonalTrainingSession.query.filter(
        PersonalTrainingSession.trainer_id == trainer_id,
        PersonalTrainingSession.start_time >= start,
        PersonalTrainingSession.start_time < end,
    ).all()
    return {
        'sessions': len(rows),
        'completed': sum(item.status == 'completed' for item in rows),
        'cancelled': sum(item.status == 'cancelled' for item in rows),
        'no_show': sum(item.status == 'no_show' for item in rows),
    }


def trainer_class_counts(trainer_id: int, start: datetime, end: datetime) -> dict:
    classes = GymClass.query.filter(
        GymClass.trainer_id == trainer_id,
        GymClass.start_time >= start,
        GymClass.start_time < end,
        GymClass.deleted_at.is_(None),
    ).all()
    return {
        'classes': len(classes),
        'class_attendance': sum(
            sum(booking.status == 'attended' for booking in item.bookings) for item in classes
        ),
    }


def branch_period_counts(branch_id: int, start: datetime, end: datetime) -> dict:
    active_members = Membership.query.filter(
        Membership.home_branch_id == branch_id,
        Membership.status == 'active',
        or_(Membership.end_date.is_(None), Membership.end_date >= end),
    ).count()
    attendance = Attendance.query.filter(
        Attendance.branch_id == branch_id,
        Attendance.checked_in_at >= start,
        Attendance.checked_in_at < end,
    ).count()
    payments = Payment.query.filter(
        Payment.home_branch_id == branch_id,
        Payment.created_at >= start,
        Payment.created_at < end,
    ).all()
    classes = GymClass.query.filter(
        GymClass.branch_id == branch_id,
        GymClass.start_time >= start,
        GymClass.start_time < end,
        GymClass.deleted_at.is_(None),
    ).all()
    capacity = sum(item.capacity for item in classes)
    confirmed = sum(
        sum(booking.status in ('confirmed', 'attended') for booking in item.bookings)
        for item in classes
    )
    return {
        'active_members': active_members,
        'attendance': attendance,
        'revenue_kobo': sum(item.amount_kobo for item in payments if item.status == 'paid'),
        'failed_payments': sum(item.status in ('failed', 'abandoned') for item in payments),
        'classes': len(classes),
        'class_utilization_percent': round((confirmed / capacity * 100), 1) if capacity else 0,
    }


def dashboard_totals(now: datetime, month_start: datetime, day_start: datetime) -> dict:
    return {
        'total_members': User.query.filter_by(role='member', deleted_at=None).count(),
        'active_memberships': Membership.query.filter(
            Membership.status == 'active',
            or_(Membership.end_date.is_(None), Membership.end_date > now),
        ).count(),
        'expired_memberships': Membership.query.filter(
            or_(Membership.status == 'expired', Membership.end_date <= now)
        ).count(),
        'new_members': User.query.filter(
            User.role == 'member', User.deleted_at.is_(None), User.created_at >= month_start
        ).count(),
        'revenue_kobo': int(
            db.session.query(func.coalesce(func.sum(Payment.amount_kobo), 0))
            .filter(Payment.status == 'paid')
            .scalar()
            or 0
        ),
        'monthly_revenue_kobo': int(
            db.session.query(func.coalesce(func.sum(Payment.amount_kobo), 0))
            .filter(Payment.status == 'paid', Payment.paid_at >= month_start)
            .scalar()
            or 0
        ),
        'attendance_today': Attendance.query.filter(Attendance.checked_in_at >= day_start).count(),
        'attendance_this_month': Attendance.query.filter(
            Attendance.checked_in_at >= month_start
        ).count(),
        'upcoming_classes': GymClass.query.filter(
            GymClass.status == 'scheduled',
            GymClass.deleted_at.is_(None),
            GymClass.start_time >= now,
        ).count(),
        'pending_freeze_requests': FreezeRequest.query.filter_by(status='pending').count(),
        'payment_failures': Payment.query.filter(
            Payment.status.in_(('failed', 'abandoned')), Payment.created_at >= month_start
        ).count(),
    }


def branch_performance(now: datetime, month_start: datetime) -> list[dict]:
    branches = Branch.query.filter_by(deleted_at=None).order_by(Branch.name.asc()).all()
    branch_ids = [branch.id for branch in branches]
    if not branch_ids:
        return []
    memberships = dict(
        db.session.query(Membership.home_branch_id, func.count(Membership.id))
        .filter(
            Membership.home_branch_id.in_(branch_ids),
            Membership.status == 'active',
            or_(Membership.end_date.is_(None), Membership.end_date > now),
        )
        .group_by(Membership.home_branch_id)
        .all()
    )
    attendance = dict(
        db.session.query(Attendance.branch_id, func.count(Attendance.id))
        .filter(
            Attendance.branch_id.in_(branch_ids),
            Attendance.checked_in_at >= month_start,
        )
        .group_by(Attendance.branch_id)
        .all()
    )
    revenue = dict(
        db.session.query(Payment.home_branch_id, func.coalesce(func.sum(Payment.amount_kobo), 0))
        .filter(
            Payment.home_branch_id.in_(branch_ids),
            Payment.status == 'paid',
            Payment.paid_at >= month_start,
        )
        .group_by(Payment.home_branch_id)
        .all()
    )
    upcoming = dict(
        db.session.query(GymClass.branch_id, func.count(GymClass.id))
        .filter(
            GymClass.branch_id.in_(branch_ids),
            GymClass.status == 'scheduled',
            GymClass.deleted_at.is_(None),
            GymClass.start_time >= now,
        )
        .group_by(GymClass.branch_id)
        .all()
    )
    result = []
    for branch in branches:
        result.append(
            {
                'id': branch.id,
                'name': branch.name,
                'city': branch.city,
                'status': branch.status,
                'active_members': int(memberships.get(branch.id, 0)),
                'attendance_this_month': int(attendance.get(branch.id, 0)),
                'monthly_revenue_kobo': int(revenue.get(branch.id, 0)),
                'upcoming_classes': int(upcoming.get(branch.id, 0)),
            }
        )
    return result


def upcoming_class_performance(now: datetime, limit: int = 8) -> list[dict]:
    classes = (
        GymClass.query.filter(
            GymClass.status == 'scheduled',
            GymClass.deleted_at.is_(None),
            GymClass.start_time >= now,
        )
        .order_by(GymClass.start_time.asc())
        .limit(limit)
        .all()
    )
    return [
        {
            'id': item.id,
            'title': item.title,
            'branch_name': item.branch.name,
            'start_time': item.start_time.isoformat(),
            'capacity': item.capacity,
            'confirmed': sum(booking.status == 'confirmed' for booking in item.bookings),
            'waitlisted': sum(booking.status == 'waitlisted' for booking in item.bookings),
        }
        for item in classes
    ]


def recent_members(now: datetime, limit: int = 20) -> list[dict]:
    members = (
        User.query.filter_by(role='member', deleted_at=None)
        .order_by(User.created_at.desc())
        .limit(limit)
        .all()
    )
    member_ids = [member.id for member in members]
    memberships = {}
    if member_ids:
        records = (
            Membership.query.options(joinedload(Membership.plan))
            .filter(Membership.user_id.in_(member_ids))
            .order_by(Membership.start_date.desc(), Membership.id.desc())
            .all()
        )
        for record in records:
            memberships.setdefault(record.user_id, record)
    last_visits = (
        dict(
            db.session.query(Attendance.user_id, func.max(Attendance.checked_in_at))
            .filter(Attendance.user_id.in_(member_ids))
            .group_by(Attendance.user_id)
            .all()
        )
        if member_ids
        else {}
    )
    result = []
    for member in members:
        membership = memberships.get(member.id)
        last_visit = last_visits.get(member.id)
        status = 'none'
        if membership:
            status = membership.status
            if membership.end_date and membership.end_date <= now:
                status = 'expired'
        result.append(
            {
                'id': member.id,
                'name': member.full_name,
                'email': member.email,
                'plan_name': membership.plan.name if membership else None,
                'membership_status': status,
                'last_check_in': last_visit.isoformat() if last_visit else None,
                'joined_at': member.created_at.isoformat(),
            }
        )
    return result


def revenue_trend(now: datetime) -> list[dict]:
    points = []
    year, month = now.year, now.month
    months = []
    for offset in range(5, -1, -1):
        absolute = year * 12 + month - 1 - offset
        point_year, point_month_zero = divmod(absolute, 12)
        months.append((point_year, point_month_zero + 1))
    for index, (point_year, point_month) in enumerate(months):
        start = datetime(point_year, point_month, 1)
        if index + 1 < len(months):
            next_year, next_month = months[index + 1]
            end = datetime(next_year, next_month, 1)
        else:
            end = datetime(year + (month == 12), 1 if month == 12 else month + 1, 1)
        amount = int(
            db.session.query(func.coalesce(func.sum(Payment.amount_kobo), 0))
            .filter(Payment.status == 'paid', Payment.paid_at >= start, Payment.paid_at < end)
            .scalar()
            or 0
        )
        points.append({'month': start.strftime('%b %Y'), 'amount_kobo': amount})
    return points
