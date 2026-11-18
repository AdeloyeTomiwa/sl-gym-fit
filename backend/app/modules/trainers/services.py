from app.modules.trainers import repositories


def serialize_trainer(trainer) -> dict:
    return {
        'id': trainer.id,
        'user_id': trainer.user_id,
        'name': trainer.user.full_name,
        'branch_id': trainer.branch_id,
        'branch_name': trainer.branch.name if trainer.branch else None,
        'bio': trainer.bio,
        'specialties': trainer.specialties or [],
        'certifications': trainer.certifications or [],
        'status': trainer.status,
        'availability': [
            {
                'id': slot.id,
                'weekday': slot.weekday,
                'start_time': slot.start_time.isoformat(timespec='minutes'),
                'end_time': slot.end_time.isoformat(timespec='minutes'),
            }
            for slot in sorted(
                trainer.availability, key=lambda item: (item.weekday, item.start_time)
            )
        ],
    }


def trainer_for_user(user_id: int):
    trainer = repositories.get_for_user(user_id)
    if trainer is None or trainer.deleted_at is not None:
        raise LookupError('Trainer profile not found')
    return trainer


def update_profile(user_id: int, payload: dict):
    trainer = trainer_for_user(user_id)
    for field in ('bio', 'specialties', 'certifications'):
        if field in payload:
            setattr(trainer, field, payload[field])
    return repositories.save(trainer)


def replace_availability(user_id: int, slots: list[dict]):
    trainer = trainer_for_user(user_id)
    for slot in slots:
        if slot['end_time'] <= slot['start_time']:
            raise ValueError('Availability end time must follow start time')
    for index, slot in enumerate(slots):
        for other in slots[index + 1 :]:
            if (
                slot['weekday'] == other['weekday']
                and slot['start_time'] < other['end_time']
                and other['start_time'] < slot['end_time']
            ):
                raise ValueError('Availability slots cannot overlap')
    repositories.replace_availability(trainer, slots)
    return trainer
