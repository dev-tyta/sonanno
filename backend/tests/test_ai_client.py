from __future__ import annotations

import json

import httpx
import pytest

from app.services.ai import AIError, CloudflareAI
from app.services.email import EmailError, ResendSender

SCHEMA = {"type": "object", "properties": {"paragraphs": {"type": "array", "items": {"type": "string"}}}, "required": ["paragraphs"]}
MSGS = [{"role": "system", "content": "s"}, {"role": "user", "content": "u"}]


def client(handler, **kw):
    return CloudflareAI("acct123", "tok-secret", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", transport=httpx.MockTransport(handler), **kw)


def test_the_request_is_shaped_for_workers_ai():
    seen = {}

    def handler(req: httpx.Request):
        seen["url"], seen["auth"], seen["body"] = str(req.url), req.headers["authorization"], json.loads(req.content)
        return httpx.Response(200, json={"success": True, "result": {"response": '{"paragraphs": ["a"]}'}, "errors": []})

    out = client(handler).generate(MSGS, SCHEMA)
    assert out == '{"paragraphs": ["a"]}'
    assert seen["url"] == "https://api.cloudflare.com/client/v4/accounts/acct123/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast"
    assert seen["auth"] == "Bearer tok-secret"
    assert seen["body"]["messages"] == MSGS
    assert seen["body"]["response_format"] == {"type": "json_schema", "json_schema": SCHEMA}
    assert seen["body"]["max_tokens"] > 0


def test_a_parsed_object_in_json_mode_is_handed_back_as_json_text():
    c = client(lambda r: httpx.Response(200, json={"success": True, "result": {"response": {"paragraphs": ["a b"]}}}))
    assert json.loads(c.generate(MSGS, SCHEMA)) == {"paragraphs": ["a b"]}


def test_the_openai_shaped_answer_is_read_too():
    c = client(lambda r: httpx.Response(200, json={"success": True, "result": {"choices": [{"message": {"content": '{"paragraphs": ["z"]}'}}]}}))
    assert c.generate(MSGS, SCHEMA) == '{"paragraphs": ["z"]}'


@pytest.mark.parametrize("resp", [
    httpx.Response(500, text="boom"),
    httpx.Response(401, json={"success": False, "errors": [{"message": "bad token"}]}),
    httpx.Response(200, text="<html>not json</html>"),
    httpx.Response(200, json={"success": False, "result": None}),
    httpx.Response(200, json={"success": True, "result": {"response": ""}}),
    httpx.Response(200, json={"success": True, "result": None}),
    httpx.Response(200, json=[1, 2]),
])
def test_failures_become_ai_errors(resp):
    with pytest.raises(AIError):
        client(lambda r: resp).generate(MSGS, SCHEMA)


def test_a_network_failure_becomes_an_ai_error():
    def handler(req):
        raise httpx.ConnectTimeout("slow", request=req)

    with pytest.raises(AIError):
        client(handler).generate(MSGS, SCHEMA)


def test_the_token_never_appears_in_error_text():
    with pytest.raises(AIError) as e:
        client(lambda r: httpx.Response(403, text="tok-secret rejected")).generate(MSGS, SCHEMA)
    assert "tok-secret" not in str(e.value)


# ---- email

def test_resend_request_and_errors():
    seen = {}

    def ok(req: httpx.Request):
        seen["auth"], seen["body"] = req.headers["authorization"], json.loads(req.content)
        return httpx.Response(200, json={"id": "1"})

    s = ResendSender("re_key", "Sonanno <login@example.com>", transport=httpx.MockTransport(ok))
    s.send_code("ada@example.com", "123456", 10)
    assert seen["auth"] == "Bearer re_key"
    assert seen["body"]["to"] == ["ada@example.com"] and "123456" in seen["body"]["text"] and seen["body"]["from"].startswith("Sonanno")
    assert "http" not in seen["body"]["text"] and "http" not in seen["body"]["html"]  # no links in a sign-in email
    assert seen["body"]["subject"] == "123456 is your Sonanno code"


def test_the_email_carries_its_own_header_and_the_code_as_text():
    from datetime import datetime, timezone

    from app.services.email import message

    m = message("482913", 10, datetime(2026, 12, 17, tzinfo=timezone.utc))
    assert m["attachments"][0]["content_id"] == "sonanno-header" and 'src="cid:sonanno-header"' in m["html"]
    assert 'alt="Sonanno: your 2026"' in m["html"]
    assert "".join(__import__("re").findall(r">(\d)</span>", m["html"])) == "482913"  # copyable, in order
    assert m["text"].startswith("482913 is your Sonanno code.") and "10 minutes" in m["text"]
    # a year with no picture yet still gets a whole email
    later = message("482913", 10, datetime(2031, 8, 1, tzinfo=timezone.utc))
    assert later["attachments"] == [] and "cid:" not in later["html"] and "Sonanno</div>" in later["html"]

    bad = ResendSender("k", "a@b.co", transport=httpx.MockTransport(lambda r: httpx.Response(422, text="ada@example.com invalid")))
    with pytest.raises(EmailError) as e:
        bad.send_code("ada@example.com", "123456", 10)
    assert "ada@example.com" not in str(e.value)

    def down(req):
        raise httpx.ConnectError("no", request=req)

    with pytest.raises(EmailError):
        ResendSender("k", "a@b.co", transport=httpx.MockTransport(down)).send_code("a@b.co", "123456", 10)
