from datetime import datetime, timedelta, timezone

from app.models import GymClass, Membership
from app.repositories import booking_repository, membership_repository


def get_active_membership(user_id: int) -> Membership | None:
    from app.services.membership_management_service import synchronize_user_memberships

    synchronize_user_memberships(user_id)
    now = datetime.now(timezone.utc)
    return membership_repository.get_active_membership(user_id=user_id, now=now)


def can_book_class(user_id: int, gym_class: GymClass) -> tuple[bool, str]:
    membership = get_active_membership(user_id)
    if membership is None:
        return False, 'No active membership'

    plan = membership_repository.get_membership_plan(membership.plan_id)
    if plan is None:
        return False, 'Membership plan not found'

    if not plan.class_access:
        return False, 'Membership plan does not include class access'

    if plan.branch_scope != 'all' and gym_class.branch_id not in {
        branch.id for branch in plan.branches
    }:
        return False, 'Membership plan does not include this branch'

    week_start = gym_class.start_time - timedelta(days=gym_class.start_time.weekday())
    week_end = week_start + timedelta(days=7)

    weekly_bookings = booking_repository.count_user_confirmed_bookings_for_week(
        user_id=user_id,
        week_start=week_start,
        week_end=week_end,
    )

    if weekly_bookings >= plan.booking_limit_per_week:
        return False, 'Weekly booking limit reached for this membership plan'

    return True, 'ok'
