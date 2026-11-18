from datetime import datetime, timedelta, timezone
from uuid import uuid4

from app.models import Payment, PaymentReceipt
from app.repositories import (
    invoice_repository,
    membership_repository,
    payment_repository,
    receipt_repository,
    user_repository,
)
from app.services.paystack_service import PaystackClient
from app.services.notification_service import notify_event


def _activate_membership_and_issue_receipt(payment: Payment) -> PaymentReceipt:
    now = datetime.now(timezone.utc)
    invoice = invoice_repository.get_by_payment(payment)
    if invoice is None:
        invoice = invoice_repository.create_for_payment(payment)
    existing_receipt = receipt_repository.get_receipt_by_payment_id(payment.id)
    if existing_receipt is not None:
        return existing_receipt

    membership = None
    source = payment.source_membership
    if payment.membership_action == 'purchase':
        membership = membership_repository.get_active_membership_by_user_and_plan(
            user_id=payment.user_id,
            plan_id=payment.plan_id,
            now=now,
        )
    elif source is None or source.user_id != payment.user_id:
        raise ValueError('Membership action is missing its source membership')

    if payment.membership_action == 'renewal':
        source_end = source.end_date
        if source_end is not None and source_end.tzinfo is None:
            source_end = source_end.replace(tzinfo=timezone.utc)
        start_date = max(source_end or now, now)
        membership = membership_repository.create_membership(
            user_id=payment.user_id,
            plan_id=payment.plan_id,
            status='active' if start_date <= now else 'pending',
            home_branch_id=payment.home_branch_id,
            start_date=start_date,
            end_date=start_date + timedelta(days=payment.plan.duration_days),
        )
    elif payment.membership_action == 'plan_change':
        source.status = 'cancelled'
        membership_repository.save_membership(source)
        membership = membership_repository.create_membership(
            user_id=payment.user_id,
            plan_id=payment.plan_id,
            status='active',
            home_branch_id=payment.home_branch_id,
            start_date=now,
            end_date=now + timedelta(days=payment.plan.duration_days),
        )
    elif membership is None:
        membership = membership_repository.create_membership(
            user_id=payment.user_id,
            plan_id=payment.plan_id,
            status='active',
            home_branch_id=payment.home_branch_id,
            start_date=now,
            end_date=now + timedelta(days=payment.plan.duration_days),
        )

    payment_repository.mark_membership_activated(
        payment=payment,
        membership_id=membership.id,
        activated_at=now,
    )
    invoice_repository.mark_paid(invoice, membership.id, now)

    receipt_number = f'RCPT-{payment.id}-{uuid4().hex[:8].upper()}'
    return receipt_repository.create_receipt(
        payment_id=payment.id,
        receipt_number=receipt_number,
        issued_to_user_id=payment.user_id,
        payload_json={
            'payment_reference': payment.paystack_reference,
            'amount_kobo': payment.amount_kobo,
            'currency': payment.currency,
            'plan_id': payment.plan_id,
            'membership_id': membership.id,
            'invoice_number': invoice.invoice_number,
            'issued_at': now.isoformat(),
        },
    )


