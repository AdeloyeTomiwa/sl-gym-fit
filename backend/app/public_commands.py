from datetime import date, datetime, time, timedelta, timezone
from uuid import uuid4

import click
from flask.cli import with_appcontext

from app.extensions import db
from app.models import (
    Branch,
    Attendance,
    GymClass,
    Invoice,
    MemberProfile,
    Membership,
    MembershipPlan,
    Payment,
    Role,
    Trainer,
    TrainerAvailability,
    User,
)
from app.services.auth_service import _hash_password


def register_public_commands(app):
    app.cli.add_command(seed_public_demo)
    app.cli.add_command(seed_development)


def seed_public_records():
    """Upsert non-personal catalog records and return their model objects."""
    source = [
        (
            'Lekki',
            'Lekki',
            'Lagos',
            '12 Admiralty Way, Lekki Phase 1',
            '+234 800 545 6267',
            ['Strength floor', 'Cardio zone', 'Group studio', 'Changing rooms'],
        ),
        (
            'Surulere',
            'Surulere',
            'Lagos',
            '28 Adeniran Ogunsanya Street, Surulere',
            '+234 800 545 6268',
            ['Free weights', 'Functional zone', 'Group studio', 'Parking'],
        ),
        (
            'Abuja Central',
            'Abuja',
            'FCT',
            '14 Aminu Kano Crescent, Wuse 2',
            '+234 800 545 6269',
            ['Strength floor', 'Cardio zone', 'Personal training', 'Showers'],
        ),
    ]
    branches = []
    for name, city, state, address, phone, facilities in source:
        branch = Branch.query.filter_by(name=name).first() or Branch(name=name, city=city)
        db.session.add(branch)
        branch.address, branch.phone, branch.facilities = address, phone, facilities
        branch.state, branch.country_code = state, 'NG'
        branch.opening_hours = {
            'Mon-Fri': '5:30am-10pm',
            'Saturday': '7am-8pm',
            'Sunday': '8am-6pm',
        }
        branch.status, branch.deleted_at = 'active', None
        branches.append(branch)
    db.session.flush()
    plans = []
    for name, price, days, bookings, guests, freeze in [
        ('Core Monthly', 3500000, 30, 3, 0, False),
        ('Momentum Quarterly', 9000000, 90, 6, 1, True),
        ('Limitless Annual', 30000000, 365, 10, 2, True),
    ]:
        plan = MembershipPlan.query.filter_by(name=name).first() or MembershipPlan(name=name)
        db.session.add(plan)
        plan.price_kobo, plan.duration_days = price, days
        plan.booking_limit_per_week, plan.guest_passes_per_month = bookings, guests
        plan.freeze_enabled, plan.class_access, plan.all_day_access = freeze, True, True
        plan.branch_scope, plan.status, plan.deleted_at, plan.branches = (
            'all',
            'active',
            None,
            branches,
        )
        plans.append(plan)
    db.session.flush()
    if Role.query.filter_by(name='trainer').first() is None:
        db.session.add(Role(name='trainer'))
        db.session.flush()
    trainers = []
    people = [
        ('Amara Okeke', ['Strength', 'Mobility']),
        ('Tunde Bello', ['Conditioning', 'Boxing']),
        ('Zainab Musa', ['Functional fitness', 'Beginners']),
    ]
    for index, (name, specialties) in enumerate(people):
        email = f'demo.trainer{index + 1}@slgymfit.invalid'
        user = User.query.filter_by(email=email).first()
        if user is None:
            user = User(
                email=email,
                full_name=name,
                password_hash=_hash_password(uuid4().hex),
                role='trainer',
            )
            db.session.add(user)
            db.session.flush()
        trainer = Trainer.query.filter_by(user_id=user.id).first() or Trainer(user_id=user.id)
        db.session.add(trainer)
        trainer.branch_id, trainer.specialties = branches[index].id, specialties
        trainer.certifications = ['Certified fitness coach']
        trainer.bio = (
            f'{name} helps members build confidence through practical, progressive coaching.'
        )
        trainer.status, trainer.deleted_at = 'active', None
        trainer.availability.clear()
        db.session.flush()
        trainer.availability = [
            TrainerAvailability(weekday=weekday, start_time=time(7), end_time=time(19))
            for weekday in range(6)
        ]
        trainers.append(trainer)
    db.session.flush()
    start = datetime.now(timezone.utc).replace(
        hour=18, minute=0, second=0, microsecond=0
    ) + timedelta(days=7)
    classes = []
    for index, title in enumerate(('Strength Foundations', 'Pulse HIIT', 'Mobility Reset')):
        with db.session.no_autoflush:
            gym_class = GymClass.query.filter_by(title=title, branch_id=branches[index].id).first()
        if gym_class is None:
            gym_class = GymClass(
                title=title,
                trainer_name=trainers[index].user.full_name,
                branch_id=branches[index].id,
                start_time=start + timedelta(days=index),
                capacity=20,
            )
            db.session.add(gym_class)
        gym_class.trainer_id, gym_class.trainer_name = (
            trainers[index].id,
            trainers[index].user.full_name,
        )
        gym_class.start_time, gym_class.end_time = (
            start + timedelta(days=index),
            start + timedelta(days=index, hours=1),
        )
        gym_class.capacity, gym_class.status, gym_class.deleted_at = 20, 'scheduled', None
        classes.append(gym_class)
    db.session.commit()
    return branches, plans, trainers, classes


