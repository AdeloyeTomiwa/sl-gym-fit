from flask import Blueprint, request
from flask_jwt_extended import current_user

from app.modules.guest_passes.schemas import GuestPassCreateSchema, GuestPassUseSchema
from app.modules.guest_passes.services import (
    admin_guest_passes,
    create_guest_pass,
    member_guest_passes,
    serialize_guest_pass,
    use_guest_pass,
)
from app.schemas import load_or_400
from app.services.authorization import require_branch, role_required

bp = Blueprint('guest_passes', __name__)


def register_routes(api_v1):
    api_v1.register_blueprint(bp)


@bp.get('/guest-passes/me')
@role_required('member')
def mine():
    return member_guest_passes(current_user.id)


@bp.post('/guest-passes')
@role_required('member')
def create():
    payload, error = load_or_400(GuestPassCreateSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    try:
        return create_guest_pass(current_user.id, payload), 201
    except ValueError as exc:
        return {'error': str(exc)}, 400


@bp.get('/admin/guest-passes')
@bp.get('/guest-passes')
@role_required('super_admin', 'branch_manager')
def admin_list():
    requested = request.args.get('branch_id', type=int)
    branch_id = (
        current_user.managed_branch_id if current_user.role == 'branch_manager' else requested
    )
    if current_user.role == 'branch_manager' and branch_id is None:
        return {'error': 'No managed branch is assigned'}, 403
    if branch_id is not None:
        require_branch(branch_id)
    return {'items': admin_guest_passes(branch_id)}


@bp.post('/admin/guest-passes/use')
@bp.post('/guest-passes/redemptions')
@role_required('super_admin', 'branch_manager')
def redeem():
    payload, error = load_or_400(GuestPassUseSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    require_branch(payload['branch_id'])
    try:
        return serialize_guest_pass(use_guest_pass(payload['token'], payload['branch_id']))
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400
