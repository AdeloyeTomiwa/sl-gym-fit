from datetime import datetime

from app.models import Branch, GymClass, Membership, MembershipPlan
from app.repositories import (
    branch_repository,
    class_repository,
    membership_repository,
    user_repository,
)


def _resolve_plans(plan_ids: list[int]) -> list[MembershipPlan]:
    unique_ids = list(dict.fromkeys(plan_ids))
    plans = (
        MembershipPlan.query.filter(
            MembershipPlan.id.in_(unique_ids),
            MembershipPlan.status == 'active',
            MembershipPlan.deleted_at.is_(None),
        ).all()
        if unique_ids
        else []
    )
    if len(plans) != len(unique_ids):
        raise ValueError('One or more membership plans do not exist')
    return plans


def serialize_branch(branch: Branch) -> dict:
    return {
        'id': branch.id,
        'name': branch.name,
        'city': branch.city,
        'state': branch.state,
        'country_code': branch.country_code,
        'address': branch.address,
        'phone': branch.phone,
        'opening_hours': branch.opening_hours or {},
        'facilities': branch.facilities or [],
        'status': branch.status,
        'available_plan_ids': sorted(plan.id for plan in branch.plans),
        'created_at': branch.created_at.isoformat(),
        'updated_at': branch.updated_at.isoformat(),
    }


def list_managed_branches(actor) -> list[dict]:
    records = branch_repository.list_managed_branches()
    if actor.role == 'branch_manager':
        records = [item for item in records if item.id == actor.managed_branch_id]
    return [serialize_branch(item) for item in records]


def create_branch(**payload) -> Branch:
    plan_ids = payload.pop('available_plan_ids', [])
    plans = _resolve_plans(plan_ids)
    for key in ('name', 'city', 'state', 'address'):
        payload[key] = payload[key].strip()
    duplicate = Branch.query.filter_by(
        name=payload['name'], city=payload['city'], state=payload['state'], deleted_at=None
    ).first()
    if duplicate:
        raise ValueError('A branch with this name and location already exists')
    payload['country_code'] = 'NG'
    return branch_repository.create_branch(payload, plans)


def update_branch(branch_id: int, payload: dict, actor) -> Branch:
    branch = branch_repository.get_managed_branch_by_id(branch_id)
    if branch is None:
        raise LookupError('Branch not found')
    if actor.role == 'branch_manager' and actor.managed_branch_id != branch_id:
        raise PermissionError('Forbidden')
    if actor.role == 'branch_manager' and any(
        key in payload for key in ('status', 'available_plan_ids')
    ):
        raise PermissionError('Branch managers cannot change status or plan access')
    if 'available_plan_ids' in payload:
        branch.plans = _resolve_plans(payload.pop('available_plan_ids'))
    for key, value in payload.items():
        if key in ('name', 'city', 'state', 'address') and isinstance(value, str):
            value = value.strip()
        setattr(branch, key, value)
    return branch_repository.save_branch(branch)


def list_classes() -> list[GymClass]:
    return class_repository.list_classes()


def create_class(
    title: str,
    trainer_name: str,
    branch_id: int,
    start_time: datetime,
    capacity: int,
) -> GymClass:
    if branch_repository.get_branch_by_id(branch_id) is None:
        raise ValueError('Branch not found')
    return class_repository.create_class(
        title=title,
        trainer_name=trainer_name,
        branch_id=branch_id,
        start_time=start_time,
        capacity=capacity,
    )


def create_membership_plan(
    **payload,
) -> MembershipPlan:
    branch_ids = payload.pop('available_branch_ids', [])
    branches = _resolve_branches(branch_ids)
    _validate_plan(payload, branches)
    payload['name'] = payload['name'].strip()
    if MembershipPlan.query.filter_by(name=payload['name'], deleted_at=None).first():
        raise ValueError('A membership plan with this name already exists')
    return membership_repository.create_membership_plan(payload, branches)


def _resolve_branches(branch_ids: list[int]) -> list[Branch]:
    unique_ids = list(dict.fromkeys(branch_ids))
    branches = (
        Branch.query.filter(
            Branch.id.in_(unique_ids), Branch.status == 'active', Branch.deleted_at.is_(None)
        ).all()
        if unique_ids
        else []
    )
    if len(branches) != len(unique_ids):
        raise ValueError('One or more branches do not exist')
    return branches


def _validate_plan(payload: dict, branches: list[Branch]) -> None:
    if payload.get('freeze_max_days', 0) < payload.get('freeze_min_days', 0):
        raise ValueError('Maximum freeze days cannot be less than minimum freeze days')
    scope = payload.get('branch_scope', 'all')
    if scope == 'single' and len(branches) != 1:
        raise ValueError('Single-branch plans require exactly one branch')
    if scope == 'selected' and not branches:
        raise ValueError('Selected-branch plans require at least one branch')
    if scope == 'all' and branches:
        raise ValueError('All-branch plans must not contain branch restrictions')


def serialize_membership_plan(plan: MembershipPlan) -> dict:
    return {
        'id': plan.id,
        'name': plan.name,
        'duration_days': plan.duration_days,
        'price_kobo': plan.price_kobo,
        'joining_fee_kobo': plan.joining_fee_kobo,
        'booking_limit_per_week': plan.booking_limit_per_week,
        'guest_passes_per_month': plan.guest_passes_per_month,
        'freeze_enabled': plan.freeze_enabled,
        'freeze_min_days': plan.freeze_min_days,
        'freeze_max_days': plan.freeze_max_days,
        'class_access': plan.class_access,
        'all_day_access': plan.all_day_access,
        'branch_scope': plan.branch_scope,
        'available_branch_ids': sorted(branch.id for branch in plan.branches),
        'status': plan.status,
    }


def list_managed_membership_plans() -> list[dict]:
    return [
        serialize_membership_plan(plan)
        for plan in membership_repository.list_managed_membership_plans()
    ]


def update_membership_plan(plan_id: int, payload: dict) -> MembershipPlan:
    plan = membership_repository.get_managed_membership_plan(plan_id)
    if plan is None:
        raise LookupError('Membership plan not found')
    branches = plan.branches
    if 'available_branch_ids' in payload:
        branches = _resolve_branches(payload.pop('available_branch_ids'))
    proposed = {
        'branch_scope': payload.get('branch_scope', plan.branch_scope),
        'freeze_min_days': payload.get('freeze_min_days', plan.freeze_min_days),
        'freeze_max_days': payload.get('freeze_max_days', plan.freeze_max_days),
    }
    _validate_plan(proposed, branches)
    if 'name' in payload:
        payload['name'] = payload['name'].strip()
        duplicate = MembershipPlan.query.filter(
            MembershipPlan.name == payload['name'],
            MembershipPlan.id != plan.id,
            MembershipPlan.deleted_at.is_(None),
        ).first()
        if duplicate:
            raise ValueError('A membership plan with this name already exists')
    plan.branches = branches
    for key, value in payload.items():
        setattr(plan, key, value)
    return membership_repository.save_membership_plan(plan)


def create_membership(user_id: int, plan_id: int) -> Membership:
    user = user_repository.get_user_by_id(user_id)
    plan = membership_repository.get_membership_plan(plan_id)
    if user is None or plan is None:
        raise ValueError('User or plan not found')
    return membership_repository.create_membership(user_id=user_id, plan_id=plan_id)
