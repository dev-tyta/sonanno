# Sonanno redesign

16 December 2026. Status: approved. Pictures and fitness added 16 December, also approved. Built in one go on 17 December (`docs/superpowers/plans/2026-12-16-redesign-2-everything-else.md` says what is left). The site moves to Cloudflare; the server stays on Railway.

- **Mockup you can click:** https://claude.ai/artifact/HsqLc7vNn9Hf8RaU99dHqk (private to the owner). Page "Flow" has every screen, page "Looks" has the six looks.
- **Mockup source:** `2026-12-16-mockup/` next to this file. `looks.mjs` holds the drawing code for every card. It writes into a `project/` folder that must exist first.
- Where this document and the mockup disagree, this document wins.
- **(yours)** marks a decision the owner made. **(mine)** marks a call I made that can still be changed.

## 1. What it is and why

You answer seven quick questions. You get cards, music made from your months, and a letter your year writes to you. Then you send it.

Today's site asks people to paste a finished written review. Only people who already wrote one can use it, and the only ways to share are a picture, a video file or a page to host yourself. The goal is that people other than the owner, including people who don't write code, want to make one and send it. **(yours)**

It is built for someone sending their year to a few close people who were part of it. **(mine)** That is why the main ending is a WhatsApp video and not a public feed.

## 2. Goals, non-goals, and what would make it a failure

**Goals**
1. Someone with nothing written reaches finished cards with music from their phone, without signing in.
2. Sending it to WhatsApp takes one tap once the video is ready.
3. The person who receives it can start their own in one tap.
4. Every word on a card is the person's own. Every fact in the letter came from them.

**Non-goals for now:** accounts with passwords, a public feed, likes or comments, native apps, languages other than English for the site's own text, payment, Spotify listening data, editing the letter word by word.

**It has failed, even if it works, if:**
- a death or a failure is shown as a win, or joked about;
- the letter says something the person never said;
- someone loses their answers;
- something private appears on a link, in a downloaded page or in a video after the person took it out.

## 3. Limits we have to live with

