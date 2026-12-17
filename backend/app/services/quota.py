"""Daily limits for AI requests: per person and kind, and overall. Rows hold counts and timing only, never text."""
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


def _limit(settings: Settings, kind: str) -> int:
    return settings.ai_daily_sorts if kind == "sort" else settings.ai_daily_per_user


def used_today(db: Session, user_id: int, now: datetime, kind: str = "letter") -> int:
    """A try that failed because the AI was down is not counted against the person."""
    return db.scalar(
        select(func.count())
        .select_from(AiRequest)
        .where(AiRequest.user_id == user_id, AiRequest.kind == kind, AiRequest.status != "error", AiRequest.created_at > _window(now))
    ) or 0


def remaining_today(db: Session, settings: Settings, user_id: int, now: datetime, kind: str = "letter") -> int:
    return max(0, _limit(settings, kind) - used_today(db, user_id, now, kind))


def reserve(db: Session, settings: Settings, user_id: int, now: datetime, kind: str = "letter") -> AiRequest:
    """Count the request first, then check the limits: concurrent requests cannot all slip under.
    Ends its transaction, so no database connection is held while the AI thinks."""
    row = AiRequest(user_id=user_id, kind=kind, created_at=now, status="pending")
    db.add(row)
    db.commit()
    mine = used_today(db, user_id, now, kind)
    total = db.scalar(select(func.count()).select_from(AiRequest).where(AiRequest.created_at > _window(now))) or 0
    scope = "user" if mine > _limit(settings, kind) else "global" if total > settings.ai_daily_global else None
    if scope:
        db.delete(row)
    db.commit()
    if scope:
        raise QuotaExceeded(scope)
    return row


def finish(db: Session, row: AiRequest, status: str, attempts: int, ms: int) -> None:
    row.status, row.attempts, row.ms = status, attempts, ms
    db.commit()
