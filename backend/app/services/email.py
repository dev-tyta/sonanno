"""Sending the sign-in code. The sender is pluggable: console for local work, Resend in production."""
from __future__ import annotations

import base64
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Protocol

import httpx

log = logging.getLogger("sonanno.email")


class EmailError(Exception):
    pass


class EmailSender(Protocol):
    def send_code(self, to: str, code: str, ttl_minutes: int) -> None: ...


HEADERS = Path(__file__).resolve().parents[1] / "email"  # header-{year}.png, made by tools/email-header.py
M, K, P, R, S, L, T, W = "#FFB51F", "#1B0F14", "#4A1030", "#FFB9CC", "#9CD0F5", "#CDBDF7", "#FF6F42", "#FFFFFF"
SANS = "'Helvetica Neue',Arial,sans-serif"


def _year(now: datetime) -> int:
    """The year being reviewed: this one from July, last one before. Same rule as the site."""
    return now.year if now.month >= 7 else now.year - 1


def _subject(code: str) -> str:
    # the code first: it shows on a lock screen, and phones offer it on the sign-in page
    return f"{code} is your Sonanno code"


def _text(code: str, ttl: int) -> str:
    return (
        f"{code} is your Sonanno code.\n\n"
        f"Type it on the page that asked for it. It works for {ttl} minutes, and only once.\n\n"
        "Did not ask for it? You can ignore this email. Nobody gets in without the code.\n\n"
        "Sonanno: cards, music made from your months, and a letter your year writes back to you.\n"
    )


def _html(code: str, ttl: int, year: int, picture: bool) -> str:
    """The mockup in docs/superpowers/specs/2026-12-16-mockup/sign-in-email.html. The code is text, each digit in a groove colour of the Record look.
    The card is dark to begin with: mail apps in dark mode flip light backgrounds (Gmail on Android turned a white card black and hid the code), and leave dark ones alone."""
    head = (f'<img src="cid:sonanno-header" width="440" alt="Sonanno: your {year}" style="display:block;width:100%;height:auto;border:0;background:{M}">' if picture
            else f'<div style="background:{M};color:{K};padding:22px 24px;font-size:22px;font-weight:700;letter-spacing:-.4px">Sonanno</div>')
    digits = "".join(f'<span style="color:{c};padding:0 7px">{d}</span>' for d, c in zip(code, [M, R, T, S, L, W]))
    return (
        f'<div style="margin:0;padding:16px 0;background:#F4F1EC">'
        f'<div style="max-width:440px;margin:0 auto;background:{K};border-radius:20px;overflow:hidden;font-family:{SANS};color:{W}">{head}'
        f'<div style="padding:36px 26px 8px">'
        f'<p style="margin:0 0 14px;font-size:30px;line-height:1.1;font-weight:700;letter-spacing:-.9px;color:{W}">Here is your code</p>'
        f'<p style="margin:0 0 30px;font-size:16px;line-height:1.6;color:#F1E6EA">Type it on the page that asked for it. It works for {ttl} minutes, and only once.</p>'
        f'<div style="margin:0 0 30px;padding:28px 8px 26px;border-radius:20px;background:#2C1D24;border:2px solid {M};text-align:center;font:700 44px/1 {SANS};letter-spacing:2px">{digits}</div>'
        f'<p style="margin:0 0 34px;font-size:14px;line-height:1.6;color:#C9B8BE">Did not ask for it? You can ignore this email. Nobody gets in without the code.</p></div>'
        f'<div style="background:{P};color:{R};padding:30px 26px 32px">'
        f'<p style="margin:0 0 8px;font-size:19px;font-weight:700;letter-spacing:-.3px">Your year is waiting.</p>'
        f'<p style="margin:0;font-size:14px;line-height:1.6;color:#F4D2DC">Cards, music made from your months, and a letter your year writes back to you.</p></div></div>'
        f'<p style="max-width:440px;margin:18px auto 0;padding:0 26px;font-size:12px;line-height:1.4;color:#6B5A60;text-align:center">Sent by Sonanno because this address asked for a sign-in code.</p></div>'
    )


def message(code: str, ttl: int, now: datetime | None = None) -> dict:
    """Subject, text, HTML and the header picture (inline, by content id, so nothing is fetched from elsewhere)."""
    year = _year(now or datetime.now(timezone.utc))
    header = HEADERS / f"header-{year}.png"
    attachments = [{"filename": "sonanno.png", "content": base64.b64encode(header.read_bytes()).decode(), "content_id": "sonanno-header"}] if header.exists() else []
    return {"subject": _subject(code), "text": _text(code, ttl), "html": _html(code, ttl, year, bool(attachments)), "attachments": attachments}


class ConsoleSender:
    """Development only: prints the code. Settings refuse this backend in prod."""

    def send_code(self, to: str, code: str, ttl_minutes: int) -> None:
        log.warning("DEV sign-in code for %s: %s (valid %d min)", to, code, ttl_minutes)


class ResendSender:
    URL = "https://api.resend.com/emails"

    def __init__(self, api_key: str, sender: str, transport: httpx.BaseTransport | None = None, timeout: float = 10.0):
        self._key = api_key
        self._from = sender
        self._client = httpx.Client(transport=transport, timeout=timeout)

    def send_code(self, to: str, code: str, ttl_minutes: int) -> None:
        try:
            r = self._client.post(
                self.URL,
                headers={"Authorization": f"Bearer {self._key}"},
                json={"from": self._from, "to": [to], **message(code, ttl_minutes)},
            )
        except httpx.HTTPError as e:
            raise EmailError("email provider unreachable") from e
        if r.status_code >= 300:
            # the body can echo the recipient: log the status only
            log.error("email provider answered %s", r.status_code)
            raise EmailError(f"email provider answered {r.status_code}")
