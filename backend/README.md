# Sonanno API

Python backend for Sonanno: sign-in by emailed code, and the closing letter written by AI from the person's own words and checked before it is used. FastAPI, Postgres, Cloudflare Workers AI. Deploys to Railway.

## What it does

| Route | What |
|---|---|
| `POST /v1/auth/otp/request` | Email a 6-digit code. Same answer whether or not the email is known. |
| `POST /v1/auth/otp/verify` | Check the code, open a session. Returns a token, or sets an HttpOnly cookie in cookie mode. |
| `POST /v1/auth/logout`, `GET /v1/me` | Close the session; who am I and how many AI letters are left today. |
| `POST /v1/letter` | The AI letter. Needs sign-in. Takes a small set of facts, never the whole writing. |
| `GET /healthz` | For Railway's health check (also pings the database). |

## How the letter stays honest

1. **Less data goes out.** The browser sends only what its own reader pulled out: a few of the person's sentences, a number, the busiest month. The whole writing never leaves the browser. Nothing the person wrote and no letter is stored; the database holds only counters.
2. **A grounded prompt.** The model is told the facts are data and not instructions, may not invent anything, must quote the person's own words exactly, and may not write a greeting or sign-off (the server adds those).
3. **A server check on every answer** (`app/services/letter.py`): each number, month and name must come from the facts; each quotation must be a real excerpt; no links, markup, lists, emoji, clinical words or "as an AI" talk. One retry, then the browser uses its own template letter.

The check is a safety net, not a guarantee. It stops invented numbers, names, months and quotes; it cannot judge whether the tone is right. That is why the site will label the text as written by AI and keep it editable (the site side is not wired up yet).

## Run it locally

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env        # ENV=dev, console email: the sign-in code is printed in the server log
uvicorn app.main:app_factory --factory --reload --port 8788
pytest                      # 92 tests; TEST_DATABASE_URL=postgresql+psycopg://... runs them on Postgres too
```

## Deploy to Railway

1. New project, deploy from the GitHub repo. In the service settings set **Root Directory** to `backend` (it builds the `Dockerfile` there and uses `railway.json`).
2. Add the **Postgres** plugin and give the service the variable `DATABASE_URL` referencing it.
3. Set these variables on the service (see `.env.example`; Railway keeps them private, and I never see them):

| Variable | Value |
|---|---|
| `SECRET_KEY` | 32+ random characters: `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ALLOWED_ORIGINS` | the exact site origin, e.g. `https://sonanno.pages.dev` |
| `EMAIL_BACKEND` | `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | from Resend; `EMAIL_FROM` must be on a domain you verified there |
| `TRUST_PROXY` | `true` |
| `AI_ENABLED` | `true` |
| `CF_ACCOUNT_ID`, `CF_API_TOKEN` | Cloudflare account id; an API token with **Workers AI: Read** only |

`ENV` is left unset on purpose: it defaults to `prod`, and prod refuses to start with a weak secret, console email, SQLite, or a wildcard CORS list. Migrations run at every start (`alembic upgrade head`).

4. The static site does not call this API yet. Connecting it (sign-in panel, an opt-in switch and the AI label on the letter) is the next step.

## Sessions: token or cookie

`SESSION_DELIVERY=token` (default) returns a token the site keeps in its own storage, and works with any two domains. `cookie` uses an HttpOnly cookie and checks the `Origin` header on state-changing requests; it is the better choice once the site and API share a parent domain (for example `app.example.com` and `api.example.com`; set `COOKIE_DOMAIN=.example.com`).

## Limits

Codes expire in 10 minutes, work once, and lock after 5 wrong tries. Codes per email: 1 per minute, 5 per hour. Per address: 20 per hour. Overall: 500 a day. AI letters: 5 per person and 500 overall per day. All are settings.

## What is tested, and what is not

Tested (92 tests, on SQLite and on Postgres 16): sign-in, rate limits, expiry, session handling, cookie mode, the letter checks, the prompt, retry and failure handling, the AI and email clients against mocks of their documented formats, migrations matching the models, settings that refuse unsafe production values.

**Not tested against the real services:** Cloudflare Workers AI and Resend were not reachable from where this was built, so those two calls are tested against mocks only. The first real call is the one to watch: check the model's JSON arrives in `result.response` (the client also reads the OpenAI-style `choices` shape) and that real letters pass the checks. If too many are refused, the logs show the reasons (never the text).

## Not built yet

WakaTime sign-in (OAuth) and Google Maps places. Both need credentials you register yourself and paste straight into Railway.
