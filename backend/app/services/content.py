"""What a saved review may hold, and what of it the letter may be written from."""
from __future__ import annotations

import hashlib
import unicodedata
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator

from .letter import MONTHS, LetterRequest, Mood

QUIET = "Rather not say"
LOOKS = Literal["record", "receipt", "postcards", "merge", "poster", "garden", "christmas", "newyear"]


def plain(v):
    """The person's words exactly, on one line and without characters nobody can see (joiners that letters and emoji need stay)."""
    if not isinstance(v, str):
        return v
    v = "".join(" " if c in "\n\r\t" else c for c in v)
    return "".join(c for c in v if c in "‌‍" or unicodedata.category(c) not in ("Cc", "Cf", "Cs", "Co", "Cn")).strip()


def Words(limit: int):
    return Annotated[str, BeforeValidator(plain), Field(max_length=limit)]


Name = Words(40)


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Line(Strict):
    kind: Literal["done", "best", "hard", "who", "learned", "next"]
    title: Words(60) = ""
    text: Words(160) = ""
    photo: str | None = Field(None, pattern=r"^[a-z0-9]{1,16}$")  # names a picture kept on the person's device
    pasted: bool = False
    loss: bool = False


class Item(Strict):
    t: Words(80)
    v: Words(20) = ""


class Addon(Strict):
    type: Literal["list", "github", "hours", "moves"]
    title: Words(60)
    items: list[Item] = Field(max_length=12)
    from_file: bool = False


Score = Annotated[int, Field(ge=1, le=10)]
Month = Annotated[int, Field(ge=0, le=11)]


class Content(Strict):
    word: Words(14) = ""
    months: Annotated[list[Score], Field(min_length=12, max_length=12)] | None = None
    best: Month | None = None
    low: Month | None = None
    lines: list[Line] = Field([], max_length=40)
    addons: list[Addon] = Field([], max_length=50)
    look: LOOKS = "record"
    full_url: str = Field("", max_length=220)  # what still fits in the QR code
    track: str = Field("", pattern=r"^[a-z0-9-]{0,40}$")  # a song from the site's free library, or none

    @field_validator("full_url")
    @classmethod
    def _url(cls, v: str) -> str:
        if not v:
            return v
        try:
            u = urlsplit(v)
            good = u.scheme in ("http", "https") and "." in (u.hostname or "") and not (u.username or u.password) and v.isprintable() and " " not in v
        except ValueError:
            good = False
        if not good:
            raise ValueError("not a web address")
        return v


def peaks(c: Content) -> tuple[int, int] | None:
    """Best and lowest month: the one picked, else the earliest. Same rule as app/js/review.js."""
    m = c.months
    if not m or min(m) == max(m):
        return None
    return (m.index(max(m)) if c.best is None else c.best, m.index(min(m)) if c.low is None else c.low)


def mood(m: list[int] | None) -> Mood:
    """Same rule as app/js/review.js, which picks the music with it."""
    if not m:
        return "hopeful"

    def avg(a):
        return sum(a) / len(a)

    if avg(m) < 4.5:
        return "tender"
    if avg(m[8:]) - avg(m[:4]) >= 2:
        return "driven"
    return "restless" if avg([abs(b - a) for a, b in zip(m, m[1:])]) >= 2.5 else "hopeful"


def _facts(c: Content) -> dict[str, list[str]]:
    """Every kept line and typed add-on, by the place it has in the letter."""
    out: dict[str, list[str]] = {k: [] for k in ("done", "best", "hard", "who", "learned", "next", "extras")}
    for line in c.lines:
        if QUIET not in line.title and (line.title or line.text):
            stop = " " if line.title[-1:] in (*".!?…",) else ". "
            out[line.kind].append(stop.join(p for p in (line.title, line.text) if p))
    for a in c.addons:
        if a.items and not a.from_file:  # numbers from a fitness file stay out of anything the AI reads
            out["extras"].append(f"{a.title}: " + "; ".join(f"{i.t} {i.v}".strip() for i in a.items))
    return out


def letter_request(name: str, year: int, c: Content) -> LetterRequest | None:
    f, p = _facts(c), peaks(c)
    best = f["best"][:2]
    if not any(f.values()):
        return None
    return LetterRequest(
        name=name or "you", year=year, mood=mood(c.months), word=c.word,
        best_month=MONTHS[p[0]] if p else None, lowest_month=MONTHS[p[1]] if p else None,
        wins=f["done"][: 5 - len(best)] + best, hard=f["hard"][:3], people=f["who"][:3],
        lessons=f["learned"][:3], ahead=f["next"][:3], extras=f["extras"][:8],
    )


def marks(name: str, c: Content) -> set[str]:
    """One short mark for every fact there is. A letter is out of date once a fact it was written from is gone."""
    p = peaks(c)
    facts = [x for group in _facts(c).values() for x in group] + [f"name {name}", f"word {c.word}", f"best {p and p[0]}", f"low {p and p[1]}"]
    return {hashlib.sha256(x.encode("utf-8")).hexdigest()[:12] for x in facts}
