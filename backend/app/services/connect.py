"""Reading one year from GitHub or WakaTime. The access is used once and given back; nothing of it is stored."""
from __future__ import annotations

import secrets
from datetime import datetime
from urllib.parse import urlencode

import httpx

from ..config import Settings
from ..security import keyed_hash, same


class ConnectError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


AUTHORIZE = {"github": "https://github.com/login/oauth/authorize", "wakatime": "https://wakatime.com/oauth/authorize"}
SCOPE = {"github": "", "wakatime": "read_stats"}  # no GitHub scope: public work only, private repositories are never seen


def _sign(settings: Settings, *parts: str) -> str:
    return keyed_hash(settings.secret_key, "connect", *parts)[:32]


def redirect_uri(settings: Settings) -> str:
    return settings.site_url + "/studio.html"


def start(settings: Settings, service: str, user_id: int, now: datetime) -> str:
    """The provider's page to send the person to. The state names the service, the person and the time, signed."""
    parts = [service, str(user_id), str(int(now.timestamp()) + 600), secrets.token_urlsafe(8)]
    state = ".".join([*parts, _sign(settings, *parts)])
    q = {"client_id": getattr(settings, service + "_client_id"), "redirect_uri": redirect_uri(settings), "state": state}
    if service == "wakatime":
        q["response_type"] = "code"
    if SCOPE[service]:
        q["scope"] = SCOPE[service]
    return AUTHORIZE[service] + "?" + urlencode(q)


def check_state(settings: Settings, service: str, user_id: int, state: str, now: datetime) -> None:
    parts = state.split(".")
    if len(parts) != 5 or not same(parts[4], _sign(settings, *parts[:4])):
        raise ConnectError("That connection did not come from here. Try again.")
    if parts[0] != service or parts[1] != str(user_id):
        raise ConnectError("That connection was started by someone else. Try again.")
    if not parts[2].isdigit() or int(parts[2]) < now.timestamp():
        raise ConnectError("That took too long. Try again.")


def _ok(r: httpx.Response) -> dict:
    if r.status_code >= 300:
        raise ConnectError("It did not answer properly. Try again in a minute.")
    try:
        return r.json()
    except ValueError:
        raise ConnectError("It did not answer properly. Try again in a minute.")


def _hours(seconds: float) -> str:
    return f"{round(seconds / 3600):,} hours"


def github(settings: Settings, http: httpx.Client, code: str, year: int) -> dict:
    cid, secret = settings.github_client_id, settings.github_client_secret
    token = _ok(http.post("https://github.com/login/oauth/access_token", headers={"Accept": "application/json"},
                          data={"client_id": cid, "client_secret": secret, "code": code, "redirect_uri": redirect_uri(settings)})).get("access_token")
    if not token:
        raise ConnectError("GitHub did not let us in. Try again.")
    try:
        query = ("query($from: DateTime!, $to: DateTime!) { viewer { contributionsCollection(from: $from, to: $to) { "
                 "commitContributionsByRepository(maxRepositories: 25) { repository { nameWithOwner isPrivate } contributions { totalCount } } } } }")
        data = _ok(http.post("https://api.github.com/graphql", headers={"Authorization": f"Bearer {token}"},
                             json={"query": query, "variables": {"from": f"{year}-01-01T00:00:00Z", "to": f"{year}-12-31T23:59:59Z"}}))
        repos = (((data.get("data") or {}).get("viewer") or {}).get("contributionsCollection") or {}).get("commitContributionsByRepository") or []
    finally:  # give the access back whatever happened
        try:
            http.request("DELETE", f"https://api.github.com/applications/{cid}/grant", auth=(cid, secret), json={"access_token": token})
        except httpx.HTTPError:
            pass
    items = [
        {"t": r["repository"]["nameWithOwner"][:80], "v": f"{r['contributions']['totalCount']:,} commits"}
        for r in repos if not r["repository"].get("isPrivate") and r["contributions"]["totalCount"] > 0
    ]
    return {"type": "github", "title": "GitHub projects", "items": items[:12]}


def wakatime(settings: Settings, http: httpx.Client, code: str, year: int) -> dict:
    cid, secret = settings.wakatime_client_id, settings.wakatime_client_secret
    token = _ok(http.post("https://wakatime.com/oauth/token", data={
        "client_id": cid, "client_secret": secret, "code": code, "grant_type": "authorization_code", "redirect_uri": redirect_uri(settings)})).get("access_token")
    if not token:
        raise ConnectError("WakaTime did not let us in. Try again.")
    try:
        data = _ok(http.get(f"https://wakatime.com/api/v1/users/current/stats/{year}", headers={"Authorization": f"Bearer {token}"})).get("data") or {}
    finally:
        try:
            http.post("https://wakatime.com/oauth/revoke", data={"client_id": cid, "client_secret": secret, "token": token})
        except httpx.HTTPError:
            pass
    total = data.get("total_seconds") or 0
    if not total:
        raise ConnectError("WakaTime is still counting your year. Connect again in a few minutes.")
    langs = [lang for lang in data.get("languages") or [] if lang.get("total_seconds", 0) >= 3600][:3]
    items = [{"t": "In all", "v": _hours(total)}] + [{"t": str(lang.get("name", ""))[:80], "v": _hours(lang["total_seconds"])} for lang in langs]
    return {"type": "hours", "title": "Coding hours", "items": items}


READ = {"github": github, "wakatime": wakatime}
