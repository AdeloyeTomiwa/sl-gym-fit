from datetime import datetime, time, timedelta, timezone

from app.repositories import payment_repository
from app.services.paystack_service import PaystackClient

PAYMENT_STATUSES = {'pending', 'paid', 'failed', 'abandoned', 'refunded'}
PAYMENT_SORTS = {'created_at', '-created_at', 'amount_kobo', '-amount_kobo', 'status', '-status'}


def _serialize(payment):
    invoice = payment.invoice
    receipt = payment.receipt
    return {
        'id': payment.id,
        'reference': payment.paystack_reference,
        'status': payment.status,
        'amount_kobo': payment.amount_kobo,
        'currency': payment.currency,
        'membership_action': payment.membership_action,
        'billing_email': payment.billing_email,
        'created_at': payment.created_at.isoformat(),
        'paid_at': payment.paid_at.isoformat() if payment.paid_at else None,
        'verified_at': payment.verified_at.isoformat() if payment.verified_at else None,
        'member': {
            'id': payment.user.id,
            'name': payment.user.full_name,
            'email': payment.user.email,
        },
        'plan': {'id': payment.plan.id, 'name': payment.plan.name},
        'branch': (
            {'id': payment.home_branch.id, 'name': payment.home_branch.name}
            if payment.home_branch
            else None
        ),
        'invoice': (
            {
                'id': invoice.id,
                'number': invoice.invoice_number,
                'status': invoice.status,
                'issued_at': invoice.issued_at.isoformat() if invoice.issued_at else None,
                'paid_at': invoice.paid_at.isoformat() if invoice.paid_at else None,
                'line_items': invoice.line_items,
            }
            if invoice
            else None
        ),
        'receipt_number': receipt.receipt_number if receipt else None,
        'activated_membership_id': payment.activated_membership_id,
    }


def _filters(args):
    status = (args.get('status') or '').strip().lower() or None
    if status and status not in PAYMENT_STATUSES:
        raise ValueError('Invalid payment status')
    sort = (args.get('sort') or '-created_at').strip()
    if sort not in PAYMENT_SORTS:
        raise ValueError('Invalid payment sort')
    try:
        branch_id = int(args['branch_id']) if args.get('branch_id') else None
        page = max(1, int(args.get('page', 1)))
        per_page = min(100, max(1, int(args.get('per_page', 25))))
        start = datetime.fromisoformat(args['date_from']).date() if args.get('date_from') else None
        end = datetime.fromisoformat(args['date_to']).date() if args.get('date_to') else None
    except (TypeError, ValueError) as exc:
        raise ValueError('Invalid finance filter') from exc
    if start and end and end < start:
        raise ValueError('End date must be on or after start date')
    return {
        'status': status,
        'branch_id': branch_id,
        'date_from': datetime.combine(start, time.min, timezone.utc) if start else None,
        'date_to': datetime.combine(end + timedelta(days=1), time.min, timezone.utc)
        if end
        else None,
        'search': (args.get('search') or '').strip() or None,
        'page': page,
        'per_page': per_page,
        'sort': sort,
    }


def finance_payments(args):
    filters = _filters(args)
    page = payment_repository.list_finance_payments(**filters)
    summary_filters = {
        key: value for key, value in filters.items() if key not in ('page', 'per_page', 'sort')
    }
    return {
        'items': [_serialize(item) for item in page.items],
        'summary': payment_repository.finance_summary(**summary_filters),
        'pagination': {
            'page': page.page,
            'per_page': page.per_page,
            'pages': page.pages,
            'total': page.total,
        },
    }


def finance_payment_detail(payment_id: int):
    payment = payment_repository.get_payment_by_id(payment_id)
    return _serialize(payment) if payment else None


def refund_payment(payment_id: int):
    payment = payment_repository.get_payment_by_id(payment_id)
    if payment is None:
        raise LookupError('Payment not found')
    if payment.status == 'refunded':
        return payment, False
    if payment.status != 'paid':
        raise ValueError('Only paid transactions can be refunded')
    payload = PaystackClient().refund_transaction(payment.paystack_reference, payment.amount_kobo)
    return payment_repository.mark_refunded(payment, payload), True
