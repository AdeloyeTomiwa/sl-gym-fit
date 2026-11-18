from app.modules.members import repositories
from app.services.membership_management_service import calculated_status


def _current_membership(user):
    ordered = sorted(user.memberships, key=lambda item: (item.start_date, item.id), reverse=True)
    return next(
        (item for item in ordered if calculated_status(item) in ('active', 'frozen', 'pending')),
        ordered[0] if ordered else None,
    )


def serialize_member(user) -> dict:
    profile = user.member_profile
    membership = _current_membership(user)
    return {
        'id': user.id,
        'full_name': user.full_name,
        'email': user.email,
        'is_active': user.is_active,
        'joined_at': user.created_at.isoformat(),
        'profile': {
            'membership_number': profile.membership_number,
            'phone': profile.phone,
            'preferred_branch_id': profile.preferred_branch_id,
            'preferred_branch': profile.preferred_branch.name if profile.preferred_branch else None,
        }
        if profile
        else None,
        'membership': {
            'id': membership.id,
            'status': calculated_status(membership),
            'plan_name': membership.plan.name,
            'home_branch_id': membership.home_branch_id,
            'home_branch': membership.home_branch.name if membership.home_branch else None,
            'start_date': membership.start_date.isoformat(),
            'end_date': membership.end_date.isoformat() if membership.end_date else None,
        }
        if membership
        else None,
    }


def list_members(filters: dict, forced_branch_id: int | None = None) -> dict:
    branch_id = forced_branch_id if forced_branch_id is not None else filters['branch_id']
    result = repositories.member_page(
        page=filters['page'],
        per_page=filters['per_page'],
        search=filters['search'],
        account_status=filters['account_status'],
        branch_id=branch_id,
    )
    return {
        'items': [serialize_member(item) for item in result.items],
        'page': result.page,
        'per_page': result.per_page,
        'total': result.total,
        'pages': result.pages,
        'filters': {
            'search': filters['search'],
            'account_status': filters['account_status'],
            'branch_id': branch_id,
        },
    }


def get_member(member_id: int, forced_branch_id: int | None = None) -> dict:
    user = repositories.member_by_id(member_id)
    if user is None:
        raise LookupError('Member not found')
    if forced_branch_id is not None:
        branch_ids = {
            *(item.home_branch_id for item in user.memberships if item.home_branch_id is not None),
            user.member_profile.preferred_branch_id if user.member_profile else None,
        }
        if forced_branch_id not in branch_ids:
            raise LookupError('Member not found')
    return serialize_member(user)
