from __future__ import annotations

import json

import httpx
import pytest

from tests.conftest import Clock


class Provider:
    """Stands in for GitHub and WakaTime, and remembers what was asked."""

    def __init__(self, stats=None):
        self.seen = []
        self.stats = stats if stats is not None else {"total_seconds": 4_334_400, "languages": [{"name": "Python", "total_seconds": 2_160_000}, {"name": "Go", "total_seconds": 100}]}

    def __call__(self, req: httpx.Request):
        self.seen.append((req.method, str(req.url)))
        u = str(req.url)
        if u.startswith("https://github.com/login/oauth/access_token"):
            return httpx.Response(200, json={"access_token": "gho_x"})
        if u == "https://api.github.com/graphql":
            assert req.headers["authorization"] == "Bearer gho_x"
            repos = [
                {"repository": {"nameWithOwner": "ada/lib", "isPrivate": False}, "contributions": {"totalCount": 1204}},
                {"repository": {"nameWithOwner": "ada/secret", "isPrivate": True}, "contributions": {"totalCount": 50}},
            ]
            return httpx.Response(200, json={"data": {"viewer": {"contributionsCollection": {"commitContributionsByRepository": repos}}}})
        if "/applications/" in u:
            return httpx.Response(204)
        if u == "https://wakatime.com/oauth/token":
            return httpx.Response(200, json={"access_token": "waka_tok_x"})
        if u.startswith("https://wakatime.com/api/v1/users/current/stats/2026"):
            return httpx.Response(200, json={"data": self.stats})
        if u == "https://wakatime.com/oauth/revoke":
            return httpx.Response(200, json={})
        return httpx.Response(404)


@pytest.fixture
def connected(make_env):
    def build(stats=None):
        provider = Provider(stats)
        env = make_env(github_client_id="gh", github_client_secret="ghs", wakatime_client_id="wk", wakatime_client_secret="wks", site_url="https://site.example")
        env.app.state.http = httpx.Client(transport=httpx.MockTransport(provider))
        return env, provider
    return build


def begin(env, token, service):
    r = env.client.post(f"/v1/connect/{service}/start", headers=env.auth(token))
    assert r.status_code == 200, r.text
    url = httpx.URL(r.json()["url"])
    assert url.params["redirect_uri"] == "https://site.example/studio.html"
    return url.params["state"], url


def finish(env, token, service, state):
    return env.client.post(f"/v1/connect/{service}", json={"code": "c0de", "state": state, "year": 2026}, headers=env.auth(token))


def test_github_gives_public_projects_only_and_the_access_is_given_back(connected):
    env, provider = connected()
    token = env.sign_in()["token"]
    state, url = begin(env, token, "github")
    assert "scope" not in url.params
    r = finish(env, token, "github", state)
    assert r.status_code == 200, r.text
    assert r.json() == {"type": "github", "title": "GitHub projects", "items": [{"t": "ada/lib", "v": "1,204 commits"}]}
    assert ("DELETE", "https://api.github.com/applications/gh/grant") in provider.seen


def test_wakatime_gives_hours_and_the_access_is_given_back(connected):
    env, provider = connected()
    token = env.sign_in()["token"]
    state, url = begin(env, token, "wakatime")
    assert url.params["scope"] == "read_stats"
    r = finish(env, token, "wakatime", state).json()
    assert r["items"] == [{"t": "In all", "v": "1,204 hours"}, {"t": "Python", "v": "600 hours"}]
    assert ("POST", "https://wakatime.com/oauth/revoke") in provider.seen


def test_wakatime_still_counting_is_said_plainly(connected):
    env, _ = connected({"total_seconds": 0, "is_up_to_date": False})
    token = env.sign_in()["token"]
    r = finish(env, token, "wakatime", begin(env, token, "wakatime")[0])
    assert r.status_code == 400 and "still counting" in r.json()["error"]["message"]


def test_nobody_can_attach_their_account_to_someone_else(connected):
    env, provider = connected()
    a, b = env.sign_in("a@example.com")["token"], env.sign_in("b@example.com")["token"]
    state, _ = begin(env, a, "github")
    assert finish(env, b, "github", state).status_code == 400
    assert finish(env, a, "wakatime", state).status_code == 400
    assert finish(env, a, "github", state[:-1] + ("x" if state[-1] != "x" else "y")).status_code == 400
    env.clock.advance(minutes=11)
    assert finish(env, a, "github", state).status_code == 400
    assert provider.seen == []


def test_a_service_without_keys_is_not_offered(make_env):
    env = make_env()
    token = env.sign_in()["token"]
    assert env.client.post("/v1/connect/github/start", headers=env.auth(token)).status_code == 404
    assert env.client.get("/v1/me", headers=env.auth(token)).json()["connect"] == []
