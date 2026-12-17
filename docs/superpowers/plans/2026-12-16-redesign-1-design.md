# Redesign part 1: the visible design

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The new landing page, the seven questions, the cards in all six looks and the music, working on the person's own device with no server.

**Architecture:** One review object (`review.js`) is turned into an ordered list of cards. Each look is one file that draws any card as an SVG string at any height from 640 to 844. The landing page, the questions page and the player all call the same `render`.

**Tech stack:** Plain HTML, CSS and browser JavaScript, built by `tools/build.mjs`. No new dependencies in the repo.

**Spec:** `docs/superpowers/specs/2026-12-16-sonanno-redesign-design.md`

**Comes later:** part 2 is sign-in, Studio, AI, letter and privacy. Part 3 is video, link and own website. The landing page promises all of them, so **this branch must not go live before part 2 and the video and link from part 3 are done.**

## Global constraints

- Cards show the person's own words, escaped. Nothing is invented.
- Six looks: `record`, `receipt`, `postcards`, `merge`, `poster`, `garden`.
- 6 seconds a card. Past ten cards, 60 seconds shared equally.
- Word: 14 characters. Line: 160 characters. Up to 5 things finished and 3 people.
- Months: 12 numbers from 1 to 10, all starting at 5.
- Every font is served by our own site. `Ṣẹ́gun Ọláṣùbọ̀mí Ẹ̀bùn` must look right in every look.
- Less-motion setting: nothing moves, cards change only on tap. Music never starts by itself.
- Buttons and sliders work from the keyboard. Word contrast at least 4.5 to 1.
- Old pages (`make`, `studio`, `export`, `looks`, `samples`, `how`) stay as they are in this part.

## Review focus

1. A very long word or line on a card: shrinks to fit, never leaves the card. (Task 2)
2. `<script>` or `&` typed as an answer: shown as typed. (Task 2)
3. Every question skipped: still a cover and an end card, no error. (Task 1)
4. All months equal, or tied: no months card when equal, earliest wins a tie. (Task 1)
5. Damaged or blocked browser storage: starts fresh and keeps working in memory. (Task 1)

## Files

| File | Job |
| --- | --- |
| `app/js/review.js` | The review object, questions, card order, timing, mood, saving |
| `app/js/cards/draw.js` | Measuring, wrapping and fitting text; shared shapes; `render` |
| `app/js/cards/{record,receipt,postcards,merge,poster,garden}.js` | One look each |
| `app/css/site.css`, `app/css/look-fonts.css` | New pages' styles; generated font list |
| `src/pages/{index,questions,review}.html` + `app/js/pages/{landing,questions,review}.js` | The three pages |
| `tools/vendor-look-fonts.py`, `tools/test-cards.mjs` | Font builder; tests |

---

### Task 1: The review object

**Files:** create `app/js/review.js`, `tools/test-cards.mjs`; add the test to `.github/workflows/pages.yml`.

**Produces** `Sonanno.review`:
- `blank(date) -> Review` where `Review = {year, name, word, months, best, low, lines, addons, look}`, `lines = [{kind, title, text}]`, `addons = [{title, items: [{t, v}]}]`
- `yearFor(date) -> number`, `peaks(review) -> {best, low} | null`, `questions(review) -> Question[]`
- `toCards(review) -> Card[]` where `Card = {type, title, text, n, items, serious}`
- `seconds(count) -> number`, `mood(months) -> 'hopeful'|'driven'|'tender'|'restless'`, `load()`, `save(review)`, `clear()`, `SAMPLE`

- [ ] Write tests: year is last year before July; ties pick the earliest; equal months give `null`; card order is cover, months, done, best, hard, who, learned, lists, next, end; a skipped review gives `['cover','end']`; "Rather not say" gives no hard card; "Lost someone" and "Health" set `serious`; "4 small canvases" gives `n: '4'`; `seconds(8)` is 6 and `seconds(20)` is 3; broken storage loads blank
- [ ] See them fail: `node tools/test-cards.mjs`
- [ ] Write `review.js`; see them pass

### Task 2: Drawing, fonts and the Record look

**Files:** create `draw.js`, `record.js`, `vendor-look-fonts.py`, `look-fonts.css`, `assets/fonts/looks/*.woff2`.

**Produces** `Sonanno.cards`:
- `render(look, review, card, height = 844) -> svg string`, `ready(look) -> Promise`, `LOOKS = [{id, name, note}]`, `add(id, {fonts, draw: {cover, months, done, best, hard, who, list, next, end}})`

- [ ] Write tests that run every look over every card at 640, 700 and 844 with the sample, with a 160-character line, a 14-letter word, `<script>&"`, and a Yoruba name: no `undefined` or `NaN`, balanced tags, text inside the 390-wide card, raw `<script` never present
- [ ] See them fail, build fonts, write `draw.js` and `record.js`, see them pass for Record
- [ ] Prove the video path: one card with its fonts inside it, drawn on a canvas and read back without an error

### Task 3: The other five looks

**Consumes** Task 2. **Files:** the other five look files.

- [ ] Port each from `specs/2026-12-16-mockup/looks.mjs`; draw the missing best, next and end cards
- [ ] Jokes only when `serious` is false
- [ ] Tests from Task 2 pass for all six; look at every card by eye at 844 and 660

### Task 4: Questions page

**Consumes** `questions`, `save`. **Files:** `src/pages/questions.html`, `app/js/pages/questions.js`, `site.css`, a plain head in `build.mjs`.

- [ ] One screen per question, saved as it is typed, Back and Skip, browser Back works, "Add another" for finished and people, month name in questions 4 and 5 can be changed
- [ ] Walk through all seven by hand at 390 and 1280 wide

### Task 5: Cards and music

**Consumes** `toCards`, `seconds`, `mood`, `render`, `createSoundtrack`. **Files:** `src/pages/review.html`, `app/js/pages/review.js`.

- [ ] Player: play, pause, next, previous, hold to pause, arrow keys, look switcher, change an answer, play again. Loudness follows the month. Cards redraw when the window changes size.
- [ ] `?sample` plays the made-up sample and never touches saved answers

### Task 6: Landing page

**Consumes** everything above. **Files:** `src/pages/index.html`, `app/js/pages/landing.js`; delete `home.css` and `home-page.js`.

- [ ] The seven parts and the motion in the spec. "Paste it instead" goes to today's `make.html` until part 2. No "Sign in" until it exists.
- [ ] Check at 390 and 1280, with less motion, and with the keyboard
- [ ] All tests pass: `node tools/build.mjs && node tools/test.mjs && node tools/test-cards.mjs`
