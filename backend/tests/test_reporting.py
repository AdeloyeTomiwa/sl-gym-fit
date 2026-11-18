from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import (
    Attendance,
    Booking,
    Branch,
    GymClass,
    Membership,
    MembershipPlan,
    Payment,
    PersonalTrainingSession,
    Trainer,
    User,
)


def _login(client, email, role, branch_id=None):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': role.title(),
            'password': 'securepass123',
            'role': 'member',
            'terms_accepted': True,
        },
    )
    user = User.query.filter_by(email=email).one()
    user.role = role
    user.managed_branch_id = branch_id
    db.session.commit()
    response = client.post('/api/v1/auth/login', json={'email': email, 'password': 'securepass123'})
    return {'Authorization': f'Bearer {response.get_json()["access_token"]}'}, user


def _seed(client):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    branch = Branch(name='Report Abuja', city='Abuja', state='FCT')
    other = Branch(name='Report Kano', city='Kano', state='Kano')
    plan = MembershipPlan(
        name='Report Plan', price_kobo=500000, duration_days=30, booking_limit_per_week=4
    )
    db.session.add_all([branch, other, plan])
    db.session.flush()
    admin_headers, admin = _login(client, 'report-admin@example.com', 'super_admin')
    manager_headers, manager = _login(
        client, 'report-manager@example.com', 'branch_manager', branch.id
    )
    member_headers, member = _login(client, 'report-member@example.com', 'member')
    trainer_user = User(
        email='report-trainer@example.com',
        full_name='Report Coach',
        password_hash='unused',
        role='trainer',
    )
    db.session.add(trainer_user)
    db.session.flush()
    trainer = Trainer(user_id=trainer_user.id, branch_id=branch.id, status='active')
    membership = Membership(
        user_id=member.id,
        plan_id=plan.id,
        home_branch_id=branch.id,
        status='active',
        start_date=now - timedelta(days=5),
        end_date=now + timedelta(days=10),
    )
    db.session.add_all([trainer, membership])
    db.session.flush()
    gym_class = GymClass(
        title='Report Strength',
        trainer_name='Report Coach',
        trainer_id=trainer.id,
        branch_id=branch.id,
        start_time=now,
        capacity=10,
        status='completed',
    )
    db.session.add(gym_class)
    db.session.flush()
    db.session.add_all(
        [
            Booking(user_id=member.id, class_id=gym_class.id, status='attended'),
            Attendance(
                user_id=member.id,
                class_id=gym_class.id,
                branch_id=branch.id,
                validated_by_user_id=admin.id,
                checked_in_at=now,
            ),
            Payment(
                user_id=member.id,
                plan_id=plan.id,
                home_branch_id=branch.id,
                amount_kobo=500000,
                status='paid',
                paystack_reference='report-paid',
                created_at=now,
                paid_at=now,
            ),
            Payment(
                user_id=member.id,
                plan_id=plan.id,
                home_branch_id=branch.id,
                amount_kobo=500000,
                status='failed',
                paystack_reference='report-failed',
                created_at=now,
            ),
            PersonalTrainingSession(
                user_id=member.id,
                trainer_id=trainer.id,
                branch_id=branch.id,
                start_time=now,
                end_time=now + timedelta(hours=1),
                status='completed',
            ),
        ]
    )
    db.session.commit()
    return admin_headers, manager_headers, member_headers, branch, other


def test_all_report_datasets_have_export_ready_contract(client, app):
    admin, _, _, branch, _ = _seed(client)
    for name in (
        'membership',
        'revenue',
        'attendance',
        'class_utilization',
        'branch_performance',
        'trainer_performance',
        'membership_expiry',
        'payment_status',
    ):
        response = client.get(
            f'/api/v1/reports/{name}?branch_id={branch.id}&expiry_days=30', headers=admin
        )
        assert response.status_code == 200, name
        body = response.get_json()
        assert body['report'] == name
        assert body['columns'] and body['rows']
        assert all({'key', 'label', 'type'} <= set(column) for column in body['columns'])
        assert body['summary']['row_count'] == len(body['rows'])


def test_reporting_rbac_and_branch_manager_scope(client, app):
    admin, manager, member, branch, other = _seed(client)
    assert client.get('/api/v1/reports/revenue', headers=member).status_code == 403
    response = client.get(
        f'/api/v1/reports/branch_performance?branch_id={other.id}', headers=manager
    )
    assert response.status_code == 200
    body = response.get_json()
    assert body['filters']['branch_id'] == branch.id
    assert [row['branch'] for row in body['rows']] == ['Report Abuja']
    assert client.get('/api/v1/reports/not-real', headers=admin).status_code == 404
    assert (
        client.get(
            '/api/v1/reports/revenue?date_from=2026-10-02&date_to=2026-10-01', headers=admin
        ).status_code
        == 400
    )
