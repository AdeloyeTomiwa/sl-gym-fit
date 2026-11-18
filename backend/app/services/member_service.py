from datetime import date, datetime, timezone

from app.models import MemberProfile
from app.repositories import (
    branch_repository,
    attendance_repository,
    booking_repository,
    member_profile_repository,
    notification_repository,
    payment_repository,
)


def save_member_profile(user_id: int, payload: dict) -> MemberProfile:
    branch = branch_repository.get_branch_by_id(payload['preferred_branch_id'])
    if branch is None:
        raise ValueError('Preferred branch not found')
    if payload['date_of_birth'] >= date.today():
        raise ValueError('Date of birth must be in the past')
    profile = member_profile_repository.get_by_user_id(user_id)
    if profile is None:
        profile = MemberProfile(user_id=user_id, membership_number=f'SLG-{user_id:06d}')
    for key, value in payload.items():
        setattr(profile, key, value.strip() if isinstance(value, str) else value)
    return member_profile_repository.save(profile)


def member_dashboard(user_id: int) -> dict:
    from app.modules.members.profile_photos import profile_photo_url
    from app.services.membership_management_service import (
        calculated_status,
        synchronize_user_memberships,
    )

    memberships = synchronize_user_memberships(user_id)
    now = datetime.now(timezone.utc)
    profile = member_profile_repository.get_by_user_id(user_id)
    membership = next(
        (
            item
            for item in memberships
            if calculated_status(item, now.replace(tzinfo=None)) in ('active', 'frozen')
        ),
        None,
    )
    payment = payment_repository.get_latest_payment_for_user(user_id)
    payments = payment_repository.list_recent_payments_for_user(user_id)
    bookings = booking_repository.list_upcoming_bookings_for_user(user_id, now)
    attendance = attendance_repository.attendance_summary_for_user(
        user_id, now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    )
    notifications = notification_repository.list_notifications_for_user(user_id, limit=4)

    def iso(value):
        return value.isoformat() if value else None

    return {
        'profile': None
        if profile is None
        else {
            'membership_number': profile.membership_number,
            'phone': profile.phone,
            'date_of_birth': profile.date_of_birth.isoformat() if profile.date_of_birth else None,
            'emergency_contact_name': profile.emergency_contact_name,
            'emergency_contact_phone': profile.emergency_contact_phone,
            'fitness_goals': profile.fitness_goals,
            'preferred_branch': profile.preferred_branch.name if profile.preferred_branch else None,
            'photo_url': profile_photo_url(profile),
        },
        'membership': None
        if membership is None
        else {
            'id': membership.id,
            'status': membership.status,
            'plan_name': membership.plan.name,
            'home_branch': membership.home_branch.name if membership.home_branch else None,
            'start_date': membership.start_date.isoformat(),
            'end_date': membership.end_date.isoformat() if membership.end_date else None,
            'days_remaining': max((membership.end_date.date() - now.date()).days, 0)
            if membership.end_date
            else None,
        },
        'latest_payment': None
        if payment is None
        else {
            'reference': payment.paystack_reference,
            'status': payment.status,
            'amount_kobo': payment.amount_kobo,
        },
        'attendance': {
            **attendance,
            'last_check_in': iso(attendance['last_check_in']),
        },
        'upcoming_classes': [
            {
                'booking_id': booking.id,
                'booking_status': booking.status,
                'class_id': booking.gym_class.id,
                'title': booking.gym_class.title,
                'trainer_name': booking.gym_class.trainer_name,
                'branch': booking.gym_class.branch.name,
                'start_time': iso(booking.gym_class.start_time),
                'end_time': iso(booking.gym_class.end_time),
            }
            for booking in bookings
        ],
        'payments': {
            'total_paid_kobo': payment_repository.total_paid_for_user_kobo(user_id),
            'recent': [
                {
                    'reference': item.paystack_reference,
                    'status': item.status,
                    'amount_kobo': item.amount_kobo,
                    'created_at': iso(item.created_at),
                }
                for item in payments
            ],
        },
        'notifications': {
            'unread_count': notification_repository.count_unread_notifications_for_user(user_id),
            'items': [
                {
                    'id': item.id,
                    'title': item.title,
                    'message': item.message,
                    'status': item.status,
                    'created_at': iso(item.created_at),
                    'read_at': iso(item.read_at),
                }
                for item in notifications
            ],
        },
    }
