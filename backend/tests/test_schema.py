from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import (
    Attendance,
    Booking,
    Branch,
    FreezeRequest,
    GuestPass,
    GymClass,
    Invoice,
    MemberProfile,
    Membership,
    MembershipPlan,
    Permission,
    PersonalTrainingSession,
    Role,
    Trainer,
    User,
)
from app.repositories import user_repository, class_repository, booking_repository


@pytest.fixture()
def records(app):
    user = User(
        email='schema@example.com', full_name='Schema Member', password_hash='unused', role='member'
    )
    branch = Branch(name='Schema Branch', city='Lagos')
    plan = MembershipPlan(
        name='Schema Plan', price_kobo=250000, duration_days=30, booking_limit_per_week=4
    )
    db.session.add_all([user, branch, plan])
    db.session.flush()
    membership = Membership(user_id=user.id, plan_id=plan.id)
    trainer = Trainer(user_id=user.id, branch_id=branch.id)
    gym_class = GymClass(
        title='Strength',
        trainer_name='Trainer',
        branch_id=branch.id,
        start_time=datetime.now(timezone.utc),
        capacity=10,
    )
    db.session.add_all([membership, trainer, gym_class])
    db.session.commit()
    return user.id, branch.id, plan.id, membership.id, trainer.id, gym_class.id


@pytest.mark.parametrize(
    'case',
    [
        'foreign_key',
        'negative_price',
        'zero_duration',
        'class_capacity',
        'invoice_status',
        'invoice_amount',
        'pt_dates',
        'guest_dates',
        'freeze_dates',
        'membership_dates',
    ],
)
def test_database_rejects_invalid_records(app, records, case):
    user, branch, plan, membership, trainer, gym_class = records
    now = datetime.now(timezone.utc)
    objects = {
        'foreign_key': Invoice(invoice_number='BAD', user_id=999999, amount_kobo=100),
        'negative_price': MembershipPlan(
            name='Negative', price_kobo=-1, duration_days=30, booking_limit_per_week=1
        ),
        'zero_duration': MembershipPlan(
            name='Zero', price_kobo=100, duration_days=0, booking_limit_per_week=1
        ),
        'class_capacity': GymClass(
            title='Invalid', trainer_name='Trainer', branch_id=branch, start_time=now, capacity=0
        ),
        'invoice_status': Invoice(
            invoice_number='BAD', user_id=user, amount_kobo=100, status='invented'
        ),
        'invoice_amount': Invoice(invoice_number='BAD', user_id=user, amount_kobo=-1),
        'pt_dates': PersonalTrainingSession(
            user_id=user,
            trainer_id=trainer,
            branch_id=branch,
            start_time=now,
            end_time=now - timedelta(hours=1),
        ),
        'guest_dates': GuestPass(
            membership_id=membership,
            branch_id=branch,
            guest_name='Guest',
            token_hash='a' * 64,
            valid_from=now,
            expires_at=now,
        ),
        'freeze_dates': FreezeRequest(
            membership_id=membership,
            start_date=now.date(),
            end_date=(now - timedelta(days=1)).date(),
        ),
        'membership_dates': Membership(
            user_id=user, plan_id=plan, start_date=now, end_date=now - timedelta(days=1)
        ),
    }
    db.session.add(objects[case])
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


@pytest.mark.parametrize('model', [Booking, Attendance])
def test_duplicate_member_class_rejected(app, records, model):
    user, _, _, _, _, gym_class = records
    values = {'user_id': user, 'class_id': gym_class}
    if model is Attendance:
        values['validated_by_user_id'] = user
    db.session.add(model(**values))
    db.session.commit()
    db.session.add(model(**values))
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_relationships_and_reference_uniqueness(app, records):
    user, branch, _, _, trainer, _ = records
    member = db.session.get(User, user)
    profile = MemberProfile(user=member, membership_number='MEM-TEST', preferred_branch_id=branch)
    db.session.add(profile)
    permission = Permission(code='members.read')
    role = db.session.query(Role).filter_by(name='member').one()
    role.permissions.append(permission)
    db.session.add(profile)
    db.session.commit()
    assert member.member_profile.membership_number == 'MEM-TEST'
    assert member.role_record.permissions[0].code == 'members.read'
    assert db.session.get(Trainer, trainer).user.id == user
    assert profile.created_at is not None and profile.updated_at is not None
    db.session.add(MemberProfile(user_id=user, membership_number='MEM-OTHER'))
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_archived_entities_hidden_and_cancelled_booking_reused(app, records):
    user, _, _, _, _, gym_class = records
    first = booking_repository.create_booking(user, gym_class, 'cancelled')
    original_id = first.id
    assert booking_repository.create_booking(user, gym_class).id == original_id
    member = db.session.get(User, user)
    member.deleted_at = datetime.now(timezone.utc)
    db.session.get(GymClass, gym_class).deleted_at = datetime.now(timezone.utc)
    db.session.commit()
    assert user_repository.get_user_by_id(user) is None
    assert user_repository.get_user_by_email(member.email) is None
    assert class_repository.get_class_by_id(gym_class) is None
    assert db.session.get(User, user) is not None


@pytest.mark.parametrize(
    'values',
    [
        {'price_kobo': -1},
        {'duration_days': 0},
        {'booking_limit_per_week': -1},
        {'price_kobo': 'invalid'},
    ],
)
def test_plan_api_validates_before_database_write(client, app, values):
    admin = User(
        email='plan-admin@example.com',
        full_name='Admin',
        password_hash='unused',
        role='super_admin',
    )
    db.session.add(admin)
    db.session.commit()
    from app.services.session_service import start_session

    token = start_session(admin)
    payload = {
        'name': 'Invalid plan',
        'price_kobo': 1000,
        'duration_days': 30,
        'booking_limit_per_week': 4,
    }
    payload.update(values)
    response = client.post(
        '/api/v1/membership-plans', json=payload, headers={'Authorization': f'Bearer {token}'}
    )
    assert response.status_code == 400
    assert MembershipPlan.query.count() == 0


def test_archived_email_cannot_be_registered_again(client, app, records):
    user = db.session.get(User, records[0])
    user.deleted_at = datetime.now(timezone.utc)
    db.session.commit()
    response = client.post(
        '/api/v1/auth/register',
        json={
            'email': 'schema@example.com',
            'full_name': 'New Member',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    assert response.status_code == 400
    assert response.get_json()['error'] == 'Email is already registered'
    assert User.query.filter_by(email='schema@example.com').count() == 1
