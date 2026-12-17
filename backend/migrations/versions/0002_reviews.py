"""reviews, pictures on links, names, kinds of AI request

Revision ID: 0002
Revises: 0001
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('name', sa.String(length=40), server_default='', nullable=False))
    with op.batch_alter_table('ai_requests') as t:
        t.add_column(sa.Column('kind', sa.String(length=8), server_default='letter', nullable=False))
        t.alter_column('user_id', existing_type=sa.Integer(), nullable=True)
    op.create_table('reviews',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('year', sa.Integer(), nullable=False),
    sa.Column('content', sa.JSON(), nullable=False),
    sa.Column('letter', sa.JSON(none_as_null=True), nullable=True),
    sa.Column('revision', sa.Integer(), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('share_slug', sa.String(length=32), nullable=True),
    sa.Column('shared', sa.JSON(none_as_null=True), nullable=True),
    sa.Column('opens', sa.Integer(), nullable=False),
    sa.Column('make_mine', sa.Integer(), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('share_slug'),
    sa.UniqueConstraint('user_id', 'year', name='uq_reviews_user_year')
    )
    op.create_table('share_pictures',
    sa.Column('review_id', sa.Integer(), nullable=False),
    sa.Column('number', sa.Integer(), nullable=False),
    sa.Column('jpeg', sa.LargeBinary(), nullable=False),
    sa.ForeignKeyConstraint(['review_id'], ['reviews.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('review_id', 'number')
    )


def downgrade() -> None:
    op.drop_table('share_pictures')
    op.drop_table('reviews')
    op.execute('DELETE FROM ai_requests WHERE user_id IS NULL')
    with op.batch_alter_table('ai_requests') as t:
        t.alter_column('user_id', existing_type=sa.Integer(), nullable=False)
        t.drop_column('kind')
    with op.batch_alter_table('users') as t:
        t.drop_column('name')
