"""The Sonanno API: email-code sign-in, saved reviews, the AI sorting and letter, and shared links."""
from __future__ import annotations

import logging

import httpx
import uuid
from typing import Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import Settings, get_settings
from .db import Base, make_engine, make_session_factory
from .errors import install_error_handlers
from .routers import auth as auth_router
from .routers import connect as connect_router
from .routers import letter as letter_router
from .routers import reviews as reviews_router
from .routers import shared as shared_router
from .services.ai import AIClient, CloudflareAI
from .services.email import ConsoleSender, EmailSender, ResendSender

log = logging.getLogger("sonanno")

# for the site's own pages when this server serves them (the same rules dist/_headers gives Cloudflare)
SITE_CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; "
            "media-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
API = ("/v1/", "/y/", "/healthz", "/docs", "/openapi.json")


class _TooLarge(Exception):
    pass


class BodyLimit:
    """Refuse oversized request bodies before they are read into memory. `limit(path)` gives the size per route."""

    def __init__(self, app, limit: Callable[[str], int]):
        self.app, self.limit = app, limit

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        length = dict(scope["headers"]).get(b"content-length")
        most = self.limit(scope["path"])
        started = False

        async def reject():
            body = b'{"error":{"code":"too_large","message":"That request is too large."}}'
            await send({"type": "http.response.start", "status": 413, "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
            await send({"type": "http.response.body", "body": body})

        if length and length.isdigit() and int(length) > most:
            return await reject()
        total = 0

        async def limited():
            nonlocal total
            msg = await receive()
            if msg["type"] == "http.request":
                total += len(msg.get("body", b""))
                if total > most:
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
    http: httpx.Client | None = None,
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
    app.state.http = http or httpx.Client(timeout=15.0)  # GitHub and WakaTime

    install_error_handlers(app)

    @app.middleware("http")
    async def _headers(request: Request, call_next):
        rid = uuid.uuid4().hex[:12]
        response = await call_next(request)
        response.headers["X-Request-ID"] = rid
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        path = request.url.path
        if settings.static_dir and not path.startswith(API):  # one of the site's own files
            response.headers.setdefault("Content-Security-Policy", SITE_CSP)
            response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
            response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
            response.headers["Cache-Control"] = ("public, max-age=31536000, immutable" if path.startswith("/assets/")
                                                 else "public, max-age=300" if path.startswith("/app/") else "no-cache")
        response.headers.setdefault("Cache-Control", "no-store")
        if settings.env == "prod":  # https only, from the first visit on
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        if not request.url.path.startswith("/y/"):  # the shared page is the only one others may put in a frame
            response.headers["X-Frame-Options"] = "DENY"
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origins,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
        allow_credentials=settings.cookie_mode,
        max_age=600,
    )
    def limit(path: str) -> int:
        if path == "/v1/sort":
            return 128 * 1024
        if path.startswith("/v1/reviews/") and path.endswith("/share"):
            return 3 * 1024 * 1024  # the preview and up to six pictures
        return settings.max_body_bytes

    app.add_middleware(BodyLimit, limit=limit)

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
    app.include_router(reviews_router.router)
    app.include_router(connect_router.router)
    app.include_router(shared_router.router)
    if settings.static_dir:  # last, so every API route above wins
        from fastapi.staticfiles import StaticFiles

        app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="site")
    return app


def app_factory() -> FastAPI:
    """For `uvicorn app.main:app_factory --factory`."""
    # reasons a letter was refused and other notes go to the log; without this they are dropped
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    return create_app()
