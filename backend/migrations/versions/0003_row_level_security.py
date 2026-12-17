"""switch on row level security, so Supabase's own web API cannot read these tables

Supabase publishes every table in the public schema through its REST and GraphQL API, which anyone holding the
project's public key can call. With row level security on and no policies, that API sees nothing. The Sonanno server
connects as the tables' owner, which row level security does not limit. Does nothing outside Postgres.

Revision ID: 0003
Revises: 0002
"""
from __future__ import annotations

from alembic import op

revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None

TABLES = ('users', 'otp_codes', 'auth_sessions', 'ai_requests', 'reviews', 'share_pictures', 'alembic_version')


def upgrade() -> None:
    if op.get_bind().dialect.name == 'postgresql':
        for t in TABLES:
            op.execute(f'ALTER TABLE {t} ENABLE ROW LEVEL SECURITY')


def downgrade() -> None:
    if op.get_bind().dialect.name == 'postgresql':
        for t in TABLES:
            op.execute(f'ALTER TABLE {t} DISABLE ROW LEVEL SECURITY')
