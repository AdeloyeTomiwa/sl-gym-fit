from datetime import datetime

from app.extensions import db
from app.models import GuestPass


def create(**values):
    item = GuestPass(**values)
    db.session.add(item)
    db.session.commit()
    return item


def get_by_token_hash(token_hash: str):
    return GuestPass.query.filter_by(token_hash=token_hash).with_for_update().first()


def list_for_member(user_id: int):
    return (
        GuestPass.query.join(GuestPass.membership)
        .filter_by(user_id=user_id)
        .order_by(GuestPass.created_at.desc())
        .all()
    )


def list_for_branch(branch_id: int | None = None):
    query = GuestPass.query
    if branch_id is not None:
        query = query.filter_by(branch_id=branch_id)
    return query.order_by(GuestPass.created_at.desc()).all()


def count_created(membership_id: int, start: datetime, end: datetime) -> int:
    return GuestPass.query.filter(
        GuestPass.membership_id == membership_id,
        GuestPass.created_at >= start,
        GuestPass.created_at < end,
    ).count()


def save(item):
    db.session.commit()
    return item
