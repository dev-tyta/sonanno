"""Email-code sign-in: issue a code, check it, open and close sessions.

Rules: codes are 6 digits, stored only as a keyed hash, valid for a short time, usable once, and
locked after a few wrong tries. A new code cancels the older ones. Requests are rate limited per
email, per address and overall. The answer to "send me a code" never says whether the email is known.
"""
from __future__ import annotations

import math
from datetime import datetime, timedelta

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from ..config import Settings
from ..models import AiRequest, AuthSession, OtpCode, Review, SharePicture, User
from ..security import keyed_hash, new_code, new_token, same, sha256_hex
from .email import EmailError, EmailSender


class RateLimited(Exception):
    def __init__(self, retry_after: int):
        super().__init__("rate limited")
        self.retry_after = max(1, int(retry_after))


class InvalidCode(Exception):
    pass


def _code_hash(settings: Settings, email: str, code: str) -> str:
    return keyed_hash(settings.secret_key, "otp", email, code)


def ip_hash(settings: Settings, ip: str) -> str:
    return keyed_hash(settings.secret_key, "ip", ip)


def _cleanup(db: Session, now: datetime) -> None:
    db.execute(delete(OtpCode).where(OtpCode.created_at < now - timedelta(days=2)))
    db.execute(delete(AuthSession).where(AuthSession.expires_at < now))


def _oldest_in_window(db: Session, col, value: str, since: datetime):
    return db.scalar(select(func.min(OtpCode.created_at)).where(col == value, OtpCode.created_at > since))


def request_code(db: Session, settings: Settings, sender: EmailSender, email: str, ip: str, now: datetime) -> None:
    _cleanup(db, now)

    last = db.scalar(select(OtpCode).where(OtpCode.email == email).order_by(OtpCode.created_at.desc()).limit(1))
    if last is not None:
        wait = settings.otp_resend_seconds - (now - last.created_at).total_seconds()
        if wait > 0:
            raise RateLimited(math.ceil(wait))

    hour, day = timedelta(hours=1), timedelta(days=1)
    ih = ip_hash(settings, ip)
    for col, value, cap, window in (
        (OtpCode.email, email, settings.otp_per_email_per_hour, hour),
        (OtpCode.ip_hash, ih, settings.otp_per_ip_per_hour, hour),
        (OtpCode.ip_hash, ih, settings.otp_per_ip_per_day, day),
    ):
        n = db.scalar(select(func.count()).select_from(OtpCode).where(col == value, OtpCode.created_at > now - window))
        if n >= cap:
            oldest = _oldest_in_window(db, col, value, now - window)
            raise RateLimited(((oldest + window) - now).total_seconds() if oldest else window.total_seconds())

    if db.scalar(select(func.count()).select_from(OtpCode).where(OtpCode.created_at > now - day)) >= settings.otp_global_per_day:
        raise RateLimited(3600)

    # only the newest code works
    db.execute(update(OtpCode).where(OtpCode.email == email, OtpCode.consumed_at.is_(None)).values(consumed_at=now))
    code = new_code()
    row = OtpCode(
        email=email,
        code_hash=_code_hash(settings, email, code),
        ip_hash=ih,
        created_at=now,
        expires_at=now + timedelta(minutes=settings.otp_ttl_minutes),
        attempts=0,
    )
    db.add(row)
    db.commit()  # commit before the network call, so no transaction is held open while mail is sent
    try:
        sender.send_code(email, code, settings.otp_ttl_minutes)
    except EmailError:
        db.delete(row)
        db.commit()
        raise


def verify_code(db: Session, settings: Settings, email: str, code: str, now: datetime, name: str = "") -> User:
    row = db.scalar(
        select(OtpCode)
        .where(OtpCode.email == email, OtpCode.consumed_at.is_(None), OtpCode.expires_at > now)
        .order_by(OtpCode.created_at.desc())
        .limit(1)
    )
    expected = _code_hash(settings, email, code)  # computed either way, so a missing row is not faster
    if row is None:
        raise InvalidCode()

    # count the try first, atomically: parallel guesses cannot sneak past the limit
    counted = db.execute(
        update(OtpCode)
        .where(OtpCode.id == row.id, OtpCode.consumed_at.is_(None), OtpCode.attempts < settings.otp_max_attempts)
        .values(attempts=OtpCode.attempts + 1)
    )
    db.commit()
    if counted.rowcount != 1 or not same(row.code_hash, expected):
        raise InvalidCode()

    # spend it atomically: two parallel requests with the right code cannot both sign in
    spent = db.execute(update(OtpCode).where(OtpCode.id == row.id, OtpCode.consumed_at.is_(None)).values(consumed_at=now))
    if spent.rowcount != 1:
        db.rollback()
        raise InvalidCode()

    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(email=email, created_at=now, last_login_at=now)
        db.add(user)
    else:
        user.last_login_at = now
    if name:
        user.name = name
    db.commit()
    return user


def create_session(db: Session, settings: Settings, user: User, now: datetime) -> tuple[str, datetime]:
    token = new_token()
    expires = now + timedelta(days=settings.session_days)
    db.add(AuthSession(user_id=user.id, token_hash=sha256_hex(token), created_at=now, expires_at=expires, last_used_at=now))
    db.flush()
    # keep the newest few sessions per person
    keep = db.scalars(
        select(AuthSession.id).where(AuthSession.user_id == user.id).order_by(AuthSession.created_at.desc(), AuthSession.id.desc()).limit(settings.session_max_per_user)
    ).all()
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id, AuthSession.id.not_in(keep)))
    db.commit()
    return token, expires


def find_session(db: Session, token: str, now: datetime) -> tuple[AuthSession, User] | None:
    row = db.execute(
        select(AuthSession, User)
        .join(User, User.id == AuthSession.user_id)
        .where(AuthSession.token_hash == sha256_hex(token), AuthSession.expires_at > now)
    ).first()
    if row is None:
        return None
    sess, user = row
    if now - sess.last_used_at > timedelta(hours=1):
        sess.last_used_at = now
        db.commit()
    return sess, user


def revoke_session(db: Session, token: str) -> None:
    db.execute(delete(AuthSession).where(AuthSession.token_hash == sha256_hex(token)))
    db.commit()


def delete_account(db: Session, user: User) -> None:
    """Everything at once. Counters keep their numbers but no longer point at anyone."""
    db.execute(delete(SharePicture).where(SharePicture.review_id.in_(select(Review.id).where(Review.user_id == user.id))))
    db.execute(delete(Review).where(Review.user_id == user.id))
    db.execute(update(AiRequest).where(AiRequest.user_id == user.id).values(user_id=None))
    db.execute(update(OtpCode).where(OtpCode.email == user.email).values(email=""))
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
    db.execute(delete(User).where(User.id == user.id))
    db.commit()
