from types import SimpleNamespace

from app.services import membership_rules


def test_booking_rule_rejects_missing_membership(monkeypatch):
    monkeypatch.setattr(membership_rules, 'get_active_membership', lambda _user_id: None)
    allowed, reason = membership_rules.can_book_class(
        7,
        SimpleNamespace(
            branch_id=1,
            start_time=__import__('datetime').datetime(2026, 9, 30, 9, 0),
        ),
    )
    assert allowed is False
    assert reason == 'No active membership'


def test_booking_rule_enforces_plan_weekly_limit(monkeypatch):
    plan = SimpleNamespace(
        id=3,
        class_access=True,
        branch_scope='all',
        branches=[],
        booking_limit_per_week=2,
    )
    membership = SimpleNamespace(plan_id=plan.id)
    monkeypatch.setattr(membership_rules, 'get_active_membership', lambda _user_id: membership)
    monkeypatch.setattr(
        membership_rules.membership_repository,
        'get_membership_plan',
        lambda _plan_id: plan,
    )
    monkeypatch.setattr(
        membership_rules.booking_repository,
        'count_user_confirmed_bookings_for_week',
        lambda **_kwargs: 2,
    )
    gym_class = SimpleNamespace(
        branch_id=4,
        start_time=__import__('datetime').datetime(2026, 9, 30, 9, 0),
    )
    assert membership_rules.can_book_class(7, gym_class) == (
        False,
        'Weekly booking limit reached for this membership plan',
    )
