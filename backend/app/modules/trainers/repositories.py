from app.extensions import db
from app.models import Trainer, TrainerAvailability


def get_trainer(trainer_id: int) -> Trainer | None:
    return db.session.get(Trainer, trainer_id)


def get_for_user(user_id: int) -> Trainer | None:
    return Trainer.query.filter_by(user_id=user_id).first()


def replace_availability(trainer: Trainer, slots: list[dict]) -> list[TrainerAvailability]:
    trainer.availability.clear()
    trainer.availability.extend(TrainerAvailability(**slot) for slot in slots)
    db.session.commit()
    return trainer.availability


def save(trainer: Trainer) -> Trainer:
    db.session.add(trainer)
    db.session.commit()
    return trainer
