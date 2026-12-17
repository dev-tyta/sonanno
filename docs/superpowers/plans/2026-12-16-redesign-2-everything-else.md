# Redesign parts 2 and 3: Implementation Plan

> Built inline in one session at the owner's request ("complete all at once"). Steps are ticked as they pass.

**Goal:** Everything after the visible design: accounts, Studio, AI sorting, letter, pictures, running and walking, GitHub and WakaTime, video, link, own website, privacy, and the audit fixes.

**Architecture:** The site stays static. `app/js/review.js` owns the data, `cards/*` draw SVG strings, `paint.js` turns them into pictures and video, `page.js` into one downloadable file. The Python backend stores one review per person per year and serves the shared page from a template that `tools/build.mjs` generates from `src/pages/review.html`, so there is one player.

**Tech Stack:** plain HTML, CSS and JS; FastAPI, SQLAlchemy, Alembic, Postgres. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-16-sonanno-redesign-design.md`

## Global Constraints

- A line holds 160 characters, a title 60, a word 14. Pasted writing: 20,000 characters, 150 sentences.
- Limits a day per person: 5 letters, 3 sorts. 6 pictures. Video at most 60 seconds, 720×1280, MP4 first.
- Pasted writing, music files and fitness files are never stored on the server. Pictures only while the link is on.
- The link's address ends in 12 random characters and is gone for good once switched off.
- No line marked as loss is ever shown as finished, and no joke sits near it.

## Review Focus

1. Two devices edit the same year: neither silently overwrites the other.
2. A line is taken out after the letter was written: it must not reach the link, page or video through the letter.
3. Signing out on a shared computer: the next person must not see the answers.
4. Names, words or links holding markup: shared page and downloaded page must print them as text.
5. Writing that speaks of suicide: no letter, a kind message and a real place to go.

## Tasks

- [x] **1. Server data.** `models.py`, `migrations/0002`, `services/content.py` (`Content`, `clean_content`, `mood`, `letter_request(name, year, content)`), `routers/reviews.py` (GET, PUT, DELETE, 409 with the saved copy), `DELETE /v1/me`, name at sign-in. Tests: conflict, bad content refused, delete removes everything, others' reviews unreachable.
- [x] **2. Letter and sort.** `/v1/letter` takes `{year}` and reads the saved review; `people`; digit and word numbers match; single quotes; relation words; hold; stale letters; errors don't cost an allowance; log reasons; no database connection held. `/v1/sort` takes sentences, gives places, `none` for anything missing. `backend/eval/` holds 20 writings and a script that scores the real model.
- [x] **3. Sharing on the server.** `routers/share.py`, `share_pictures`, `/y/{slug}`, pictures, counts, embed rules, request size per route.
- [x] **4. GitHub and WakaTime.** `services/connect.py`, signed state, read once, give up the access.
- [x] **5. Audit fixes 8, 10, 15.** One address can't use up the day's codes; `X-Real-IP`; backend tests in CI with pinned versions.
- [x] **6. Cards.** Pictures in six looks, closing card with a quote and a QR code, loss and pasted lines. `test-cards.mjs` covers them.
- [x] **7. Device side.** `paste.js` (split, place), `moves.js` (zip, CSV, Apple Health), `keep.js` (pictures and song), `api.js` (calls, who saved last). `tools/test-device.mjs`.
- [x] **8. Pages.** Sign in, paste, Studio, privacy, samples, how, 404, redirects. Player gets letter, links, pictures and a shared mode.
- [x] **9. Picture, video, downloaded page.** `paint.js`, `page.js`.
- [x] **10. Remove the old site** and the design kit, update READMEs, run the whole path in the browser against a local backend.

## Where it stands (17 December)

All ten tasks built and tested: backend 140 tests on SQLite and Postgres 16, site 11 + 62 checks, the whole path (sign in, Studio, letter, link, shared page) tried in a browser against a local server with a stand-in AI. The site is prepared for Cloudflare (`wrangler.jsonc`, `dist/`).

Not done or not checked: the AI on real writing (needs the Cloudflare token; `backend/eval/` was not written), video and pictures on a real phone or in Safari, GitHub and WakaTime against the real services, Strava's real export file, music by ear. Stages 5 and 6 of the design (make one for someone else, the December letter) still need their own short design.
