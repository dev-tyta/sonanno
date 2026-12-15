# Sonanno

Source: https://github.com/dev-tyta/sonanno

A year-in-review maker with music. Paste what you wrote about your year (or fill in a few details) and get a story to tap through, a generated soundtrack and a closing letter you can read, in one of six looks. Everything runs in the browser. Nothing is uploaded.

**Sonanno is a provisional name.** Rename it in `tools/build.mjs` (the header and footer) and in the page sources under `src/pages/`.

## What is in it

| Page | What it does |
| --- | --- |
| `index.html` | Home. Six live covers and a quick start. |
| `looks.html` | The six looks, played live from one fictional sample year. |
| `samples.html` | Six fictional sample writings, plus real year-in-review posts to look at. |
| `make.html` | Paste or fill in, pick a mood and a look, edit the letter, add an original link. |
| `studio.html` | The same maker plus an "Add your own details" panel (coding hours, GitHub projects, project status). Unlisted: no page links to it. |
| `export.html` | Download a self-contained page for your own site, a video (with the music) or a PNG card. |
| `how.html` | How the reading, the sound, the letter and the export work, and what it cannot do. |

The six looks are Loud, Album, Waveform, Letter, Log and Receipt.

## How it reads writing

`app/js/analyze.js` finds your numbers, the month you wrote about most, what got done, what was hard, what you learned and what comes next. It uses plain rules, not a language model. The closing letter is assembled from your own sentences with a template, so it quotes you back rather than inventing anything. It works on English text only.

## Run it

It is plain static HTML, CSS and JavaScript. There is no framework and no bundler.

```bash
python3 -m http.server 8765      # then open http://127.0.0.1:8765/
```

Open it over `http://`, not by double-clicking the file, so that the pages can share their saved state. Exported pages work from `file://` too.

## Change the pages

Page sources are in `src/pages/`. The shared header, footer and head are added by `tools/build.mjs`. After you edit anything in `src/pages/`, `app/js/looks.js`, `app/css/looks.css` or `app/js/sound.js`, rebuild:

```bash
node tools/build.mjs
```

That regenerates the root `*.html` pages and `app/js/assets.generated.js` (the text of the look code, which exported pages inline). Commit the generated files too: GitHub Pages serves them as they are.

`index.html` is written by hand and is not generated.

```bash
node tools/test.mjs              # 17 checks that can fail: reading rules, link safety, the six looks, add-ons, escaping, the studio staying unlisted
node tools/test-analyze.mjs      # prints how each sample is read, for eyeballing
```

## Put it on GitHub Pages

1. Create a repository and push this folder to it.
2. In the repository, open Settings, then Pages, and choose "GitHub Actions" as the source. The workflow in `.github/workflows/pages.yml` publishes the repository root.
3. Your site will be at `https://<you>.github.io/<repository>/` (for this repo, `https://dev-tyta.github.io/sonanno/`). All links in the site are relative, so it works under that path.

### Cloudflare Pages instead

Connect the repository in Cloudflare Pages with build command `node tools/build.mjs` and output directory `/` (the repository root). `_headers` adds `nosniff`, a referrer policy and an `X-Robots-Tag: noindex` header for the unlisted studio page. Cloudflare Pages is public as well; use Cloudflare Access if you need a page that only chosen people can open.

GitHub Pages sites are public. A page you export and put in a public repository is public too. `noindex` only asks search engines to skip it. It does not hide the page.

## Export to your own site

On the Export page, enter your site name and address, pick a look and download the page. Put the file at the root of your site's repository, add the nav link or home-page card the page gives you, and push. There is a "Fill in the dev-tyta.github.io demo" button that fills the form with the maintainer's own portfolio. Delete that button and its handler in `app/js/pages/export-page.js` and `src/pages/export.html` if you do not want it.

The video is recorded in the browser with `MediaRecorder`, so it works in Chrome, Edge and Firefox. The music and the cards are drawn live, so a recording takes as long as the video plays.

## Studio and add-ons

