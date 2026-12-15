"""Sending the sign-in code. The sender is pluggable: console for local work, Resend in production."""
from __future__ import annotations

import logging
from typing import Protocol

import httpx

log = logging.getLogger("sonanno.email")


class EmailError(Exception):
    pass


class EmailSender(Protocol):
    def send_code(self, to: str, code: str, ttl_minutes: int) -> None: ...


def _text(code: str, ttl: int) -> str:
    return (
        f"Your Sonanno sign-in code is {code}\n\n"
        f"It works for {ttl} minutes and only once. If you did not ask for it, you can ignore this email.\n"
    )


def _html(code: str, ttl: int) -> str:
    return (
        '<div style="font-family:system-ui,sans-serif;max-width:420px">'
        '<p style="margin:0 0 12px">Your Sonanno sign-in code is</p>'
        f'<p style="font-size:32px;letter-spacing:6px;font-weight:700;margin:0 0 12px">{code}</p>'
        f'<p style="margin:0;color:#555">It works for {ttl} minutes and only once. '
        "If you did not ask for it, you can ignore this email.</p></div>"
    )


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
                json={
                    "from": self._from,
                    "to": [to],
                    "subject": "Your Sonanno sign-in code",
                    "text": _text(code, ttl_minutes),
                    "html": _html(code, ttl_minutes),
                },
            )
        except httpx.HTTPError as e:
            raise EmailError("email provider unreachable") from e
        if r.status_code >= 300:
            # the body can echo the recipient: log the status only
            log.error("email provider answered %s", r.status_code)
            raise EmailError(f"email provider answered {r.status_code}")
