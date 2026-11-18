from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import (
    Attendance,
    Branch,
    FreezeRequest,
    GymClass,
    Membership,
    MembershipPlan,
    Payment,
    User,
)
from app.services.reporting_service import platform_overview


def test_admin_dashboard_uses_database_aggregates(app):
    now = datetime.now(timezone.utc)
    branch = Branch(name='Dashboard Abuja', city='Abuja', state='FCT')
    plan = MembershipPlan(
        name='Dashboard Plan',
        price_kobo=2000000,
        duration_days=30,
        booking_limit_per_week=3,
    )
    active_user = User(
        email='dashboard-active@example.com',
        full_name='Active Member',
        password_hash='unused',
        role='member',
    )
    expired_user = User(
        email='dashboard-expired@example.com',
        full_name='Expired Member',
        password_hash='unused',
        role='member',
        created_at=now - timedelta(days=60),
    )
    admin = User(
        email='dashboard-admin@example.com',
        full_name='Admin',
        password_hash='unused',
        role='super_admin',
    )
    db.session.add_all([branch, plan, active_user, expired_user, admin])
    db.session.flush()
    active = Membership(
        user_id=active_user.id,
        plan_id=plan.id,
        home_branch_id=branch.id,
        status='active',
        start_date=now - timedelta(days=2),
        end_date=now + timedelta(days=28),
    )
    expired = Membership(
        user_id=expired_user.id,
        plan_id=plan.id,
        home_branch_id=branch.id,
        status='expired',
        start_date=now - timedelta(days=40),
        end_date=now - timedelta(days=10),
    )
    gym_class = GymClass(
        title='Dashboard Strength',
        trainer_name='Coach',
        branch_id=branch.id,
        start_time=now + timedelta(days=1),
        capacity=12,
    )
    db.session.add_all([active, expired, gym_class])
    db.session.flush()
    db.session.add_all(
        [
            Payment(
                user_id=active_user.id,
                plan_id=plan.id,
                home_branch_id=branch.id,
                amount_kobo=2000000,
                status='paid',
                paid_at=now,
                paystack_reference='dashboard-paid',
            ),
            Payment(
                user_id=active_user.id,
                plan_id=plan.id,
                home_branch_id=branch.id,
                amount_kobo=2000000,
                status='failed',
                paystack_reference='dashboard-failed',
            ),
            Attendance(
                user_id=active_user.id,
                branch_id=branch.id,
                validated_by_user_id=admin.id,
            ),
            FreezeRequest(
                membership_id=active.id,
                start_date=now.date() + timedelta(days=3),
                end_date=now.date() + timedelta(days=5),
            ),
        ]
    )
    db.session.commit()

    overview = platform_overview()
    metrics = overview['metrics']
    assert metrics['total_members'] == 2
    assert metrics['active_memberships'] == 1
    assert metrics['expired_memberships'] == 1
    assert metrics['revenue_kobo'] == 2000000
    assert metrics['payment_failures'] == 1
    assert metrics['attendance_today'] == 1
    assert metrics['pending_freeze_requests'] == 1
    assert metrics['upcoming_classes'] == 1
    assert overview['branches'][0]['active_members'] == 1
    assert overview['branches'][0]['monthly_revenue_kobo'] == 2000000
    assert overview['upcoming_classes'][0]['title'] == 'Dashboard Strength'
