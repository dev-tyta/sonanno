# Sonanno API

Python backend for Sonanno: sign-in by emailed code, saved reviews, AI sorting of pasted writing, the letter written by AI from the person's kept lines and checked before it is used, shared links, and reading a year from GitHub or WakaTime. FastAPI, Postgres, Cloudflare Workers AI. Deploys to Railway; the site itself is on Cloudflare (see the main README).

## What it does

| Route | What |
|---|---|
| `POST /v1/auth/otp/request`, `/verify` | Email a 6-digit code; check it and open a session (token, or an HttpOnly cookie in cookie mode). Verify also takes a first name. |
| `POST /v1/auth/logout`, `GET /v1/me`, `DELETE /v1/me` | Sign out; who am I, my years, AI left today, which services can be connected; delete everything. |
| `GET`, `PUT`, `DELETE /v1/reviews/{year}` | One review per person per year. Every save names the revision it started from; an older one gets `409 changed_elsewhere` with the saved copy, and the person chooses. |
| `POST /v1/sort` | Pasted sentences in, a place for each out (`done best hard loss who learned next none`). 3 a day. The writing is not stored. |
| `POST /v1/letter`, `PUT /v1/reviews/{year}/letter` | Write the letter from the saved, kept lines (5 a day); choose which paragraphs stay. |
| `PUT`, `DELETE /v1/reviews/{year}/share` | Switch the link on (a copy made at that moment, its preview and pictures) or off (deleted; the address never works again). |
| `GET /y/{slug}`, `/y/{slug}/{n}.jpg`, `/y/{slug}/mine` | What a friend opens: the player with the copy inside, its pictures, and the counted "Make mine" link. The only page others may frame. |
| `POST /v1/connect/{github,wakatime}/start`, `POST /v1/connect/{service}` | Read one year once, give the access back, store nothing of it. |
| `GET /healthz` | For Railway's health check (also pings the database). |

## How the letter stays honest

1. **Less data goes out.** The model sees only the lines the person kept in Studio, read from the saved review. Writing they paste is sorted once and dropped; numbers from a fitness file and pictures never reach it.
2. **A grounded prompt.** The facts are data, not instructions; nothing may be invented; the person's own words must be quoted exactly; no greeting or sign-off (added on the site).
3. **A server check on every answer** (`app/services/letter.py`): numbers (as digits or words), months, names and relatives must come from the facts; quotations in double or single quotes must be real excerpts; no links, markup, lists, emoji, clinical words or "as an AI" talk. One retry, then no letter: the reason is logged, never the text.
4. **Hold.** Writing about wanting to die or self-harm gets no letter, only a kind message and https://findahelpline.com. Plain phrases are caught before the AI is called; the model is asked to catch the rest.
5. **Old letters stay off.** A letter remembers the facts it came from; once a line is changed or taken out it is marked old and kept off the link and video.

The check is a safety net, not a guarantee. It cannot judge tone, or catch a rewording of a line that was taken out.

