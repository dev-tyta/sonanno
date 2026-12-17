"""Saved reviews, their letters, and the copy that goes on a link."""
from __future__ import annotations

import secrets
from datetime import datetime

from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..errors import ApiError
from ..models import Review, SharePicture, User
from .content import Content, marks


def find(db: Session, user_id: int, year: int) -> Review:
    row = db.scalar(select(Review).where(Review.user_id == user_id, Review.year == year).execution_options(populate_existing=True))
    if row is None:
        raise ApiError(404, "no_review", "There is nothing saved for that year.")
    return row


def save(db: Session, user: User, year: int, content: Content, name: str | None, revision: int, now: datetime) -> Review | None:
    """The saved review, or None when someone saved first from somewhere else."""
    if name is not None and user.name != name:
        db.execute(update(User).where(User.id == user.id).values(name=name))
        user.name = name
    data = content.model_dump()
    if revision:
        done = db.execute(
            update(Review)
            .where(Review.user_id == user.id, Review.year == year, Review.revision == revision)
            .values(content=data, revision=revision + 1, updated_at=now)
        ).rowcount
    else:
        db.add(Review(user_id=user.id, year=year, content=data, revision=1, updated_at=now))
        try:
            db.flush()
            done = 1
        except IntegrityError:
            done = 0
    if done != 1:
        db.rollback()
        return None
    db.commit()
    return find(db, user.id, year)


def remove(db: Session, review: Review) -> None:
    db.execute(delete(SharePicture).where(SharePicture.review_id == review.id))
    db.execute(delete(Review).where(Review.id == review.id))
    db.commit()


# ---------------------------------------------------------------- the letter

def set_letter(db: Session, review: Review, letter: dict | None) -> None:
    db.execute(update(Review).where(Review.id == review.id).values(letter=letter))
    db.commit()
    review.letter = letter


def letter_view(review: Review, name: str) -> dict | None:
    """The letter as the site shows it. `old` once a fact it was written from has been taken out or changed."""
    if not review.letter:
        return None
    return {
        "greeting": f"Dear {name or 'you'},",
        "paragraphs": review.letter["paragraphs"],
        "keep": review.letter["keep"],
        "signoff": f"With you,\nYour {review.year}",
        "old": not set(review.letter["of"]) <= marks(name, Content.model_validate(review.content)),
    }


def public_letter(review: Review, name: str) -> list[str] | None:
    """What a friend may read: kept paragraphs of a letter that still matches the lines, or nothing."""
    v = letter_view(review, name)
    if not v or v["old"] or not v["keep"]:
        return None
    return [v["greeting"], *(v["paragraphs"][i] for i in v["keep"]), v["signoff"]]


# ---------------------------------------------------------------- the link

def share(db: Session, review: Review, name: str, preview: bytes, pictures: dict[str, bytes]) -> None:
    content, kept = dict(review.content), {}
    lines = []
    for line in content["lines"]:
        photo = line.get("photo")
        if photo in pictures:
            kept.setdefault(photo, len(kept) + 1)
        lines.append({**line, "photo": str(kept[photo]) if photo in kept else None})
    copy = {**content, "lines": lines, "year": review.year, "name": name}
    shared = {"review": copy, "letter": public_letter(review, name), "revision": review.revision}
    slug = review.share_slug or secrets.token_urlsafe(9)  # 12 characters, new each time a link is switched on
    db.execute(delete(SharePicture).where(SharePicture.review_id == review.id))
    db.add_all([SharePicture(review_id=review.id, number=0, jpeg=preview), *(SharePicture(review_id=review.id, number=n, jpeg=pictures[k]) for k, n in kept.items())])
    db.execute(update(Review).where(Review.id == review.id).values(share_slug=slug, shared=shared))
    db.commit()


def unshare(db: Session, review: Review) -> None:
    db.execute(delete(SharePicture).where(SharePicture.review_id == review.id))
    db.execute(update(Review).where(Review.id == review.id).values(share_slug=None, shared=None, opens=0, make_mine=0))
    db.commit()


def view(review: Review, name: str, public_url: str) -> dict:
    """Everything Studio needs to open."""
    s = review.shared
    return {
        "year": review.year, "name": name, "content": review.content, "revision": review.revision, "updated_at": review.updated_at.isoformat(),
        "letter": letter_view(review, name),
        "share": s and {
            "url": f"{public_url}/y/{review.share_slug}", "opens": review.opens, "make_mine": review.make_mine,
            "behind": s["revision"] != review.revision or s["letter"] != public_letter(review, name) or s["review"]["name"] != name,
        },
    }
