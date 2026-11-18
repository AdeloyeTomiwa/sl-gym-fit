from io import BytesIO

from app.extensions import db
from app.models import MemberProfile, User


def _member_with_profile(client):
    registered = client.post(
        '/api/v1/auth/register',
        json={
            'email': 'photo.member@example.com',
            'full_name': 'Photo Member',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    user = db.session.get(User, registered.get_json()['id'])
    db.session.add(MemberProfile(user_id=user.id, membership_number='SLG-PHOTO'))
    db.session.commit()
    login = client.post(
        '/api/v1/auth/login',
        json={'email': user.email, 'password': 'securepass123'},
    )
    return user, {'Authorization': f'Bearer {login.get_json()["access_token"]}'}


def test_member_can_upload_read_and_delete_own_profile_photo(client, app, tmp_path):
    app.config['PROFILE_IMAGE_UPLOAD_DIR'] = str(tmp_path / 'profile-images')
    user, headers = _member_with_profile(client)
    png = b'\x89PNG\r\n\x1a\n' + b'safe-test-image'

    uploaded = client.post(
        '/api/v1/members/me/profile-photo',
        data={'photo': (BytesIO(png), 'member.png', 'image/png')},
        content_type='multipart/form-data',
        headers=headers,
    )
    assert uploaded.status_code == 200
    assert uploaded.get_json()['photo_url'].startswith('/api/v1/members/me/profile-photo?v=')
    profile = MemberProfile.query.filter_by(user_id=user.id).first()
    stored_path = tmp_path / 'profile-images' / profile.photo_url
    assert stored_path.read_bytes() == png

    session = client.get('/api/v1/auth/me', headers=headers)
    assert session.get_json()['user']['photo_url'].startswith('/api/v1/members/me/profile-photo?v=')
    image = client.get('/api/v1/members/me/profile-photo', headers=headers)
    assert image.status_code == 200
    assert image.data == png
    assert image.content_type == 'image/png'
    image.close()

    removed = client.delete('/api/v1/members/me/profile-photo', headers=headers)
    assert removed.status_code == 200
    assert removed.get_json()['photo_url'] is None
    assert not stored_path.exists()
    assert client.get('/api/v1/members/me/profile-photo', headers=headers).status_code == 404


def test_profile_photo_rejects_disguised_files_and_requires_member(client, app, tmp_path):
    app.config['PROFILE_IMAGE_UPLOAD_DIR'] = str(tmp_path / 'profile-images')
    _, headers = _member_with_profile(client)
    invalid = client.post(
        '/api/v1/members/me/profile-photo',
        data={'photo': (BytesIO(b'not an image'), 'fake.png', 'image/png')},
        content_type='multipart/form-data',
        headers=headers,
    )
    assert invalid.status_code == 400
    assert invalid.get_json()['error'] == 'The selected file is not a valid image'

    user = User.query.filter_by(email='photo.member@example.com').first()
    user.role = 'trainer'
    db.session.commit()
    denied = client.delete('/api/v1/members/me/profile-photo', headers=headers)
    assert denied.status_code == 403
