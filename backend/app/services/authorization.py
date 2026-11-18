from functools import wraps

from flask import abort
from flask_jwt_extended import current_user, jwt_required

ROLES = ('visitor', 'member', 'trainer', 'branch_manager', 'finance_admin', 'super_admin')


def role_required(*roles):
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapped(*args, **kwargs):
            if current_user.role not in roles:
                return {'error': 'Forbidden'}, 403
            return fn(*args, **kwargs)

        return wrapped

    return decorator


def require_branch(branch_id):
    if current_user.role != 'super_admin' and (
        current_user.role != 'branch_manager'
        or current_user.managed_branch_id is None
        or current_user.managed_branch_id != branch_id
    ):
        abort(403)


def require_payment_access(reference):
    from app.repositories.payment_repository import get_payment_by_reference

    payment = get_payment_by_reference(reference)
    if payment is None or (
        payment.user_id != current_user.id
        and current_user.role not in ('finance_admin', 'super_admin')
    ):
        abort(404)
    return payment
