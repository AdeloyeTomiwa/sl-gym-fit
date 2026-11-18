from datetime import datetime, time, timedelta

from flask import has_request_context, request

from app.models import AuditLog
from app.repositories import audit_repository
from app.services.request_security import client_ip


def log_action(
    action: str,
    entity_type: str,
    entity_id: str,
    actor_user_id: int | None = None,
    metadata_json: dict | None = None,
) -> AuditLog:
    metadata = dict(metadata_json or {})
    if has_request_context():
        metadata['request'] = {
            'ip': client_ip(),
            'user_agent': request.headers.get('User-Agent', '')[:500],
            'method': request.method,
            'path': request.path,
        }
    return audit_repository.create_audit_log(
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        actor_user_id=actor_user_id,
        metadata_json=metadata or None,
    )


def list_recent_logs(limit: int = 200) -> list[AuditLog]:
    return audit_repository.list_audit_logs(per_page=limit).items


def audit_log_page(args):
    sort = (args.get('sort') or '-created_at').strip()
    if sort not in {'created_at', '-created_at'}:
        raise ValueError('Invalid audit sort')
    try:
        page = max(1, int(args.get('page', 1)))
        per_page = min(100, max(1, int(args.get('per_page', 50))))
        actor_user_id = int(args['actor_user_id']) if args.get('actor_user_id') else None
        start_date = (
            datetime.fromisoformat(args['date_from']).date() if args.get('date_from') else None
        )
        end_date = datetime.fromisoformat(args['date_to']).date() if args.get('date_to') else None
    except (TypeError, ValueError) as exc:
        raise ValueError('Invalid audit filter') from exc
    if start_date and end_date and end_date < start_date:
        raise ValueError('End date must be on or after start date')
    result = audit_repository.list_audit_logs(
        page=page,
        per_page=per_page,
        action=(args.get('action') or '').strip() or None,
        entity_type=(args.get('entity_type') or '').strip() or None,
        actor_user_id=actor_user_id,
        date_from=datetime.combine(start_date, time.min) if start_date else None,
        date_to=datetime.combine(end_date + timedelta(days=1), time.min) if end_date else None,
        sort=sort,
    )
    return {
        'items': [
            {
                'id': item.id,
                'actor_user_id': item.actor_user_id,
                'actor_name': item.actor.full_name if item.actor else 'System',
                'actor_email': item.actor.email if item.actor else None,
                'action': item.action,
                'entity_type': item.entity_type,
                'entity_id': item.entity_id,
                'metadata': item.metadata_json or {},
                'created_at': item.created_at.isoformat(),
            }
            for item in result.items
        ],
        'pagination': {
            'page': result.page,
            'per_page': result.per_page,
            'pages': result.pages,
            'total': result.total,
        },
    }
