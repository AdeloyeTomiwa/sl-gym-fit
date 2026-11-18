from datetime import datetime, timezone
import hashlib
import json

from app.extensions import db
from app.models import WebhookEvent


def _payload_hash(payload_json: dict) -> str:
    canonical = json.dumps(payload_json, sort_keys=True, separators=(',', ':'))
    return hashlib.sha256(canonical.encode('utf-8')).hexdigest()


def build_event_key(provider: str, payload_json: dict) -> str:
    event_type = str(payload_json.get('event', 'unknown'))
    data = payload_json.get('data', {})

    provider_event_id = data.get('id')
    if provider_event_id is not None:
        return f'{provider}:{event_type}:id:{provider_event_id}'

    reference = data.get('reference')
    if reference:
        return f'{provider}:{event_type}:reference:{reference}'

    return f'{provider}:{event_type}:hash:{_payload_hash(payload_json)}'


def create_or_get_webhook_event(
    provider: str,
    event_type: str,
    signature: str | None,
    payload_json: dict,
    event_key: str,
) -> tuple[WebhookEvent, bool]:
    existing = WebhookEvent.query.filter_by(event_key=event_key).first()
    if existing is not None:
        return existing, False

    event = WebhookEvent(
        provider=provider,
        event_type=event_type,
        event_key=event_key,
        payload_hash=_payload_hash(payload_json),
        signature=signature,
        payload_json=payload_json,
        status='received',
    )
    db.session.add(event)
    db.session.commit()
    return event, True


def mark_webhook_processing(event: WebhookEvent) -> WebhookEvent:
    event.status = 'processing'
    db.session.commit()
    return event


def mark_webhook_processed(event: WebhookEvent) -> WebhookEvent:
    event.status = 'processed'
    event.processed_at = datetime.now(timezone.utc)
    db.session.commit()
    return event


def mark_webhook_failed(event: WebhookEvent, error_message: str) -> WebhookEvent:
    event.status = 'failed'
    event.error_message = error_message[:500]
    db.session.commit()
    return event
