"""Tables. What someone keeps in Studio is stored in `reviews` until they delete it. Writing they paste,
their music, their fitness file and any GitHub or WakaTime access never get here."""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import JSON, ForeignKey, Index, Integer, LargeBinary, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, UTCDateTime


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(40), default="", server_default="")
    created_at: Mapped[datetime] = mapped_column(UTCDateTime)
    last_login_at: Mapped[datetime] = mapped_column(UTCDateTime)


class OtpCode(Base):
    """One emailed sign-in code. Only a keyed hash of the code is kept."""

    __tablename__ = "otp_codes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(254), index=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    ip_hash: Mapped[str] = mapped_column(String(64), index=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, index=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    consumed_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)


class AuthSession(Base):
    """A signed-in browser. Only the SHA-256 of the token is kept."""

    __tablename__ = "auth_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)
    last_used_at: Mapped[datetime] = mapped_column(UTCDateTime)


class AiRequest(Base):
    """A usage counter row per AI request: who, what for, when, how it ended. No text. When an account is
    deleted its rows stay without a person, so deleting and signing up again cannot reset the daily total."""

    __tablename__ = "ai_requests"
    __table_args__ = (Index("ix_ai_requests_user_created", "user_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    kind: Mapped[str] = mapped_column(String(8), default="letter", server_default="letter")  # letter | sort
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, index=True)
    status: Mapped[str] = mapped_column(String(16))  # pending | ok | rejected | error
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    ms: Mapped[int] = mapped_column(Integer, default=0)


class Review(Base):
    """One person's year. `shared` is a copy made when they switch their link on or update it."""

    __tablename__ = "reviews"
    __table_args__ = (UniqueConstraint("user_id", "year", name="uq_reviews_user_year"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    year: Mapped[int] = mapped_column(Integer)
    content: Mapped[dict] = mapped_column(JSON)
    letter: Mapped[dict | None] = mapped_column(JSON(none_as_null=True), nullable=True)
    revision: Mapped[int] = mapped_column(Integer)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime)
    share_slug: Mapped[str | None] = mapped_column(String(32), unique=True, nullable=True)
    shared: Mapped[dict | None] = mapped_column(JSON(none_as_null=True), nullable=True)
    opens: Mapped[int] = mapped_column(Integer, default=0)
    make_mine: Mapped[int] = mapped_column(Integer, default=0)


class SharePicture(Base):
    """Pictures on a link: 0 is the preview, the rest are the person's. Here only while the link is on."""

    # shortcut: pictures sit in Postgres (about 2 MB a link at most); move them to a bucket past a few thousand links
    __tablename__ = "share_pictures"

    review_id: Mapped[int] = mapped_column(ForeignKey("reviews.id", ondelete="CASCADE"), primary_key=True)
    number: Mapped[int] = mapped_column(Integer, primary_key=True)
    jpeg: Mapped[bytes] = mapped_column(LargeBinary)
