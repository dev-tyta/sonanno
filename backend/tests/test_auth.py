from __future__ import annotations

from sqlalchemy import select

from app.models import AuthSession, OtpCode


def request_code(env, email="ada@example.com"):
    return env.client.post("/v1/auth/otp/request", json={"email": email})


def verify(env, code, email="ada@example.com"):
    return env.client.post("/v1/auth/otp/verify", json={"email": email, "code": code})


def test_sign_in_round_trip(env):
    body = env.sign_in()
    assert body["user"]["email"] == "ada@example.com" and body["token"]
    me = env.client.get("/v1/me", headers=env.auth(body["token"]))
    assert me.status_code == 200
    assert me.json()["email"] == "ada@example.com"
    assert me.json()["ai"] == {"enabled": True, "remaining_today": 5}
    assert me.json()["name"] == "" and me.json()["years"] == []


def test_email_is_normalised(env):
    assert request_code(env, "  Ada@Example.COM ").status_code == 202
    assert env.sender.sent[0][0] == "ada@example.com"
    assert verify(env, env.sender.code, "ADA@example.com").status_code == 200


def test_the_answer_does_not_depend_on_whether_the_email_is_known(env):
    env.sign_in("known@example.com")
    env.clock.advance(minutes=2)
    known = request_code(env, "known@example.com")
    unknown = request_code(env, "never-seen@example.com")
    assert known.status_code == unknown.status_code == 202
    assert known.json() == unknown.json()


def test_codes_are_stored_hashed(env):
    request_code(env)
    with env.app.state.session_factory() as db:
        row = db.scalar(select(OtpCode))
        assert env.sender.code not in row.code_hash and len(row.code_hash) == 64


def test_a_wrong_code_fails_and_five_wrong_tries_lock_the_code(env):
    request_code(env)
    good = env.sender.code
    wrong = "000000" if good != "000000" else "111111"
    for _ in range(5):
        r = verify(env, wrong)
        assert r.status_code == 400 and r.json()["error"]["code"] == "invalid_code"
    # even the right code is now refused
    assert verify(env, good).status_code == 400


def test_a_code_works_once(env):
    request_code(env)
    code = env.sender.code
    assert verify(env, code).status_code == 200
    assert verify(env, code).status_code == 400


def test_a_code_expires(env):
    request_code(env)
    env.clock.advance(minutes=11)
    assert verify(env, env.sender.code).status_code == 400


def test_a_new_code_cancels_the_old_one(env, monkeypatch):
    codes = iter(["111111", "222222"])
    monkeypatch.setattr("app.services.auth.new_code", lambda: next(codes))
    request_code(env)
    env.clock.advance(seconds=61)
    request_code(env)
    assert verify(env, "111111").status_code == 400
    assert verify(env, "222222").status_code == 200


def test_resend_is_throttled(env):
    assert request_code(env).status_code == 202
    r = request_code(env)
    assert r.status_code == 429
    assert r.json()["error"]["code"] == "slow_down"
    assert int(r.headers["Retry-After"]) >= 1
    env.clock.advance(seconds=61)
    assert request_code(env).status_code == 202


def test_per_email_hourly_cap(make_env):
    env = make_env(otp_per_email_per_hour=3)
    for _ in range(3):
        assert request_code(env).status_code == 202
        env.clock.advance(seconds=61)
    assert request_code(env).status_code == 429
    env.clock.advance(hours=1)
    assert request_code(env).status_code == 202


def test_per_address_cap_across_emails(make_env):
    env = make_env(otp_per_ip_per_hour=3)
    for i in range(3):
        assert request_code(env, f"p{i}@example.com").status_code == 202
    assert request_code(env, "p9@example.com").status_code == 429


