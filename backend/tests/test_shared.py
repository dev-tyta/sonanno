from __future__ import annotations

import base64
import copy

from sqlalchemy import text

from tests.conftest import CONTENT

JPEG = base64.b64encode(b"\xff\xd8\xff\xe0" + b"x" * 100).decode()


def share(env, token, revision=1, **more):
    return env.client.put("/v1/reviews/2026/share", json={"revision": revision, "preview": JPEG, **more}, headers=env.auth(token))


def ready(env, content=None):
    token = env.sign_in()["token"]
    env.save(token, content)
    return token


def test_switching_on_makes_a_copy_with_an_unguessable_address(env):
    token = ready(env)
    r = share(env, token)
    assert r.status_code == 200, r.text
    url = r.json()["url"]
    slug = url.rsplit("/", 1)[1]
    assert len(slug) == 12 and r.json()["behind"] is False
    page = env.client.get(f"/y/{slug}")
    assert page.status_code == 200 and "A rewrite" in page.text
    assert "frame-ancestors" not in page.headers.get("content-security-policy", "") and "x-frame-options" not in page.headers
    assert page.headers["x-robots-tag"] == "noindex"
    assert env.client.get(f"/y/{slug}/0.jpg").content.startswith(b"\xff\xd8")


def test_later_changes_wait_until_the_link_is_updated(env):
    token = ready(env)
    slug = share(env, token).json()["url"].rsplit("/", 1)[1]
    changed = copy.deepcopy(CONTENT)
    changed["lines"][0]["title"] = "Half a thought"
    assert env.save(token, changed, revision=1).json()["share"]["behind"] is True
    assert "Half a thought" not in env.client.get(f"/y/{slug}").text
    assert share(env, token, revision=2).json()["url"].endswith(slug)
    assert "Half a thought" in env.client.get(f"/y/{slug}").text


def test_a_share_from_an_old_copy_is_refused(env):
    token = ready(env)
    env.save(token, CONTENT, revision=1)
    assert share(env, token, revision=1).status_code == 409


def test_switching_off_deletes_the_copy_and_the_address_never_works_again(env):
    token = ready(env)
    slug = share(env, token).json()["url"].rsplit("/", 1)[1]
    assert env.client.delete("/v1/reviews/2026/share", headers=env.auth(token)).status_code == 204
    assert env.client.get(f"/y/{slug}").status_code == 404
    assert env.client.get(f"/y/{slug}/0.jpg").status_code == 404
    again = share(env, token).json()["url"].rsplit("/", 1)[1]
    assert again != slug and env.client.get(f"/y/{slug}").status_code == 404
    with env.app.state.engine.connect() as c:
        assert c.execute(text("SELECT count(*) FROM share_pictures")).scalar() == 1


def test_only_pictures_on_kept_lines_go_up(env):
    c = copy.deepcopy(CONTENT)
    c["lines"][0]["photo"] = "a1"
    token = ready(env, c)
    r = share(env, token, pictures={"a1": JPEG, "zz": JPEG})
    slug = r.json()["url"].rsplit("/", 1)[1]
    assert env.client.get(f"/y/{slug}/1.jpg").status_code == 200
    assert env.client.get(f"/y/{slug}/2.jpg").status_code == 404
    assert f"/y/{slug}/1.jpg" in env.client.get(f"/y/{slug}").text


def test_anything_but_a_small_jpeg_is_refused(env):
    token = ready(env)
    png = base64.b64encode(b"\x89PNG" + b"x" * 10).decode()
    assert share(env, token, preview=png).status_code == 422
    big = base64.b64encode(b"\xff\xd8\xff" + b"x" * 300_000).decode()
    assert share(env, token, preview=big).status_code == 422


def test_words_with_markup_stay_words_on_the_page(env):
    c = copy.deepcopy(CONTENT)
    c["lines"][0]["title"] = "</script><script>alert(1)</script>"
    token = env.sign_in()["token"]
    env.save(token, c, name="<b>Ada</b>__DATA__")
    slug = share(env, token).json()["url"].rsplit("/", 1)[1]
    page = env.client.get(f"/y/{slug}").text
    assert "<script>alert" not in page and "<b>Ada" not in page
    assert page.count('"review"') == 1  # the placeholder in the name stayed words
    assert "\\u003c/script\\u003e" in page


def test_opens_and_make_mine_are_counted_but_not_who(env):
    token = ready(env)
    slug = share(env, token).json()["url"].rsplit("/", 1)[1]
    env.client.get(f"/y/{slug}")
    env.client.get(f"/y/{slug}", headers={"User-Agent": "WhatsApp/2.23"})
    r = env.client.get(f"/y/{slug}/mine", follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"].startswith("http://localhost:8000")
    got = env.client.get("/v1/reviews/2026", headers=env.auth(token)).json()["share"]
    assert got["opens"] == 1 and got["make_mine"] == 1


def test_a_stale_letter_never_reaches_the_link(env):
    token = ready(env)
    env.client.post("/v1/letter", json={"year": 2026}, headers=env.auth(token))
    slug = share(env, token).json()["url"].rsplit("/", 1)[1]
    assert "Dear Ada" in env.client.get(f"/y/{slug}").text
    c = copy.deepcopy(CONTENT)
    del c["lines"][1]
    env.save(token, c, revision=1)
    share(env, token, revision=2)
    assert "Dear Ada" not in env.client.get(f"/y/{slug}").text


def test_other_pages_cannot_be_framed(env):
    assert env.client.get("/healthz").headers["x-frame-options"] == "DENY"