def initialize_payment(
    user_id: int,
    plan_id: int,
    branch_id: int | None = None,
    billing_email: str | None = None,
    membership_action: str = 'purchase',
    source_membership_id: int | None = None,
) -> tuple[Payment, str]:
    user = user_repository.get_user_by_id(user_id)
    if user is None:
        raise ValueError('User not found')
    plan = membership_repository.get_membership_plan(plan_id)
    if plan is None:
        raise ValueError('Membership plan not found')

    if branch_id is not None:
        from app.repositories import branch_repository, member_profile_repository

        branch = branch_repository.get_branch_by_id(branch_id)
        if branch is None:
            raise ValueError('Branch not found')
        profile = member_profile_repository.get_by_user_id(user_id)
        if profile is None:
            raise ValueError('Complete your member information before payment')
        if profile.preferred_branch_id != branch_id:
            raise ValueError('Selected branch does not match your member profile')
        if plan.branch_scope != 'all' and branch_id not in {item.id for item in plan.branches}:
            raise ValueError('Membership plan does not include this branch')

    client = PaystackClient()
    checkout_email = (billing_email or user.email).strip().lower()
    total_kobo = plan.price_kobo + (plan.joining_fee_kobo if membership_action == 'purchase' else 0)
    response = client.initialize_transaction(
        email=checkout_email,
        amount_kobo=total_kobo,
        metadata={
            'user_id': user_id,
            'plan_id': plan_id,
            'branch_id': branch_id,
            'membership_action': membership_action,
            'source_membership_id': source_membership_id,
        },
    )

    reference = response.get('reference')
    if not reference:
        raise ValueError('Failed to initialize payment')

    payment = payment_repository.create_payment(
        user_id=user_id,
        plan_id=plan_id,
        amount_kobo=total_kobo,
        paystack_reference=reference,
        paystack_access_code=response.get('access_code'),
        home_branch_id=branch_id,
        billing_email=checkout_email,
        membership_action=membership_action,
        source_membership_id=source_membership_id,
    )
    invoice_repository.create_for_payment(payment)

    return payment, response.get('authorization_url', '')


def verify_payment(reference: str) -> Payment:
    payment = payment_repository.get_payment_by_reference(reference)
    if payment is None:
        raise ValueError('Payment not found')
    if payment.status == 'paid':
        _activate_membership_and_issue_receipt(payment)
        return payment

    previous_status = payment.status
    client = PaystackClient()
    verified = client.verify_transaction(reference)
    status = str(verified.get('status', '')).lower()

    verified_reference = verified.get('reference')
    if verified_reference != payment.paystack_reference:
        payment_repository.mark_payment_status(payment=payment, status='failed')
        raise ValueError('Payment reference mismatch during verification')

    verified_amount = verified.get('amount')
    if verified_amount not in (None, payment.amount_kobo):
        payment_repository.mark_payment_status(payment=payment, status='failed')
        raise ValueError('Payment amount mismatch during verification')

    verified_currency = str(verified.get('currency', payment.currency)).upper()
    if verified_currency != payment.currency:
        payment_repository.mark_payment_status(payment=payment, status='failed')
        raise ValueError('Payment currency mismatch during verification')

    if status == 'success':
        paid_at = datetime.now(timezone.utc)
        payment_repository.mark_payment_verified(
            payment=payment,
            verification_payload_json=verified,
            paid_at=paid_at,
        )
        _activate_membership_and_issue_receipt(payment)
    elif status in ('ongoing', 'pending', 'processing', 'queued'):
        payment_repository.mark_payment_status(payment=payment, status='pending')
    elif status == 'abandoned':
        payment_repository.mark_payment_status(payment=payment, status='abandoned')
    else:
        payment_repository.mark_payment_status(payment=payment, status='failed')

    if payment.status != previous_status:
        if payment.status == 'paid':
            notify_event(
                payment.user_id,
                'Payment successful',
                f'Payment {payment.paystack_reference} for '
                f'{payment.currency} {payment.amount_kobo / 100:,.2f} was successful. '
                'Your invoice and receipt are ready.',
            )
        elif payment.status in ('failed', 'abandoned'):
            notify_event(
                payment.user_id,
                'Payment unsuccessful',
                f'Payment {payment.paystack_reference} was {payment.status}. '
                'Your membership was not activated. You can try again.',
            )

    return payment


def get_receipt_for_reference(reference: str) -> PaymentReceipt | None:
    payment = payment_repository.get_payment_by_reference(reference)
    if payment is None:
        return None
    return receipt_repository.get_receipt_by_payment_id(payment.id)


def get_invoice_for_reference(reference: str):
    payment = payment_repository.get_payment_by_reference(reference)
    return payment.invoice if payment is not None else None
