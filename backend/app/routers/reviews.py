from __future__ import annotations

import base64
import binascii
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Path
from pydantic import AfterValidator, Field
from sqlalchemy.orm import Session

from ..config import Settings
from ..deps import Principal, current_principal, get_db, get_now, get_settings_dep
from ..errors import ApiError
from ..services import reviews
from ..services.content import Content, Name, Strict

router = APIRouter(prefix="/v1/reviews", tags=["reviews"])


def _open(year: int, now: datetime) -> None:
    """Only this year and last year can be written or shared, so nobody can fill a hundred years with pictures.
    Older years can still be read and deleted."""
    current = now.year if now.month >= 7 else now.year - 1
    if year not in (current, current - 1):
        raise ApiError(422, "year_closed", f"Only {current - 1} and {current} can be changed.")
Year = Annotated[int, Path(ge=2000, le=2100)]
PICTURE_BYTES = 300_000  # seven of these still fit under the 3 MB limit for this route


def _jpeg(v: str) -> str:
    try:
        raw = base64.b64decode(v, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError("not base64")
    if not raw.startswith(b"\xff\xd8\xff") or len(raw) > PICTURE_BYTES:
        raise ValueError("not a small JPEG")
    return v


Jpeg = Annotated[str, AfterValidator(_jpeg)]


class Save(Strict):
    revision: int = Field(ge=0)  # the one this edit started from; 0 for a first save
    name: Name | None = None
    content: Content


class Keep(Strict):
    keep: list[int] = Field(max_length=6)


class Share(Strict):
    revision: int = Field(ge=1)
    preview: Jpeg
    pictures: Annotated[dict[Annotated[str, Field(pattern=r"^[a-z0-9]{1,16}$")], Jpeg], Field(max_length=6)] = {}


@router.get("/{year}")
def load(year: Year, p: Principal = Depends(current_principal), db: Session = Depends(get_db), settings: Settings = Depends(get_settings_dep)):
    return reviews.view(reviews.find(db, p.user.id, year), p.user.name, settings.public_url)


@router.put("/{year}")
def save(
    year: Year,
    body: Save,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    _open(year, now)
    row = reviews.save(db, p.user, year, body.content, body.name, body.revision, now)
    if row is None:
        db.refresh(p.user)
        saved = reviews.view(reviews.find(db, p.user.id, year), p.user.name, settings.public_url)
        raise ApiError(409, "changed_elsewhere", "This year was changed somewhere else.", extra={"saved": saved})
    return reviews.view(row, p.user.name, settings.public_url)


@router.delete("/{year}", status_code=204)
def delete(year: Year, p: Principal = Depends(current_principal), db: Session = Depends(get_db)):
    reviews.remove(db, reviews.find(db, p.user.id, year))


@router.put("/{year}/letter")
def keep_paragraphs(year: Year, body: Keep, p: Principal = Depends(current_principal), db: Session = Depends(get_db)):
    row = reviews.find(db, p.user.id, year)
    if not row.letter:
        raise ApiError(404, "no_letter", "There is no letter yet.")
    keep = sorted({i for i in body.keep if 0 <= i < len(row.letter["paragraphs"])})
    reviews.set_letter(db, row, {**row.letter, "keep": keep})
    return reviews.letter_view(row, p.user.name)


@router.put("/{year}/share")
def share(
    year: Year, body: Share, p: Principal = Depends(current_principal), db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep), now: datetime = Depends(get_now),
):
    _open(year, now)
    row = reviews.find(db, p.user.id, year)
    if row.revision != body.revision:
        saved = reviews.view(row, p.user.name, settings.public_url)
        raise ApiError(409, "changed_elsewhere", "This year was changed somewhere else.", extra={"saved": saved})
    reviews.share(db, row, p.user.name, base64.b64decode(body.preview), {k: base64.b64decode(v) for k, v in body.pictures.items()})
    return reviews.view(reviews.find(db, p.user.id, year), p.user.name, settings.public_url)["share"]


@router.delete("/{year}/share", status_code=204)
def unshare(year: Year, p: Principal = Depends(current_principal), db: Session = Depends(get_db)):
    reviews.unshare(db, reviews.find(db, p.user.id, year))