## Run it locally

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env        # ENV=dev, console email: the sign-in code is printed in the server log
uvicorn app.main:app_factory --factory --reload --port 8788
pytest                      # 140 tests; TEST_DATABASE_URL=postgresql+psycopg://... runs them on Postgres too
```

## Deploy to Railway

1. New project, deploy from the GitHub repo. In the service settings set **Root Directory** to `backend` (it builds the `Dockerfile` there and uses `railway.json`).
2. Add the **Postgres** plugin and give the service the variable `DATABASE_URL` referencing it.
3. Set these variables on the service (see `.env.example`; Railway keeps them private, and I never see them):

| Variable | Value |
|---|---|
| `SECRET_KEY` | 32+ random characters: `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ALLOWED_ORIGINS` | the exact site origin, e.g. `https://sonanno.example.workers.dev` |
| `SITE_URL` | the site's full address, same as above |
| `PUBLIC_URL` | this server's public address, e.g. `https://api.your-domain` (links are made with it) |
| `EMAIL_BACKEND` | `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | from Resend; `EMAIL_FROM` must be on a domain you verified there |
| `TRUST_PROXY` | `true` |
| `AI_ENABLED` | `true` |
| `CF_ACCOUNT_ID`, `CF_API_TOKEN` | Cloudflare account id; an API token with **Workers AI: Read** only |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | optional: a GitHub OAuth app with callback `SITE_URL/studio.html`, no scopes |
| `WAKATIME_CLIENT_ID`, `WAKATIME_CLIENT_SECRET` | optional: a WakaTime app with the same callback |

`ENV` is left unset on purpose: it defaults to `prod`, and prod refuses to start with a weak secret, console email, SQLite, or a wildcard CORS list. Migrations run at every start (`alembic upgrade head`).

4. Build the site with `SONANNO_API` set to `PUBLIC_URL` (main README), so it signs in here.
5. On the first deploy, check that rate limits see visitors' real addresses: Railway's edge sets `X-Real-IP`, which this server reads when `TRUST_PROXY=true`.

## Supabase as the database

Supabase runs the database; it cannot run this Python server, which stays on Railway (or anything that runs the Dockerfile).

1. In Supabase: **Connect**, then copy a connection string. Use the **Session pooler** (port 5432) if the server's host has no IPv6, which is the case on Railway; the **Transaction pooler** (port 6543) also works, and the server then turns off prepared statements itself.
2. Put it in `DATABASE_URL` on Railway, with your database password in it and `?sslmode=require` at the end. Do not add Railway's own Postgres.
3. Deploy. Migrations run at start. Migration `0003` switches on row level security for every table, because Supabase publishes the `public` schema through its own web API to anyone with the project's public key. With it on and no policies, that API sees nothing; the server connects as the tables' owner and is not affected. Do not add policies, and do not turn it off in the Supabase dashboard.
4. Sonanno does not use Supabase's own sign-in, storage or keys: leave the anon and service keys out of the site and the server.

## The sign-in email

`app/services/email.py` builds it: the code first in the subject, the Record cover as a header picture sent inside the email (`app/email/header-{year}.png`, by content id, so nothing is fetched from elsewhere), and the code as text in the record's groove colours. The design is `docs/superpowers/specs/2026-12-16-mockup/sign-in-email.html`. Make next year's picture before July with `python3 tools/email-header.py 2027`; a year without one gets a plain mustard band instead.

## Sessions: token or cookie

`SESSION_DELIVERY=token` (default) returns a token the site keeps in its own storage, and works with any two domains. `cookie` uses an HttpOnly cookie and checks the `Origin` header on state-changing requests; it is the better choice once the site and API share a parent domain (for example `app.example.com` and `api.example.com`; set `COOKIE_DOMAIN=.example.com`).

## Limits

Codes expire in 10 minutes, work once, and lock after 5 wrong tries. Codes per email: 1 per minute, 5 per hour. Per address: 20 per hour and 60 a day. Overall: 500 a day. AI: 5 letters and 3 sorts per person a day, 500 requests overall; a try that failed because the AI was down is not counted. Requests: 64 KB, 128 KB for sorting, 3 MB for switching a link on. All are settings.

## What is stored

Email, first name, the saved review (word, months, kept lines, add-ons, look, link to a full review), the letter, and while a link is on its copy and pictures (in Postgres; `share_pictures`). Counters: AI requests (no text), link opens and "Make mine" taps (never who). Deleting the account removes all of it at once; AI counters stay without a person so the daily total cannot be reset by signing up again.

## What is tested, and what is not

Tested (92 tests, on SQLite and on Postgres 16): sign-in, rate limits, expiry, session handling, cookie mode, the letter checks, the prompt, retry and failure handling, the AI and email clients against mocks of their documented formats, migrations matching the models, settings that refuse unsafe production values.

**Not tested against the real services:** Cloudflare Workers AI and Resend were not reachable from where this was built, so those two calls are tested against mocks only. The first real call is the one to watch: check the model's JSON arrives in `result.response` (the client also reads the OpenAI-style `choices` shape) and that real letters pass the checks. If too many are refused, the logs show the reasons (never the text).

## Not built yet

WakaTime sign-in (OAuth) and Google Maps places. Both need credentials you register yourself and paste straight into Railway.
