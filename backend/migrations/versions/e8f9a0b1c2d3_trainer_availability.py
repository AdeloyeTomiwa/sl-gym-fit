"""add trainer availability

Revision ID: e8f9a0b1c2d3
Revises: d7e8f9a0b1c2
"""

import sqlalchemy as sa
from alembic import op

revision = 'e8f9a0b1c2d3'
down_revision = 'd7e8f9a0b1c2'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'trainer_availability',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('trainer_id', sa.Integer(), nullable=False),
        sa.Column('weekday', sa.Integer(), nullable=False),
        sa.Column('start_time', sa.Time(), nullable=False),
        sa.Column('end_time', sa.Time(), nullable=False),
        sa.Column(
            'created_at', sa.DateTime(), nullable=False, server_default=sa.func.current_timestamp()
        ),
        sa.Column(
            'updated_at', sa.DateTime(), nullable=False, server_default=sa.func.current_timestamp()
        ),
        sa.CheckConstraint('weekday >= 0 AND weekday <= 6', name='ck_trainer_availability_day'),
        sa.CheckConstraint('end_time > start_time', name='ck_trainer_availability_times'),
        sa.ForeignKeyConstraint(['trainer_id'], ['trainers.id']),
        sa.UniqueConstraint(
            'trainer_id', 'weekday', 'start_time', 'end_time', name='uq_trainer_availability_slot'
        ),
    )
    op.create_index('ix_trainer_availability_trainer_id', 'trainer_availability', ['trainer_id'])
    op.create_index(
        'ix_trainer_availability_day', 'trainer_availability', ['trainer_id', 'weekday']
    )


def downgrade():
    op.drop_index('ix_trainer_availability_day', table_name='trainer_availability')
    op.drop_index('ix_trainer_availability_trainer_id', table_name='trainer_availability')
    op.drop_table('trainer_availability')
