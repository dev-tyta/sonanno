from __future__ import annotations

import json

from app.services.ai import AIError
from tests.conftest import GOOD_FACTS, GOOD_PARAGRAPHS


def post_letter(env, token, body=None):
    return env.client.post("/v1/letter", json=body or GOOD_FACTS, headers=env.auth(token))


def test_a_signed_in_person_gets_a_checked_letter(env):
    token = env.sign_in()["token"]
    r = post_letter(env, token)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["generated_by"] == "ai" and out["model"] == "@cf/test/model"
    assert out["letter"][0] == "Dear Ada," and out["letter"][-1] == "With you,\nYour 2026"
    assert out["letter"][1:-1] == GOOD_PARAGRAPHS
    assert out["remaining_today"] == 4


def test_the_model_is_asked_for_json_and_gets_the_rules_and_only_the_facts(env):
    token = env.sign_in()["token"]
    post_letter(env, token)
    messages, schema = env.ai.calls[0]
    assert schema["required"] == ["paragraphs"]
    assert messages[0]["role"] == "system" and "only what they wrote" in messages[0]["content"]
    assert "In February I finally" in messages[1]["content"]


def test_a_bad_first_draft_is_retried_once_and_counts_as_one_request(make_env):
    bad = {"paragraphs": [GOOD_PARAGRAPHS[0], GOOD_PARAGRAPHS[1], "You also finished 17 projects. Keep building, and stop now and then to notice what you have already built."]}
    env = make_env([bad, {"paragraphs": GOOD_PARAGRAPHS}])
    token = env.sign_in()["token"]
    r = post_letter(env, token)
    assert r.status_code == 200 and len(env.ai.calls) == 2
    assert "17" in env.ai.calls[1][0][-1]["content"]
    assert r.json()["remaining_today"] == 4


def test_two_bad_drafts_give_a_clear_error_and_no_text(make_env):
    bad = {"paragraphs": ["Dear Ada, you are wonderful."]}
    env = make_env([bad])
    token = env.sign_in()["token"]
    r = post_letter(env, token)
    assert r.status_code == 502 and r.json()["error"]["code"] == "ai_rejected"
    assert "wonderful" not in r.text


def test_when_the_ai_is_down_the_error_says_so(make_env):
    env = make_env([AIError("Workers AI unreachable")])
    token = env.sign_in()["token"]
    r = post_letter(env, token)
    assert r.status_code == 502 and r.json()["error"]["code"] == "ai_unavailable"
    assert len(env.ai.calls) == 1  # no second slow try after a network failure


def test_the_ai_can_be_switched_off(make_env):
    env = make_env(ai_enabled=False)
    token = env.sign_in()["token"]
    r = post_letter(env, token)
    assert r.status_code == 503 and r.json()["error"]["code"] == "ai_off"
    assert env.client.get("/v1/me", headers=env.auth(token)).json()["ai"] == {"enabled": False, "remaining_today": 0}


def test_each_person_has_a_daily_limit_and_it_resets(make_env):
    env = make_env(ai_daily_per_user=2, otp_per_email_per_hour=20)
    token = env.sign_in()["token"]
    assert post_letter(env, token).status_code == 200
    assert post_letter(env, token).status_code == 200
    r = post_letter(env, token)
    assert r.status_code == 429 and r.json()["error"]["code"] == "ai_limit"
    assert env.client.get("/v1/me", headers=env.auth(token)).json()["ai"]["remaining_today"] == 0
    env.clock.advance(hours=25)
    token = env.sign_in()["token"] if env.client.get("/v1/me", headers=env.auth(token)).status_code == 401 else token
    assert post_letter(env, token).status_code == 200


def test_a_global_daily_cap_protects_the_bill(make_env):
    env = make_env(ai_daily_global=2, otp_per_ip_per_hour=50)
    tokens = []
    for i in range(3):
        tokens.append(env.sign_in(f"p{i}@example.com")["token"])
    assert post_letter(env, tokens[0]).status_code == 200
    assert post_letter(env, tokens[1]).status_code == 200
    r = post_letter(env, tokens[2])
    assert r.status_code == 429 and r.json()["error"]["code"] == "ai_busy"


def test_the_whole_writing_is_not_accepted(env):
    token = env.sign_in()["token"]
    r = post_letter(env, token, {**GOOD_FACTS, "text": "my entire private year, " * 50})
    assert r.status_code == 422
    assert "private year" not in r.text
    assert env.ai.calls == []


def test_a_request_with_nothing_to_write_from_is_refused(env):
    token = env.sign_in()["token"]
    r = post_letter(env, token, {"name": "Ada", "year": 2026, "mood": "driven"})
    assert r.status_code == 422


def test_oversized_bodies_are_refused_before_parsing(env):
    token = env.sign_in()["token"]
    r = env.client.post("/v1/letter", content=b"x" * 70_000, headers={**env.auth(token), "Content-Type": "application/json"})
    assert r.status_code == 413


def test_nothing_the_person_wrote_is_stored(env):
    from sqlalchemy import inspect, select, text

    token = env.sign_in()["token"]
    post_letter(env, token)
    with env.app.state.engine.connect() as c:
        dump = ""
        for table in inspect(env.app.state.engine).get_table_names():
            for row in c.execute(text(f"SELECT * FROM {table}")):
                dump += json.dumps([str(v) for v in row])
    assert "rewrite plan" not in dump and "putting off" not in dump and "Dear Ada" not in dump
    assert "ai_requests" in inspect(env.app.state.engine).get_table_names()
