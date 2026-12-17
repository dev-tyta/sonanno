/* the seven questions, one per screen. #3 in the address is question 3, so the browser's Back works. Every change is saved as it is made */
(function () {
  'use strict';
  const S = window.Sonanno, R = S.review, esc = S.cards.esc, MON = R.MONTHS, QUIET = 'Rather not say';
  const K = '#1B0F14', P = '#4A1030', RO = '#FFB9CC', COLOR = { word: ['#FFB51F', K], months: ['#9CD0F5', K], done: ['#FF6F42', K], best: ['#CDBDF7', K], hard: [P, RO], who: [RO, P], next: ['#FFB51F', K] };
  const form = document.getElementById('q'), svg = document.querySelector('#disc svg'), r = R.load();
  let q, own, cur, show;

  const from = /^#word=(.+)/.exec(location.hash);
  if (from) { let w = ''; try { w = decodeURIComponent(from[1]); } catch (e) { /* a broken link: just ask */ } r.word = w.slice(0, R.LIMITS.word); R.save(r); history.replaceState(null, '', w ? '#2' : '#1'); }
  const step = () => { const n = +location.hash.slice(1); return n >= 1 && n <= 7 ? n - 1 : 0; };
  const go = (n) => { location.hash = n + 1; };

  const picked = () => own[cur].title.split(', ').filter(Boolean);
  const filled = () => (q.id === 'word' ? !!r.word : q.id === 'months' ? !!r.months : own.some((l) => l.title || l.text));
  function keep() {
    if (own) r.lines = r.lines.filter((l) => l.kind !== q.id).concat(own.filter((l) => l.title.trim() || l.text.trim()));
    R.save(r);
  }

  function title() {
    const p = R.peaks(r), i = !p ? -1 : q.id === 'best' ? p.best : q.id === 'hard' ? p.low : -1;
    if (i < 0) return esc(q.ask);
    const other = q.id === 'best' ? p.low : p.best;
    return `<span class="pick">${MON[i]}<select aria-label="${q.id === 'best' ? 'Best' : 'Lowest'} month">${MON.map((m, n) => `<option value="${n}"${n === i ? ' selected' : ''}${n === other ? ' disabled' : ''}>${m}</option>`).join('')}</select></span>${esc(q.ask.slice(MON[i].length))}`;
  }
  function fields() {
    if (q.id === 'months') return '<p>Drag each one up or down.</p><div id="bars"></div>';
    const on = q.many ? picked() : [q.id === 'word' ? r.word : own[cur].title];
    const chips = `<div class="chips">${q.chips.map((c) => `<button class="chip" type="button" data-chip="${c}" aria-pressed="${on.includes(c)}">${c}</button>`).join('')}</div>`;
    if (q.id === 'word') return chips + `<label class="field">Or type your own<input data-f="word" maxlength="${R.LIMITS.word}" autocomplete="off" value="${esc(r.word)}"></label>`;
    const l = own[cur], earlier = own.length > 1 ? `<div class="chips" role="group" aria-label="Your answers so far">${own.map((o, i) => `<button class="chip" type="button" data-edit="${i}" aria-pressed="${i === cur}">${esc(o.title || o.text.slice(0, 24) || 'New one')}</button>`).join('')}</div>` : '';
    return earlier + chips + (q.many ? '' : `<label class="field"><span class="sr">${esc(q.ask)}</span><input data-f="title" maxlength="${R.LIMITS.title}" autocomplete="off" placeholder="In a few words" value="${esc(l.title)}"></label>`) +
      `<label class="field" id="line"${on.includes(QUIET) ? ' hidden' : ''}>${q.more}<textarea data-f="text" maxlength="${R.LIMITS.text}">${esc(l.text)}</textarea><small id="left"></small></label>` +
      (q.max > 1 ? '<button class="plain" type="button" data-add>Add another</button>' : '');
  }
  /* the parts that change while someone types, without touching the field they are typing in */
  function update() {
    form.querySelectorAll('[data-chip]').forEach((b) => b.setAttribute('aria-pressed', (q.many ? picked() : [q.id === 'word' ? r.word : own[cur].title]).includes(b.dataset.chip)));
    const skip = form.querySelector('[data-skip]'), add = form.querySelector('[data-add]'), left = document.getElementById('left'), more = document.getElementById('line');
    skip.hidden = filled();
    if (add) add.hidden = own.length >= q.max || !own[cur].title && !own[cur].text;
    if (left) { const n = R.LIMITS.text - own[cur].text.length; left.textContent = n <= 30 ? n + ' letters left' : ''; }
    if (more && q.many) more.hidden = picked().includes(QUIET);
    S.site.shape(svg, r.months || Array(12).fill(5));
    const s = step(); svg.querySelectorAll('.groove').forEach((g, i) => { g.style.opacity = q.id === 'months' || (i >> 1) <= s ? 1 : 0.18; });
  }
  function paint() {
    const s = step(); form.innerHTML =
      `<div class="bar"><a class="back" href="${s ? '#' + s : 'index.html'}" aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg></a><span>${s + 1} of 7</span></div>
      <h1 tabindex="-1">${title()}</h1>${fields()}<div class="nextrow"><button class="plain" type="button" data-skip>Skip</button><button class="btn">${s === 6 ? 'See my year' : 'Next'}</button></div>`;
    if (q.id === 'months') {
      show = S.site.bars(document.getElementById('bars'), (i, v) => { r.months = r.months || Array(12).fill(5); r.months[i] = v; r.best = r.low = null; show(r.months); keep(); update(); });
      show(r.months || Array(12).fill(5));
    }
    update();
  }
  function open(first) {
    q = R.questions(r)[step()]; own = null; cur = 0;
    if (q.max) { own = r.lines.filter((l) => l.kind === q.id).map((l) => ({ ...l })); if (!own.length) own.push({ kind: q.id, title: '', text: '' }); }
    const [ground, ink] = COLOR[q.id]; document.body.style.setProperty('--ground', ground); document.body.style.setProperty('--ink', ink);
    document.querySelector('meta[name=theme-color]').content = ground;
    form.classList.remove('come'); void form.offsetWidth; form.classList.add('come');
    paint(); document.title = q.ask + ' | Sonanno'; scrollTo(0, 0);
    if (!first) form.querySelector('h1').focus({ preventScroll: true });
  }

  form.addEventListener('input', (e) => {
    const f = e.target.dataset.f; if (!f) return;
    if (f === 'word') r.word = e.target.value.trim(); else own[cur][f] = e.target.value;
    keep(); update();
  });
  form.addEventListener('change', (e) => { if (e.target.tagName !== 'SELECT') return; r[q.id === 'best' ? 'best' : 'low'] = +e.target.value; const p = R.peaks(r); r.best = p.best; r.low = p.low; keep(); q = R.questions(r)[step()]; paint(); form.querySelector('select').focus(); });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const c = b.dataset.chip;
    if (c) {
      if (q.id === 'word') r.word = r.word === c ? '' : c;
      else if (q.many) { const on = picked(); own[cur].title = (on.includes(c) ? on.filter((x) => x !== c) : c === QUIET ? [c] : on.filter((x) => x !== QUIET).concat(c)).join(', '); }
      else own[cur].title = own[cur].title === c ? '' : c;
      const input = form.querySelector('input[data-f]'); if (input) input.value = q.id === 'word' ? r.word : own[cur].title;
      keep(); update();
    } else if (b.dataset.edit) { cur = +b.dataset.edit; paint(); form.querySelector('[data-f]').focus(); }
    else if ('add' in b.dataset) { own.push({ kind: q.id, title: '', text: '' }); cur = own.length - 1; paint(); form.querySelector('[data-f]').focus(); }
    else if ('skip' in b.dataset) on();
  });
  /* after pasting, only the word and the months are asked; Studio has the rest */
  const after = () => { try { return sessionStorage.getItem('sonanno:after'); } catch (e) { return null; } };
  function on() {
    const s = step();
    if (s === 1 && after() === 'studio') { try { sessionStorage.removeItem('sonanno:after'); } catch (e) { /* fine */ } location.href = 'studio.html'; }
    else if (s === 6) location.href = 'review.html'; else go(s + 1);
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); on(); });
  addEventListener('hashchange', () => open());
  open(true);
})();
