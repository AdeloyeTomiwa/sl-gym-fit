"""Store the email sent to Paystack.

Revision ID: c6d7e8f9a0b1
Revises: b5c6d7e8f9a0
"""

import sqlalchemy as sa
from alembic import op

revision = 'c6d7e8f9a0b1'
down_revision = 'b5c6d7e8f9a0'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('payments') as batch:
        batch.add_column(sa.Column('billing_email', sa.String(length=255), nullable=True))
        batch.create_index('ix_payments_billing_email', ['billing_email'])


def downgrade():
    with op.batch_alter_table('payments') as batch:
        batch.drop_index('ix_payments_billing_email')
        batch.drop_column('billing_email')
