from datetime import datetime, timedelta, timezone

import pytest

from app.extensions import db
from app.models import Branch, GymClass, Membership, MembershipPlan, Trainer, User
from app.services.booking_service import (
    cancel_booking,
    create_booking,
    create_scheduled_class,
    update_scheduled_class,
)


def setup_classes():
    branch = Branch(name='Kano Central', city='Kano', state='Kano', address='1 Club Road')
    plan = MembershipPlan(
        name='Class Access',
        price_kobo=1000000,
        duration_days=30,
        booking_limit_per_week=5,
        branch_scope='all',
        class_access=True,
    )
    users = [
        User(
            email=f'member{index}@example.com',
            full_name=f'Member {index}',
            password_hash='unused',
            role='member',
        )
        for index in range(1, 4)
    ]
    gym_class = GymClass(
        title='Strength Lab',
        trainer_name='Coach Ada',
        branch=branch,
        start_time=datetime.now(timezone.utc) + timedelta(days=2),
        capacity=1,
    )
    db.session.add_all([branch, plan, gym_class, *users])
    db.session.flush()
    db.session.add_all(
        [
            Membership(
                user_id=user.id,
                plan_id=plan.id,
                status='active',
                start_date=datetime.now(timezone.utc) - timedelta(days=1),
                end_date=datetime.now(timezone.utc) + timedelta(days=29),
            )
            for user in users[:2]
        ]
    )
    db.session.add(
        Membership(
            user_id=users[2].id,
            plan_id=plan.id,
            status='active',
            start_date=datetime.now(timezone.utc) - timedelta(days=40),
            end_date=datetime.now(timezone.utc) - timedelta(days=10),
        )
    )
    db.session.commit()
    return branch, users, gym_class


def test_capacity_waitlist_duplicate_cancellation_and_promotion(app):
    _, users, gym_class = setup_classes()
    first = create_booking(users[0].id, gym_class.id)
    second = create_booking(users[1].id, gym_class.id)
    assert first.status == 'confirmed'
    assert second.status == 'waitlisted'
    with pytest.raises(ValueError, match='already confirmed'):
        create_booking(users[0].id, gym_class.id)

    cancelled, promoted = cancel_booking(users[0].id, gym_class.id)
    assert cancelled.status == 'cancelled'
    assert promoted.id == second.id
    assert promoted.status == 'confirmed'


def test_inactive_member_and_unavailable_class_cannot_book(app):
    _, users, gym_class = setup_classes()
    with pytest.raises(ValueError, match='No active membership'):
        create_booking(users[2].id, gym_class.id)
    gym_class.status = 'cancelled'
    db.session.commit()
    with pytest.raises(ValueError, match='not available'):
        create_booking(users[0].id, gym_class.id)


def test_class_creation_assignment_editing_and_capacity_guard(app):
    branch, users, existing = setup_classes()
    trainer_user = User(
        email='trainer@example.com',
        full_name='Trainer Grace',
        password_hash='unused',
        role='trainer',
    )
    trainer = Trainer(user=trainer_user, branch=branch, status='active')
    db.session.add_all([trainer_user, trainer])
    db.session.commit()
    start = datetime.now(timezone.utc) + timedelta(days=3)
    created = create_scheduled_class(
        {
            'title': 'Mobility Flow',
            'trainer_id': trainer.id,
            'branch_id': branch.id,
            'start_time': start,
            'end_time': start + timedelta(hours=1),
            'capacity': 12,
        }
    )
    assert created.trainer_name == 'Trainer Grace'
    assert created.trainer_id == trainer.id
    updated = update_scheduled_class(created.id, {'capacity': 16, 'title': 'Mobility Plus'})
    assert (updated.title, updated.capacity) == ('Mobility Plus', 16)

    create_booking(users[0].id, existing.id)
    with pytest.raises(ValueError, match='lower than confirmed'):
        update_scheduled_class(existing.id, {'capacity': 0})
