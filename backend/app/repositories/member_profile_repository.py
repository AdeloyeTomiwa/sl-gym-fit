from app.extensions import db
from app.models import MemberProfile


def get_by_user_id(user_id: int) -> MemberProfile | None:
    return MemberProfile.query.filter_by(user_id=user_id, deleted_at=None).first()


def save(profile: MemberProfile) -> MemberProfile:
    db.session.add(profile)
    db.session.commit()
    return profile