`studio.html` is not in the nav, the footer or any other page, and carries `noindex, nofollow`. **Unlisted is not private.** GitHub Pages cannot put a page behind a login, so anyone who has the address can open it. Real sign-in needs a backend, which this repo does not have. What a visitor types stays in their own browser.

The add-ons panel adds up to three extra cards to every look, the video, the picture card and the exported page:

| Add-on | Where it comes from | Limits |
| --- | --- | --- |
| Coding hours | A public WakaTime "Embeddable Chart" share link (JSON), pasted JSON, or a number typed by hand. | Only links that start with `https://wakatime.com/share/` are fetched. WakaTime may block the browser request, so the panel falls back to pasting the JSON. Never paste a WakaTime API key. |
| GitHub projects | `GET https://api.github.com/users/<name>/repos`, with no token. | Counts public repos pushed to during the year, not commits. Private work is invisible. GitHub allows 60 unauthenticated requests an hour per IP address. |
| Where things stand | Typed by hand: up to six projects with a status (idea, building, in beta, live, paused, finished), a short note and a link. | Links must be `http` or `https`. |

Add-ons are stored with the rest of the saved work, and "Clear" removes them. The two lookups above are the only calls the add-ons make, and only when a button is pressed. The GitHub and WakaTime readers have been tested against recorded fixtures and mocked responses, not against the live services.

## Original link

The Make page has an optional "link to the full version". It accepts `http` and `https` addresses with a normal domain name and nothing else. It appears on the last card, in the exported page, in the written version, and on the video and PNG letter card. It opens in a new tab with `rel="noopener noreferrer"`.

A QR code for the link is on by default, and there is a checkbox for it on Make, Studio and Export. It is made in the browser (`app/js/qr.js`, with the MIT-licensed `qrcode-generator` in `app/js/vendor/`) and drawn on the letter card, in the exported page next to the button, and in the written version, so a picture or a video can be scanned where a link cannot be clicked. Addresses longer than 220 characters get the button only, because the code would be too dense to scan reliably.

## Backend

The `backend/` folder is a Python API (FastAPI, Postgres) for emailed-code sign-in and an AI-written closing letter, deployed on Railway. The static site works without it, and does not call it yet. See `backend/README.md`.

## Layout

```
index.html, looks.html, samples.html, make.html, studio.html, export.html, how.html, 404.html
src/pages/        page sources (build.mjs wraps them)
src/partials/     the shared maker form and the add-ons panel
app/css/          looks.css (the six looks), app.css (inner pages), home.css, fonts.css (generated)
assets/fonts/     the bundled typefaces (generated by tools/vendor-fonts.py)
app/js/           analyze, samples, looks, sound, extras, store, video, exportpage, pages/*
assets/           the design kit's CSS, motion and layout code
tools/            build.mjs, test.mjs, test-analyze.mjs, vendor-fonts.py
.github/workflows/pages.yml
```

## Fonts and privacy

The site serves its own fonts (`assets/fonts/`, SIL Open Font License), so it makes no request to a font service. The only requests that leave the browser are the two add-on lookups (WakaTime and GitHub), and only when you press their buttons. A page you export links to Google Fonts so that it works on another site. Your writing, the music and the exports stay in your browser.

### Fonts

Loud uses Bricolage Grotesque, Album uses Fraunces, Waveform uses Manrope, Letter pairs Instrument Serif with Literata, Log uses JetBrains Mono and Receipt uses IBM Plex Mono. Several of these lack the dotted Yoruba letters (ẹ, ọ, ṣ, ụ), so small Noto fallback faces cover them and load only when a name needs them. To change or re-cut the fonts, edit `SPECS` in `tools/vendor-fonts.py` and run it (the header explains how). Saved work is kept in `localStorage` under `sonanno:v1`, and "Clear" on the Make page removes it.

## Licence

MIT. See `LICENSE`. The design kit in `assets/` comes from the taste-skill design kit and keeps its own licence terms; check them before reusing it elsewhere.
