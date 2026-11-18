from app.models import Attendance, Branch, GymClass, Membership, MembershipPlan, Payment, User
from app.services.auth_service import authenticate_user


def test_development_seed_is_complete_fake_and_repeatable(app):
    runner = app.test_cli_runner()

    first = runner.invoke(args=['seed-development'])
    assert first.exit_code == 0, first.output
    initial_counts = {
        'users': User.query.filter(User.email.like('%.invalid')).count(),
        'branches': Branch.query.count(),
        'plans': MembershipPlan.query.count(),
        'classes': GymClass.query.count(),
        'memberships': Membership.query.count(),
        'attendance': Attendance.query.count(),
        'payments': Payment.query.count(),
    }

    second = runner.invoke(args=['seed-development'])
    assert second.exit_code == 0, second.output
    assert initial_counts == {
        'users': User.query.filter(User.email.like('%.invalid')).count(),
        'branches': Branch.query.count(),
        'plans': MembershipPlan.query.count(),
        'classes': GymClass.query.count(),
        'memberships': Membership.query.count(),
        'attendance': Attendance.query.count(),
        'payments': Payment.query.count(),
    }

    expected_roles = {
        'admin.dev@slgymfit.invalid': 'super_admin',
        'manager.dev@slgymfit.invalid': 'branch_manager',
        'demo.trainer1@slgymfit.invalid': 'trainer',
        'member.dev@slgymfit.invalid': 'member',
    }
    for email, role in expected_roles.items():
        user = authenticate_user(email, 'DevelopmentOnly123!')
        assert user is not None
        assert user.role == role

    manager = User.query.filter_by(email='manager.dev@slgymfit.invalid').one()
    assert manager.managed_branch_id is not None
    payment = Payment.query.filter_by(paystack_reference='DEV-SEED-PAID-001').one()
    assert payment.status == 'paid'
    assert payment.paystack_access_code is None
    assert payment.verification_payload_json == {
        'source': 'development_seed',
        'provider_transaction': False,
    }


def test_development_seed_refuses_production(app):
    app.config['APP_ENV'] = 'production'
    result = app.test_cli_runner().invoke(args=['seed-development'])
    assert result.exit_code != 0
    assert 'disabled in production' in result.output
