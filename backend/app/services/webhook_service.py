from app.repositories import webhook_repository
from app.services.payment_service import verify_payment


def handle_paystack_event(signature: str | None, payload: dict) -> tuple[int, bool, str]:
    event_key = webhook_repository.build_event_key(provider='paystack', payload_json=payload)

    event, created = webhook_repository.create_or_get_webhook_event(
        provider='paystack',
        event_type=payload['event'],
        signature=signature,
        payload_json=payload,
        event_key=event_key,
    )

    if not created and event.status == 'processed':
        return event.id, True, 'duplicate_processed'

    if not created and event.status == 'processing':
        return event.id, True, 'duplicate_processing'

    webhook_repository.mark_webhook_processing(event)

    try:
        if payload.get('event') == 'charge.success':
            reference = (payload.get('data') or {}).get('reference')
            if not reference:
                raise ValueError('Missing payment reference in charge.success webhook')

            verify_payment(reference=reference)

        webhook_repository.mark_webhook_processed(event)
        return event.id, False, 'processed'
    except Exception as exc:
        webhook_repository.mark_webhook_failed(event, error_message=str(exc))
        return event.id, False, 'failed'
