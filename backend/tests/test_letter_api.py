from __future__ import annotations

import copy
import json

from app.services.ai import AIError
from tests.conftest import CONTENT, GOOD_PARAGRAPHS, line


def ready(env, content=None):
    token = env.sign_in()["token"]
    assert env.save(token, content).status_code == 200
    return token


def post_letter(env, token, year=2026):
    return env.client.post("/v1/letter", json={"year": year}, headers=env.auth(token))


def test_the_letter_is_written_from_the_saved_review_and_kept(env):
    token = ready(env)
    r = post_letter(env, token)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["greeting"] == "Dear Ada," and out["signoff"] == "With you,\nYour 2026"
    assert out["paragraphs"] == GOOD_PARAGRAPHS and out["keep"] == [0, 1, 2] and out["old"] is False
    assert out["remaining_today"] == 4
    saved = env.client.get("/v1/reviews/2026", headers=env.auth(token)).json()["letter"]
    assert saved["paragraphs"] == GOOD_PARAGRAPHS


def test_the_model_gets_the_rules_and_only_the_kept_lines(env):
    c = copy.deepcopy(CONTENT)
    c["lines"].append(line("hard", "Rather not say"))
    token = ready(env, c)
    post_letter(env, token)
    messages, schema = env.ai.calls[0]
    assert schema is None and "one blank line between them" in messages[0]["content"]
    assert messages[0]["role"] == "system" and "only what they wrote" in messages[0]["content"]
    facts = json.loads(messages[1]["content"].split("<facts>")[1].split("</facts>")[0])
    assert facts["people_who_were_there"] == ["My brother. Called me every Sunday."]
    assert facts["their_best_month"] == "July" and "Rather" not in messages[1]["content"]


def test_a_line_taken_out_afterwards_makes_the_letter_old(env):
    token = ready(env)
    post_letter(env, token)
    c = copy.deepcopy(CONTENT)
    del c["lines"][4]
    assert env.save(token, c, revision=1).json()["letter"]["old"] is True
    assert env.save(token, CONTENT, revision=2).json()["letter"]["old"] is False


def test_paragraphs_can_be_left_out_but_not_written(env):
    token = ready(env)
    post_letter(env, token)
    r = env.client.put("/v1/reviews/2026/letter", json={"keep": [2, 0, 9]}, headers=env.auth(token))
    assert r.status_code == 200 and r.json()["keep"] == [0, 2]
    assert env.client.put("/v1/reviews/2026/letter", json={"keep": [0], "paragraphs": ["mine"]}, headers=env.auth(token)).status_code == 422


def test_a_bad_first_draft_is_retried_once_and_counts_as_one_request(make_env):
    bad = {"paragraphs": [GOOD_PARAGRAPHS[0], GOOD_PARAGRAPHS[1], "You also finished 17 projects. Keep building, and stop now and then to notice what you have already built."]}
    env = make_env([bad, {"paragraphs": GOOD_PARAGRAPHS}])
    r = post_letter(env, ready(env))
    assert r.status_code == 200 and len(env.ai.calls) == 2
    assert "17" in env.ai.calls[1][0][-1]["content"]
    assert r.json()["remaining_today"] == 4


def test_two_bad_drafts_give_a_clear_error_no_text_and_a_logged_reason(make_env, caplog):
    env = make_env([{"paragraphs": ["Dear Ada, you are wonderful."]}])
    with caplog.at_level("INFO", logger="sonanno"):
        r = post_letter(env, ready(env))
    assert r.status_code == 502 and r.json()["error"]["code"] == "ai_rejected"
    assert "wonderful" not in r.text and "wonderful" not in caplog.text
    assert "letter refused" in caplog.text


def test_when_the_ai_is_down_the_try_is_not_counted(make_env):
    env = make_env([AIError("Workers AI unreachable")])
    token = ready(env)
    r = post_letter(env, token)
    assert r.status_code == 502 and r.json()["error"]["code"] == "ai_unavailable"
    assert len(env.ai.calls) == 1
    assert env.client.get("/v1/me", headers=env.auth(token)).json()["ai"]["remaining_today"] == 5


def test_writing_about_wanting_to_die_gets_a_kind_message_and_no_letter(make_env):
    c = copy.deepcopy(CONTENT)
    c["lines"][3]["text"] = "Some nights I wanted to die."
    env = make_env()
    token = ready(env, c)
    r = post_letter(env, token).json()
    assert r["hold"] is True and r["link"] == "https://findahelpline.com" and "paragraphs" not in r
    assert env.ai.calls == []  # the plain words are caught before the AI sees anything
    assert env.client.get("/v1/reviews/2026", headers=env.auth(token)).json()["letter"] is None


def test_the_model_can_ask_to_hold_too(make_env):
    env = make_env(["HOLD"])
    assert post_letter(env, ready(env)).json()["hold"] is True


def test_the_ai_can_be_switched_off(make_env):
    env = make_env(ai_enabled=False)
    token = ready(env)
    r = post_letter(env, token)
    assert r.status_code == 503 and r.json()["error"]["code"] == "ai_off"
    assert env.client.get("/v1/me", headers=env.auth(token)).json()["ai"] == {"enabled": False, "remaining_today": 0}


def test_each_person_has_a_daily_limit_and_it_resets(make_env):
    env = make_env(ai_daily_per_user=2)
    token = ready(env)
    assert post_letter(env, token).status_code == 200
    assert post_letter(env, token).status_code == 200
    r = post_letter(env, token)
    assert r.status_code == 429 and r.json()["error"]["code"] == "ai_limit"
    env.clock.advance(hours=25)
    assert post_letter(env, token).status_code == 200


def test_a_global_daily_cap_protects_the_bill(make_env):
    env = make_env(ai_daily_global=2, otp_per_ip_per_hour=50)
    tokens = []
    for i in range(3):
        tokens.append(env.sign_in(f"p{i}@example.com")["token"])
        env.save(tokens[-1])
    assert post_letter(env, tokens[0]).status_code == 200
    assert post_letter(env, tokens[1]).status_code == 200
    r = post_letter(env, tokens[2])
    assert r.status_code == 429 and r.json()["error"]["code"] == "ai_busy"


def test_a_letter_needs_a_saved_review_with_something_in_it(env):
    token = env.sign_in()["token"]
    assert post_letter(env, token).status_code == 404
    env.save(token, {"word": "Quiet", "months": None, "lines": [], "addons": []})
    r = post_letter(env, token)
    assert r.status_code == 422 and r.json()["error"]["code"] == "nothing_to_write_from"
    assert env.ai.calls == []
    assert env.client.post("/v1/letter", json={"year": 2026, "wins": ["x"]}, headers=env.auth(token)).status_code == 422


def test_oversized_bodies_are_refused_before_parsing(env):
    token = env.sign_in()["token"]
    r = env.client.post("/v1/letter", content=b"x" * 70_000, headers={**env.auth(token), "Content-Type": "application/json"})
    assert r.status_code == 413
