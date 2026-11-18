from sqlalchemy import func
from app.extensions import db
from app.models import User


def get_user_by_email(email: str, include_deleted: bool = False) -> User | None:
    query = User.query.filter(func.lower(User.email) == email.strip().lower())
    if not include_deleted:
        query = query.filter_by(deleted_at=None)
    return query.first()


def get_user_by_id(user_id: int) -> User | None:
    return User.query.filter_by(id=user_id, deleted_at=None).first()


def create_user(email: str, full_name: str, password_hash: str, role: str) -> User:
    user = User(email=email, full_name=full_name, password_hash=password_hash, role=role)
    db.session.add(user)
    db.session.commit()
    return user


def count_members() -> int:
    return User.query.filter_by(role='member', deleted_at=None).count()
