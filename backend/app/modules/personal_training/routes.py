from flask import Blueprint, request
from flask_jwt_extended import current_user

from app.modules.personal_training.schemas import SessionBookingSchema
from app.modules.personal_training.services import (
    book_session,
    cancel_session,
    list_sessions,
    serialize_session,
)
from app.schemas import load_or_400
from app.services.authorization import role_required

bp = Blueprint('personal_training', __name__)


def register_routes(api_v1):
    api_v1.register_blueprint(bp)


@bp.get('/personal-training/sessions')
@role_required('member', 'trainer', 'branch_manager', 'super_admin')
def sessions():
    return {'items': list_sessions(current_user)}


@bp.post('/personal-training/sessions')
@role_required('member')
def book():
    payload, error = load_or_400(SessionBookingSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    try:
        return serialize_session(book_session(current_user.id, payload)), 201
    except ValueError as exc:
        return {'error': str(exc)}, 400


@bp.delete('/personal-training/sessions/<int:session_id>')
@role_required('member', 'trainer', 'branch_manager', 'super_admin')
def cancel(session_id: int):
    try:
        return serialize_session(cancel_session(session_id, current_user))
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except PermissionError as exc:
        return {'error': str(exc)}, 403
    except ValueError as exc:
        return {'error': str(exc)}, 400
