"""Staff account administration for super administrators.

Public registration only ever creates members; staff accounts are created here
by an existing super administrator, so no shell access is needed.
"""

from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Branch, Trainer, User
from app.services.auth_service import _hash_password

STAFF_ROLES = ('trainer', 'branch_manager', 'finance_admin', 'super_admin')


def serialize_staff(user: User) -> dict:
    branch_id = user.managed_branch_id
    if user.role == 'trainer' and user.trainer_profile is not None:
        branch_id = user.trainer_profile.branch_id
    branch = db.session.get(Branch, branch_id) if branch_id else None
    return {
        'id': user.id,
        'email': user.email,
        'full_name': user.full_name,
        'role': user.role,
        'is_active': user.is_active,
        'branch_id': branch_id,
        'branch_name': branch.name if branch else None,
        'created_at': user.created_at.isoformat() if user.created_at else None,
    }


def list_staff() -> list[dict]:
    users = (
        User.query.filter(User.role.in_(STAFF_ROLES), User.deleted_at.is_(None))
        .order_by(User.full_name.asc())
        .all()
    )
    return [serialize_staff(user) for user in users]


def create_staff(
    full_name: str,
    email: str,
    password: str,
    role: str,
    branch_id: int | None = None,
) -> User:
    full_name = full_name.strip()
    email = email.strip().lower()
    if role not in STAFF_ROLES:
        raise ValueError('Choose a staff role')
    if len(full_name) < 2:
        raise ValueError('Full name must have at least 2 characters')
    if not 8 <= len(password) <= 128:
        raise ValueError('Password must have 8-128 characters')
    if len(password.encode('utf-8')) > 72:
        raise ValueError('Password must be at most 72 UTF-8 bytes')
    branch = None
    if branch_id is not None:
        branch = db.session.get(Branch, branch_id)
        if branch is None or branch.deleted_at is not None:
            raise ValueError('Branch not found')
    if role == 'branch_manager' and branch is None:
        raise ValueError('Branch managers need a branch')
    if User.query.filter_by(email=email).first() is not None:
        raise ValueError('An account with this email already exists')

    user = User(
        email=email,
        full_name=full_name,
        password_hash=_hash_password(password),
        role=role,
        managed_branch_id=branch.id if role == 'branch_manager' and branch else None,
        is_active=True,
    )
    db.session.add(user)
    try:
        db.session.flush()
        if role == 'trainer':
            db.session.add(
                Trainer(
                    user_id=user.id,
                    branch_id=branch.id if branch else None,
                    specialties=[],
                    certifications=[],
                    status='active',
                )
            )
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise ValueError('An account with this email already exists') from None
    return user
