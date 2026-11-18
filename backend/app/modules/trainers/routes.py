from flask import Blueprint, request
from flask_jwt_extended import current_user

from app.modules.trainers.schemas import AvailabilitySchema, TrainerProfileSchema
from app.modules.trainers.services import (
    replace_availability,
    serialize_trainer,
    trainer_for_user,
    update_profile,
)
from app.schemas import load_or_400
from app.services.authorization import role_required

bp = Blueprint('trainers', __name__)


def register_routes(api_v1):
    api_v1.register_blueprint(bp)


@bp.get('/trainer/profile')
@bp.get('/trainers/me/profile')
@role_required('trainer')
def profile():
    try:
        return serialize_trainer(trainer_for_user(current_user.id))
    except LookupError as exc:
        return {'error': str(exc)}, 404


@bp.put('/trainer/profile')
@bp.put('/trainers/me/profile')
@role_required('trainer')
def save_profile():
    payload, error = load_or_400(TrainerProfileSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    try:
        return serialize_trainer(update_profile(current_user.id, payload))
    except LookupError as exc:
        return {'error': str(exc)}, 404


@bp.put('/trainer/availability')
@bp.put('/trainers/me/availability')
@role_required('trainer')
def save_availability():
    payload, error = load_or_400(AvailabilitySchema(), request.get_json(silent=True) or {})
    if error:
        return error
    try:
        return serialize_trainer(replace_availability(current_user.id, payload['slots']))
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400
