/* looks page: live preview of the six looks from one fictional sample year */
(function () {
  'use strict';
  var S = window.Sonanno, $ = function (id) { return document.getElementById(id); };
  var BEST = {
    loud: 'A quick share from your phone, with the numbers first.',
    album: 'People who think in playlists, tracks and sleeves.',
    waveform: 'A year with one clear busy stretch.',
    letter: 'Long writing and a calm read.',
    log: 'Developers and portfolio sites with a technical tone.',
    receipt: 'Short lists with a bit of humour in them.'
  };
  var smp = S.SAMPLES.filter(function (x) { return x.id === 'blog'; })[0] || S.SAMPLES[0];
  var model = S.analyze(smp.text, { name: smp.name, year: 2026, mood: smp.mood });
  var look = (location.hash || '').replace('#', '');
  if (!S.LOOKS[look]) look = S.util.qs('look');
  if (!S.LOOKS[look]) look = 'loud';
  var deck = null, sound = null, playing = false;

  var chips = $('lk-chips');
  S.LOOK_ORDER.forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.look = k;
    b.innerHTML = '<span class="chip__sw">' + S.LOOKS[k].swatch.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' + S.LOOKS[k].name;
    b.addEventListener('click', function () { choose(k); });
    chips.appendChild(b);
  });

  var strip = $('lk-strip'), six = $('lk-six');
  S.LOOK_ORDER.forEach(function (k) {
    var f = document.createElement('figure');
    f.innerHTML = '<button class="pick" type="button" data-look="' + k + '" aria-label="Show ' + S.LOOKS[k].name + ' above">' + S.stillHTML(model, k, 'cover') + '</button><figcaption>' + S.LOOKS[k].name + '</figcaption>';
    f.querySelector('button').addEventListener('click', function () { choose(k); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    six.appendChild(f);
  });

  var CARDS = [['number', 'The number'], ['months', 'Busiest month'], ['wins', 'What got done'], ['quote', 'A line from the writing'], ['letter', 'The letter']];
  function renderStrip() {
    strip.innerHTML = '';
    CARDS.forEach(function (c) {
      var f = document.createElement('figure');
      f.innerHTML = S.stillHTML(model, look, c[0]) + '<figcaption>' + c[1] + '</figcaption>';
      strip.appendChild(f);
    });
    S.fitStills(strip);
  }

  function choose(k) {
    look = k;
    var L = S.LOOKS[k];
    [].forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', b.dataset.look === k ? 'true' : 'false'); });
    [].forEach.call(six.children, function (f) { f.classList.toggle('is-current', f.querySelector('button').dataset.look === k); });
    $('lk-name').textContent = L.name; $('lk-name2').textContent = L.name;
    $('lk-short').textContent = L.short; $('lk-like').textContent = L.like; $('lk-best').textContent = BEST[k];
    $('lk-sw').innerHTML = L.swatch.map(function (c) { return '<i style="background:' + c + '" title="' + c + '"></i>'; }).join('');
    $('lk-use').href = 'make.html?look=' + k; $('lk-exp').href = 'export.html?look=' + k;
    try { history.replaceState(null, '', '#' + k); } catch (e) {}
    var idx = deck ? deck.index : 0;
    if (deck) deck.destroy();
    deck = S.mountDeck($('lk-deck'), model, k, {
      start: idx, interval: 5200, maxHeight: Math.max(480, window.innerHeight - 190),
      onChange: function (i, s) { if (sound && playing) sound.setIntensity(S.intensityFor(s.type)); }
    });
    if (deck) deck.setPlaying(playing);
    if (playing && deck) deck.setAuto(true);
    renderStrip();
  }

  $('lk-prev').addEventListener('click', function () { deck.prev(); });
  $('lk-next').addEventListener('click', function () { deck.next(); });
  var playBtn = $('lk-play');
  playBtn.addEventListener('click', function () {
    if (!playing) {
      playing = true; playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-pressed', 'true');
      if (!sound) sound = S.createSoundtrack({ mood: model.mood, seed: 11 });
      sound.start().then(function () { sound.setIntensity(S.intensityFor(deck.slides[deck.index].type)); });
      deck.setAuto(true); deck.setPlaying(true);
      if (deck.index >= deck.slides.length - 1) deck.go(0);
    } else {
      playing = false; playBtn.textContent = 'Play with music'; playBtn.setAttribute('aria-pressed', 'false');
      if (sound) sound.stop(); deck.setAuto(false); deck.setPlaying(false);
    }
  });
  window.addEventListener('resize', function () { S.fitStills(document); if (deck) deck.fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { S.fitStills(document); });
  choose(look);
  S.fitStills(document);
})();
