"""Bind membership orders to a home branch.

Revision ID: b5c6d7e8f9a0
Revises: a4b5c6d7e8f9
"""

import sqlalchemy as sa
from alembic import op

revision = 'b5c6d7e8f9a0'
down_revision = 'a4b5c6d7e8f9'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('payments') as batch:
        batch.add_column(sa.Column('home_branch_id', sa.Integer(), nullable=True))
        batch.create_foreign_key('fk_payments_home_branch', 'branches', ['home_branch_id'], ['id'])
        batch.create_index('ix_payments_home_branch_id', ['home_branch_id'])


def downgrade():
    bind = op.get_bind()
    if bind.execute(
        sa.text('SELECT COUNT(*) FROM payments WHERE home_branch_id IS NOT NULL')
    ).scalar():
        raise RuntimeError('Refusing to discard payment branch selections')
    with op.batch_alter_table('payments') as batch:
        batch.drop_index('ix_payments_home_branch_id')
        batch.drop_constraint('fk_payments_home_branch', type_='foreignkey')
        batch.drop_column('home_branch_id')
