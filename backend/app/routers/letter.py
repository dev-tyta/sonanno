"""The two things the AI does: sort pasted sentences, and write the letter from the saved review."""
from __future__ import annotations

import logging
import time
from datetime import datetime
from typing import Annotated, Callable, TypeVar

from fastapi import APIRouter, Depends, Request
from pydantic import Field
from sqlalchemy.orm import Session

from ..config import Settings
from ..deps import Principal, current_principal, get_db, get_now, get_settings_dep
from ..errors import ApiError
from ..services import letter as letter_service
from ..services import quota, reviews
from ..services.ai import AIError
from ..services.content import Content, Strict, Words, letter_request, marks
from ..services.sort import sort_sentences

router = APIRouter(prefix="/v1", tags=["ai"])
log = logging.getLogger("sonanno.ai")
T = TypeVar("T")

HOLD = {
    "hold": True,
    "message": "There is no letter this time. What you wrote sounds heavy, and it deserves a real person. Someone can talk with you now, for free.",
    "link": "https://findahelpline.com",
}


class WriteLetter(Strict):
    year: int = Field(ge=2000, le=2100)


class Sort(Strict):
    sentences: list[Annotated[Words(200), Field(min_length=1)]] = Field(min_length=1, max_length=150)


def _ask(request: Request, db: Session, settings: Settings, user_id: int, now: datetime, kind: str, job: Callable[..., tuple[T, int]]) -> T:
    """Count it, run it without holding a database connection, and note how it went."""
    ai = request.app.state.ai_client
    if not settings.ai_enabled or ai is None:
        raise ApiError(503, "ai_off", "The AI is switched off right now. Everything else works.")
    try:
        row = quota.reserve(db, settings, user_id, now, kind)
    except quota.QuotaExceeded as e:
        if e.scope == "global":
            raise ApiError(429, "ai_busy", "The AI is busy today. Try again tomorrow. Everything else works.", {"Retry-After": "3600"})
        raise ApiError(429, "ai_limit", "That is all for today. You can ask again tomorrow.", {"Retry-After": "3600"})

    started, status, attempts = time.monotonic(), "error", 1
    try:
        out, attempts = job(ai)
        status = "ok"
        return out
    except letter_service.Hold:
        status = "ok"  # nothing in the records says why
        raise
    except letter_service.LetterRejected as e:
        status, attempts = "rejected", 3
        log.info("letter refused: %s", "; ".join(e.problems)[:200])  # reasons only, never the text
        raise ApiError(502, "ai_rejected", "The letter did not come out right, so we left it out. You can try once more.")
    except ValueError:
        status = "rejected"
        log.info("sorting refused: the answer was not usable")
        raise ApiError(502, "ai_rejected", "The sorting did not work. You can place the lines yourself.")
    except AIError:
        raise ApiError(502, "ai_unavailable", "The AI is not answering right now. This try was not counted.")
    finally:
        quota.finish(db, row, status, attempts, int((time.monotonic() - started) * 1000))


@router.post("/letter")
def write_letter(
    body: WriteLetter,
    request: Request,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    review = reviews.find(db, p.user.id, body.year)
    content = Content.model_validate(review.content)
    facts = letter_request(p.user.name, review.year, content)
    if facts is None:
        raise ApiError(422, "nothing_to_write_from", "Keep a line or two first. The letter is written from them.")

    def job(ai):
        done = letter_service.compose(facts, ai)
        return done.paragraphs, done.attempts

    try:
        paragraphs = _ask(request, db, settings, p.user.id, now, "letter", job)
        letter = {"paragraphs": paragraphs, "keep": list(range(len(paragraphs))), "of": sorted(marks(p.user.name, content))}
    except letter_service.Hold:
        letter = None
    reviews.set_letter(db, review, letter)
    view = reviews.letter_view(review, p.user.name)
    return {**(view or HOLD), "remaining_today": quota.remaining_today(db, settings, p.user.id, now)}


@router.post("/sort")
def sort(
    body: Sort,
    request: Request,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    if sum(map(len, body.sentences)) > 20_000:
        raise ApiError(422, "too_long", "That is more than 20,000 letters. Paste a shorter part.")
    return {"places": _ask(request, db, settings, p.user.id, now, "sort", lambda ai: (sort_sentences(body.sentences, ai), 1))}
