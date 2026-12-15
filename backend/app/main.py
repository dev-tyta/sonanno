"""The Sonanno API: email-code sign-in and the grounded AI letter."""
from __future__ import annotations

import logging
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import Settings, get_settings
from .db import Base, make_engine, make_session_factory
from .errors import install_error_handlers
from .routers import auth as auth_router
from .routers import letter as letter_router
from .services.ai import AIClient, CloudflareAI
from .services.email import ConsoleSender, EmailSender, ResendSender

log = logging.getLogger("sonanno")


class _TooLarge(Exception):
    pass


class BodyLimit:
    """Refuse oversized request bodies before they are read into memory."""

    def __init__(self, app, max_bytes: int):
        self.app, self.max = app, max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        length = dict(scope["headers"]).get(b"content-length")
        started = False

        async def reject():
            body = b'{"error":{"code":"too_large","message":"That request is too large."}}'
            await send({"type": "http.response.start", "status": 413, "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
            await send({"type": "http.response.body", "body": body})

        if length and length.isdigit() and int(length) > self.max:
            return await reject()
        total = 0

        async def limited():
            nonlocal total
            msg = await receive()
            if msg["type"] == "http.request":
                total += len(msg.get("body", b""))
                if total > self.max:
                    raise _TooLarge()
            return msg

        async def tracked(message):
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            await self.app(scope, limited, tracked)
        except _TooLarge:
            if not started:
                await reject()


def create_app(
    settings: Settings | None = None,
    email_sender: EmailSender | None = None,
    ai_client: AIClient | None = None,
) -> FastAPI:
    settings = settings or get_settings()
    engine = make_engine(settings.sqlalchemy_url)
    if settings.env in ("dev", "test"):
        from . import models  # noqa: F401  (registers the tables)

        Base.metadata.create_all(engine)  # production uses `alembic upgrade head` instead

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        yield
        engine.dispose()

    app = FastAPI(
        title="Sonanno API",
        version="0.1.0",
        docs_url=None if settings.env == "prod" else "/docs",
        redoc_url=None,
        openapi_url=None if settings.env == "prod" else "/openapi.json",
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.engine = engine
    app.state.session_factory = make_session_factory(engine)

    if email_sender is None:
        email_sender = ResendSender(settings.resend_api_key, settings.email_from) if settings.email_backend == "resend" else ConsoleSender()
    app.state.email_sender = email_sender
    if ai_client is None and settings.ai_enabled:
        ai_client = CloudflareAI(
            settings.cf_account_id, settings.cf_api_token, settings.cf_ai_model, timeout=settings.ai_timeout_seconds, api_base=settings.cf_api_base
        )
    app.state.ai_client = ai_client

    install_error_handlers(app)

    @app.middleware("http")
    async def _headers(request: Request, call_next):
        rid = uuid.uuid4().hex[:12]
        response = await call_next(request)
        response.headers["X-Request-ID"] = rid
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origins,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
        allow_credentials=settings.cookie_mode,
        max_age=600,
    )
    app.add_middleware(BodyLimit, max_bytes=settings.max_body_bytes)

    @app.get("/healthz", include_in_schema=False)
    def healthz():
        try:
            with engine.connect() as c:
                c.execute(text("SELECT 1"))
        except Exception:
            return JSONResponse({"ok": False}, status_code=503)
        return {"ok": True}

    app.include_router(auth_router.router)
    app.include_router(letter_router.router)
    return app


def app_factory() -> FastAPI:
    """For `uvicorn app.main:app_factory --factory`."""
    return create_app()
