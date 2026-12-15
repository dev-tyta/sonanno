"""Small, boring helpers for codes, tokens and hashes."""
from __future__ import annotations

import hashlib
import hmac
import secrets


def normalize_email(email: str) -> str:
    return email.strip().lower()


def new_code() -> str:
    """Six digits from the OS random source."""
    return f"{secrets.randbelow(1_000_000):06d}"


def new_token() -> str:
    return secrets.token_urlsafe(32)


def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def keyed_hash(secret: str, *parts: str) -> str:
    """HMAC-SHA256 over the parts. A six-digit code is guessable offline, so it is never stored
    without the server's secret: a copy of the database alone cannot be used to recover codes."""
    msg = "\x1f".join(parts).encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def same(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))
