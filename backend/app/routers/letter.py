from __future__ import annotations

import logging
import time
from datetime import datetime

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from ..config import Settings
from ..deps import Principal, current_principal, get_db, get_now, get_settings_dep
from ..errors import ApiError
from ..services import letter as letter_service
from ..services import quota
from ..services.ai import AIError

router = APIRouter(prefix="/v1", tags=["letter"])
log = logging.getLogger("sonanno.letter")


@router.post("/letter")
def write_letter(
    body: letter_service.LetterRequest,
    request: Request,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    ai = request.app.state.ai_client
    if not settings.ai_enabled or ai is None:
        raise ApiError(503, "ai_off", "The AI letter is switched off. Your own letter is still there.")

    try:
        row = quota.reserve(db, settings, p.user.id, now)
    except quota.QuotaExceeded as e:
        if e.scope == "global":
            raise ApiError(429, "ai_busy", "The AI letter is busy today. Your own letter is still there.", {"Retry-After": "3600"})
        raise ApiError(429, "ai_limit", "You have used today's AI letters. Your own letter is still there.", {"Retry-After": "3600"})

    started = time.monotonic()
    try:
        done = letter_service.compose(body, ai)
    except letter_service.LetterRejected as e:
        quota.finish(db, row, "rejected", 2, int((time.monotonic() - started) * 1000))
        log.info("letter rejected after checks: %s", "; ".join(e.problems)[:200])  # reasons only, never the text
        raise ApiError(502, "ai_rejected", "The AI letter did not pass the checks. Your own letter is still there.")
    except AIError:
        quota.finish(db, row, "error", 1, int((time.monotonic() - started) * 1000))
        raise ApiError(502, "ai_unavailable", "The AI letter is not available right now. Your own letter is still there.")

    quota.finish(db, row, "ok", done.attempts, int((time.monotonic() - started) * 1000))
    return {
        "letter": done.letter,
        "generated_by": "ai",
        "model": ai.model,
        "remaining_today": quota.remaining_today(db, settings, p.user.id, now),
    }
