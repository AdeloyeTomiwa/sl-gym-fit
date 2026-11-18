from datetime import datetime, timezone

from app.extensions import db
from app.models import PaymentReceipt


def get_receipt_by_payment_id(payment_id: int) -> PaymentReceipt | None:
    return PaymentReceipt.query.filter_by(payment_id=payment_id).first()


def get_receipt_by_reference_number(receipt_number: str) -> PaymentReceipt | None:
    return PaymentReceipt.query.filter_by(receipt_number=receipt_number).first()


def create_receipt(
    payment_id: int, receipt_number: str, issued_to_user_id: int, payload_json: dict
) -> PaymentReceipt:
    receipt = PaymentReceipt(
        payment_id=payment_id,
        receipt_number=receipt_number,
        issued_to_user_id=issued_to_user_id,
        payload_json=payload_json,
        issued_at=datetime.now(timezone.utc),
    )
    db.session.add(receipt)
    db.session.commit()
    return receipt
