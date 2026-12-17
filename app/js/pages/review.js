/* plays the cards with music. Three kinds of year:
   - this device's own answers;
   - review.html?sample (or ?sample=look): the made-up year, which never touches saved answers;
   - a shared or downloaded year, handed over in <script id="data">: the server's link page and the downloaded file. */
(function () {
  'use strict';
  const S = window.Sonanno, R = S.review, C = S.cards, $ = (id) => document.getElementById(id), calm = S.site.calm();
  const q = new URLSearchParams(location.search), sample = q.has('sample');
  const data = (() => { try { const el = $('data'); return el ? JSON.parse(el.textContent) : null; } catch (e) { return null; } })();
  const shared = !!data, own = !shared && !sample;
  let r;
  if (shared) {
    r = R.clean(data.review); r.photos = data.pictures || {};
    if (data.letter) r.letter = { paragraphs: data.letter.slice(1, -1), keep: null, old: false };
  } else r = sample ? { ...R.SAMPLE, look: q.get('sample') || 'record' } : R.load();
  let cards = R.toCards(r), each = R.seconds(cards.length), last = cards.length - 1;
  const box = $('play'), stage = $('stage'), steps = $('steps'), panel = $('change');
  const ICON = { play: '<path d="M7 4.5v15l13-7.5z"></path>', pause: '<path d="M6 5h4v14H6zM14 5h4v14h-4z"></path>', again: '<path d="M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z"></path>' };
  let i = 0, at = 0, playing = false, raf = 0, then = 0, music = null;

  if (!C.LOOKS.some((l) => l.id === r.look)) r.look = 'record';
  if (sample) { $('edit').hidden = true; $('name').textContent = 'A sample year'; document.title = 'A sample year | Sonanno'; }
  if (shared) { $('more').hidden = true; $('change').hidden = true; $('mine').href = data.mine || 'index.html'; $('name').textContent = r.name ? `${r.name}’s ${r.year}` : `A year: ${r.year}`; }
  steps.innerHTML = '<i><b></b></i>'.repeat(cards.length);

  /* ---- drawing */
  function draw(enter) {
    const w = stage.clientWidth, h = stage.clientHeight, H = Math.max(640, Math.min(844, Math.round(390 * h / Math.min(w, h * 390 / 640)))), k = Math.min(w / 390, h / H), el = $('card');
    el.style.width = 390 * k + 'px'; el.style.height = H * k + 'px';
    el.innerHTML = C.render(r.look, r, cards[i], H);
    if (enter) { el.classList.remove('come'); void el.offsetWidth; el.classList.add('come'); }
    const [bg, ink] = C.tone(r.look, cards[i]); box.style.setProperty('--ground', bg); box.style.setProperty('--ink', ink); steps.style.color = ink;
    const r0 = stage.getBoundingClientRect(), r1 = el.getBoundingClientRect();
    [steps, document.querySelector('.keys')].forEach((e) => { e.style.left = r1.left - r0.left + 20 + 'px'; e.style.right = r0.right - r1.right + 20 + 'px'; });
    document.querySelector('meta[name=theme-color]').content = bg;
    $('mine').hidden = !((sample || shared) && i === last);
    $('read').hidden = !(i === last && (letterLines() || (own && S.api && S.api.on)));
    $('read').textContent = letterLines() ? 'Read the letter' : 'Your letter is waiting';
    $('said').textContent = `Card ${i + 1} of ${cards.length}. ${C.words(r, cards[i])}`;
    tick();
  }
  function tick() { [...steps.children].forEach((s, n) => { s.firstChild.style.transform = `scaleX(${n < i || (n === i && (calm || !playing && !at)) ? 1 : n > i ? 0 : at / each})`; }); }
  function button() {
    const [icon, text] = playing ? ['pause', 'Pause'] : i === last && at ? ['again', 'Again'] : ['play', 'Play'];
    $('go').innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${ICON[icon]}</svg>${text}`; box.classList.toggle('playing', playing);
  }

  /* ---- sound: as loud as the month the card is about. A song chosen on this device plays only here, never on a link */
  const loud = () => R.loud(r, cards[i], at / each);
  function sound(on) {
    try {
      if (on && !music) music = own ? S.music(r, each * cards.length) : S.createSoundtrack({ mood: R.mood(r.months), seed: R.seed(r) });
      if (!music) return;
      if (on) { music.setIntensity(loud()); Promise.resolve(music.start()).then(() => { if (!playing) music.stop(); }).catch(() => {}); } else music.stop();
    } catch (e) { /* no sound on this device: the cards still play */ }
  }

  /* ---- playing */
  function frame(now) {
    if (!playing) return;
    const passed = Math.min(0.25, (now - then) / 1000); then = now;
    if (!calm) { at += passed; if (at >= each) { if (i === last) { at = each; stop(); return; } i++; at = 0; draw(true); } }
    if (music) music.setIntensity(loud());
    tick(); raf = requestAnimationFrame(frame);
  }
  function start() {
    if (playing) return;
    if (i === last && at >= each) { i = 0; at = 0; draw(true); if (music && music.restart) { music.stop(); music.restart(); } }
    playing = true; then = performance.now(); raf = requestAnimationFrame(frame); sound(true); button();
  }
  function stop() { if (!playing) return; playing = false; cancelAnimationFrame(raf); sound(false); button(); tick(); }
  function go(n) { n = Math.max(0, Math.min(last, n)); at = 0; if (n !== i) { i = n; draw(true); } button(); tick(); }

  $('go').addEventListener('click', () => (playing ? stop() : start()));
  $('prev').addEventListener('click', () => go(i - 1));
  $('next').addEventListener('click', () => go(i + 1));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1);
    else if (e.key === 'Escape') menu(false);
    else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); if (playing) stop(); else start(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  /* ---- a quick tap moves a card, holding pauses, dragging does nothing */
  let down = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('button, a')) return;
    down = { x: e.clientX, y: e.clientY, held: false, was: playing }; const d = down;
    d.timer = setTimeout(() => { d.held = true; if (d.was) stop(); }, 220);
  });
  function up(e) {
    if (!down) return; const d = down; down = null; clearTimeout(d.timer);
    if (d.held) { if (d.was) start(); return; }
    if (e.type === 'pointercancel' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    const b = $('card').getBoundingClientRect(); go(i + (e.clientX < b.left + b.width / 3 ? -1 : 1));
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---- the panel: always open on a wide screen, a sheet on a phone */
  function menu(open) { panel.classList.toggle('open', open); $('more').setAttribute('aria-expanded', open); if (open) { stop(); panel.querySelector('button[aria-pressed=true]').focus(); } }
  $('more').addEventListener('click', () => menu(!panel.classList.contains('open')));
  document.addEventListener('pointerdown', (e) => { if (panel.classList.contains('open') && !e.target.closest('#change, #more')) { menu(false); e.stopPropagation(); } }, true);
  $('looks').innerHTML = C.LOOKS.map((l) => `<button class="chip" type="button" data-look="${l.id}">${l.name}</button>`).join('');
  $('looks').addEventListener('click', (e) => { const b = e.target.closest('[data-look]'); if (b) { r.look = b.dataset.look; if (!sample) R.save(r); dress(); } });
  function dress() {
    const id = r.look; $('note').textContent = C.LOOKS.find((l) => l.id === id).note;
    document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === id));
    return C.ready(id, r).then(() => { if (r.look === id) draw(true); });
  }

  /* ---- the letter, after the cards */
  function letterLines() {
    if (shared) return data.letter || null;
    const L = r.letter; if (!L || L.old || !L.paragraphs.length) return null;
    return [`Dear ${r.name || 'you'},`, ...L.paragraphs.filter((_, n) => !L.keep || L.keep.includes(n)), `With you,\nYour ${r.year}`];
  }
  $('read').addEventListener('click', () => {
    const lines = letterLines();
    if (!lines) { location.href = S.api.signedIn() ? 'studio.html#letter' : 'signin.html?next=studio.html%23letter'; return; }
    stop();
    $('reading').querySelector('.letter-text').innerHTML = lines.map((p) => `<p>${C.esc(p).replace(/\n/g, '<br>')}</p>`).join('') + '<p class="label">Written by AI from the answers, checked against them.</p>';
    $('reading').hidden = false; $('reading').querySelector('button').focus();
  });
  $('reading').querySelector('button').addEventListener('click', () => { $('reading').hidden = true; $('read').focus(); });

  /* pictures kept on this device come in before the first card */
  const photos = own && S.keep && r.lines.some((l) => l.photo) ? S.keep.photos(r).catch(() => ({})) : Promise.resolve(null);
  button();
  photos.then((p) => { if (p) { r.photos = p; cards = R.toCards(r); each = R.seconds(cards.length); last = cards.length - 1; steps.innerHTML = '<i><b></b></i>'.repeat(cards.length); } return dress(); }).then(() => new ResizeObserver(() => draw()).observe(stage));
})();
