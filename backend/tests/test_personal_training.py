from datetime import datetime, time, timedelta, timezone

import pytest

from app.extensions import db
from app.models import Branch, Membership, MembershipPlan, Trainer, User
from app.modules.personal_training.services import book_session, cancel_session, list_sessions
from app.modules.trainers.services import replace_availability, update_profile


def setup_training():
    branch = Branch(name='Abuja PT', city='Abuja', state='FCT', address='1 Fitness Way')
    plan = MembershipPlan(
        name='PT Access',
        price_kobo=1200000,
        duration_days=30,
        booking_limit_per_week=3,
        branch_scope='selected',
    )
    plan.branches.append(branch)
    member = User(
        email='pt-member@example.com',
        full_name='PT Member',
        password_hash='unused',
        role='member',
    )
    coach_user = User(
        email='pt-coach@example.com',
        full_name='Coach Tola',
        password_hash='unused',
        role='trainer',
    )
    trainer = Trainer(user=coach_user, branch=branch)
    db.session.add_all([branch, plan, member, coach_user, trainer])
    db.session.flush()
    db.session.add(
        Membership(
            user_id=member.id,
            plan_id=plan.id,
            home_branch_id=branch.id,
            status='active',
            start_date=datetime.now(timezone.utc) - timedelta(days=1),
            end_date=datetime.now(timezone.utc) + timedelta(days=29),
        )
    )
    db.session.commit()
    return branch, member, coach_user, trainer


def next_slot():
    day = (datetime.now(timezone.utc) + timedelta(days=2)).astimezone(timezone(timedelta(hours=1)))
    local = day.replace(hour=10, minute=0, second=0, microsecond=0)
    return local, local + timedelta(hours=1)


def test_trainer_profile_availability_booking_schedule_and_cancellation(app):
    branch, member, coach, trainer = setup_training()
    start, end = next_slot()
    replace_availability(
        coach.id,
        [{'weekday': start.weekday(), 'start_time': time(9), 'end_time': time(13)}],
    )
    updated = update_profile(
        coach.id,
        {'bio': 'Strength coach', 'specialties': ['Strength'], 'certifications': ['CPT']},
    )
    assert updated.specialties == ['Strength']

    session = book_session(
        member.id,
        {
            'trainer_id': trainer.id,
            'branch_id': branch.id,
            'start_time': start,
            'end_time': end,
            'notes': 'Squat technique',
        },
    )
    assert list_sessions(member)[0]['trainer_name'] == 'Coach Tola'
    assert list_sessions(coach)[0]['member_name'] == 'PT Member'

    with pytest.raises(ValueError, match='conflicts'):
        book_session(
            member.id,
            {
                'trainer_id': trainer.id,
                'branch_id': branch.id,
                'start_time': start,
                'end_time': end,
            },
        )
    assert cancel_session(session.id, member).status == 'cancelled'


def test_personal_training_rejects_time_outside_availability(app):
    branch, member, coach, trainer = setup_training()
    start, end = next_slot()
    replace_availability(
        coach.id,
        [{'weekday': start.weekday(), 'start_time': time(14), 'end_time': time(16)}],
    )
    with pytest.raises(ValueError, match='not available'):
        book_session(
            member.id,
            {
                'trainer_id': trainer.id,
                'branch_id': branch.id,
                'start_time': start,
                'end_time': end,
            },
        )
