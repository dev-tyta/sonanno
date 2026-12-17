from __future__ import annotations

import copy

import pytest
from sqlalchemy import inspect, text

from tests.conftest import CONTENT, line


def test_a_review_is_saved_and_comes_back(env):
    token = env.sign_in()["token"]
    assert env.client.get("/v1/reviews/2026", headers=env.auth(token)).status_code == 404
    r = env.save(token)
    assert r.status_code == 200 and r.json()["revision"] == 1
    got = env.client.get("/v1/reviews/2026", headers=env.auth(token)).json()
    assert got["content"]["lines"][4]["title"] == "My brother" and got["content"]["months"] == CONTENT["months"]
    assert got["name"] == "Ada" and got["letter"] is None and got["share"] is None
    me = env.client.get("/v1/me", headers=env.auth(token)).json()
    assert me["name"] == "Ada" and me["years"] == [2026]


def test_a_save_from_an_old_copy_is_refused_and_hands_back_the_saved_one(env):
    token = env.sign_in()["token"]
    env.save(token)
    assert env.save(token, {**CONTENT, "word": "Brave"}, revision=1).json()["revision"] == 2
    r = env.save(token, {**CONTENT, "word": "Heavy"}, revision=1)
    assert r.status_code == 409 and r.json()["error"]["code"] == "changed_elsewhere"
    assert r.json()["saved"]["content"]["word"] == "Brave" and r.json()["saved"]["revision"] == 2
    # a first save from a second phone does not replace what is there
    assert env.save(token, {**CONTENT, "word": "Heavy"}, revision=0).status_code == 409


@pytest.mark.parametrize("bad", [
    {"word": "x" * 15},
    {"months": [5] * 11},
    {"months": [0] + [5] * 11},
    {"lines": [line("win", "x")]},
    {"lines": [line("done", "x" * 61)]},
    {"lines": [line("done", "x", "y" * 161)]},
    {"lines": [line("done", "x")] * 41},
    {"look": "loud"},
    {"full_url": "javascript:alert(1)"},
    {"full_url": "https://user:pw@example.com/"},
    {"addons": [{"type": "list", "title": "x", "items": [{"t": "x", "v": ""}] * 13}]},
    {"secret": "x"},
])
def test_content_of_the_wrong_size_or_kind_is_refused(env, bad):
    token = env.sign_in()["token"]
    r = env.save(token, {**CONTENT, **bad})
    assert r.status_code == 422, bad
    assert "alert" not in r.text and "yyy" not in r.text


def test_words_are_kept_exactly_apart_from_invisible_characters(env):
    token = env.sign_in()["token"]
    c = copy.deepcopy(CONTENT)
    c["lines"][0]["title"] = "I <3 ‮this\x00 & Ṣẹ́gun"
    env.save(token, c)
    got = env.client.get("/v1/reviews/2026", headers=env.auth(token)).json()
    assert got["content"]["lines"][0]["title"] == "I <3 this & Ṣẹ́gun"


def test_one_person_cannot_see_or_change_anothers(env):
    a, b = env.sign_in("a@example.com")["token"], env.sign_in("b@example.com")["token"]
    env.save(a)
    assert env.client.get("/v1/reviews/2026", headers=env.auth(b)).status_code == 404
    assert env.client.delete("/v1/reviews/2026", headers=env.auth(b)).status_code == 404
    assert env.client.get("/v1/reviews/2026", headers=env.auth(a)).status_code == 200
    assert env.client.get("/v1/reviews/2026").status_code == 401


def test_a_review_can_be_deleted(env):
    token = env.sign_in()["token"]
    env.save(token)
    assert env.client.delete("/v1/reviews/2026", headers=env.auth(token)).status_code == 204
    assert env.client.get("/v1/reviews/2026", headers=env.auth(token)).status_code == 404


def test_deleting_the_account_removes_every_trace(env):
    token = env.sign_in("gone@example.com")["token"]
    other = env.sign_in("stays@example.com")["token"]
    env.save(token)
    env.save(other)
    env.client.post("/v1/letter", json={"year": 2026}, headers=env.auth(token))
    assert env.client.delete("/v1/me", headers=env.auth(token)).status_code == 204
    assert env.client.get("/v1/me", headers=env.auth(token)).status_code == 401
    with env.app.state.engine.connect() as c:
        for table in inspect(env.app.state.engine).get_table_names():
            rows = [tuple(map(str, r)) for r in c.execute(text(f"SELECT * FROM {table}"))]
            assert not any("gone@example.com" in v for r in rows for v in r), table
        assert c.execute(text("SELECT count(*) FROM reviews")).scalar() == 1
        assert c.execute(text("SELECT count(*) FROM ai_requests WHERE user_id IS NOT NULL")).scalar() == 0


def test_the_name_can_be_given_at_sign_in(env):
    env.client.post("/v1/auth/otp/request", json={"email": "k@example.com"})
    r = env.client.post("/v1/auth/otp/verify", json={"email": "k@example.com", "code": env.sender.code, "name": " Kemi\n"})
    assert r.json()["user"] == {"email": "k@example.com", "name": "Kemi"}


def test_only_this_year_and_last_can_be_written_or_shared(env):
    token = env.sign_in()["token"]
    assert env.save(token, year=2025).status_code == 200
    r = env.save(token, year=2020)
    assert r.status_code == 422 and r.json()["error"]["code"] == "year_closed"
    assert env.save(token, year=2027).status_code == 422
    assert env.client.get("/v1/reviews/2020", headers=env.auth(token)).status_code == 404  # reading is still allowed
