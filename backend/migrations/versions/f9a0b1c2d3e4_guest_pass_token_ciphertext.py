"""store encrypted guest pass entry tokens

Revision ID: f9a0b1c2d3e4
Revises: e8f9a0b1c2d3
"""

import sqlalchemy as sa
from alembic import op

revision = 'f9a0b1c2d3e4'
down_revision = 'e8f9a0b1c2d3'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('guest_passes') as batch:
        batch.add_column(sa.Column('token_ciphertext', sa.String(length=500), nullable=True))


def downgrade():
    with op.batch_alter_table('guest_passes') as batch:
        batch.drop_column('token_ciphertext')
