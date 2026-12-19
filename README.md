# Sonanno

Source: https://github.com/dev-tyta/sonanno

Share your year. Seven quick questions (three are taps) become cards in one of eight looks, with music made from how each month felt. Sign in for Studio: fix lines, add pictures, books, places, GitHub projects, coding hours or your running, pick made music or your own song, get a letter your year writes to you, and share it as a video, a picture, a link or a page for your own website.

The questions, the cards and the music run on the person's device and work with no server. Sign-in, Studio, the AI and links need the Python server in `backend/`.

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Landing page. Question 1 is on it. |
| `questions.html` | Questions 2 to 7, one per screen. |
| `review.html` | The player: cards and music. `?sample` plays a made-up year. Also the page a shared link opens. |
| `signin.html` | Email and a six-digit code; first name. Meets this device's answers with any saved ones. |
| `paste.html` | Paste a finished review; the AI sorts each sentence into a place, never rewriting it. |
| `studio.html` | Lines, pictures, add-ons, sound, letter, video, picture, link, download, embed. |
| `privacy.html` | What is kept and why; delete the account. |
| `how.html`, `samples.html`, `404.html` | As named. `make.html`, `export.html`, `looks.html` send old links on. |

## Run it

```bash
node tools/build.mjs            # writes the pages, dist/ for Cloudflare, and the server's shared-link page
node tools/test.mjs             # pasting, running files, links
node tools/test-cards.mjs       # the review object and all eight looks
python3 -m http.server 8765     # then open http://127.0.0.1:8765
```

With the server running locally (`backend/README.md`), build with its address so sign-in works: `SONANNO_API=http://127.0.0.1:8788 node tools/build.mjs`. Commit pages built **without** `SONANNO_API`; CI checks they match.

## Deploy on Fly.io (site and server together)

One Fly app serves the site and the API from one address, so sign-in uses an HttpOnly cookie. The `Dockerfile` at the top builds the site with `SONANNO_API=/` and puts it inside the Python server's image; `fly.toml` holds the settings that are not secret. The database is Supabase (`backend/README.md`, "Supabase as the database").

```bash
fly auth login
fly apps create sonanno                 # the name in fly.toml; change both if it is taken
fly secrets set -a sonanno --stage \
  SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')" \
  DATABASE_URL='postgresql://…pooler.supabase.com:5432/postgres?sslmode=require' \
  RESEND_API_KEY=… CF_ACCOUNT_ID=… CF_API_TOKEN=…
fly deploy --ha=false                   # one machine; it sleeps when idle and wakes on the next visit
```

Put `primary_region` in `fly.toml` next to the Supabase region. With a custom domain, change `SITE_URL`, `PUBLIC_URL` and `ALLOWED_ORIGINS` in `fly.toml` to it. GitHub and WakaTime keys are secrets too (`docs/setup-github.md`).

## Or: the site on Cloudflare, the server elsewhere

The site is static. `node tools/build.mjs` copies only what visitors load into `dist/` and writes `dist/_headers` (security headers, a content policy naming the API, cached fonts that other origins may load) and `dist/_redirects`. `wrangler.jsonc` serves `dist/` as a Worker with static assets.

In the Cloudflare dashboard, on the `sonanno` Worker: Settings, Build.

| Setting | Value |
| --- | --- |
| Git repository | `dev-tyta/sonanno`, production branch `main` |
| Build command | `node tools/build.mjs` |
| Deploy command | `npx wrangler deploy` |
| Build variable `SONANNO_API` | the server's public address, e.g. `https://api.your-domain` (leave unset for a site without sign-in) |

By hand instead: `SONANNO_API=https://api.your-domain node tools/build.mjs && npx wrangler deploy`.

Then on the server (Railway) set `ALLOWED_ORIGINS` and `SITE_URL` to the site's address on Cloudflare, and `PUBLIC_URL` to the server's. A custom domain for both (for example `your-domain` and `api.your-domain`) is needed before real sign-in email can be sent, and lets sessions move to a cookie.

The Python server stays on Railway: it needs Postgres, and running it on Workers would mean rewriting it.

## How the AI is used

Only on the server, only after sign-in, through Cloudflare Workers AI. It sorts pasted sentences into places (it answers with numbers, never words) and writes the letter from the lines the person kept, which the server checks before anyone sees it. See `backend/README.md`.

## Layout

```
*.html            built pages (sources in src/pages/, built by tools/build.mjs)
src/pages/        page sources: a JSON line on top, then the body
app/js/           review.js (the year as data), cards/* (draw.js and one file per look), api, paste, moves, keep,
                  paint (pictures and video), page (downloaded page), sound, qr (+ vendor/qrcode.js), site, pages/*
app/css/          site.css, look-fonts.css (generated)
assets/fonts/looks/  the bundled typefaces (tools/vendor-look-fonts.py)
backend/          the Python server; backend/app/templates/shared.html is built from review.html
dist/             the site as Cloudflare serves it (built, not committed)
tools/            build.mjs, test.mjs, test-cards.mjs, vendor-look-fonts.py
docs/superpowers/ the design and the plans
.github/workflows/ci.yml   site and server tests (server on SQLite and Postgres)
```

## Fonts

All bundled, so no request goes to a font service: Familjen Grotesk, Literata, Martian Mono, Doto, Shrikhand, Lobster, Shantell Sans, Geist, Geist Mono, Anton, Barlow Condensed, Besley and Bitter, all SIL Open Font License. A line with letters its font cannot write (the dotted Yoruba letters, for one) switches whole to a close relative that can.

## Licence

MIT. See `LICENSE`. The QR encoder in `app/js/vendor/` is MIT-licensed `qrcode-generator`.
