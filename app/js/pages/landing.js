/* landing page. The words and the records are in the page already; this adds the sliders, the sample cards and the motion */
(function () {
  'use strict';
  const S = window.Sonanno, R = S.review, C = S.cards, $ = (id) => document.getElementById(id), calm = S.site.calm();
  const sample = R.SAMPLE, cards = R.toCards(sample), of = (type) => cards.find((c) => c.type === type);
  document.querySelectorAll('[data-year]').forEach((e) => { e.textContent = R.yearFor(new Date()); });

  /* ---- the word lands on the record */
  const word = $('word'), own = $('own'), typed = own.querySelector('input');
  function stamp(t, pop) {
    t = t || typed.value.trim() || 'Your word'; word.textContent = t; word.setAttribute('font-size', Math.min(20, 138 / t.length).toFixed(1));
    if (pop && !calm && word.animate) word.animate([{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  document.querySelectorAll('[data-words] a').forEach((a) => { ['pointerenter', 'focus'].forEach((e) => a.addEventListener(e, () => stamp(a.textContent, true))); ['pointerleave', 'blur'].forEach((e) => a.addEventListener(e, () => stamp())); });
  typed.addEventListener('input', () => stamp());
  own.addEventListener('submit', (e) => { e.preventDefault(); const t = typed.value.trim(); location.href = 'questions.html' + (t ? '#word=' + encodeURIComponent(t) : ''); });

  /* ---- twelve months. While the year plays itself, `live` is true; touching a month ends that */
  const year = $('year'), needle = year.querySelector('.needle'), months = sample.months.slice(); let live = false, raf = 0;
  const show = S.site.bars($('bars'), (i, v) => { still(); months[i] = v; draw(months, i); });
  function draw(v, at) { show(v); S.site.shape(year, v); needle.style.transform = `rotate(${at * 30}deg)`; }
  function still() { if (!live) return; live = false; cancelAnimationFrame(raf); needle.style.transition = ''; draw(months, 11); }
  function playYear() {
    let t0 = 0; needle.style.transition = 'none';
    raf = requestAnimationFrame(function tick(now) {
      t0 = t0 || now; const t = (now - t0) / 200; if (t >= 12.6) { still(); return; }
      draw(months.map((v, i) => 5 + (v - 5) * (1 - Math.pow(1 - Math.max(0, Math.min(1, (t - i) / 1.6)), 3))), Math.min(11, t)); raf = requestAnimationFrame(tick);
    });
  }
  draw(months, 11);

  /* ---- six looks */
  const spread = $('spread'), tabs = $('looks');
  tabs.innerHTML = C.LOOKS.map((l) => `<button class="chip" type="button" data-look="${l.id}">${l.name}</button>`).join('');
  let now = '';
  function look(id, move) {
    now = id; const l = C.LOOKS.find((x) => x.id === id); $('note').textContent = l.note;
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === id));
    C.ready(id).then(() => {
      if (now !== id) return; // a later tap won
      spread.classList.remove('spread'); spread.scrollLeft = 0; spread.innerHTML = ['cover', 'months', 'hard', 'who'].map((t) => C.render(id, sample, of(t))).join('');
      if (move) { void spread.offsetWidth; spread.classList.add('spread'); }
    });
  }
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-look]'); if (b) look(b.dataset.look, true); });

  /* ---- things that wait until they are nearly on screen */
  const jobs = new Map(), seen = (opts) => new IntersectionObserver((xs, io) => xs.forEach((x) => { if (x.isIntersecting) { io.unobserve(x.target); jobs.get(x.target)(); } }), opts);
  const near = seen({ rootMargin: '700px' }), inView = seen({ threshold: 0.45 });
  const soon = (e, job) => { jobs.set(e, job); near.observe(e); };
  soon(tabs, () => look('record'));
  soon($('extras'), () => {
    const list = [['poster', { type: 'list', ...sample.addons[0] }], ['postcards', { type: 'list', title: 'Three places', items: ['Accra', 'Jos', 'Ibadan'].map((t) => ({ t, v: '' })) }], ['merge', { type: 'list', title: 'What I built', items: [['shop-api', '412 commits'], ['notes-app', '180 commits'], ['dotfiles', '96 commits']].map(([t, v]) => ({ t, v })) }]];
    Promise.all(list.map(([id]) => C.ready(id))).then(() => { $('extras').innerHTML = list.map(([id, c]) => C.render(id, sample, c)).join(''); });
  });
  C.ready('record').then(() => { $('story').insertAdjacentHTML('afterbegin', ['best', 'done', 'months', 'cover'].map((t, i) => C.render('record', sample, of(t)).replace('class="card"', i ? `class="card s s${3 - i}" aria-hidden="true"` : 'class="card"')).join('')); });

  /* ---- motion. Only what is still below the screen waits for its moment; the rest stays finished */
  if (!calm) {
    const later = (e, ready, play) => { if (e.getBoundingClientRect().top > innerHeight) { ready(); jobs.set(e, play); inView.observe(e); } };
    const swap = (e, name) => () => { e.classList.remove('wait'); e.classList.add(name); };
    later(year, () => { live = true; draw(Array(12).fill(5), 0); }, () => live && playYear());
    ['letter', 'story'].forEach((id, i) => later($(id), () => $(id).classList.add('wait'), swap($(id), i ? 'go' : 'write')));
  }
})();
