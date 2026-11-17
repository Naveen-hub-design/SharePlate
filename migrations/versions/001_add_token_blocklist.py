"""add token blocklist table

Revision ID: 001_token_blocklist
Revises: 
Create Date: 2026-11-17 20:05:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '001_token_blocklist'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    existing_tables = inspector.get_table_names()

    if 'token_blocklist' not in existing_tables:
        op.create_table(
            'token_blocklist',
            sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
            sa.Column('jti', sa.String(length=36), nullable=False),
            sa.Column('token_type', sa.String(length=10), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=True),
            sa.Column('revoked_at', sa.DateTime(), nullable=False),
            sa.Column('expires_at', sa.DateTime(), nullable=True),
            sa.Column('reason', sa.String(length=100), nullable=True),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_token_blocklist_jti'), 'token_blocklist', ['jti'], unique=True)
        op.create_index(op.f('ix_token_blocklist_token_type'), 'token_blocklist', ['token_type'], unique=False)
        op.create_index(op.f('ix_token_blocklist_user_id'), 'token_blocklist', ['user_id'], unique=False)


def downgrade():
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    existing_tables = inspector.get_table_names()

    if 'token_blocklist' in existing_tables:
        existing_indices = [idx['name'] for idx in inspector.get_indexes('token_blocklist')]
        if op.f('ix_token_blocklist_user_id') in existing_indices:
            op.drop_index(op.f('ix_token_blocklist_user_id'), table_name='token_blocklist')
        if op.f('ix_token_blocklist_token_type') in existing_indices:
            op.drop_index(op.f('ix_token_blocklist_token_type'), table_name='token_blocklist')
        if op.f('ix_token_blocklist_jti') in existing_indices:
            op.drop_index(op.f('ix_token_blocklist_jti'), table_name='token_blocklist')
        op.drop_table('token_blocklist')
