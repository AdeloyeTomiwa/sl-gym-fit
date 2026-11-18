from app.extensions import db
from app.models import Branch


def get_branch_by_id(branch_id: int) -> Branch | None:
    return Branch.query.filter_by(id=branch_id, status='active', deleted_at=None).first()


def get_managed_branch_by_id(branch_id: int) -> Branch | None:
    return Branch.query.filter_by(id=branch_id, deleted_at=None).first()


def list_managed_branches() -> list[Branch]:
    return (
        Branch.query.filter_by(deleted_at=None)
        .order_by(Branch.state, Branch.city, Branch.name)
        .all()
    )


def list_active_branches() -> list[Branch]:
    return (
        Branch.query.filter_by(status='active', deleted_at=None)
        .order_by(Branch.city.asc(), Branch.name.asc())
        .all()
    )


def create_branch(values: dict, plans: list) -> Branch:
    branch = Branch(**values)
    branch.plans = plans
    db.session.add(branch)
    db.session.commit()
    return branch


def save_branch(branch: Branch) -> Branch:
    db.session.commit()
    return branch
