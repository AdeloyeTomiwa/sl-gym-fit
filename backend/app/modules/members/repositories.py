from sqlalchemy import or_
from sqlalchemy.orm import selectinload

from app.models import MemberProfile, Membership, User


def member_page(*, page, per_page, search='', account_status='all', branch_id=None):
    query = (
        User.query.options(
            selectinload(User.member_profile).selectinload(MemberProfile.preferred_branch),
            selectinload(User.memberships).selectinload(Membership.plan),
            selectinload(User.memberships).selectinload(Membership.home_branch),
        )
        .filter(User.role == 'member', User.deleted_at.is_(None))
        .outerjoin(MemberProfile, MemberProfile.user_id == User.id)
    )
    term = search.strip()
    if term:
        pattern = f'%{term}%'
        query = query.filter(
            or_(
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
                MemberProfile.membership_number.ilike(pattern),
                MemberProfile.phone.ilike(pattern),
            )
        )
    if account_status != 'all':
        query = query.filter(User.is_active.is_(account_status == 'active'))
    if branch_id is not None:
        query = query.filter(
            or_(
                MemberProfile.preferred_branch_id == branch_id,
                User.memberships.any(Membership.home_branch_id == branch_id),
            )
        )
    return query.order_by(User.created_at.desc(), User.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )


def member_by_id(member_id: int) -> User | None:
    return (
        User.query.options(
            selectinload(User.member_profile).selectinload(MemberProfile.preferred_branch),
            selectinload(User.memberships).selectinload(Membership.plan),
            selectinload(User.memberships).selectinload(Membership.home_branch),
        )
        .filter(User.id == member_id, User.role == 'member', User.deleted_at.is_(None))
        .first()
    )
