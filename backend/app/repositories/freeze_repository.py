from app.extensions import db
from app.models import FreezeRequest


def list_for_user(user_id: int) -> list[FreezeRequest]:
    return (
        FreezeRequest.query.join(FreezeRequest.membership)
        .filter_by(user_id=user_id)
        .order_by(FreezeRequest.id.desc())
        .all()
    )


def get_by_id(request_id: int) -> FreezeRequest | None:
    return db.session.get(FreezeRequest, request_id, with_for_update=True)


def list_pending(branch_id: int | None = None) -> list[FreezeRequest]:
    query = FreezeRequest.query.join(FreezeRequest.membership).filter(
        FreezeRequest.status == 'pending'
    )
    if branch_id is not None:
        from app.models import Membership

        query = query.filter(Membership.home_branch_id == branch_id)
    return query.order_by(FreezeRequest.id.asc()).all()


def list_all(branch_id: int | None = None) -> list[FreezeRequest]:
    query = FreezeRequest.query.join(FreezeRequest.membership)
    if branch_id is not None:
        from app.models import Membership

        query = query.filter(Membership.home_branch_id == branch_id)
    return query.order_by(FreezeRequest.id.desc()).all()


def pending_for_membership(membership_id: int) -> FreezeRequest | None:
    return FreezeRequest.query.filter_by(membership_id=membership_id, status='pending').first()


def create(membership_id: int, start_date, end_date, reason: str | None) -> FreezeRequest:
    record = FreezeRequest(
        membership_id=membership_id,
        start_date=start_date,
        end_date=end_date,
        reason=reason,
        status='pending',
    )
    db.session.add(record)
    db.session.commit()
    return record


def save(record: FreezeRequest) -> FreezeRequest:
    db.session.add(record)
    db.session.commit()
    return record