def test_one_address_cannot_use_up_the_day_for_everyone(make_env):
    env = make_env(otp_per_ip_per_hour=50, otp_per_ip_per_day=4, otp_global_per_day=100)
    for i in range(4):
        assert request_code(env, f"p{i}@example.com").status_code == 202
        env.clock.advance(hours=2)
    assert request_code(env, "p9@example.com").status_code == 429
    env.clock.advance(hours=17)
    assert request_code(env, "p9@example.com").status_code == 202


def test_global_daily_cap(make_env):
    env = make_env(otp_global_per_day=2, otp_per_ip_per_hour=50)
    assert request_code(env, "a@example.com").status_code == 202
    assert request_code(env, "b@example.com").status_code == 202
    assert request_code(env, "c@example.com").status_code == 429


def test_email_provider_failure_is_reported_and_leaves_no_usable_code(make_env):
    env = make_env(email_fail=True)
    r = request_code(env)
    assert r.status_code == 502 and r.json()["error"]["code"] == "email_failed"
    with env.app.state.session_factory() as db:
        assert db.scalar(select(OtpCode)) is None


def test_bad_input_is_rejected_without_echoing_it(env):
    r = env.client.post("/v1/auth/otp/request", json={"email": "not an email secret-value"})
    assert r.status_code == 422
    assert "secret-value" not in r.text
    r = env.client.post("/v1/auth/otp/verify", json={"email": "ada@example.com", "code": "12ab56"})
    assert r.status_code == 422
    r = env.client.post("/v1/auth/otp/request", json={"email": "a@example.com", "extra": 1})
    assert r.status_code == 422


def test_protected_routes_need_a_valid_token(env):
    assert env.client.get("/v1/me").status_code == 401
    assert env.client.get("/v1/me", headers=env.auth("nope")).status_code == 401
    assert env.client.post("/v1/letter", json={}).status_code == 401


def test_sessions_expire(env):
    token = env.sign_in()["token"]
    env.clock.advance(days=31)
    assert env.client.get("/v1/me", headers=env.auth(token)).status_code == 401


def test_logout_ends_the_session_and_only_the_hash_is_stored(env):
    token = env.sign_in()["token"]
    with env.app.state.session_factory() as db:
        assert token not in db.scalar(select(AuthSession.token_hash))
    assert env.client.post("/v1/auth/logout", headers=env.auth(token)).status_code == 204
    assert env.client.get("/v1/me", headers=env.auth(token)).status_code == 401


def test_only_the_newest_sessions_are_kept(make_env):
    env = make_env(session_max_per_user=2, otp_per_email_per_hour=20)
    tokens = []
    for _ in range(3):
        tokens.append(env.sign_in()["token"])
        env.clock.advance(seconds=61)
    assert env.client.get("/v1/me", headers=env.auth(tokens[0])).status_code == 401
    assert env.client.get("/v1/me", headers=env.auth(tokens[2])).status_code == 200


def test_cookie_mode_sets_a_secure_httponly_cookie_and_checks_origin(make_env):
    env = make_env(session_delivery="cookie")
    body = env.sign_in()
    assert "token" not in body
    assert env.client.get("/v1/me").status_code == 200
    set_cookie = env.client.post("/v1/auth/otp/request", json={"email": "z@example.com"})  # no cookie issued here
    assert "set-cookie" not in set_cookie.headers
    # a state-changing request must carry our own origin
    assert env.client.post("/v1/auth/logout").status_code == 403
    assert env.client.post("/v1/auth/logout", headers={"Origin": "https://evil.example"}).status_code == 403
    assert env.client.post("/v1/auth/logout", headers={"Origin": "https://site.example"}).status_code == 204
    assert env.client.get("/v1/me").status_code == 401


def test_cookie_attributes(make_env):
    env = make_env(session_delivery="cookie")
    env.client.post("/v1/auth/otp/request", json={"email": "ada@example.com"})
    r = env.client.post("/v1/auth/otp/verify", json={"email": "ada@example.com", "code": env.sender.code})
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "secure" in cookie and "samesite=lax" in cookie
