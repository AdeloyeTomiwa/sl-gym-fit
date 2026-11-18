from datetime import datetime

from app.extensions import db
from app.models import Membership, MembershipPlan


def get_membership_plan(plan_id: int) -> MembershipPlan | None:
    return MembershipPlan.query.filter_by(id=plan_id, status='active', deleted_at=None).first()


def list_active_membership_plans() -> list[MembershipPlan]:
    return (
        MembershipPlan.query.filter_by(status='active', deleted_at=None)
        .order_by(MembershipPlan.price_kobo.asc())
        .all()
    )


def list_managed_membership_plans() -> list[MembershipPlan]:
    return MembershipPlan.query.filter_by(deleted_at=None).order_by(MembershipPlan.id.asc()).all()


def get_managed_membership_plan(plan_id: int) -> MembershipPlan | None:
    return MembershipPlan.query.filter_by(id=plan_id, deleted_at=None).first()


def save_membership_plan(plan: MembershipPlan) -> MembershipPlan:
    db.session.add(plan)
    db.session.commit()
    return plan


def create_membership_plan(values: dict, branches: list) -> MembershipPlan:
    plan = MembershipPlan(**values)
    plan.branches = branches
    db.session.add(plan)
    db.session.commit()
    return plan


def create_membership(
    user_id: int,
    plan_id: int,
    status: str = 'active',
    home_branch_id: int | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
) -> Membership:
    membership = Membership(
        user_id=user_id,
        plan_id=plan_id,
        status=status,
        home_branch_id=home_branch_id,
        start_date=start_date or datetime.now(),
        end_date=end_date,
    )
    db.session.add(membership)
    db.session.commit()
    return membership


def get_active_membership(user_id: int, now: datetime) -> Membership | None:
    return (
        Membership.query.filter(
            Membership.user_id == user_id,
            Membership.status == 'active',
            (Membership.end_date.is_(None)) | (Membership.end_date > now),
        )
        .order_by(Membership.id.desc())
        .first()
    )


def count_active_memberships() -> int:
    return Membership.query.filter_by(status='active').count()


def get_active_membership_by_user_and_plan(
    user_id: int, plan_id: int, now: datetime
) -> Membership | None:
    return (
        Membership.query.filter(
            Membership.user_id == user_id,
            Membership.plan_id == plan_id,
            Membership.status == 'active',
            (Membership.end_date.is_(None)) | (Membership.end_date > now),
        )
        .order_by(Membership.id.desc())
        .first()
    )


def list_memberships_for_user(user_id: int) -> list[Membership]:
    return (
        Membership.query.filter_by(user_id=user_id)
        .order_by(Membership.start_date.desc(), Membership.id.desc())
        .all()
    )


def get_membership_for_user(membership_id: int, user_id: int) -> Membership | None:
    return Membership.query.filter_by(id=membership_id, user_id=user_id).first()


def save_membership(membership: Membership) -> Membership:
    db.session.add(membership)
    db.session.commit()
    return membership


def expire_ended_memberships(user_id: int, now: datetime) -> int:
    records = Membership.query.filter(
        Membership.user_id == user_id,
        Membership.status.in_(('active', 'frozen')),
        Membership.end_date.is_not(None),
        Membership.end_date <= now,
    ).all()
    for membership in records:
        membership.status = 'expired'
    if records:
        db.session.commit()
    return len(records)
