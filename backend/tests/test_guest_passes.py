from datetime import datetime, timedelta, timezone

import pytest

from app.extensions import db
from app.models import Branch, Membership, MembershipPlan, User
from app.modules.guest_passes.services import (
    admin_guest_passes,
    create_guest_pass,
    member_guest_passes,
    use_guest_pass,
)


def setup_guest_passes():
    allowed = Branch(name='Guest Abuja', city='Abuja', state='FCT', address='1 Guest Way')
    excluded = Branch(name='Guest Kano', city='Kano', state='Kano', address='2 Guest Way')
    plan = MembershipPlan(
        name='Guest Plan',
        price_kobo=1000000,
        duration_days=30,
        booking_limit_per_week=3,
        guest_passes_per_month=1,
        branch_scope='selected',
    )
    plan.branches.append(allowed)
    member = User(
        email='guest-member@example.com',
        full_name='Guest Member',
        password_hash='unused',
        role='member',
    )
    db.session.add_all([allowed, excluded, plan, member])
    db.session.flush()
    db.session.add(
        Membership(
            user_id=member.id,
            plan_id=plan.id,
            home_branch_id=allowed.id,
            status='active',
            start_date=datetime.now(timezone.utc) - timedelta(days=1),
            end_date=datetime.now(timezone.utc) + timedelta(days=29),
        )
    )
    db.session.commit()
    return allowed, excluded, member


def test_guest_entitlement_creation_usage_limit_and_redemption(app):
    branch, _, member = setup_guest_passes()
    created = create_guest_pass(
        member.id,
        {
            'branch_id': branch.id,
            'guest_name': 'Guest Ada',
            'guest_phone': '+2348012345678',
            'valid_date': datetime.now(timezone(timedelta(hours=1))).date(),
        },
    )
    assert created['token']
    assert member_guest_passes(member.id)['items'][0]['token'] == created['token']
    assert member_guest_passes(member.id)['entitlement']['remaining'] == 0
    assert admin_guest_passes(branch.id)[0]['guest_name'] == 'Guest Ada'
    used = use_guest_pass(created['token'], branch.id)
    assert used.status == 'used'
    assert used.used_at is not None
    with pytest.raises(ValueError, match='used'):
        use_guest_pass(created['token'], branch.id)
    with pytest.raises(ValueError, match='entitlement'):
        create_guest_pass(
            member.id,
            {
                'branch_id': branch.id,
                'guest_name': 'Guest Two',
                'valid_date': datetime.now(timezone(timedelta(hours=1))).date(),
            },
        )


def test_guest_pass_enforces_plan_branch_restriction(app):
    _, excluded, member = setup_guest_passes()
    with pytest.raises(ValueError, match='does not permit'):
        create_guest_pass(
            member.id,
            {
                'branch_id': excluded.id,
                'guest_name': 'Guest Ada',
                'valid_date': datetime.now(timezone(timedelta(hours=1))).date(),
            },
        )
