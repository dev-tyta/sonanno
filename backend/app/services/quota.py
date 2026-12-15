"""Daily limits for the AI letter: per person and overall. Rows hold counts and timing only, never text."""
from __future__ import annotations

from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import Settings
from ..models import AiRequest


class QuotaExceeded(Exception):
    def __init__(self, scope: str):
        super().__init__(scope)
        self.scope = scope  # "user" or "global"


def _window(now: datetime) -> datetime:
    return now - timedelta(days=1)


def used_today(db: Session, user_id: int, now: datetime) -> int:
    return db.scalar(
        select(func.count()).select_from(AiRequest).where(AiRequest.user_id == user_id, AiRequest.created_at > _window(now))
    ) or 0


def remaining_today(db: Session, settings: Settings, user_id: int, now: datetime) -> int:
    return max(0, settings.ai_daily_per_user - used_today(db, user_id, now))


def reserve(db: Session, settings: Settings, user_id: int, now: datetime) -> AiRequest:
    """Count the request first, then check the limits: concurrent requests cannot all slip under."""
    row = AiRequest(user_id=user_id, created_at=now, status="pending")
    db.add(row)
    db.commit()
    mine = used_today(db, user_id, now)
    total = db.scalar(select(func.count()).select_from(AiRequest).where(AiRequest.created_at > _window(now))) or 0
    if mine > settings.ai_daily_per_user:
        db.delete(row)
        db.commit()
        raise QuotaExceeded("user")
    if total > settings.ai_daily_global:
        db.delete(row)
        db.commit()
        raise QuotaExceeded("global")
    return row


def finish(db: Session, row: AiRequest, status: str, attempts: int, ms: int) -> None:
    row.status, row.attempts, row.ms = status, attempts, ms
    db.commit()
