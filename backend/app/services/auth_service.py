import bcrypt
from sqlalchemy.exc import IntegrityError
from app.extensions import db
from werkzeug.security import check_password_hash

from app.models import User
from app.repositories import user_repository


def _hash_password(password: str) -> str:
    hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12))
    return hashed.decode('utf-8')


def _verify_password(password: str, password_hash: str) -> bool:
    if (
        password_hash.startswith('$2a$')
        or password_hash.startswith('$2b$')
        or password_hash.startswith('$2y$')
    ):
        return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))

    # Backward-compatible fallback for any legacy Werkzeug hashes.
    return check_password_hash(password_hash, password)


def register_user(email: str, full_name: str, password: str, role: str = 'member') -> User:
    full_name = full_name.strip()
    if len(full_name) < 2:
        raise ValueError('Full name must have at least 2 characters')
    if not 8 <= len(password) <= 128:
        raise ValueError('Password must have 8-128 characters')
    if role != 'member':
        raise ValueError('Public registration only creates members')
    if len(password.encode('utf-8')) > 72:
        raise ValueError('Password must be at most 72 UTF-8 bytes')
    email = email.strip().lower()
    existing = user_repository.get_user_by_email(email, include_deleted=True)
    if existing is not None:
        raise ValueError('Email is already registered')

    try:
        user = user_repository.create_user(
            email=email,
            full_name=full_name,
            password_hash=_hash_password(password),
            role=role,
        )
    except IntegrityError:
        db.session.rollback()
        raise ValueError('Email is already registered') from None
    return user


def authenticate_user(email: str, password: str) -> User | None:
    if len(password.encode('utf-8')) > 72:
        return None
    user = user_repository.get_user_by_email(email.strip().lower())
    if user is None:
        return None
    if not user.is_active or user.role not in (
        'member',
        'trainer',
        'branch_manager',
        'finance_admin',
        'super_admin',
    ):
        return None
    try:
        if not _verify_password(password, user.password_hash):
            return None
    except (ValueError, TypeError):
        return None
    return user
