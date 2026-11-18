"""Revocable sessions, password reset and canonical roles.

Revision ID: 91a2b3c4d5e6
Revises: 68f28508e264
"""

from alembic import op
import sqlalchemy as sa

revision = '91a2b3c4d5e6'
down_revision = '68f28508e264'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('users') as batch:
        batch.add_column(sa.Column('managed_branch_id', sa.Integer(), nullable=True))
        batch.create_foreign_key(
            'fk_users_managed_branch', 'branches', ['managed_branch_id'], ['id']
        )
        batch.create_index('ix_users_managed_branch_id', ['managed_branch_id'])
    op.create_table(
        'auth_sessions',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
        sa.Column('revoked', sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index('ix_auth_sessions_user_id', 'auth_sessions', ['user_id'])
    op.create_table(
        'password_resets',
        sa.Column('token_hash', sa.String(64), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
        sa.Column('used', sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index('ix_password_resets_user_id', 'password_resets', ['user_id'])
    op.create_table(
        'auth_throttles',
        sa.Column('key', sa.String(64), primary_key=True),
        sa.Column('attempts', sa.Integer(), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_auth_throttles_expires_at', 'auth_throttles', ['expires_at'])
    bind = op.get_bind()
    for role in ('visitor', 'member', 'trainer', 'branch_manager', 'finance_admin', 'super_admin'):
        if not bind.execute(
            sa.text('SELECT id FROM roles WHERE name=:name'), {'name': role}
        ).first():
            bind.execute(sa.text('INSERT INTO roles (name) VALUES (:name)'), {'name': role})
    # Legacy admin/manager accounts were publicly self-assignable. They are NOT promoted.
    # Unknown/legacy roles remain stored but cannot authenticate until reviewed via CLI.


def downgrade():
    bind = op.get_bind()
    for table in ('auth_sessions', 'password_resets', 'auth_throttles'):
        if bind.execute(sa.text(f'SELECT COUNT(*) FROM {table}')).scalar():
            raise RuntimeError(
                'Refusing to discard authentication records; reconcile before rollback'
            )
    if bind.execute(
        sa.text('SELECT COUNT(*) FROM users WHERE managed_branch_id IS NOT NULL')
    ).scalar():
        raise RuntimeError('Refusing to discard branch assignments')
    for table in ('auth_throttles', 'password_resets', 'auth_sessions'):
        op.drop_table(table)
    with op.batch_alter_table('users') as batch:
        batch.drop_constraint('fk_users_managed_branch', type_='foreignkey')
        batch.drop_index('ix_users_managed_branch_id')
        batch.drop_column('managed_branch_id')
    for name in ('visitor', 'branch_manager', 'finance_admin'):
        bind.execute(
            sa.text(
                'DELETE FROM roles WHERE name=:name AND id NOT IN '
                '(SELECT role_id FROM role_permissions) AND name NOT IN (SELECT role FROM users)'
            ),
            {'name': name},
        )
