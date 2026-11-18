from pathlib import Path
from uuid import uuid4

from flask import current_app
from werkzeug.datastructures import FileStorage

from app.repositories import member_profile_repository


SUPPORTED_IMAGES = {
    'image/jpeg': ('jpg', lambda data: data.startswith(b'\xff\xd8\xff')),
    'image/png': ('png', lambda data: data.startswith(b'\x89PNG\r\n\x1a\n')),
    'image/webp': (
        'webp',
        lambda data: len(data) >= 12 and data[:4] == b'RIFF' and data[8:12] == b'WEBP',
    ),
}


def _upload_directory() -> Path:
    directory = Path(current_app.config['PROFILE_IMAGE_UPLOAD_DIR']).resolve()
    directory.mkdir(parents=True, exist_ok=True)
    return directory


def _safe_existing_path(filename: str | None) -> Path | None:
    if not filename:
        return None
    directory = _upload_directory()
    candidate = (directory / Path(filename).name).resolve()
    if candidate.parent != directory:
        return None
    return candidate


def profile_photo_path(user_id: int) -> Path | None:
    profile = member_profile_repository.get_by_user_id(user_id)
    path = _safe_existing_path(profile.photo_url if profile else None)
    return path if path and path.is_file() else None


def save_profile_photo(user_id: int, upload: FileStorage) -> str:
    profile = member_profile_repository.get_by_user_id(user_id)
    if profile is None:
        raise ValueError('Complete your member profile before uploading a photo')
    media_type = (upload.mimetype or '').lower()
    image_type = SUPPORTED_IMAGES.get(media_type)
    if image_type is None:
        raise ValueError('Choose a JPEG, PNG or WebP image')
    data = upload.read()
    if not data:
        raise ValueError('The selected image is empty')
    extension, signature_matches = image_type
    if not signature_matches(data):
        raise ValueError('The selected file is not a valid image')

    previous = _safe_existing_path(profile.photo_url)
    filename = f'{user_id}-{uuid4().hex}.{extension}'
    destination = _upload_directory() / filename
    destination.write_bytes(data)
    profile.photo_url = filename
    try:
        member_profile_repository.save(profile)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    if previous and previous != destination:
        previous.unlink(missing_ok=True)
    return filename


def delete_profile_photo(user_id: int) -> bool:
    profile = member_profile_repository.get_by_user_id(user_id)
    if profile is None or not profile.photo_url:
        return False
    previous = _safe_existing_path(profile.photo_url)
    profile.photo_url = None
    member_profile_repository.save(profile)
    if previous:
        previous.unlink(missing_ok=True)
    return True


def profile_photo_url(profile) -> str | None:
    if profile and profile.photo_url:
        version = int(profile.updated_at.timestamp()) if profile.updated_at else 0
        return f'/api/v1/members/me/profile-photo?v={version}'
    return None
