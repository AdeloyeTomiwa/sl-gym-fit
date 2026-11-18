from app.models import Trainer
from app.repositories import branch_repository, class_repository, membership_repository


def _branch(branch):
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
    }


def _plan(plan):
    return {
        'id': plan.id,
        'name': plan.name,
        'price_kobo': plan.price_kobo,
        'joining_fee_kobo': plan.joining_fee_kobo,
        'duration_days': plan.duration_days,
        'booking_limit_per_week': plan.booking_limit_per_week,
        'guest_passes_per_month': plan.guest_passes_per_month,
        'freeze_enabled': plan.freeze_enabled,
        'class_access': plan.class_access,
        'all_day_access': plan.all_day_access,
        'branch_scope': plan.branch_scope,
        'branch_ids': [branch.id for branch in plan.branches if branch.status == 'active'],
    }


def _gym_class(gym_class):
    return {
        'id': gym_class.id,
        'title': gym_class.title,
        'trainer_name': gym_class.trainer_name,
        'branch_id': gym_class.branch_id,
        'branch_name': gym_class.branch.name,
        'start_time': gym_class.start_time.isoformat(),
        'end_time': gym_class.end_time.isoformat() if gym_class.end_time else None,
        'capacity': gym_class.capacity,
    }


def _trainer(trainer):
    return {
        'id': trainer.id,
        'name': trainer.user.full_name,
        'branch_id': trainer.branch_id,
        'branch_name': trainer.branch.name if trainer.branch else None,
        'bio': trainer.bio,
        'certifications': trainer.certifications or [],
        'specialties': trainer.specialties or [],
        'availability': [
            {
                'weekday': slot.weekday,
                'start_time': slot.start_time.isoformat(timespec='minutes'),
                'end_time': slot.end_time.isoformat(timespec='minutes'),
            }
            for slot in sorted(
                trainer.availability, key=lambda item: (item.weekday, item.start_time)
            )
        ],
    }


def public_catalog():
    branches = branch_repository.list_active_branches()
    plans = membership_repository.list_active_membership_plans()
    classes = class_repository.list_classes()
    trainers = (
        Trainer.query.filter_by(status='active', deleted_at=None)
        .join(Trainer.user)
        .filter_by(is_active=True, deleted_at=None)
        .order_by(Trainer.id.asc())
        .all()
    )
    return {
        'branches': [_branch(item) for item in branches],
        'plans': [_plan(item) for item in plans],
        'classes': [_gym_class(item) for item in classes],
        'trainers': [_trainer(item) for item in trainers],
    }


def public_branch(branch_id):
    branch = branch_repository.get_branch_by_id(branch_id)
    if branch is None:
        return None
    return {
        **_branch(branch),
        'plans': [
            _plan(plan)
            for plan in membership_repository.list_active_membership_plans()
            if plan.branch_scope == 'all' or branch in plan.branches
        ],
        'classes': [
            _gym_class(item)
            for item in class_repository.list_classes()
            if item.branch_id == branch.id
        ],
        'trainers': [
            _trainer(item)
            for item in Trainer.query.filter_by(
                branch_id=branch.id, status='active', deleted_at=None
            ).all()
        ],
    }
