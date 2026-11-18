from flask import Blueprint, request, send_file
from flask_jwt_extended import current_user

from app.modules.members.schemas import MemberDirectoryQuerySchema
from app.modules.members.services import get_member, list_members
from app.modules.members.profile_photos import (
    delete_profile_photo,
    profile_photo_path,
    profile_photo_url,
    save_profile_photo,
)
from app.repositories import member_profile_repository
from app.schemas import load_or_400
from app.services.audit_service import log_action
from app.services.authorization import role_required

bp = Blueprint('members', __name__)


@bp.get('/members')
@role_required('super_admin', 'branch_manager')
def member_directory():
    filters, error = load_or_400(MemberDirectoryQuerySchema(), request.args)
    if error:
        return error
    forced_branch_id = (
        current_user.managed_branch_id if current_user.role == 'branch_manager' else None
    )
    return list_members(filters, forced_branch_id)


@bp.get('/members/<int:member_id>')
@role_required('super_admin', 'branch_manager')
def member_detail(member_id: int):
    forced_branch_id = (
        current_user.managed_branch_id if current_user.role == 'branch_manager' else None
    )
    try:
        return get_member(member_id, forced_branch_id)
    except LookupError as exc:
        return {'error': str(exc)}, 404


@bp.post('/members/me/profile-photo')
@role_required('member')
def upload_member_profile_photo():
    upload = request.files.get('photo')
    if upload is None:
        return {'error': 'Choose a profile photo to upload'}, 400
    try:
        save_profile_photo(current_user.id, upload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    profile = member_profile_repository.get_by_user_id(current_user.id)
    log_action('member.profile_photo_uploaded', 'member_profile', str(profile.id), current_user.id)
    return {'photo_url': profile_photo_url(profile)}, 200


@bp.get('/members/me/profile-photo')
@role_required('member')
def get_member_profile_photo():
    path = profile_photo_path(current_user.id)
    if path is None:
        return {'error': 'Profile photo not found'}, 404
    return send_file(path, conditional=True, max_age=0)


@bp.delete('/members/me/profile-photo')
@role_required('member')
def remove_member_profile_photo():
    removed = delete_profile_photo(current_user.id)
    profile = member_profile_repository.get_by_user_id(current_user.id)
    if removed and profile:
        log_action(
            'member.profile_photo_deleted', 'member_profile', str(profile.id), current_user.id
        )
    return {'photo_url': None}, 200


def register_routes(api_v1: Blueprint) -> None:
    api_v1.register_blueprint(bp)
