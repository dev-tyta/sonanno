from __future__ import annotations

from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

ROOT = Path(__file__).resolve().parents[1]


def test_migrations_build_the_same_tables_as_the_models_and_can_be_undone(tmp_path, monkeypatch):
    db = tmp_path / "m.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db}")
    cfg = Config(str(ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(ROOT / "migrations"))
    command.upgrade(cfg, "head")
    assert {"users", "otp_codes", "auth_sessions", "ai_requests", "reviews", "share_pictures"} <= set(inspect(create_engine(f"sqlite:///{db}")).get_table_names())
    command.check(cfg)  # raises if the models have drifted from the migrations
    command.downgrade(cfg, "base")
    assert set(inspect(create_engine(f"sqlite:///{db}")).get_table_names()) <= {"alembic_version"}
