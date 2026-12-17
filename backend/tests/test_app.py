from __future__ import annotations

import pytest

from app.config import Settings

GOOD_PROD = dict(
    env="prod",
    database_url="postgres://u:p@host:5432/db",
    secret_key="k" * 8 + "Zq9" * 10,
    allowed_origins="https://sonanno.pages.dev",
    email_backend="resend",
    resend_api_key="re_x",
    email_from="Sonanno <login@example.com>",
    site_url="https://sonanno.example",
    public_url="https://api.sonanno.example",
)


def test_prod_settings_accept_a_proper_setup_and_name_the_postgres_driver():
    s = Settings(**GOOD_PROD)
    assert s.sqlalchemy_url == "postgresql+psycopg://u:p@host:5432/db"
    assert s.origins == ["https://sonanno.pages.dev"]


@pytest.mark.parametrize("change", [
    {"secret_key": "short"},
    {"secret_key": "change-me-" + "a" * 40},
    {"email_backend": "console"},
    {"database_url": "sqlite:///./x.db"},
    {"allowed_origins": "*"},
    {"allowed_origins": "http://sonanno.pages.dev"},
    {"email_backend": "resend", "resend_api_key": ""},
    {"ai_enabled": True},
    {"session_delivery": "cookie", "allowed_origins": ""},
    {"site_url": "http://sonanno.example"},
])
def test_prod_refuses_unsafe_settings(change):
    with pytest.raises(ValueError):
        Settings(**{**GOOD_PROD, **change})


def test_the_default_is_prod_so_a_forgotten_variable_fails_closed():
    with pytest.raises(ValueError):
        Settings()


def test_health_and_headers(env):
    r = env.client.get("/healthz")
    assert r.status_code == 200 and r.json() == {"ok": True}
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["cache-control"] == "no-store"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert r.headers["x-request-id"]


def test_unknown_routes_use_the_common_error_shape(env):
    r = env.client.get("/nope")
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"
    r = env.client.get("/v1/auth/otp/request")
    assert r.status_code == 405 and r.json()["error"]["code"] == "method_not_allowed"


def test_cors_allows_the_site_and_nobody_else(env):
    put = env.client.options("/v1/reviews/2026", headers={"Origin": "https://site.example", "Access-Control-Request-Method": "PUT"})
    assert put.status_code == 200 and "PUT" in put.headers["access-control-allow-methods"]
    ok = env.client.options("/v1/letter", headers={"Origin": "https://site.example", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type"})
    assert ok.status_code == 200 and ok.headers["access-control-allow-origin"] == "https://site.example"
    no = env.client.options("/v1/letter", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in no.headers


def test_prod_hides_the_api_docs(make_env):
    from app.main import create_app

    assert make_env().client.get("/docs").status_code == 200  # visible outside prod
    prod = create_app(Settings(**GOOD_PROD))  # building the app does not connect to the database
    assert prod.docs_url is None and prod.openapi_url is None


def test_the_client_address_comes_from_x_real_ip_only_behind_a_proxy(make_env):
    from starlette.requests import Request

    from app.deps import client_ip

    def make(settings, xff):
        scope = {"type": "http", "headers": [(b"x-forwarded-for", b"9.9.9.9"), (b"x-real-ip", xff.encode())] if xff else [], "client": ("10.0.0.1", 1234), "method": "GET", "path": "/", "query_string": b""}
        return Request(scope)

    direct = Settings(env="test", database_url="sqlite://", trust_proxy=False)
    proxied = Settings(env="test", database_url="sqlite://", trust_proxy=True)
    assert client_ip(make(direct, "5.6.7.8"), direct) == "10.0.0.1"
    assert client_ip(make(proxied, "5.6.7.8"), proxied) == "5.6.7.8"  # Railway's edge overwrites X-Real-IP; X-Forwarded-For is ignored
    assert client_ip(make(proxied, ""), proxied) == "10.0.0.1"


def test_supabase_transaction_pooler_gets_no_prepared_statements():
    from app.db import connect_args

    assert connect_args("postgresql+psycopg://postgres.abc:pw@aws-0-eu-west-1.pooler.supabase.com:6543/postgres") == {"prepare_threshold": None}
    assert connect_args("postgresql+psycopg://postgres.abc:pw@aws-0-eu-west-1.pooler.supabase.com:5432/postgres") == {}
    assert Settings(**{**GOOD_PROD, "database_url": "postgresql://u:p@db.abc.supabase.co:5432/postgres?sslmode=require"}).sqlalchemy_url.endswith("?sslmode=require")


def test_the_server_can_serve_the_site_on_the_same_address(make_env, tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<!doctype html><title>Sonanno</title>")
    (tmp_path / "404.html").write_text("<!doctype html><title>Not here</title>")
    (tmp_path / "assets" / "f.woff2").write_bytes(b"font")
    env = make_env(static_dir=str(tmp_path))
    home = env.client.get("/")
    assert home.status_code == 200 and "Sonanno" in home.text
    assert "script-src 'self'" in home.headers["content-security-policy"] and home.headers["cache-control"] == "no-cache"
    assert home.headers["x-frame-options"] == "DENY"
    assert env.client.get("/assets/f.woff2").headers["cache-control"].endswith("immutable")
    missing = env.client.get("/no-such-page")
    assert missing.status_code == 404 and "Not here" in missing.text
    me = env.client.get("/v1/me")  # the API still answers as the API
    assert me.status_code == 401 and me.json()["error"]["code"] == "not_signed_in" and "content-security-policy" not in me.headers


def test_on_fly_the_visitor_address_comes_from_fly_client_ip():
    from starlette.requests import Request

    from app.deps import client_ip

    scope = {"type": "http", "headers": [(b"fly-client-ip", b"7.7.7.7"), (b"x-forwarded-for", b"9.9.9.9")], "client": ("10.0.0.1", 1), "method": "GET", "path": "/", "query_string": b""}
    assert client_ip(Request(scope), Settings(env="test", database_url="sqlite://", trust_proxy=True)) == "7.7.7.7"
