from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.config import Settings

# tests never read a local backend/.env, which can hold real keys
Settings.model_config["env_file"] = None
from app.main import create_app
from app.services.email import EmailError

SITE = "https://site.example"


class CapturingSender:
    def __init__(self):
        self.sent: list[tuple[str, str]] = []
        self.fail = False

    def send_code(self, to: str, code: str, ttl_minutes: int) -> None:
        if self.fail:
            raise EmailError("provider down")
        self.sent.append((to, code))

    @property
    def code(self) -> str:
        return self.sent[-1][1]


class FakeAI:
    model = "@cf/test/model"

    def __init__(self, *outputs):
        self.outputs = list(outputs)
        self.calls: list[tuple[list[dict], dict]] = []

    def generate(self, messages, schema=None, max_tokens=900, temperature=0.6):
        self.calls.append((messages, schema))
        out = self.outputs.pop(0) if len(self.outputs) > 1 else self.outputs[0]
        if isinstance(out, Exception):
            raise out
        return out if isinstance(out, str) else json.dumps(out)


class Clock:
    def __init__(self):
        self.now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone.utc)

    def __call__(self):
        return self.now

    def advance(self, **kw):
        self.now += timedelta(**kw)


class Env:
    def __init__(self, client, sender, clock, ai, app):
        self.client, self.sender, self.clock, self.ai, self.app = client, sender, clock, ai, app

    def sign_in(self, email="ada@example.com"):
        r = self.client.post("/v1/auth/otp/request", json={"email": email})
        assert r.status_code == 202, r.text
        r = self.client.post("/v1/auth/otp/verify", json={"email": email, "code": self.sender.code})
        assert r.status_code == 200, r.text
        return r.json()

    def auth(self, token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    def save(self, token, content=None, revision=0, year=2026, name="Ada"):
        return self.client.put(f"/v1/reviews/{year}", json={"revision": revision, "name": name, "content": content or CONTENT}, headers=self.auth(token))


def line(kind, title="", text="", **more):
    return {"kind": kind, "title": title, "text": text, **more}


CONTENT = {
    "word": "Stubborn",
    "months": [4, 5, 5, 6, 6, 7, 9, 5, 2, 7, 8, 8],
    "lines": [
        line("done", "A rewrite", "In February I finally got the team to agree to a rewrite plan, and in March I shipped the first module."),
        line("done", "", "In October I came back slowly, and I launched the open source library I had been putting off for two years."),
        line("best", "A post took off", "One of my posts reached 22,000 readers in a week"),
        line("hard", "Tired", "I was tired for most of the autumn and said no to a lot of things."),
        line("who", "My brother", "Called me every Sunday."),
        line("learned", "", "Small steps counted more than big plans."),
        line("next", "Rest", "Next year I want to write less and publish more."),
    ],
    "addons": [{"type": "hours", "title": "Coding hours", "items": [{"t": "1,204 hours", "v": ""}]}],
    "look": "merge",
}


GOOD_FACTS = {
    "name": "Ada",
    "year": 2026,
    "mood": "driven",
    "word": "Stubborn",
    "best_month": "July",
    "lowest_month": "September",
    "wins": [
        "In February I finally got the team to agree to a rewrite plan, and in March I shipped the first module.",
        "In October I came back slowly, and I launched the open source library I had been putting off for two years.",
        "One of my posts reached 22,000 readers in a week",
    ],
    "hard": ["I was tired for most of the autumn and said no to a lot of things."],
    "people": ["My brother. Called me every Sunday."],
    "lessons": ["Small steps counted more than big plans."],
    "ahead": ["Next year I want to write less and publish more."],
    "extras": ["Coding hours: 1,204 hours"],
}

GOOD_PARAGRAPHS = [
    "This was a year of doing, and you kept a record of it. You wrote “In February I finally got the team to agree to a rewrite plan, "
    "and in March I shipped the first module.” That is a real thing you finished.",
    "July was your best month. Nothing else came close, and one of your posts reached 22,000 readers in a week. "
    "Later you said “I came back slowly, and I launched the open source library I had been putting off for two years.”",
    "You also logged 1,204 hours of coding. Keep building, and stop now and then to notice what you have already built.",
]


@pytest.fixture
def make_env():
    # TEST_DATABASE_URL=postgres://... runs the same tests against a real Postgres (tables are dropped after each test)
    import os

    from app.db import Base

    apps = []

    def build(ai_outputs=None, email_fail=False, **overrides) -> Env:
        base = dict(
            env="test",
            database_url=os.environ.get("TEST_DATABASE_URL", "sqlite://"),
            secret_key="test-key-" + "x" * 40,
            allowed_origins=SITE,
            ai_enabled=True,
            cf_account_id="acct",
            cf_api_token="token",
        )
        base.update(overrides)
        settings = Settings(**base)
        sender = CapturingSender()
        sender.fail = email_fail
        ai = FakeAI(*(ai_outputs if ai_outputs is not None else [{"paragraphs": GOOD_PARAGRAPHS}]))
        app = create_app(settings, email_sender=sender, ai_client=ai)
        apps.append(app)
        clock = Clock()
        app.state.clock = clock
        base_url = "https://testserver" if settings.cookie_mode else "http://testserver"
        return Env(TestClient(app, base_url=base_url), sender, clock, ai, app)

    yield build
    for app in apps:
        Base.metadata.drop_all(app.state.engine)
        app.state.engine.dispose()


@pytest.fixture
def env(make_env):
    return make_env()
