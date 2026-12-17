from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import Settings
from ..deps import COOKIE, Principal, client_ip, current_principal, get_db, get_now, get_settings_dep
from ..errors import ApiError
from ..security import normalize_email
from ..models import Review
from ..services import auth as auth_service
from ..services.content import Name
from ..services.email import EmailError
from ..services.quota import remaining_today

router = APIRouter(prefix="/v1", tags=["auth"])


class RequestCode(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr = Field(max_length=254)


class VerifyCode(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr = Field(max_length=254)
    code: str = Field(pattern=r"^\d{6}$")
    name: Name = ""


@router.post("/auth/otp/request", status_code=202)
def otp_request(
    body: RequestCode,
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    email = normalize_email(str(body.email))
    try:
        auth_service.request_code(db, settings, request.app.state.email_sender, email, client_ip(request, settings), now)
    except auth_service.RateLimited as e:
        raise ApiError(429, "slow_down", "Too many codes requested. Try again shortly.", {"Retry-After": str(e.retry_after)})
    except EmailError:
        raise ApiError(502, "email_failed", "The code could not be sent. Try again in a minute.")
    # the same answer whether or not the email is known
    return {"ok": True, "expires_in": settings.otp_ttl_minutes * 60, "resend_in": settings.otp_resend_seconds}


@router.post("/auth/otp/verify")
def otp_verify(
    body: VerifyCode,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    email = normalize_email(str(body.email))
    try:
        user = auth_service.verify_code(db, settings, email, body.code, now, body.name)
    except auth_service.InvalidCode:
        raise ApiError(400, "invalid_code", "That code is not right, or it has expired. Ask for a new one.")
    token, expires = auth_service.create_session(db, settings, user, now)
    out: dict = {"expires_at": expires.isoformat(), "user": {"email": user.email, "name": user.name}}
    if settings.cookie_mode:
        response.set_cookie(
            COOKIE, token, max_age=settings.session_days * 86400, httponly=True, secure=True, samesite="none" if settings.cookie_domain else "lax",
            domain=settings.cookie_domain or None, path="/",
        )
    else:
        out["token"] = token
    return out


@router.post("/auth/logout", status_code=204)
def logout(
    response: Response,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
):
    auth_service.revoke_session(db, p.token)
    return _signed_out(response, settings)


@router.delete("/me", status_code=204)
def delete_me(
    response: Response,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
):
    auth_service.delete_account(db, p.user)
    return _signed_out(response, settings)


def _signed_out(response: Response, settings: Settings) -> Response:
    if settings.cookie_mode:
        response.delete_cookie(COOKIE, domain=settings.cookie_domain or None, path="/")
    response.status_code = 204
    return response


@router.get("/me")
def me(
    request: Request,
    p: Principal = Depends(current_principal),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    now: datetime = Depends(get_now),
):
    ai_on = settings.ai_enabled and request.app.state.ai_client is not None
    return {
        "email": p.user.email,
        "name": p.user.name,
        "years": list(db.scalars(select(Review.year).where(Review.user_id == p.user.id).order_by(Review.year.desc()))),
        "connect": settings.services,
        "ai": {"enabled": ai_on, "remaining_today": remaining_today(db, settings, p.user.id, now) if ai_on else 0},
    }
