from datetime import datetime

from sqlalchemy import func, or_

from app.extensions import db
from app.models import Payment, User


def _finance_query(status=None, branch_id=None, date_from=None, date_to=None, search=None):
    query = Payment.query
    if status:
        query = query.filter(Payment.status == status)
    if branch_id is not None:
        query = query.filter(Payment.home_branch_id == branch_id)
    if date_from:
        query = query.filter(Payment.created_at >= date_from)
    if date_to:
        query = query.filter(Payment.created_at < date_to)
    if search:
        term = f'%{search.strip()}%'
        query = query.join(Payment.user).filter(
            or_(
                Payment.paystack_reference.ilike(term),
                Payment.billing_email.ilike(term),
                Payment.user.has(User.email.ilike(term)),
                Payment.user.has(User.full_name.ilike(term)),
            )
        )
    return query


def list_finance_payments(**filters):
    page = filters.pop('page', 1)
    per_page = filters.pop('per_page', 25)
    sort = filters.pop('sort', '-created_at')
    field_name = sort.removeprefix('-')
    field = {
        'created_at': Payment.created_at,
        'amount_kobo': Payment.amount_kobo,
        'status': Payment.status,
    }[field_name]
    ordering = field.desc() if sort.startswith('-') else field.asc()
    return (
        _finance_query(**filters)
        .order_by(ordering, Payment.id.desc())
        .paginate(page=page, per_page=per_page, error_out=False)
    )


def finance_summary(**filters) -> dict:
    query = _finance_query(**filters)
    grouped = dict(
        query.with_entities(Payment.status, func.count(Payment.id)).group_by(Payment.status).all()
    )
    paid = (
        query.with_entities(func.coalesce(func.sum(Payment.amount_kobo), 0))
        .filter(Payment.status == 'paid')
        .scalar()
    )
    refunded = (
        query.with_entities(func.coalesce(func.sum(Payment.amount_kobo), 0))
        .filter(Payment.status == 'refunded')
        .scalar()
    )
    return {
        'transaction_count': sum(int(value) for value in grouped.values()),
        'paid_count': int(grouped.get('paid', 0)),
        'failed_count': int(grouped.get('failed', 0)),
        'pending_count': int(grouped.get('pending', 0)),
        'refunded_count': int(grouped.get('refunded', 0)),
        'gross_revenue_kobo': int(paid or 0),
        'refunded_kobo': int(refunded or 0),
    }


def create_payment(
    user_id: int,
    plan_id: int,
    amount_kobo: int,
    paystack_reference: str,
    paystack_access_code: str | None,
    home_branch_id: int | None = None,
    billing_email: str | None = None,
    membership_action: str = 'purchase',
    source_membership_id: int | None = None,
    status: str = 'pending',
) -> Payment:
    payment = Payment(
        user_id=user_id,
        plan_id=plan_id,
        amount_kobo=amount_kobo,
        currency='NGN',
        status=status,
        paystack_reference=paystack_reference,
        paystack_access_code=paystack_access_code,
        home_branch_id=home_branch_id,
        billing_email=billing_email,
        membership_action=membership_action,
        source_membership_id=source_membership_id,
    )
    db.session.add(payment)
    db.session.commit()
    return payment


def get_payment_by_reference(reference: str) -> Payment | None:
    return Payment.query.filter_by(paystack_reference=reference).first()


def get_payment_by_id(payment_id: int) -> Payment | None:
    return db.session.get(Payment, payment_id)


def get_latest_payment_for_user(user_id: int) -> Payment | None:
    return Payment.query.filter_by(user_id=user_id).order_by(Payment.id.desc()).first()


def list_recent_payments_for_user(user_id: int, limit: int = 3) -> list[Payment]:
    return (
        Payment.query.filter_by(user_id=user_id)
        .order_by(Payment.created_at.desc())
        .limit(limit)
        .all()
    )


def list_pending_before(cutoff: datetime, limit: int = 100) -> list[Payment]:
    return (
        Payment.query.filter(Payment.status == 'pending', Payment.created_at <= cutoff)
        .order_by(Payment.created_at.asc())
        .limit(limit)
        .all()
    )


def total_paid_for_user_kobo(user_id: int) -> int:
    value = (
        Payment.query.with_entities(func.coalesce(func.sum(Payment.amount_kobo), 0))
        .filter_by(user_id=user_id, status='paid')
        .scalar()
    )
    return int(value or 0)


def mark_payment_status(payment: Payment, status: str, paid_at: datetime | None = None) -> Payment:
    payment.status = status
    if paid_at is not None:
        payment.paid_at = paid_at
    db.session.commit()
    return payment


def mark_refunded(payment: Payment, refund_payload: dict) -> Payment:
    previous = payment.verification_payload_json or {}
    payment.status = 'refunded'
    payment.verification_payload_json = {**previous, 'refund': refund_payload}
    if payment.invoice is not None:
        payment.invoice.status = 'void'
    db.session.commit()
    return payment


def mark_payment_verified(
    payment: Payment, verification_payload_json: dict, paid_at: datetime
) -> Payment:
    payment.status = 'paid'
    payment.paid_at = paid_at
    payment.verified_at = paid_at
    payment.verification_payload_json = verification_payload_json
    db.session.commit()
    return payment


def mark_membership_activated(
    payment: Payment, membership_id: int, activated_at: datetime
) -> Payment:
    payment.activated_membership_id = membership_id
    payment.membership_activated_at = activated_at
    db.session.commit()
    return payment


def count_paid_transactions() -> int:
    return Payment.query.filter_by(status='paid').count()


def total_paid_revenue_kobo() -> int:
    value = (
        Payment.query.with_entities(func.coalesce(func.sum(Payment.amount_kobo), 0))
        .filter_by(status='paid')
        .scalar()
    )
    return int(value or 0)
