from app.extensions import db
from datetime import datetime

from app.models import AuditLog


def create_audit_log(
    action: str,
    entity_type: str,
    entity_id: str,
    actor_user_id: int | None = None,
    metadata_json: dict | None = None,
) -> AuditLog:
    entry = AuditLog(
        actor_user_id=actor_user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        metadata_json=metadata_json,
    )
    db.session.add(entry)
    db.session.commit()
    return entry


def list_audit_logs(
    page: int = 1,
    per_page: int = 50,
    action: str | None = None,
    entity_type: str | None = None,
    actor_user_id: int | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    sort: str = '-created_at',
):
    query = AuditLog.query
    if action:
        query = query.filter(AuditLog.action.ilike(f'%{action}%'))
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if actor_user_id is not None:
        query = query.filter(AuditLog.actor_user_id == actor_user_id)
    if date_from:
        query = query.filter(AuditLog.created_at >= date_from)
    if date_to:
        query = query.filter(AuditLog.created_at < date_to)
    ordering = AuditLog.created_at.desc() if sort.startswith('-') else AuditLog.created_at.asc()
    return query.order_by(ordering, AuditLog.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
