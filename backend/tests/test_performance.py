from datetime import datetime, timedelta, timezone

from sqlalchemy import event

from app.extensions import db
from app.models import Attendance, Branch, GymClass, Membership, MembershipPlan, Payment, User
from app.repositories.reporting_repository import branch_performance, recent_members


def _query_count(app, operation):
    statements = []

    def record(_connection, _cursor, statement, _parameters, _context, _many):
        if not statement.lstrip().upper().startswith(('PRAGMA', 'SAVEPOINT')):
            statements.append(statement)

    event.listen(db.engine, 'before_cursor_execute', record)
    try:
        result = operation()
    finally:
        event.remove(db.engine, 'before_cursor_execute', record)
    return result, len(statements)


def test_overview_queries_do_not_scale_per_branch_or_member(app):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    month_start = datetime(now.year, now.month, 1)
    plan = MembershipPlan(
        name='Performance Plan',
        price_kobo=100000,
        duration_days=30,
        booking_limit_per_week=3,
    )
    db.session.add(plan)
    for index in range(6):
        branch = Branch(
            name=f'Performance Branch {index}',
            city='Abuja',
            state='FCT',
            address=f'{index} Test Road',
        )
        member = User(
            email=f'performance-{index}@example.com',
            full_name=f'Performance Member {index}',
            password_hash='unused',
            role='member',
        )
        db.session.add_all([branch, member])
        db.session.flush()
        db.session.add_all(
            [
                Membership(
                    user_id=member.id,
                    plan_id=plan.id,
                    home_branch_id=branch.id,
                    status='active',
                    start_date=now - timedelta(days=1),
                    end_date=now + timedelta(days=29),
                ),
                Attendance(
                    user_id=member.id,
                    branch_id=branch.id,
                    validated_by_user_id=member.id,
                    checked_in_at=now,
                ),
                Payment(
                    user_id=member.id,
                    plan_id=plan.id,
                    home_branch_id=branch.id,
                    amount_kobo=plan.price_kobo,
                    status='paid',
                    paystack_reference=f'performance-{index}',
                    paid_at=now,
                ),
                GymClass(
                    title=f'Performance Class {index}',
                    trainer_name='Coach Performance',
                    branch_id=branch.id,
                    start_time=now + timedelta(days=1),
                    capacity=10,
                ),
            ]
        )
    db.session.commit()
    db.session.expire_all()

    branches, branch_queries = _query_count(app, lambda: branch_performance(now, month_start))
    members, member_queries = _query_count(app, lambda: recent_members(now))

    assert len(branches) == 6
    assert branch_queries <= 5
    assert len(members) == 6
    assert member_queries <= 3


def test_public_catalog_supports_short_browser_cache_and_revalidation(client):
    first = client.get('/api/v1/public/catalog')
    assert first.status_code == 200
    assert first.cache_control.public is True
    assert first.cache_control.max_age == 60
    etag = first.headers['ETag']

    unchanged = client.get('/api/v1/public/catalog', headers={'If-None-Match': etag})
    assert unchanged.status_code == 304
    assert unchanged.get_data() == b''
