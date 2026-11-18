from datetime import date, datetime, timedelta, timezone

import pytest

from app.extensions import db
from app.models import Branch, Membership, MembershipPlan, User
from app.services.attendance_service import (
    attendance_report,
    branch_daily_attendance,
    check_out,
    gym_check_in,
    member_attendance_history,
)
from app.services.auth_service import _hash_password


def setup_attendance():
    allowed = Branch(name='Jos Central', city='Jos', state='Plateau', address='1 Club Road')
    excluded = Branch(name='Uyo Central', city='Uyo', state='Akwa Ibom', address='2 Club Road')
    plan = MembershipPlan(
        name='Jos Access',
        price_kobo=1000000,
        duration_days=30,
        booking_limit_per_week=3,
        branch_scope='selected',
    )
    plan.branches.append(allowed)
    member = User(
        email='attendance@example.com',
        full_name='Attendance Member',
        password_hash='unused',
        role='member',
    )
    staff = User(
        email='manager@example.com',
        full_name='Branch Manager',
        password_hash='unused',
        role='branch_manager',
        managed_branch_id=None,
    )
    db.session.add_all([allowed, excluded, plan, member, staff])
    db.session.flush()
    staff.managed_branch_id = allowed.id
    membership = Membership(
        user_id=member.id,
        plan_id=plan.id,
        home_branch_id=allowed.id,
        status='active',
        start_date=datetime.now(timezone.utc) - timedelta(days=1),
        end_date=datetime.now(timezone.utc) + timedelta(days=29),
    )
    db.session.add(membership)
    db.session.commit()
    return allowed, excluded, member, staff, membership


def test_member_check_in_checkout_cooldown_and_history(app):
    app.config['ATTENDANCE_COOLDOWN_MINUTES'] = 60
    allowed, _, member, _, _ = setup_attendance()
    attendance = gym_check_in(member.id, allowed.id, member.id, 'qr')
    assert attendance.status == 'checked_in'
    assert attendance.method == 'qr'
    with pytest.raises(ValueError, match='already checked in'):
        gym_check_in(member.id, allowed.id, member.id, 'qr')

    check_out(attendance.id, member)
    with pytest.raises(ValueError, match='cooldown active'):
        gym_check_in(member.id, allowed.id, member.id, 'qr')
    attendance.checked_in_at = datetime.now(timezone.utc) - timedelta(minutes=90)
    attendance.checked_out_at = datetime.now(timezone.utc) - timedelta(minutes=61)
    db.session.commit()
    second = gym_check_in(member.id, allowed.id, member.id, 'qr')
    history = member_attendance_history(member.id)
    assert history[0]['id'] == second.id
    assert len(history) == 2


def test_check_in_rejects_inactive_membership_and_disallowed_branch(app):
    allowed, excluded, member, _, membership = setup_attendance()
    with pytest.raises(ValueError, match='does not permit'):
        gym_check_in(member.id, excluded.id, member.id, 'qr')
    membership.status = 'suspended'
    db.session.commit()
    with pytest.raises(ValueError, match='not active'):
        gym_check_in(member.id, allowed.id, member.id, 'qr')


def test_check_in_rejects_closed_branch(app):
    allowed, _, member, _, _ = setup_attendance()
    allowed.opening_hours = {
        'Mon-Fri': 'closed',
        'Saturday': 'closed',
        'Sunday': 'closed',
    }
    db.session.commit()

    with pytest.raises(ValueError, match='outside branch opening hours'):
        gym_check_in(member.id, allowed.id, member.id, 'qr')


def test_manual_check_in_daily_branch_list_and_reporting(app):
    allowed, _, member, staff, _ = setup_attendance()
    attendance = gym_check_in(member.id, allowed.id, staff.id, 'staff')
    daily = branch_daily_attendance(allowed.id, date.today())
    report = attendance_report(allowed.id, date.today(), date.today())
    assert daily[0]['id'] == attendance.id
    assert daily[0]['member_name'] == 'Attendance Member'
    assert report['total_visits'] == 1
    assert report['daily'][0]['unique_members'] == 1


def test_admin_attendance_endpoints_accept_query_string_branch_id(client):
    allowed, _, _, staff, _ = setup_attendance()
    staff.role = 'super_admin'
    staff.password_hash = _hash_password('securepass123')
    db.session.commit()
    login = client.post(
        '/api/v1/auth/login',
        json={'email': staff.email, 'password': 'securepass123'},
    )
    headers = {'Authorization': f'Bearer {login.get_json()["access_token"]}'}
    day = date.today().isoformat()

    daily = client.get(
        f'/api/v1/admin/attendance?branch_id={allowed.id}&date={day}',
        headers=headers,
    )
    report = client.get(
        f'/api/v1/admin/attendance/report?branch_id={allowed.id}&date_from={day}&date_to={day}',
        headers=headers,
    )

    assert daily.status_code == 200
    assert daily.get_json() == {'items': []}
    assert report.status_code == 200
    assert report.get_json()['total_visits'] == 0
