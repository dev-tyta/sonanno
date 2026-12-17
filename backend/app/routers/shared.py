"""What a friend opens: the shared page, its pictures, and the counted "Make mine" link."""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse, RedirectResponse, Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from ..config import Settings
from ..deps import get_db, get_settings_dep
from ..models import Review, SharePicture

router = APIRouter(tags=["shared"])
TEMPLATE = Path(__file__).resolve().parents[1] / "templates" / "shared.html"  # written by tools/build.mjs from the player page
BOTS = re.compile(r"bot|crawl|spider|preview|whatsapp|facebookexternalhit|slack|discord|telegram", re.I)
GONE = "<!doctype html><meta charset=utf-8><meta name=robots content=noindex><title>Sonanno</title><p style='font:18px system-ui;margin:40px'>This year is no longer shared.</p>"


def _review(db: Session, slug: str) -> Review | None:
    return db.scalar(select(Review).where(Review.share_slug == slug)) if re.fullmatch(r"[\w-]{12}", slug) else None


def _json(data) -> str:
    """JSON that can sit inside a script element."""
    return json.dumps(data, ensure_ascii=False).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


@router.get("/y/{slug}", response_class=HTMLResponse, include_in_schema=False)
def page(slug: str, request: Request, db: Session = Depends(get_db), settings: Settings = Depends(get_settings_dep)):
    row = _review(db, slug)
    if row is None or not row.shared:
        return HTMLResponse(GONE, status_code=404)
    if not BOTS.search(request.headers.get("user-agent", "")):
        db.execute(update(Review).where(Review.id == row.id).values(opens=Review.opens + 1))
        db.commit()
    copy, here = row.shared, f"{settings.public_url}/y/{slug}"
    pictures = list(db.scalars(select(SharePicture.number).where(SharePicture.review_id == row.id, SharePicture.number > 0)))
    data = {**copy, "pictures": {str(n): f"{here}/{n}.jpg" for n in pictures}, "mine": f"{here}/mine"}
    who = copy["review"]["name"]
    title = html.escape(f"{who}’s {row.year}" if who else f"A year: {row.year}")
    # one pass, so words in a name that look like a placeholder ("__DATA__") stay words
    fill = {"__SITE__": settings.site_url, "__TITLE__": title, "__URL__": here, "__DATA__": _json(data)}
    out = re.sub(r"__(SITE|TITLE|URL|DATA)__", lambda m: fill[m.group(0)], TEMPLATE.read_text(encoding="utf-8"))
    csp = (f"default-src 'none'; script-src {settings.site_url}; style-src {settings.site_url} 'unsafe-inline'; font-src {settings.site_url}; "
           f"img-src {settings.public_url} {settings.site_url} data: blob:; media-src {settings.site_url} blob:; connect-src 'none'; base-uri 'none'; form-action 'none'")
    return HTMLResponse(out, headers={"Content-Security-Policy": csp, "X-Robots-Tag": "noindex", "Cache-Control": "no-cache"})


@router.get("/y/{slug}/{number}.jpg", include_in_schema=False)
def picture(slug: str, number: int, db: Session = Depends(get_db)):
    row = _review(db, slug)
    jpeg = row and db.scalar(select(SharePicture.jpeg).where(SharePicture.review_id == row.id, SharePicture.number == number))
    if not jpeg:
        return Response(status_code=404)
    return Response(jpeg, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=300", "X-Robots-Tag": "noindex"})


@router.get("/y/{slug}/mine", include_in_schema=False)
def mine(slug: str, db: Session = Depends(get_db), settings: Settings = Depends(get_settings_dep)):
    row = _review(db, slug)
    if row is not None and row.shared:
        db.execute(update(Review).where(Review.id == row.id).values(make_mine=Review.make_mine + 1))
        db.commit()
    return RedirectResponse(settings.site_url + "/", status_code=303)
