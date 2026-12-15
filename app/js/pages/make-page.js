/* make page: paste or fill in, pick a mood and a look, see the review, edit the letter */
(function () {
  'use strict';
  var S = window.Sonanno, U = S.util, $ = function (id) { return document.getElementById(id); };
  var st = S.store.load();
  var deck = null, sound = null, playing = false, timer = null, lastModel = null, usingSample = false;
  var SAMPLE = S.SAMPLES.filter(function (x) { return x.id === 'blog'; })[0];
  var MOOD_ORDER = ['hopeful', 'driven', 'tender', 'restless'];

  /* ---- build the controls */
  var moodChips = $('mood-chips'), lookChips = $('look-chips');
  function chip(parent, key, html, onClick) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.key = key; b.innerHTML = html;
    b.addEventListener('click', function () { onClick(key); }); parent.appendChild(b); return b;
  }
  chip(moodChips, '', 'Match my writing', setMood);
  MOOD_ORDER.forEach(function (k) { chip(moodChips, k, S.MOODS[k].label, setMood).title = S.MOODS[k].desc + ', ' + S.MOODS[k].bpm + ' bpm'; });
  S.LOOK_ORDER.forEach(function (k) { chip(lookChips, k, '<span class="chip__sw">' + S.LOOKS[k].swatch.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' + S.LOOKS[k].name, setLook); });
  var sampleSel = $('f-sample');
  S.SAMPLES.forEach(function (s) { var o = document.createElement('option'); o.value = s.id; o.textContent = s.title; sampleSel.appendChild(o); });
  var monthSel = $('d-month');
  S.MONTHS.forEach(function (m, i) { var o = document.createElement('option'); o.value = String(i); o.textContent = m; monthSel.appendChild(o); });

  /* ---- start state: query string, then what was saved */
  var qSample = U.qs('sample'), qLook = U.qs('look'), qMood = U.qs('mood'), qText = U.qs('text');
  if (qSample) { var smp = S.SAMPLES.filter(function (x) { return x.id === qSample; })[0]; if (smp) { st = S.store.save({ tab: 'paste', text: smp.text, name: smp.name, mood: smp.mood, sample: smp.id, letterEdit: null }); } }
  else if (qText) { st = S.store.save({ tab: 'paste', text: qText, sample: '', letterEdit: null }); }
  if (qLook && S.LOOKS[qLook]) st = S.store.save({ look: qLook });
  if (qMood && S.MOODS[qMood]) st = S.store.save({ mood: qMood, letterEdit: null });
  if (!st.name && !qSample) { /* leave blank */ }

  function fillInputs() {
    $('f-text').value = st.text || ''; $('f-link').value = st.link || ''; $('f-qr').checked = st.qr !== false; $('f-name').value = st.name || ''; $('f-year').value = st.year || new Date().getFullYear();
    sampleSel.value = st.sample || '';
    var d = st.details || {};
    $('d-wins').value = d.wins || ''; $('d-hard').value = d.hard || ''; monthSel.value = d.biggestMonth === undefined ? '' : String(d.biggestMonth);
    $('d-number').value = d.number || ''; $('d-person').value = d.person || ''; $('d-ahead').value = d.ahead || '';
    setTab(st.tab || 'paste', true);
  }
  function markChips() {
    [].forEach.call(moodChips.children, function (b) { b.setAttribute('aria-pressed', String((st.mood || '') === b.dataset.key)); });
    [].forEach.call(lookChips.children, function (b) { b.setAttribute('aria-pressed', String(st.look === b.dataset.key)); });
  }

  /* ---- tabs */
  function setTab(t, quiet) {
    var paste = t !== 'details';
    $('tab-paste').setAttribute('aria-selected', String(paste)); $('tab-paste').tabIndex = paste ? 0 : -1;
    $('tab-details').setAttribute('aria-selected', String(!paste)); $('tab-details').tabIndex = paste ? -1 : 0;
    $('pane-paste').hidden = !paste; $('pane-details').hidden = paste;
    if (!quiet) { st = S.store.save({ tab: paste ? 'paste' : 'details', letterEdit: null }); schedule(0); }
  }
  $('tab-paste').addEventListener('click', function () { setTab('paste'); });
  $('tab-details').addEventListener('click', function () { setTab('details'); });
  ['tab-paste', 'tab-details'].forEach(function (id) {
    $(id).addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var to = id === 'tab-paste' ? 'details' : 'paste'; setTab(to); $('tab-' + to).focus(); }
    });
  });

  /* ---- inputs */
  function onText() { st = S.store.save({ text: $('f-text').value, sample: '', letterEdit: null }); sampleSel.value = ''; schedule(600); }
  $('f-text').addEventListener('input', onText);
  $('f-name').addEventListener('input', function () { st = S.store.save({ name: $('f-name').value, letterEdit: null }); schedule(500); });
  $('f-year').addEventListener('input', function () { var y = parseInt($('f-year').value, 10); if (y > 1989 && y < 2101) { st = S.store.save({ year: y, letterEdit: null }); schedule(500); } });
  $('f-qr').addEventListener('change', function () { st = S.store.save({ qr: $('f-qr').checked }); schedule(200, true); });
  $('f-link').addEventListener('input', function () {
    var v = $('f-link').value, n = S.store.normalizeLink(v), bad = !!(n && n.error);
    $('f-link-err').hidden = !bad; $('f-link').setAttribute('aria-invalid', String(bad));
    st = S.store.save({ link: v }); schedule(350, true);
  });
  sampleSel.addEventListener('change', function () {
    var s = S.SAMPLES.filter(function (x) { return x.id === sampleSel.value; })[0];
    if (!s) return;
    st = S.store.save({ tab: 'paste', text: s.text, name: s.name, mood: s.mood, sample: s.id, letterEdit: null });
    fillInputs(); markChips(); schedule(0); announce('Loaded the sample. Replace it with your own writing when you are ready.');
  });
  [['d-wins', 'wins'], ['d-hard', 'hard'], ['d-number', 'number'], ['d-person', 'person'], ['d-ahead', 'ahead']].forEach(function (p) {
    $(p[0]).addEventListener('input', function () { var d = {}; d[p[1]] = $(p[0]).value; st = S.store.save({ details: d, letterEdit: null }); schedule(500); });
  });
  monthSel.addEventListener('change', function () { st = S.store.save({ details: { biggestMonth: monthSel.value }, letterEdit: null }); schedule(0); });
  function setMood(k) { st = S.store.save({ mood: k, letterEdit: null }); markChips(); schedule(0); if (sound) sound.setMood(k || (lastModel && lastModel.mood) || 'hopeful'); }
  function setLook(k) { st = S.store.save({ look: k }); markChips(); schedule(0, true); }

  $('go').addEventListener('click', function () {
    run(); var narrow = window.matchMedia('(max-width: 899px)').matches;
    if (narrow) $('mk-deck').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  $('clear').addEventListener('click', function () {
    st = S.store.reset(); st = S.store.save({ look: st.look }); fillInputs(); markChips(); run(); $('f-text').focus();
  });

  window.addEventListener('sonanno:change', function () { schedule(0, true); });
  function schedule(ms, keepLetter) { clearTimeout(timer); timer = setTimeout(function () { run(keepLetter); }, ms); }
  function announce(msg, tone) { var s = $('status'); s.textContent = msg; s.dataset.tone = tone || ''; }

  /* ---- build the model and show it */
  function run() {
    st = S.store.load();
    var m = S.store.model(st);
    var real = !m.needsMore;
    var shown = real ? m : S.analyze(SAMPLE.text, { name: SAMPLE.name, year: st.year, mood: SAMPLE.mood });
    if (!real && S.extras && st.extras) S.extras.apply(shown, st.extras);
    usingSample = !real;
    lastModel = m;
    if (real) {
      var bits = [];
      bits.push(m.source === 'details' ? 'Built from your details.' : 'Read ' + m.words + ' words.');
      if (m.source !== 'details' && m.words < 80) bits.push('A little more writing will give better cards.');
      announce(bits.join(' '), m.source !== 'details' && m.words < 80 ? 'warn' : '');
    } else {
      announce(st.tab === 'details' ? 'Add one thing you finished or one thing that was hard, and the preview will use your details.' : 'Add a little more. About 25 words and two sentences is the least Sonanno needs. A sample shows until then.', 'warn');
    }
    mount(shown);
    renderFound(real ? m : null);
    renderLetter(real ? m : null);
    $('out').hidden = !real; $('found').hidden = !real; $('letterbox').hidden = !real;
    $('mk-note').textContent = real ? '' : (shown.addons ? 'Sample writing by “Ada” (fictional), with your add-ons on top. Your writing replaces the sample.' : 'Sample year by “Ada” (fictional). Your writing replaces it.');
    var moodLabel = $('mood-chips').firstChild; if (moodLabel) moodLabel.textContent = real && !st.mood ? 'Match my writing (' + S.MOODS[m.mood].label + ')' : 'Match my writing';
  }

  function mount(m) {
    var idx = deck ? deck.index : 0, prevN = deck ? deck.slides.length : 0;
    if (deck) deck.destroy();
    deck = S.mountDeck($('mk-deck'), m, st.look, {
      start: 0, interval: 5200, maxHeight: Math.max(480, window.innerHeight - 190),
      onChange: function (i, s) { if (sound && playing) sound.setIntensity(S.intensityFor(s.type)); }
    });
    if (prevN === deck.slides.length && idx > 0) deck.go(idx);
    deck.setPlaying && deck.setPlaying(playing);
    if (playing) deck.setAuto(true);
    $('png').disabled = usingSample;
  }

  function renderFound(m) {
    var dl = $('found-dl'); if (!m) { dl.innerHTML = ''; return; }
    var rows = [];
  function kept(n) { return n + (n === 1 ? ' line kept' : ' lines kept'); }
  function row(k, v) { if (v) rows.push('<div><dt>' + S.esc(k) + '</dt><dd>' + S.esc(v) + '</dd></div>'); }
    row('Mood', S.MOODS[m.mood].label + (m.moodAuto ? ', matched to your writing' : ''));
    row('Number', m.headline ? m.headline.value + (m.headline.unit ? ' ' + m.headline.unit : '') : 'No number found. Add one with its unit, like “14 posts”.');
    row('Busiest month', m.peakEvidence === 'mentioned' && m.peakMonth !== null ? S.MONTHS[m.peakMonth] : 'No month named, so that card is left out.');
    row('Done', (m.wins || []).length ? kept((m.wins || []).length) : 'Nothing marked as done.');
    row('Hard', (m.hard || []).length ? kept((m.hard || []).length) : 'Nothing marked as hard, so that card is left out.');
    row('Learned', (m.lessons || []).length ? kept((m.lessons || []).length) : '');
    row('Looking ahead', (m.ahead || []).length ? kept((m.ahead || []).length) : 'Nothing about next year, so that card is left out.');
    if (m.addons && S.extras) row('Add-ons', S.extras.describe(m));
    row('Cards', String(S.deckContent(m).length));
    dl.innerHTML = rows.join('');
  }
  function renderLetter(m) {
    var box = $('f-letter');
    if (!m) { box.value = ''; return; }
    if (document.activeElement === box) return;
    box.value = (m.letter || []).join('\n\n');
  }
  var letterT = null;
  $('f-letter').addEventListener('input', function () {
    st = S.store.save({ letterEdit: $('f-letter').value });
    clearTimeout(letterT);
    letterT = setTimeout(function () {
      var m = S.store.model(st); if (m.needsMore) return; lastModel = m; mount(m); deck.go(deck.slides.length - 1);
    }, 450);
  });
  $('letter-reset').addEventListener('click', function () { st = S.store.save({ letterEdit: null }); run(); U.toast('Letter rewritten from your words'); });

  /* ---- deck controls and music */
  $('mk-prev').addEventListener('click', function () { deck.prev(); });
  $('mk-next').addEventListener('click', function () { deck.next(); });
  var playBtn = $('mk-play');
  function seed() { return S.tinyHash(String((lastModel && lastModel.words) || 0) + (st.name || '') + (st.text || '').length); }
  playBtn.addEventListener('click', function () {
    var mood = (lastModel && !lastModel.needsMore ? lastModel.mood : SAMPLE.mood);
    if (!playing) {
      playing = true; playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-pressed', 'true');
      if (!sound) sound = S.createSoundtrack({ mood: mood, seed: seed() }); else sound.setMood(mood);
      sound.start().then(function () { sound.setIntensity(S.intensityFor(deck.slides[deck.index].type)); });
      deck.setAuto(true); if (deck.setPlaying) deck.setPlaying(true);
      if (deck.index >= deck.slides.length - 1) deck.go(0);
    } else {
      playing = false; playBtn.textContent = 'Play with music'; playBtn.setAttribute('aria-pressed', 'false');
      if (sound) sound.stop(); deck.setAuto(false); if (deck.setPlaying) deck.setPlaying(false);
    }
  });

  /* ---- outputs */
  $('copy').addEventListener('click', function () { if (!lastModel || lastModel.needsMore) return; U.copy(S.textOf(lastModel)).then(function (ok) { U.toast(ok ? 'Copied the text version' : 'Could not copy. Select the letter and copy it by hand.'); }); });
  $('png').addEventListener('click', function () {
    if (!lastModel || lastModel.needsMore) return;
    var type = deck.slides[deck.index].type;
    $('png').disabled = true;
    S.video.png(lastModel, st.look, type, { width: 1080 }).then(function (blob) {
      U.download('sonanno-' + st.look + '-' + type + '.png', blob); U.toast('Saved the ' + deck.slides[deck.index].label.toLowerCase() + ' card'); $('png').disabled = false;
    }, function () { U.toast('Could not draw the card in this browser'); $('png').disabled = false; });
  });
  window.addEventListener('resize', function () { if (deck) deck.fit(); });

  fillInputs(); markChips(); run();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (deck) deck.fit(); });
})();
