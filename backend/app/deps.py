"""Shared request dependencies: settings, database, clock, who is signed in."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Iterator

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from .config import Settings
from .db import utcnow
from .errors import ApiError
from .models import AuthSession, User
from .services import auth as auth_service

COOKIE = "sonanno_session"


def get_settings_dep(request: Request) -> Settings:
    return request.app.state.settings


def get_db(request: Request) -> Iterator[Session]:
    db = request.app.state.session_factory()
    try:
        yield db
    finally:
        db.close()


def get_now(request: Request) -> datetime:
    clock = getattr(request.app.state, "clock", None)
    return clock() if clock else utcnow()


def client_ip(request: Request, settings: Settings) -> str:
    if settings.trust_proxy:
        real = (request.headers.get("fly-client-ip") or request.headers.get("x-real-ip") or "").strip()
        if real:
            return real
    return request.client.host if request.client else "unknown"


@dataclass
class Principal:
    user: User
    session: AuthSession
    token: str


def current_principal(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
) -> Principal:
    token = None
    header = request.headers.get("authorization", "")
    if header.lower().startswith("bearer "):
        token = header[7:].strip()
    from_cookie = False
    if not token and settings.cookie_mode:
        token = request.cookies.get(COOKIE)
        from_cookie = bool(token)
    if not token:
        raise ApiError(401, "not_signed_in", "Sign in to continue.")

    if from_cookie and request.method not in ("GET", "HEAD", "OPTIONS"):
        # a cookie is sent by the browser on any request, so a state-changing one must come from our own site
        origin = (request.headers.get("origin") or "").rstrip("/")
        if origin not in settings.origins:
            raise ApiError(403, "bad_origin", "That request did not come from the Sonanno site.")

    found = auth_service.find_session(db, token, now)
    if found is None:
        raise ApiError(401, "not_signed_in", "Your sign-in has ended. Sign in again.")
    sess, user = found
    return Principal(user=user, session=sess, token=token)