| Limit | What it means |
| --- | --- |
| A website cannot post a video straight into WhatsApp. | We open the phone's own share list with the video attached ([Web Share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)). It must start from a tap, so the video has to be finished before the tap. Where this is missing, the button becomes "Save video". |
| The browser records video in real time. | A 60-second video takes about 60 seconds. Recording starts when the person opens Sound or Share, and the page has to stay open. |
| Firefox probably records only WebM ([source](https://addpipe.com/media-recorder-api-demo/)). | Chrome and Safari make MP4. On a browser without MP4 we say plainly that WhatsApp may refuse the file, and suggest Chrome or Safari. |
| WhatsApp Status is 60 seconds in most reports. [90 seconds](https://green-api.com/en/blog/2025/whatsapp-increases-status-length-to-90-seconds/) is reported but not confirmed. | Videos stop at 60 seconds. |
| Spotify's [developer policy](https://developer.spotify.com/policy/) bans syncing its music with pictures. | Streaming songs appear only as a "Song of the year" card with a link. |
| Resend needs a domain you own before it will email strangers. Its free plan sends [100 emails a day](https://resend.com/docs/knowledge-base/account-quotas-and-limits). | No domain, no sign-in. About 100 sign-ins a day until the plan is upgraded. |
| Cloudflare's free AI allowance covers roughly 40 reviews a day (my estimate). | A public launch needs the paid plan. I estimate $1 to $3 per 1,000 reviews at [current prices](https://developers.cloudflare.com/workers-ai/platform/pricing/). |
| GitHub Pages serves files only. | Share links need a preview picture per person, so the backend serves them. |

## 4. Ways to build it

**Reading pasted writing (yours: A).**
A. AI only says where each numbered sentence belongs. Code does the counting, and cards show the exact words.
B. AI writes the whole review. Richer, but it can invent things about someone's life.
C. AI on the person's device. Private, but most phones can't run it well.

**Drawing the cards (mine: B).**
A. Keep today's way: each look is drawn twice, once as HTML for the page and once on a canvas for the video. Six looks with nine kinds of card would mean over a hundred drawings to keep matching.
B. **Draw each card once, as SVG.** The page, picture, video, share link, embed and downloaded page all use that one drawing. Pages show it directly, so the words stay real text. For pictures and video the same SVG, with its fonts inside it, is painted onto a canvas. (Changed from "on a canvas" while planning: the art is already SVG, and letter spacing on a canvas is not dependable in Safari.)
C. Make videos on a server. Faster for the person, but it costs money per video and uploads their own song.

**Server (mine, agreed in conversation): keep the Python backend.** It already has tested sign-in, limits and letter checks. Moving it all to Cloudflare would save one bill and cost a rewrite.

## 5. The path through the product

| Step | Screen | Signed in? |
| --- | --- | --- |
| 1 | Landing page. Question 1 is on it: tapping a word starts. | No |
| 2 | Questions 2 to 7, one per screen | No |
| 3 | Cards with music. The last card says a letter is waiting. | No |
| 4 | Email and code. Also asks for a first name. | Signing in |
| 5 | Studio: check lines, add things, pick a look | Yes |
| 6 | Letter | Yes |
| 7 | Sound | Yes |
| 8 | Share: video, link, own website | Yes |
| 9 | What a friend sees, with "Make mine" back to step 1 | No |

Steps 1 to 3 run entirely on the person's device, with no server and no AI. They keep working when the backend is down.

### Landing page

1. **First screen:** "Share your year." Word chips, a box for your own word, "Already wrote your review? Paste it instead", "Play a sample year", "Sign in".
2. **Drag a month. Watch the record change.** Twelve real sliders that reshape the record.
3. **One year, six looks.** Tap a look to see four of its cards.
4. **Add what else made the year.** Books, places, coding hours.
5. **Then your year writes to you.** A sample letter.
6. **Send it to the people who were there.** Video, link, own website, and a button to play a sample.
7. **So, one word for your 2026?** The word chips again, then a two-line privacy promise and the footer.

**Motion. (yours; the details are mine)** One idea: the page is a record, and scrolling plays the year.
- *Main moment:* when the record in part 2 comes into view, the twelve bars go from 5 to the sample year, January to December, while a plain circle becomes that year's record. A dot on the rim shows which month is which. It takes about 2.5 seconds, plays once, and stops the moment someone touches a month.
- *Around it:* the first record turns with the scroll, and the word someone picks or types appears on its label. A new look spreads its cards out from the first. The letter is written from the top down. The video card plays four cards once and rests on June.
- *Still on purpose:* the add-ons and the ending.
- Nothing loops. The words and the records are there without scripts, and people who ask for less motion see everything finished.

There are no user counts, quotes from users or star ratings until real ones exist. The sample person is invented and the Samples page says so.

### The seven questions

| # | Question | How it is answered |
| --- | --- | --- |
| 1 | One word for your 2026? | Tap a chip or type (14 letters at most) |
| 2 | How did each month feel? | Drag twelve bars, 1 to 10. All start at 5. |
| 3 | What did you finish? | Chip or short text, plus one line: "How did it feel?" |
| 4 | {Best month} was your best month. What happened? | Chip or short text, plus one line |
| 5 | {Lowest month} was the lowest. What was hard? | Chips, more than one allowed, plus one line. Includes "Lost someone" and "Rather not say". |
| 6 | Who was there for you? | Chip or name, plus "What did they do?" |
| 7 | What do you want more of next year? | Chips, more than one allowed, plus one line |

- Every question can be skipped. A skipped question makes no card.
- A line holds 160 characters. **(mine)**
- Questions 3 and 6 have "Add another", up to five things and three people. **(mine)**
- When two months tie, the earlier one is used. Tapping the month's name in the question lets the person pick another. **(mine)**
- If the months were skipped or are all equal, questions 4 and 5 become "What was the best part?" and "What was hard?", and there is no months card. **(mine)**
- "Rather not say" makes no card, and the letter is never told about it. The month still shows as low in the picture, because the person drew it.
- A chip with no line still makes a card, showing only the chip's words.
- The year is this one from July onwards and last one before that. It can be changed in Studio. **(mine)**
- Before sign-in the cover says "Your 2026". The name is added at sign-in. **(mine)**

### Pasting a finished review instead

Pasting needs sign-in first, because AI reads it on our server. The paste screen says so before anyone types. **(mine)** Then:

1. Code splits the writing into numbered sentences: up to 20,000 characters and 150 sentences. Longer writing is refused with a message, and the text stays in the box.
2. The AI returns a place for each number and nothing else: `done`, `best`, `hard`, `loss`, `who`, `learned`, `next` or `none`.
3. The person answers questions 1 and 2, which need no writing.
4. Studio opens with the lines sorted. A `loss` line appears as "Hard part". Lines marked `none` are listed under "Left out" with an "Add" button, so a wrong call can be undone.

If the AI is down, or its answer has missing or unknown numbers, the affected lines go to "Left out" and the person places them. The old regex reader is deleted.

### Studio

Replaces Make. **(yours)** One page with five parts: your lines (move, change, take out, add a picture), add-ons and the link to a full written review, sound, letter, share. The chosen look is shown live beside them, and it saves by itself.

### Pictures **(yours)**

- Up to six, each tied to a line: something finished, the best part, a person. There is no separate gallery. **(mine)**
- Each look frames them its own way: Record as the sleeve, Receipt printed in its ink, Postcards as the front of a card, Merge as a changed file, Poster filling the card, Garden in an arch of leaves.
- They are made smaller on the device, which also drops the place and time hidden inside a photo. They stay in that browser until the person switches on their link, which uploads the ones on it. Switching the link off deletes them.
- The AI never sees them, and the letter is not told they exist.
- Signed in on another device, the lines are there and the pictures are not. Studio says so.

The link to a full review puts a QR code on the last card, the picture and the video **(yours)**. Today's rules for safe links and the 220-character QR limit stay.

### Add-ons

No limit on how many. **(yours)**

| Add-on | Where it comes from |
| --- | --- |
| Books, Places, Films, What I learned, Song of the year, Something else | Typed. All use one list form: a title and up to 12 short entries. |
| GitHub projects | Connect GitHub. We read commits per project for the year. |
| Coding hours | Connect WakaTime, or type the number. |
| Running and walking **(yours)** | Type three numbers (distance, longest, best month), or drop in the file your app gives you. |

For GitHub and WakaTime we read once, keep only the numbers and names shown, then give up the access. No access key is stored. The person picks which projects appear, and **private projects never appear**, because we ask GitHub for public work only.

**Running and walking.** [Strava's rules](https://www.strava.com/legal/api_policy) of June 2026 forbid showing connected data to anyone but its owner (2.3) and using it with AI (5.3, 5.10), so we don't connect to Strava. Instead the person drops in their own export: Strava's zip or its `activities.csv`, an Apple Health `export.zip` (where Runna, Nike and watch apps on an iPhone usually save), or any CSV with a date and a distance. It is read on the device and never uploaded. Code adds it up and fills the same three boxes, so a wrong reading can be corrected. Never a route or a map, because that can show where someone lives. Numbers that came from a file are left out of the letter, because Strava's rules don't clearly cover exported files.

## 6. The review

**Order of cards:** cover, months, finished, best month, hard month, people, learned, add-ons, next year, end. A card exists only if it has words.

**Timing:** 6 seconds each. Past ten cards they share 60 seconds equally. On the page the person can also tap through, hold to pause, or use the arrow keys.

**Months drive the pictures and the music.** The same twelve numbers shape each look's art and set how loud the music is: loud on the best month's card, quiet on the lowest. The months card plays through all twelve. One small function picks the music's mood from the numbers, using today's four moods, tuned by ear.

### The six looks

All six stay. **(yours)** They replace today's one for one.

| Look | Replaces | Idea | Lettering |
| --- | --- | --- | --- |
| Record | Album | Good months push the grooves out, hard ones pull them in | Familjen Grotesk |
| Receipt | Receipt | One long receipt. The ink fades through the hardest month | Martian Mono, Doto |
| Postcards | Letter | Twelve stamps. The sun is higher in better months | Shrikhand, Shantell Sans |
| Merge | Log | For developers. A hard month is a merge conflict | Geist, Geist Mono |
| Poster | Loud | The better the month, the taller its name | Anton, Barlow Condensed |
| Garden | Waveform | Every month grows a flower. The hardest is a seedling | Besley |

The letter is always set in Literata.

- **Still to draw:** Record has every card except "learned", "next year" and a song. The other five also lack best month and end. Each missing card is drawn and shown to the owner before it is built.
- **Shape:** cards are drawn at phone height (390×844) and at video shape (9:16). Art sits at the bottom and words at the top, so the extra height comes out of the middle. In the video, words stay out of the top 12% and bottom 18%, where apps put their own buttons. **(mine, check on a phone)**
- **No jokes about pain.** Receipt and Merge carry small jokes ("No refunds", "Conflict in August"). If the hard answer includes "Lost someone" or "Health", or a pasted line was sorted as `loss`, the hard card shows only the month and the person's words. **(mine)**
- **Yoruba names.** I tested "Ṣẹ́gun Ọláṣùbọ̀mí Ẹ̀bùn" in every font. Eight of eleven are right. Doto and Shrikhand lack the letters, and Besley puts the dots under the wrong ones. When a line has letters its font can't write, the **whole line** switches: Doto to Martian Mono, Shrikhand to Lobster, Besley to Bitter. Fonts are still served by our own site. If they are split into smaller files, the dot-below mark must stay in the same file as the plain letters.
- **Motion:** for people who ask for less motion, the art stands still and cards change only when tapped. Music never starts by itself.
- **For everyone:** the month bars are real sliders that work from a keyboard, every button can be reached without a mouse, and words keep a contrast of at least 4.5 to 1.

## 7. The letter

Written by AI alone, as the year speaking to the person. **(yours)** "Dear Kemi, … With you, Your 2026." It is labelled "Written by AI from your answers".

- The server builds it from the **saved, kept lines**, so a line taken out in Studio can never appear.
- `LetterRequest` gains `people`, up to three. Finished and best-month lines go in as `wins`, hard and loss as `hard`, next year as `ahead`, add-ons as `extras`. Its mood is the one picked from the months.
- The person can ask for another or take paragraphs out. They can't type into it.
- Five a day per person, as now.
- The letter remembers the facts it was written from. If a line is taken out or changed afterwards, the letter is marked old and is left off the link, the page and the video until a new one is written. **(mine)** The checks can catch a quote of a removed line, but not a rewording of it.
- If two tries fail the checks, there is no letter. The end card shows the person's own best line and the rest works as normal.
- A video is too short for a whole letter. The video's end card shows one line the letter quoted from the person, and "With you, Your 2026". The full letter is on the link and the downloaded page. **(mine)**
- If what someone wrote speaks of wanting to die or to hurt themselves, the AI is told to send a "hold" answer. We then show no letter, only a short kind message and a link to https://findahelpline.com. **(mine. It will miss some cases, and the address needs checking.)**

**Changes to today's checks** (`backend/app/services/letter.py`):
- Accept "four" when the person wrote "4", and the other way round. Today the sample letter in our own mockup would be refused.
- Check text inside single quotes as well as double.
- Refuse people words (mother, brother, wife, friend and so on) that the person did not use.
- Log why a letter was refused, never its text. Today these log lines are dropped.
- A failed AI call no longer uses up one of the person's five.

## 8. Sharing

**Video.** 720×1280, 30 frames a second, MP4 first (today `app/js/video.js` tries WebM first), about 2 megabits a second, which keeps a minute near 15 MB. **(mine)** One button, "Share my video". Also "Send a picture instead".

**Sound.** Made from your year by default, and free to post anywhere. Or the person's own file **(yours)**: they choose which minute, and it fades out at the end. The file never leaves their device, so it is in the video but not on the link. The screen warns that Instagram and TikTok may mute a song they don't own.

**Link.** Off until the person switches it on.
- The link shows a **copy made at that moment**. Later changes appear only when they press "Update my link". So a half-finished thought never reaches a friend. **(mine)**
- Switching it off deletes the copy, and that address never works again.
- The address ends in 12 random characters, so it can't be guessed. The 5 shown in the mockup are too few. Search engines are told to skip it.
- It has a preview picture of the cover for WhatsApp.
- "WhatsApp link" opens WhatsApp with the link typed in.

**Own website. (yours)**
1. *Download the page:* one file with cards, music and letter inside. Works without us. Built first, because most of it exists.
2. *Paste one line:* an embed of the link. Goes away when the link is off. Some places block embeds, including GitHub profile pages, so there we offer a picture that links.

Both contain only what was kept, and carry a small "Make mine" link.

## 9. What we store

| Stored | Never stored |
| --- | --- |
| Email and first name | The writing someone pastes |
| Word, month scores, kept lines, add-ons, look, letter | Their music file |
| The shared copy and its preview picture, while the link is on | GitHub or WakaTime access keys |
| Counts: letters asked for, times a link was opened, taps on "Make mine" | Who opened a link |

Lines someone keeps from pasted writing are stored, because they are on the cards. The rest is dropped once it is sorted. Lines in "Left out" stay in that browser only.

**Account and delete:** one button removes the account, reviews, letters and links at once. Used codes are deleted after two days and expired sessions at once, during the next sign-in, so there is no scheduled job.

This breaks promises the site and README make today ("no account, no upload and no AI", "nothing is stored"). The privacy page, `how.html`, both READMEs and the note at the top of `models.py` change **in the same release** as the first feature that stores anything.

### Data

The main new table, `reviews`: `id`, `user_id` (removed with the user), `year`, `content` (JSON), `letter` (JSON, empty until written), `revision`, `updated_at`, `share_slug` (unique, may be empty), `shared` (JSON copy), `opens`, `make_mine`. One review per person per year. `users` gains `name`. `ai_requests` gains `kind`, so sorting and letters are counted apart. A second table, `share_pictures`, holds the preview picture (number 0) and up to six of the person's, and is emptied when the link goes off.

`content`: `word`, `months` (12 numbers or empty), `best`, `low`, `lines` (`kind`, `title`, `text`, `photo`, `pasted`, `loss`), `addons` (`type`, `title`, `items`, `url`, `from_file`), `look`, `sound`, `full_url`. The server checks every size and kind.

### Server routes to add

| Route | Does |
| --- | --- |
| `GET`, `PUT`, `DELETE /v1/reviews/{year}` | Load, save, delete |
| `POST /v1/sort` | Sentences in, places out. Three a day per person. |
| `POST /v1/letter` | Exists. Changes to take a year and read the saved review. |
| `PUT /v1/reviews/{year}/letter` | Which paragraphs to keep |
| `PUT`, `DELETE /v1/reviews/{year}/share` | Switch on or update, switch off |
| `GET /y/{slug}` | The shared page. The only page others may embed. |
| `GET /y/{slug}/{n}.jpg`, `GET /y/{slug}/mine` | Its pictures (0 is the preview), and the counted "Make mine" link |
| `POST /v1/connect/{service}/start`, `POST /v1/connect/{service}` | GitHub and WakaTime. They send the person back to Studio, which hands the answer to the server with the person's own sign-in, so nobody can attach their account to someone else's. |
| `DELETE /v1/me` | Delete everything |

**Nobody loses work.** Answers are saved on the device as they are typed, and to the server after sign-in. Every save names the revision it started from. If another tab or phone saved first, the server refuses and the person chooses which to keep. The same choice appears if they sign in with new answers and already have a review for that year. Writing left in today's saved drafts (`sonanno:v1`) is offered on the paste screen.

Today's request limit is 65,536 bytes. It rises to 128 KB for `/v1/sort` and 3 MB for switching on a link, which carries the pictures. Every other route keeps the old limit.

Sign-in moves to a cookie once the site and API share a domain. The setting already exists.

## 10. What happens to today's pages

| Today | Becomes |
| --- | --- |
| `index.html` | New landing page |
| `make.html` | Sends people to the questions |
| `studio.html` | New Studio, no longer hidden |
| `export.html` | Sends people to Share |
| `looks.html` | Sends people to the looks on the landing page |
| `samples.html`, `how.html`, `404.html` | Stay, with the new design |
| | New: questions, cards, sign in, letter, sound, share, own website, privacy |

The old reader, looks, video, export and add-on code goes, and so does the design kit in `assets/`, which nothing uses any more (that settles finding 19). `sound.js`, `qr.js` and the link rules from `store.js` stay. The site remains plain HTML and JavaScript built by `tools/build.mjs`, with no framework.

## 11. Earlier audit findings

- **Solved by this design:** 2 (deaths shown as wins), 3 (lost work), 4 (Make on phones), 5 (hidden lines in exports), 6 (wrong year), 7 ("In May" missed), 11 (deletion and privacy), 12 to 14 (letter checks, logs, allowance), 16 and 18 (old forms). Each gets a test that fails on the old behaviour where the code survives.
- **Fix before the backend goes public:** 8 (one address can use up the day's codes), 9 (database held during AI calls; applies to `/v1/sort` too), 10 (visitor address on Railway; check on the first deploy).
- **Along the way:** 15 (backend tests in CI, pinned versions), 17 (full address for the preview picture), 20 (mouse drag skips a card).
- **Owner to check:** 19, the design kit's licence. The new screens don't use the kit, so it can be removed.

## 12. Order of building

The owner chose to start with the visible design. So the parts of stages 2 and 3 that need no server come first (`docs/superpowers/plans/2026-12-16-redesign-1-design.md`), then stage 1. Nothing goes live before the rest of stage 2 is done.

Each stage ends with something that works.

1. **Test the AI.** About 20 writings, including grief, failure, jokes and Yoruba names. Pass: no loss ever sorted as finished, at least 9 in 10 lines placed right, and no invented fact in 20 letters read by a person. If it fails, try another model before building on it.
2. **The whole path in one look.** Landing page without its looks and add-ons parts, questions, pasting a finished review, cards, music and own song, sign-in, Studio, QR link, letter, video, link, privacy page and delete, all in Record. Includes audit fixes 8 to 10. The old pages are replaced here and not before.
3. **The other five looks,** the rest of the landing page, the typed add-ons and the downloaded page.
4. **GitHub, WakaTime and the embed.**
5. **Make one for someone else. (yours)** The same questions about another person, sent as a link.
6. **December letter. (yours)** An email next December with last year's review, only for people who ask for it.

Stages 5 and 6 get their own short design first.

The season for this is now until early January. Launching after stage 2 with Record alone would catch it. Waiting for all six looks may not. **That choice is the owner's.**

### Done means

- The existing site and backend tests pass, and each new piece of logic has one: month picks and ties, card order and timing, line switching for Yoruba, save conflicts, sorting answers, share copy, deletion.
- On one Android phone in Chrome and one iPhone in Safari: make a review, send the video to WhatsApp Status, open the link, switch it off.
- Someone who has never seen it finishes the questions without help.

## 13. What the owner needs to provide

1. **A domain.** Needed for sign-in emails and short links. This comes first.
2. Cloudflare account id and an AI token (stage 1).
3. Resend account with that domain verified (stage 2).
4. A Railway project with Postgres (stage 2).
5. A GitHub app and a WakaTime app (stage 4).

Keys go into Railway's settings, never into the repository.

## 14. Left to the builder

File layout, how canvas text is wrapped, exact motion, the music mood thresholds, colours of buttons and states, error wording in the style of the mockup, and how the shared page loads the player.

## 15. Open risks

- The AI has not been tried on real writing. Stage 1 exists for that.
- Nobody has listened to the new music or tried any of this on a real phone.
- Video size, the app button areas and the WhatsApp limits are from reading and memory, not from tests.
- People may stop at the email step. Cards and music come first so they already have something worth keeping.
