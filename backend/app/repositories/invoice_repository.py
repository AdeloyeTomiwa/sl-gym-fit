from datetime import datetime, timezone
from uuid import uuid4

from app.extensions import db
from app.models import Invoice, Payment


def get_by_payment(payment: Payment) -> Invoice | None:
    return payment.invoice


def create_for_payment(payment: Payment) -> Invoice:
    now = datetime.now(timezone.utc)
    invoice = Invoice(
        invoice_number=f'INV-{payment.id}-{uuid4().hex[:8].upper()}',
        user_id=payment.user_id,
        amount_kobo=payment.amount_kobo,
        currency=payment.currency,
        status='issued',
        issued_at=now,
        due_at=now,
        line_items={
            'plan': {
                'name': payment.plan.name,
                'amount_kobo': payment.plan.price_kobo,
            },
            'joining_fee': {'amount_kobo': payment.plan.joining_fee_kobo},
        },
    )
    payment.invoice = invoice
    db.session.add(invoice)
    db.session.commit()
    return invoice


def mark_paid(invoice: Invoice, membership_id: int, paid_at: datetime) -> Invoice:
    invoice.status = 'paid'
    invoice.membership_id = membership_id
    invoice.paid_at = paid_at
    db.session.commit()
    return invoice
