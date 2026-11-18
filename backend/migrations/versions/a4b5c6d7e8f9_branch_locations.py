"""Nigerian branch location fields.

Revision ID: a4b5c6d7e8f9
Revises: 91a2b3c4d5e6
"""

from alembic import op
import sqlalchemy as sa

revision = 'a4b5c6d7e8f9'
down_revision = '91a2b3c4d5e6'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('branches') as batch:
        batch.add_column(sa.Column('state', sa.String(length=120), nullable=True))
        batch.add_column(
            sa.Column('country_code', sa.String(length=2), nullable=False, server_default='NG')
        )
        batch.create_index('ix_branches_state', ['state'])
    bind = op.get_bind()
    bind.execute(
        sa.text(
            "UPDATE branches SET state = CASE WHEN city='Abuja' THEN 'FCT' WHEN city IN ('Lekki','Surulere','Lagos') THEN 'Lagos' ELSE 'Unspecified' END WHERE state IS NULL"
        )
    )


def downgrade():
    bind = op.get_bind()
    if bind.execute(
        sa.text(
            "SELECT COUNT(*) FROM branches WHERE country_code <> 'NG' OR state NOT IN ('Lagos','FCT','Unspecified')"
        )
    ).scalar():
        raise RuntimeError('Refusing to discard configured branch location data')
    with op.batch_alter_table('branches') as batch:
        batch.drop_index('ix_branches_state')
        batch.drop_column('country_code')
        batch.drop_column('state')