@click.command('seed-public-demo')
@with_appcontext
def seed_public_demo():
    """Create repeatable, non-personal public demonstration content."""
    branches, plans, trainers, classes = seed_public_records()
    click.echo(
        f'Public demo ready: {len(branches)} branches, {len(plans)} plans, '
        f'{len(trainers)} trainers, {len(classes)} classes.'
    )


DEVELOPMENT_PASSWORD = 'DevelopmentOnly123!'


def _development_user(email, full_name, role, managed_branch_id=None):
    user = User.query.filter_by(email=email).first()
    if user is None:
        user = User(email=email, full_name=full_name, password_hash='', role=role)
        db.session.add(user)
    user.full_name = full_name
    user.password_hash = _hash_password(DEVELOPMENT_PASSWORD)
    user.role = role
    user.managed_branch_id = managed_branch_id
    user.is_active = True
    user.deleted_at = None
    db.session.flush()
    return user


@click.command('seed-development')
@with_appcontext
def seed_development():
    """Create repeatable fake accounts and operational data for local development."""
    from flask import current_app

    if current_app.config.get('APP_ENV') == 'production':
        raise click.ClickException('Development seed is disabled in production.')

    for role_name in (
        'visitor',
        'member',
        'trainer',
        'branch_manager',
        'finance_admin',
        'super_admin',
    ):
        if Role.query.filter_by(name=role_name).first() is None:
            db.session.add(Role(name=role_name))
    db.session.flush()

    branches, plans, trainers, classes = seed_public_records()
    _development_user('admin.dev@slgymfit.invalid', 'Development Administrator', 'super_admin')
    manager = _development_user(
        'manager.dev@slgymfit.invalid',
        'Development Branch Manager',
        'branch_manager',
        branches[0].id,
    )
    trainer_user = _development_user('demo.trainer1@slgymfit.invalid', 'Amara Okeke', 'trainer')
    trainers[0].user_id = trainer_user.id
    member = _development_user('member.dev@slgymfit.invalid', 'Development Member', 'member')

    profile = MemberProfile.query.filter_by(user_id=member.id).first()
    if profile is None:
        profile = MemberProfile(
            user_id=member.id,
            membership_number=f'DEV-{member.id:06d}',
        )
        db.session.add(profile)
    profile.phone = '+2348000000001'
    profile.date_of_birth = date(1995, 1, 15)
    profile.emergency_contact_name = 'Development Contact'
    profile.emergency_contact_phone = '+2348000000002'
    profile.preferred_branch_id = branches[0].id
    profile.fitness_goals = 'Demonstrate the member dashboard safely.'
    profile.deleted_at = None

    now = datetime.now(timezone.utc)
    membership = Membership.query.filter_by(user_id=member.id, status='active').first()
    if membership is None:
        membership = Membership(user_id=member.id, plan_id=plans[1].id, status='active')
        db.session.add(membership)
    membership.plan_id = plans[1].id
    membership.home_branch_id = branches[0].id
    membership.start_date = now - timedelta(days=14)
    membership.end_date = now + timedelta(days=plans[1].duration_days - 14)
    db.session.flush()

    attendance = Attendance.query.filter_by(
        user_id=member.id, branch_id=branches[0].id, method='staff'
    ).first()
    if attendance is None:
        attendance = Attendance(
            user_id=member.id,
            validated_by_user_id=manager.id,
            branch_id=branches[0].id,
            method='staff',
        )
        db.session.add(attendance)
    attendance.validated_by_user_id = manager.id
    attendance.checked_in_at = now - timedelta(days=1, hours=2)
    attendance.checked_out_at = now - timedelta(days=1, hours=1)
    attendance.status = 'checked_out'

    reference = 'DEV-SEED-PAID-001'
    payment = Payment.query.filter_by(paystack_reference=reference).first()
    if payment is None:
        payment = Payment(
            user_id=member.id,
            plan_id=plans[1].id,
            amount_kobo=plans[1].price_kobo,
            paystack_reference=reference,
        )
        db.session.add(payment)
    payment.user_id = member.id
    payment.plan_id = plans[1].id
    payment.home_branch_id = branches[0].id
    payment.billing_email = member.email
    payment.amount_kobo = plans[1].price_kobo
    payment.currency = 'NGN'
    payment.status = 'paid'
    payment.membership_action = 'purchase'
    payment.verified_at = now - timedelta(days=14)
    payment.paid_at = now - timedelta(days=14)
    payment.activated_membership_id = membership.id
    payment.membership_activated_at = payment.paid_at
    payment.paystack_access_code = None
    payment.verification_payload_json = {
        'source': 'development_seed',
        'provider_transaction': False,
    }
    db.session.flush()

    invoice = Invoice.query.filter_by(invoice_number='DEV-INV-001').first()
    if invoice is None:
        invoice = Invoice(invoice_number='DEV-INV-001', user_id=member.id, amount_kobo=0)
        db.session.add(invoice)
    invoice.user_id = member.id
    invoice.membership_id = membership.id
    invoice.amount_kobo = payment.amount_kobo
    invoice.currency = 'NGN'
    invoice.status = 'paid'
    invoice.issued_at = payment.paid_at
    invoice.due_at = payment.paid_at
    invoice.paid_at = payment.paid_at
    invoice.line_items = {
        'plan': {'name': plans[1].name, 'amount_kobo': plans[1].price_kobo},
        'source': 'development_seed',
    }
    db.session.flush()
    payment.invoice_id = invoice.id
    db.session.commit()

    click.echo(
        'Development seed ready: 4 login accounts, '
        f'{len(branches)} branches, {len(plans)} plans, {len(classes)} classes, '
        '1 membership, 1 attendance visit and 1 synthetic paid transaction.'
    )
