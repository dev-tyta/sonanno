from __future__ import annotations

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, Request
from pydantic import Field

from ..config import Settings
from ..deps import Principal, current_principal, get_now, get_settings_dep
from ..errors import ApiError
from ..services import connect
from ..services.content import Strict

router = APIRouter(prefix="/v1/connect", tags=["connect"])
Service = Literal["github", "wakatime"]


class Finish(Strict):
    code: str = Field(min_length=1, max_length=200)
    state: str = Field(min_length=1, max_length=200)
    year: int = Field(ge=2000, le=2100)


def _offered(settings: Settings, service: str) -> None:
    if service not in settings.services:
        raise ApiError(404, "not_offered", "That is not switched on here yet.")


@router.post("/{service}/start")
def start(service: Service, p: Principal = Depends(current_principal), settings: Settings = Depends(get_settings_dep), now: datetime = Depends(get_now)):
    _offered(settings, service)
    return {"url": connect.start(settings, service, p.user.id, now)}


@router.post("/{service}")
def finish(
    service: Service, body: Finish, request: Request,
    p: Principal = Depends(current_principal), settings: Settings = Depends(get_settings_dep), now: datetime = Depends(get_now),
):
    _offered(settings, service)
    try:
        connect.check_state(settings, service, p.user.id, body.state, now)
        return connect.READ[service](settings, request.app.state.http, body.code, body.year)
    except connect.ConnectError as e:
        raise ApiError(400, "connect_failed", e.message)
