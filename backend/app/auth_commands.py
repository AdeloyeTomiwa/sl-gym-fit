import click
from flask.cli import with_appcontext
from sqlalchemy import update

from app.extensions import db
from app.models import AuthSession, Branch, User
from app.services.authorization import ROLES
from app.services.session_service import issue_reset


def register_auth_commands(app):
    app.cli.add_command(set_role)
    app.cli.add_command(reset_token)


@click.command('set-role')
@click.argument('email')
@click.argument('role', type=click.Choice(ROLES[1:]))
@click.option('--branch-id', type=int)
@with_appcontext
def set_role(email, role, branch_id):
    """Trusted local administrator command; never exposed to public registration."""
    user = User.query.filter_by(email=email.strip().lower(), deleted_at=None).first()
    if user is None:
        raise click.ClickException('Register the account first')
    if role == 'branch_manager':
        branch = db.session.get(Branch, branch_id) if branch_id else None
        if branch is None or branch.deleted_at:
            raise click.ClickException('A valid --branch-id is required for branch managers')
    user.role = role
    user.managed_branch_id = branch_id if role == 'branch_manager' else None
    db.session.execute(
        update(AuthSession).where(AuthSession.user_id == user.id).values(revoked=True)
    )
    db.session.commit()
    click.echo('Role updated; existing sessions revoked. Log in again.')


@click.command('issue-password-reset')
@click.argument('email')
@with_appcontext
def reset_token(email):
    """Local development/manual recovery only. Treat output as a secret."""
    token = issue_reset(email)
    if token is None:
        raise click.ClickException('Account unavailable')
    click.echo(token)
