/* Studio: lines, add-ons, sound, letter and sharing, with the cards beside them. Every change is kept on this device at once
   and sent to the server a second later. A save that started from an old copy is refused there, and the person chooses. */
(function () {
  'use strict';
  const S = window.Sonanno, R = S.review, A = S.api, C = S.cards, esc = C.esc, $ = (s) => document.querySelector(s);
  if (!A.on) { $('#off').hidden = false; return; }
  if (!A.signedIn()) return location.replace('signin.html?next=studio.html' + location.hash);

  const KINDS = { done: 'Something finished', best: 'The best part', hard: 'A hard part', who: 'Someone who was there', learned: 'Something learned', next: 'More of, next year' };
  const DOT = { done: '#FF6F42', best: '#CDBDF7', hard: '#A85C7E', who: '#FFB9CC', learned: '#9CD0F5', next: '#FFB51F' }; // the colours each card has on the questions
  const ICON = {
    up: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 12l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    del: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };
  const CHIP = { Books: '#FFB51F', Places: '#9CD0F5', Films: '#CDBDF7', 'Songs of the year': '#FFB9CC', 'What I learned': '#FF6F42', 'Something else': '#FFFFFF' };
  const LISTS = ['Books', 'Places', 'Films', 'Songs of the year', 'What I learned', 'Something else'];
  const PICTURED = ['done', 'best', 'who'], MAX_PHOTOS = 6;
  const left = (() => { try { return JSON.parse(localStorage.getItem('sonanno:left')) || []; } catch (e) { return []; } })();
  let r = R.load(), me = null, share = null, photos = {}, at = 0, timer = 0, saving = null;
  const said = (t) => ($('#saved').textContent = t);

  /* ---------------------------------------------------------------- saving */
  const same = (a, b) => JSON.stringify(R.forServer(R.clean(a))) === JSON.stringify(R.forServer(R.clean(b)));
  function take(view) { // the server's answer: its revision, letter and link state
    r.rev = view.revision; r.letter = view.letter; if (view.name !== undefined) r.name = view.name; share = view.share; R.save(r);
  }
  function choose() {
    const d = $('#clash');
    return new Promise((ok) => { d.querySelectorAll('button').forEach((b) => (b.onclick = () => { d.close(); ok(b.value); })); d.showModal(); });
  }
  async function push() {
    clearTimeout(timer); timer = 0;
    if (saving) await saving;
    saving = (async () => {
      said('Saving…');
      try {
        take(await A.call('PUT', '/v1/reviews/' + r.year, { revision: r.rev, name: r.name, content: R.forServer(r) }));
        said('Saved');
      } catch (e) {
        if (e.code === 'changed_elsewhere') await settle(e.body.saved);
        else if (e.code === 'not_signed_in') location.replace('signin.html?next=studio.html');
        else said('Not saved yet: ' + e.message);
      }
    })();
    await saving; saving = null;
  }
  async function settle(saved) {
    if (same(saved.content, r)) { take(saved); said('Saved'); return; }
    if ((await choose()) === 'saved') { r = R.clean({ ...r, ...saved.content }); take(saved); paint(); said('Saved'); }
    else { r.rev = saved.revision; await push(); }
  }
  /* called after every change: kept here now, sent soon */
  function changed(redraw) { R.save(r); said('Saving…'); clearTimeout(timer); timer = setTimeout(push, 1000); if (redraw) paint(); else preview(); }

  /* ---------------------------------------------------------------- the cards beside */
  let frame = 0;
  function preview() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const cards = R.toCards({ ...r, photos }); at = Math.min(at, cards.length - 1);
      $('#frame').innerHTML = C.render(r.look, { ...r, photos }, cards[at], 700);
      $('#at').textContent = `${at + 1} of ${cards.length}`;
      document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === r.look));
    });
  }
  $('#looks').innerHTML = C.LOOKS.map((l) => `<button class="chip" type="button" data-look="${l.id}">${l.name}</button>`).join('');
  $('#looks').addEventListener('click', (e) => { const b = e.target.closest('[data-look]'); if (!b) return; r.look = b.dataset.look; C.ready(r.look, r).then(() => changed()); });
  $('#back').addEventListener('click', () => { at = Math.max(0, at - 1); preview(); });
  $('#fwd').addEventListener('click', () => { at++; preview(); });

  /* ---------------------------------------------------------------- lines */
  const photoCount = () => new Set(r.lines.map((l) => l.photo).filter(Boolean)).size;
  function lines() {
    $('#list').innerHTML = r.lines.map((l, i) => `<div class="line" data-i="${i}" style="--dot:${DOT[l.kind]}">
      <div class="line-top"><label class="kind"><span class="dot" aria-hidden="true"></span><select data-k="kind" aria-label="Which card">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}"${k === l.kind ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        ${l.kind === 'hard' ? `<label class="toggle"><input type="checkbox" data-k="loss"${l.loss ? ' checked' : ''}> About a loss</label>` : ''}
        <span class="tools"><button class="icon" type="button" data-act="up" aria-label="Move up">${ICON.up}</button><button class="icon" type="button" data-act="down" aria-label="Move down">${ICON.down}</button><button class="icon" type="button" data-act="del" aria-label="Take this line out">${ICON.del}</button></span></div>
      <input class="say-title" data-k="title" maxlength="${R.LIMITS.title}" value="${esc(l.title)}" placeholder="In a few words" aria-label="Title">
      <textarea class="say-text" data-k="text" maxlength="${R.LIMITS.text}" placeholder="One line, if you want" aria-label="Line" rows="2">${esc(l.text)}</textarea>
      ${!PICTURED.includes(l.kind) ? '' : l.photo ? (photos[l.photo] ? `<div class="row"><img class="thumb" alt="" src="${photos[l.photo]}"><button class="tool" type="button" data-act="unphoto">Remove the picture</button></div>` : `<div class="row"><span class="note">Its picture is on the device it was added on.</span><button class="tool" type="button" data-act="unphoto">Remove it</button></div>`)
        : photoCount() < MAX_PHOTOS ? `<label class="add-pic"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>Add a picture<input type="file" accept="image/*" data-act="photo" hidden></label>` : ''}
    </div>`).join('') || '<p class="note">No lines yet. Add one, or answer the questions.</p>';
    $('#left-box').hidden = !left.length;
    $('#left').innerHTML = left.map((t, i) => `<div class="row"><span style="flex:1">${esc(t)}</span><button class="tool" type="button" data-left="${i}">Add</button></div>`).join('');
  }
  const lineOf = (el) => r.lines[+el.closest('[data-i]').dataset.i];
  $('#list').addEventListener('input', (e) => { const k = e.target.dataset.k; if (k === 'title' || k === 'text') { lineOf(e.target)[k] = e.target.value; changed(); } });
  $('#list').addEventListener('change', async (e) => {
    const t = e.target, l = t.closest('[data-i]') && lineOf(t); if (!l) return;
    if (t.dataset.k === 'kind') { l.kind = t.value; if (l.kind !== 'hard') delete l.loss; if (!PICTURED.includes(l.kind)) delete l.photo; changed(true); }
    else if (t.dataset.k === 'loss') { if (t.checked) l.loss = true; else delete l.loss; changed(); }
    else if (t.dataset.act === 'photo' && t.files[0]) {
      said('Making the picture smaller…');
      try { const p = await S.keep.picture(t.files[0]); l.photo = p.id; photos[p.id] = await S.keep.dataURL(p.blob); changed(true); }
      catch (x) { said('That picture could not be opened. Try a JPEG or PNG.'); }
    }
  });
  $('#list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    const i = +b.closest('[data-i]').dataset.i, l = r.lines[i];
    if (b.dataset.act === 'del') r.lines.splice(i, 1);
    else if (b.dataset.act === 'up' && i > 0) r.lines.splice(i - 1, 2, l, r.lines[i - 1]);
    else if (b.dataset.act === 'down' && i < r.lines.length - 1) r.lines.splice(i, 2, r.lines[i + 1], l);
    else if (b.dataset.act === 'unphoto') { S.keep.del('p:' + l.photo).catch(() => {}); delete l.photo; }
    else return;
    changed(true);
  });
  $('#add').addEventListener('click', () => { r.lines.push({ kind: 'done', title: '', text: '' }); changed(true); $('#list .line:last-child input').focus(); });
  $('#left').addEventListener('click', (e) => {
    const b = e.target.closest('[data-left]'); if (!b) return;
    r.lines.push({ kind: 'done', title: '', text: left.splice(+b.dataset.left, 1)[0], pasted: true });
    try { localStorage.setItem('sonanno:left', JSON.stringify(left)); } catch (x) { /* fine */ }
    changed(true);
  });
  $('#year').addEventListener('change', async (e) => {
    await push(); r.year = +e.target.value; r.rev = 0; r.letter = null; share = null;
    try { const saved = await A.call('GET', '/v1/reviews/' + r.year); r = R.clean({ ...r, ...saved.content }); take(saved); paint(); } catch (x) { if (x.status === 404) changed(true); else said(x.message); }
  });

  /* ---------------------------------------------------------------- add-ons */
  function addons() {
    $('#addon-list').innerHTML = r.addons.map((a, j) => `<div class="addon" data-a="${j}">
      <div class="row"><input data-k="title" maxlength="60" value="${esc(a.title)}" aria-label="Name of the list" style="flex:1"><button class="tool" type="button" data-act="adel">Take out</button></div>
      ${a.items.map((it, n) => `<div class="pair"><input data-k="t" data-n="${n}" maxlength="80" value="${esc(it.t)}" placeholder="${a.type === 'list' ? 'A title' : ''}" aria-label="Entry"><input data-k="v" data-n="${n}" maxlength="20" value="${esc(it.v)}" placeholder="Note" aria-label="Note"><button class="tool" type="button" data-act="idel" data-n="${n}" aria-label="Remove">✕</button></div>`).join('')}
      ${a.items.length < 12 ? '<button class="plain" type="button" data-act="iadd">Add an entry</button>' : ''}
      ${a.type === 'moves' ? `<label class="tool" style="width:max-content">Read it from my app's file<input type="file" accept=".zip,.csv,.xml" data-act="file" hidden></label><p class="note">Strava: Settings, My Account, Download your data. Samsung Health: Settings, Download personal data. iPhone: Health app, your picture, Export All Health Data. Pick the zip here: it is read on this device, only the three numbers are kept, and the file is never sent.${a.from_file ? ' Read from your file: change anything that looks wrong.' : ''}</p>` : ''}
    </div>`).join('');
    $('#kinds').innerHTML = LISTS.map((t) => `<button class="chip" type="button" data-list="${t}" style="--c:${CHIP[t]}">+ ${t}</button>`).join('') + '<button class="chip" type="button" data-type="hours" style="--c:#1B0F14;--cf:#FFB51F">+ Coding hours</button><button class="chip" type="button" data-type="moves" style="--c:#4A1030;--cf:#FFB9CC">+ Running and walking</button>';
    $('#connect').innerHTML = ((me && me.connect) || []).map((s) => `<button class="btn soft" type="button" data-connect="${s}">Connect ${s === 'github' ? 'GitHub' : 'WakaTime'}</button>`).join('') +
      ((me && me.connect.length) ? '<p class="note">We read your year once, keep the names and numbers shown here, and give the access back. GitHub: public projects only.</p>' : '');
    $('#full').value = r.full_url;
  }
  const addonOf = (el) => r.addons[+el.closest('[data-a]').dataset.a];
  $('#addon-list').addEventListener('input', (e) => {
    const t = e.target, a = addonOf(t), k = t.dataset.k;
    if (k === 'title') a.title = t.value; else if (k) a.items[+t.dataset.n][k] = t.value; else return;
    changed();
  });
  $('#addon-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    const a = addonOf(b);
    if (b.dataset.act === 'adel') r.addons.splice(r.addons.indexOf(a), 1);
    else if (b.dataset.act === 'idel') a.items.splice(+b.dataset.n, 1);
    else if (b.dataset.act === 'iadd') a.items.push({ t: '', v: '' });
    else return;
    changed(true);
  });
  $('#addon-list').addEventListener('change', async (e) => {
    const t = e.target; if (t.dataset.act !== 'file' || !t.files[0]) return;
    const a = addonOf(t); said('Reading your file…');
    try { Object.assign(a, S.moves.addon(await S.moves.read(t.files[0], r.year), true), { title: a.title }); changed(true); }
    catch (x) { said(x.message || 'That file could not be read.'); }
  });
  $('#kinds').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.list ? { type: 'list', title: b.dataset.list, items: [{ t: '', v: '' }] }
      : b.dataset.type === 'hours' ? { type: 'hours', title: 'Coding hours', items: [{ t: 'In all', v: '' }] }
      : { type: 'moves', title: 'On foot', items: [{ t: 'Distance', v: '' }, { t: 'Longest', v: '' }, { t: 'Best month', v: '' }] };
    r.addons.push(a); changed(true); $('#addon-list .addon:last-child input').focus();
  });
  $('#connect').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-connect]'); if (!b) return;
    await push();
    try { location.assign((await A.call('POST', `/v1/connect/${b.dataset.connect}/start`)).url); } catch (x) { said(x.message); }
  });
  $('#full').addEventListener('input', (e) => {
    const link = R.normalizeLink(e.target.value);
    $('#full-error').textContent = link && link.error ? 'That link cannot go on a card. Use a plain web address, up to 220 letters.' : '';
    r.full_url = link && !link.error ? link.url : ''; changed();
  });
  /* back from GitHub or WakaTime: hand the answer to the server with this person's own sign-in */
  async function connected() {
    const p = new URLSearchParams(location.search), code = p.get('code'), state = p.get('state'); if (!code || !state) return;
    history.replaceState(null, '', 'studio.html#addons');
    const service = state.split('.')[0]; said('Reading your year…');
    try {
      const a = await A.call('POST', `/v1/connect/${service}`, { code, state, year: r.year });
      r.addons = r.addons.filter((x) => x.type !== a.type).concat([a]); changed(true); said('Added. Take out anything you would rather not show.');
    } catch (x) { said(x.message); }
  }

  /* ---------------------------------------------------------------- sound */
  const songName = () => { try { return localStorage.getItem('sonanno:song') || ''; } catch (e) { return ''; } };
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let listen = null;
  const FEEL = { hopeful: 'Warm', driven: 'Driven', tender: 'Tender', restless: 'Restless', celebrate: 'Celebrate', calm: 'Calm' };
  let trial = null;
  function sound() {
    const use = r.sound.own ? 'own' : r.track ? 'track' : 'made', fits = R.mood(r.months);
    document.querySelectorAll('[name=snd]').forEach((b) => (b.checked = b.value === use));
    $('#library').hidden = use !== 'track';
    $('#tracks').innerHTML = S.tracks.TRACKS.slice().sort((a, b) => (b.mood === fits) - (a.mood === fits)).map((t) => `<div class="track${t.id === r.track ? ' on' : ''}">
      <button class="icon" type="button" data-try="${t.id}" aria-label="Listen to ${esc(t.title)}"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 4.5v11l9-5.5z" fill="currentColor"/></svg></button>
      <label><input type="radio" name="track" value="${t.id}"${t.id === r.track ? ' checked' : ''}><b>${esc(t.title)}</b><span>${FEEL[t.mood]}${t.mood === fits ? ', fits your months' : ''}. ${esc(t.feel)}</span></label></div>`).join('');
    $('#own-song').hidden = !r.sound.own;
    $('#song-name').textContent = songName() ? 'Song: ' + songName() : 'No song chosen yet.';
    $('#from').textContent = mmss(r.sound.at);
    S.keep.get('song').then((b) => { if (!b) return; const a = new Audio(URL.createObjectURL(b)); a.onloadedmetadata = () => { $('#at-s').max = Math.max(0, Math.floor(a.duration - 10)); $('#at-s').value = r.sound.at; }; }).catch(() => {});
  }
  document.querySelectorAll('[name=snd]').forEach((b) => b.addEventListener('change', () => {
    r.sound = { ...r.sound, own: b.value === 'own' };
    if (b.value === 'track' && !r.track) r.track = (S.tracks.TRACKS.find((t) => t.mood === R.mood(r.months)) || S.tracks.TRACKS[0]).id;
    if (b.value === 'made') r.track = '';
    changed(); sound();
  }));
  $('#tracks').addEventListener('change', (e) => { if (e.target.name === 'track') { r.track = e.target.value; changed(); sound(); } });
  $('#tracks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-try]'); if (!b) return;
    const t = S.tracks.find(b.dataset.try), again = trial && trial.dataset === t.id;
    if (trial) { trial.pause(); trial = null; }
    if (again) return;
    trial = new Audio(t.file); trial.dataset = t.id; trial.currentTime = 0; trial.play().catch(() => {});
    setTimeout(() => { if (trial && trial.dataset === t.id) { trial.pause(); trial = null; } }, 15000);
  });
  $('#song').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    await S.keep.put('song', f); try { localStorage.setItem('sonanno:song', f.name); } catch (x) { /* fine */ }
    r.sound = { own: true, at: 0 }; R.save(r); sound();
  });
  $('#at-s').addEventListener('input', (e) => { r.sound.at = +e.target.value; $('#from').textContent = mmss(r.sound.at); R.save(r); });
  $('#listen').addEventListener('click', async () => {
    if (listen) { listen.pause(); listen = null; $('#listen').textContent = 'Listen'; return; }
    const b = await S.keep.get('song').catch(() => null); if (!b) return;
    listen = new Audio(URL.createObjectURL(b)); listen.currentTime = r.sound.at; listen.play(); $('#listen').textContent = 'Stop';
    setTimeout(() => { if (listen) { listen.pause(); listen = null; $('#listen').textContent = 'Listen'; } }, 10000);
  });

  /* ---------------------------------------------------------------- letter */
  function letter(note) {
    const L = r.letter, ai = me ? me.ai : { enabled: false, remaining_today: 0 };
    $('#letter-body').innerHTML = !L ? '' : `<p>Dear ${esc(r.name || 'you')},</p>` + L.paragraphs.map((p, i) => `<label class="toggle" style="align-items:flex-start"><input type="checkbox" data-keep="${i}"${!L.keep || L.keep.includes(i) ? ' checked' : ''}><span>${esc(p)}</span></label>`).join('') + `<p>With you,<br>Your ${r.year}</p><p class="label">Written by AI from your answers. Untick a part to leave it out.</p>`;
    $('#write').textContent = L ? 'Write a new one' : 'Write my letter';
    $('#write').disabled = !ai.enabled || !ai.remaining_today;
    $('#letter-note').innerHTML = note || (L && L.old ? 'You changed your lines after this letter was written, so it stays off your link, page and video. Write a new one when you are ready.'
      : !ai.enabled ? 'The letter is switched off right now. Everything else works.' : `${ai.remaining_today} left today.`);
  }
  $('#letter-body').addEventListener('change', async (e) => {
    const keep = [...document.querySelectorAll('[data-keep]')].filter((b) => b.checked).map((b) => +b.dataset.keep);
    try { r.letter = await A.call('PUT', `/v1/reviews/${r.year}/letter`, { keep }); R.save(r); preview(); } catch (x) { said(x.message); }
  });
  $('#write').addEventListener('click', async () => {
    const b = $('#write'); b.disabled = true; b.textContent = 'Writing…';
    await push();
    try {
      const out = await A.call('POST', '/v1/letter', { year: r.year });
      me.ai.remaining_today = out.remaining_today;
      if (out.hold) { r.letter = null; R.save(r); letter(`${esc(out.message)} <a href="${esc(out.link)}" target="_blank" rel="noopener">Find someone to talk to</a>.`); }
      else { r.letter = out; R.save(r); letter(); }
      preview();
    } catch (x) { letter(esc(x.message)); }
  });

  /* ---------------------------------------------------------------- sharing */
  const withPhotos = async () => ({ ...r, photos: await S.keep.photos(r) });
  const file = (ext) => `${S.site.slug((r.name ? r.name + '-' : '') + r.year)}.${ext}`;
  const oops = (x) => ($('#share-error').textContent = x.message || 'That did not work. Try again.');
  function linkBox() {
    $('#link-on').checked = !!share; $('#link-box').hidden = !share; $('#embed-box').hidden = !share;
    if (!share) return;
    $('#link-url').value = share.url;
    $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(`My ${r.year}, in cards: ${share.url}`);
    $('#update').hidden = !share.behind;
    $('#link-note').textContent = `${share.behind ? 'Your link shows the year as it was when you last updated it. ' : ''}Opened ${share.opens} ${share.opens === 1 ? 'time' : 'times'}. ${share.make_mine} made their own.`;
    $('#embed').value = `<iframe src="${share.url}" title="${(r.name ? r.name + '’s ' : 'My ') + r.year}" width="390" height="720" style="border:0;border-radius:16px;max-width:100%" loading="lazy"></iframe>`;
    $('#md').value = `[![My ${r.year}](${share.url}/0.jpg)](${share.url})`;
  }
  async function publish() {
    $('#share-error').textContent = ''; await push();
    const full = await withPhotos(), b64 = async (blob) => (await S.keep.dataURL(blob)).split(',')[1], pictures = {};
    for (const l of r.lines) if (l.photo && !pictures[l.photo]) { const p = await S.keep.get('p:' + l.photo).catch(() => null); if (p) pictures[l.photo] = await b64(p); }
    try { share = await A.call('PUT', `/v1/reviews/${r.year}/share`, { revision: r.rev, preview: await b64(await S.paint.preview(full)), pictures }); }
    catch (x) { if (x.code === 'changed_elsewhere') { await settle(x.body.saved); return publish(); } throw x; }
    linkBox();
  }
  $('#link-on').addEventListener('change', async (e) => {
    try {
      if (e.target.checked) await publish();
      else if (confirm('Switch off your link? Anyone who has it will no longer see your year, and this address will never work again.')) { await A.call('DELETE', `/v1/reviews/${r.year}/share`); share = null; linkBox(); }
      else e.target.checked = true;
    } catch (x) { oops(x); linkBox(); }
  });
  $('#update').addEventListener('click', () => publish().catch(oops));
  $('#copy').addEventListener('click', async () => { $('#copy').textContent = (await S.site.copy(share.url)) ? 'Copied' : 'Copy it by hand'; });
  $('#pic').addEventListener('click', async () => {
    try { await S.paint.share(await S.paint.picture(await withPhotos(), { type: 'cover' }), file('jpg'), `My ${r.year}`); } catch (x) { oops(x); }
  });
  $('#vid').addEventListener('click', async () => {
    const b = $('#vid'), bar = $('#prog'); b.disabled = true; bar.hidden = false; $('#share-error').textContent = '';
    try {
      const out = await S.paint.video(await withPhotos(), (f) => (bar.value = f));
      b.textContent = 'Share my video';
      b.onclick = (e) => { e.stopImmediatePropagation(); S.paint.share(out.blob, file(out.ext), `My ${r.year}`); };
      await S.paint.share(out.blob, file(out.ext), `My ${r.year}`);
    } catch (x) { oops(x); }
    b.disabled = false; bar.hidden = true;
  });
  $('#dl').addEventListener('click', async () => {
    try {
      const L = r.letter && !r.letter.old && r.letter.paragraphs.length ? [`Dear ${r.name || 'you'},`, ...r.letter.paragraphs.filter((_, i) => !r.letter.keep || r.letter.keep.includes(i)), `With you,\nYour ${r.year}`] : null;
      S.site.download(new Blob([await S.page.build(await withPhotos(), L)], { type: 'text/html' }), file('html'));
    } catch (x) { oops(x); }
  });

  $('#out').addEventListener('click', async () => { await push(); await A.signOut(); location.replace('index.html'); });

  /* ---------------------------------------------------------------- start */
  function paint() { lines(); addons(); sound(); letter(); linkBox(); preview(); }
  (async () => {
    const y = R.yearFor(new Date());
    $('#year').innerHTML = [y, y - 1].map((v) => `<option value="${v}"${v === r.year ? ' selected' : ''}>${v}</option>`).join('');
    try { me = await A.me(); } catch (x) { if (x.code === 'not_signed_in') return location.replace('signin.html?next=studio.html'); said(x.message); }
    if (me) { r.name = r.name || me.name; $('#you').textContent = `Signed in as ${me.email}.`; }
    try {
      const saved = await A.call('GET', '/v1/reviews/' + r.year);
      if (same(saved.content, r)) take(saved);
      else if (saved.revision === r.rev) { share = saved.share; await push(); } // only this device changed since
      else if (!r.rev && !r.lines.length && !r.word) { r = R.clean({ ...r, ...saved.content }); take(saved); }
      else await settle(saved);
    } catch (x) { if (x.status === 404) await push(); else said(x.message); }
    photos = await S.keep.photos(r).catch(() => ({}));
    $('#elsewhere').textContent = r.lines.some((l) => l.photo && !photos[l.photo]) ? 'Pictures stay on the device they were added on.' : '';
    $('#work').hidden = false;
    await C.ready(r.look, r);
    paint();
    await connected();
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    addEventListener('pagehide', () => { if (timer) push(); });
  })();
})();
