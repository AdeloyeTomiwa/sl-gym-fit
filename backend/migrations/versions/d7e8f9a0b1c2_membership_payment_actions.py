"""Track membership lifecycle actions on payments.

Revision ID: d7e8f9a0b1c2
Revises: c6d7e8f9a0b1
"""

import sqlalchemy as sa
from alembic import op

revision = 'd7e8f9a0b1c2'
down_revision = 'c6d7e8f9a0b1'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('payments') as batch:
        batch.add_column(
            sa.Column(
                'membership_action', sa.String(length=20), nullable=False, server_default='purchase'
            )
        )
        batch.add_column(sa.Column('source_membership_id', sa.Integer(), nullable=True))
        batch.create_foreign_key(
            'fk_payments_source_membership', 'memberships', ['source_membership_id'], ['id']
        )
        batch.create_index('ix_payments_source_membership_id', ['source_membership_id'])
        batch.create_check_constraint(
            'ck_payments_membership_action',
            "membership_action IN ('purchase','renewal','plan_change')",
        )


def downgrade():
    with op.batch_alter_table('payments') as batch:
        batch.drop_constraint('ck_payments_membership_action', type_='check')
        batch.drop_index('ix_payments_source_membership_id')
        batch.drop_constraint('fk_payments_source_membership', type_='foreignkey')
        batch.drop_column('source_membership_id')
        batch.drop_column('membership_action')
