from app.extensions import db
from app.models import PersonalTrainingSession


def overlapping(trainer_id: int, user_id: int, start_time, end_time):
    return (
        PersonalTrainingSession.query.filter(
            PersonalTrainingSession.status == 'scheduled',
            PersonalTrainingSession.start_time < end_time,
            PersonalTrainingSession.end_time > start_time,
            db.or_(
                PersonalTrainingSession.trainer_id == trainer_id,
                PersonalTrainingSession.user_id == user_id,
            ),
        )
        .with_for_update()
        .first()
    )


def create(**values):
    session = PersonalTrainingSession(**values)
    db.session.add(session)
    db.session.commit()
    return session


def get(session_id: int):
    return db.session.get(PersonalTrainingSession, session_id)


def save(session):
    db.session.commit()
    return session


def for_member(user_id: int):
    return (
        PersonalTrainingSession.query.filter_by(user_id=user_id)
        .order_by(PersonalTrainingSession.start_time.desc())
        .all()
    )


def for_trainer(trainer_id: int):
    return (
        PersonalTrainingSession.query.filter_by(trainer_id=trainer_id)
        .order_by(PersonalTrainingSession.start_time.desc())
        .all()
    )


def for_branch(branch_id: int):
    return (
        PersonalTrainingSession.query.filter_by(branch_id=branch_id)
        .order_by(PersonalTrainingSession.start_time.desc())
        .all()
    )
