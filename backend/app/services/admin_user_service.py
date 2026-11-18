from app.extensions import db
from app.models import AuthSession, Branch, User


def update_user_access(user_id: int, actor_user_id: int, changes: dict) -> tuple[User, dict]:
    user = db.session.get(User, user_id)
    if user is None or user.deleted_at is not None:
        raise LookupError('User not found')
    if user.id == actor_user_id and (
        changes.get('is_active') is False or ('role' in changes and changes['role'] != user.role)
    ):
        raise ValueError('You cannot suspend or change your own administrative role')
    if not changes:
        raise ValueError('At least one access field is required')
    branch_id = changes.get('managed_branch_id', user.managed_branch_id)
    next_role = changes.get('role', user.role)
    if branch_id is not None and db.session.get(Branch, branch_id) is None:
        raise ValueError('Managed branch not found')
    if next_role == 'branch_manager' and branch_id is None:
        raise ValueError('Branch managers require a managed branch')
    if next_role != 'branch_manager':
        branch_id = None
    previous = {
        'role': user.role,
        'is_active': user.is_active,
        'managed_branch_id': user.managed_branch_id,
    }
    user.role = next_role
    user.is_active = changes.get('is_active', user.is_active)
    user.managed_branch_id = branch_id
    if previous['role'] != user.role or previous['is_active'] != user.is_active:
        AuthSession.query.filter_by(user_id=user.id, revoked=False).update(
            {'revoked': True}, synchronize_session=False
        )
    db.session.commit()
    return user, previous


def serialize_user_access(user: User) -> dict:
    return {
        'id': user.id,
        'email': user.email,
        'full_name': user.full_name,
        'role': user.role,
        'is_active': user.is_active,
        'managed_branch_id': user.managed_branch_id,
    }
