"""Settings, read from environment variables (Railway "Variables" in production, a .env file locally).

Fail closed: ENV defaults to "prod", and prod refuses to start with a weak secret, a console email
backend (which would print sign-in codes in the logs), a SQLite database, or an open CORS list.
"""
from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_WEAK_MARKERS = ("change-me", "changeme", "dev-only", "secret", "password")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: Literal["dev", "test", "prod"] = "prod"

    # database
    database_url: str = "sqlite:///./sonanno.db"

    # signing and hashing key for sign-in codes and IP hashes (32+ random characters in prod)
    secret_key: str = "dev-only-change-me-dev-only-change-me"

    # CORS: the exact origins of the site, comma separated, e.g. https://sonanno.pages.dev
    allowed_origins: str = ""
    # the full address of the site, e.g. https://sonanno.com, and the address people open links at (this server's)
    site_url: str = "http://localhost:8000"
    public_url: str = "http://localhost:8001"

    # email
    email_backend: Literal["console", "resend"] = "console"
    resend_api_key: str = ""
    email_from: str = ""  # e.g. "Sonanno <login@yourdomain.com>"

    # sign-in codes
    otp_ttl_minutes: int = 10
    otp_max_attempts: int = 5
    otp_resend_seconds: int = 60
    otp_per_email_per_hour: int = 5
    otp_per_ip_per_hour: int = 20
    otp_per_ip_per_day: int = 60  # so one address cannot use up the day for everyone
    otp_global_per_day: int = 500

    # sessions
    session_days: int = 30
    session_max_per_user: int = 10
    session_delivery: Literal["token", "cookie"] = "token"
    cookie_domain: str = ""

    # behind a proxy that sets the visitor's address itself: Fly.io (Fly-Client-IP) or Railway (X-Real-IP)
    trust_proxy: bool = False

    # AI letter and sorting (Cloudflare Workers AI over its REST API)
    ai_enabled: bool = False
    cf_account_id: str = ""
    cf_api_token: str = ""  # a token with "Workers AI: Read" only
    cf_ai_model: str = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
    cf_api_base: str = "https://api.cloudflare.com/client/v4"  # or an AI Gateway address
    ai_timeout_seconds: float = 30.0
    ai_daily_per_user: int = 5
    ai_daily_sorts: int = 3
    ai_daily_global: int = 500

    # reading someone's year once from GitHub or WakaTime; each is offered only when both its keys are set
    github_client_id: str = ""
    github_client_secret: str = ""
    wakatime_client_id: str = ""
    wakatime_client_secret: str = ""

    max_body_bytes: int = 65_536

    # the built site (dist/): when set, this server also serves it, on the same address as the API (Fly.io)
    static_dir: str = ""

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def sqlalchemy_url(self) -> str:
        """Railway gives postgresql://; SQLAlchemy needs the driver named."""
        url = self.database_url
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix):]
        return url

    @property
    def services(self) -> list[str]:
        return [s for s in ("github", "wakatime") if getattr(self, s + "_client_id") and getattr(self, s + "_client_secret")]

    @property
    def cookie_mode(self) -> bool:
        return self.session_delivery == "cookie"

    @model_validator(mode="after")
    def _check(self) -> "Settings":
        if self.otp_max_attempts < 1 or self.session_days < 1 or self.otp_ttl_minutes < 1:
            raise ValueError("otp_max_attempts, session_days and otp_ttl_minutes must be at least 1")
        self.site_url, self.public_url = self.site_url.rstrip("/"), self.public_url.rstrip("/")
        if self.email_backend == "resend" and not (self.resend_api_key and self.email_from):
            raise ValueError("EMAIL_BACKEND=resend needs RESEND_API_KEY and EMAIL_FROM")
        if self.ai_enabled and not (self.cf_account_id and self.cf_api_token):
            raise ValueError("AI_ENABLED=true needs CF_ACCOUNT_ID and CF_API_TOKEN")
        if self.env == "prod":
            key = self.secret_key.lower()
            if len(self.secret_key) < 32 or any(m in key for m in _WEAK_MARKERS):
                raise ValueError("SECRET_KEY must be 32+ random characters in prod")
            if self.email_backend == "console":
                raise ValueError("EMAIL_BACKEND=console would log sign-in codes: use resend in prod")
            if self.sqlalchemy_url.startswith("sqlite"):
                raise ValueError("DATABASE_URL must be Postgres in prod")
            for o in self.origins:
                if o == "*" or not o.startswith("https://"):
                    raise ValueError("ALLOWED_ORIGINS must be exact https:// origins in prod")
            if not (self.site_url.startswith("https://") and self.public_url.startswith("https://")):
                raise ValueError("SITE_URL and PUBLIC_URL must be https:// in prod")
            if self.ai_enabled and not self.cf_api_base.startswith("https://"):
                raise ValueError("CF_API_BASE must be https:// in prod")
            if self.cookie_mode and not self.origins:
                raise ValueError("SESSION_DELIVERY=cookie needs ALLOWED_ORIGINS")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
