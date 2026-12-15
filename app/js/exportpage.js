/* Sonanno exportpage.js
   Builds ONE self-contained .html file for a person's own site: the cards, the soundtrack,
   a written version and the full letter. No network except the look's web fonts.
   Needs Sonanno.ASSETS (assets.generated.js): the text of looks.css, looks.js and sound.js. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});

  var THEME = {
    loud: { bg: '#0b0c0e', ink: '#f2f3f5', muted: '#a9adb8', accent: '#c8ff3d', line: '#23262c' },
    album: { bg: '#0e0c0a', ink: '#f3e9dc', muted: '#cbbfae', accent: '#ff6a3d', line: '#2c2620' },
    waveform: { bg: '#060a16', ink: '#e8eef8', muted: '#b7c3da', accent: '#5ce1e6', line: '#1d2742' },
    letter: { bg: '#e6ece7', ink: '#14301f', muted: '#3d6b54', accent: '#14301f', line: '#c9a24b' },
    log: { bg: '#090c10', ink: '#d7dde5', muted: '#8b95a3', accent: '#7ce38b', line: '#1f2630' },
    receipt: { bg: '#e7e3d6', ink: '#1b1a17', muted: '#5c574c', accent: '#b8401c', line: '#1b1a17' }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeJSON(o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); }
  function safeScript(t) { return String(t).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'); }
  function who(m) { return m.name && m.name.toLowerCase() !== 'you' ? m.name : ''; }
  function poss(m) { var w = who(m); return w ? (/s$/i.test(w) ? w + '’' : w + '’s') : 'My'; }

  function pageCss(th) {
    return [
      ':root{color-scheme:' + (/^#(e|f)/i.test(th.bg) ? 'light' : 'dark') + '}',
      '*,*::before,*::after{box-sizing:border-box}',
      'html{-webkit-text-size-adjust:100%}',
      'body{margin:0;background:' + th.bg + ';color:' + th.ink + ';font:400 17px/1.55 Figtree,"Funnel Sans",Inter,system-ui,sans-serif}',
      '.skip{position:absolute;left:-999px;top:8px;background:' + th.ink + ';color:' + th.bg + ';padding:8px 12px;border-radius:6px;z-index:9}.skip:focus{left:8px}',
      '.pg-bar{display:flex;justify-content:space-between;gap:16px;align-items:center;padding:14px clamp(16px,4vw,32px);border-bottom:1px solid ' + th.line + ';font-size:14px}',
      '.pg-bar a{color:' + th.ink + ';text-underline-offset:3px}.pg-bar span{color:' + th.muted + '}',
      '.pg-main{max-width:720px;margin:0 auto;padding:28px clamp(16px,4vw,32px) 72px}',
      '.pg-main h1{font:700 clamp(28px,5vw,40px)/1.1 "Funnel Display",Fraunces,Manrope,Literata,system-ui,sans-serif;letter-spacing:-.02em;margin:8px 0 10px;text-wrap:balance}',
      '.pg-lead{margin:0 0 22px;color:' + th.muted + '}',
      '.pg-stage{max-width:360px;margin:0 auto}',
      '.pg-controls{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:18px 0 6px}',
      '.pg-btn{appearance:none;border:1px solid ' + th.line + ';background:transparent;color:' + th.ink + ';font:600 15px/1 inherit;font-family:inherit;padding:13px 18px;border-radius:999px;cursor:pointer;min-height:44px}',
      '.pg-btn--main{background:' + th.accent + ';color:' + th.bg + ';border-color:' + th.accent + '}',
      '.pg-btn:focus-visible{outline:3px solid ' + th.accent + ';outline-offset:3px}',
      '.pg-note{text-align:center;color:' + th.muted + ';font-size:14px;margin:4px 0 0;min-height:21px}',
      '.pg-full{text-align:center;margin:18px 0 0}.pg-qr{margin:16px auto 0;width:140px;text-align:center}.pg-qr__img{width:140px;height:140px;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.14)}.pg-qr__img svg{display:block;width:100%;height:100%}.pg-qr figcaption{font-size:12px;margin-top:8px;opacity:.78}.pg-read .pg-qr{margin:14px 0 0;text-align:left}.pg-btn--link{display:inline-flex;align-items:baseline;gap:10px;text-decoration:none}.pg-btn--link small{font:400 12px/1 ui-monospace,Menlo,monospace;color:' + th.muted + '}',
      '.pg-read{margin-top:56px;padding-top:28px;border-top:1px solid ' + th.line + '}',
      '.pg-read h2{font:700 24px/1.2 "Funnel Display",Fraunces,Manrope,Literata,system-ui,sans-serif;margin:0 0 14px}',
      '.pg-read h3{font:600 15px/1.3 inherit;margin:26px 0 8px;color:' + th.muted + '}',
      '.pg-read a{color:' + th.accent + ';text-underline-offset:3px;text-decoration-thickness:1px}.pg-read a:hover{text-decoration-thickness:2px}',
      '.pg-read ul{margin:0;padding-left:20px}.pg-read li{margin:6px 0}',
      '.pg-letter{margin-top:18px;font:400 19px/1.65 Literata,Newsreader,Fraunces,Georgia,serif;max-width:60ch}.pg-letter p{margin:0 0 1em}.pg-letter .sal{font-style:italic}',
      '.pg-foot{max-width:720px;margin:0 auto;padding:0 clamp(16px,4vw,32px) 40px;color:' + th.muted + ';font-size:13px}.pg-foot a{color:inherit}',
      '.deck{box-shadow:0 18px 44px rgba(0,0,0,.35)}',
      '@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}'
    ].join('\n');
  }

  /* the QR code with a caption, as a figure; empty when there is no code */
  function qrFigure(link) {
    return link && link.qr && S.qrSvg ? '<figure class="pg-qr"><div class="pg-qr__img" role="img" aria-label="QR code that opens the full year in review">' + S.qrSvg(link.qr) + '</div><figcaption>Scan to read the full year in review</figcaption></figure>' : '';
  }
  function writtenVersion(m) {
    var h = '<h2>The written version</h2><p>' + esc(m.words ? 'Made from ' + m.words + ' words of writing.' : 'Made from a few details.') + '</p>';
    if (m.link) h += '<p><a href="' + esc(m.link.url) + '" target="_blank" rel="noopener noreferrer">Read the full year in review on ' + esc(m.link.host) + ' ↗</a></p>' + qrFigure(m.link);
    function list(title, items) { return items && items.length ? '<h3>' + esc(title) + '</h3><ul>' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : ''; }
    if (m.headline) h += '<h3>The number that stands out</h3><p>' + esc(m.headline.value + (m.headline.unit ? ' ' + m.headline.unit : '')) + (m.headline.sentence ? ' — ' + esc(m.headline.sentence) : '') + '</p>';
    if (m.peakEvidence === 'mentioned' && m.peakMonth !== null && m.peakMonth !== undefined) h += '<h3>Busiest month</h3><p>' + esc(S.MONTHS ? S.MONTHS[m.peakMonth] : m.peakMonth) + '</p>';
    var ad = m.addons || {};
    function alink(r) { return r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title) + '</a>' : esc(r.title); }
    if (ad.hours) h += '<h3>Coding hours</h3><p>' + esc(ad.hours.value + ' hours of coding. ' + ad.hours.sentence) + '</p>';
    if (ad.shipped) h += '<h3>On GitHub</h3><p>' + esc(ad.shipped.cap) + '</p><ul>' + ad.shipped.items.map(function (r) { return '<li>' + alink(r) + (r.tag ? ' (' + esc(r.tag) + ')' : '') + (r.sub ? ': ' + esc(r.sub) : '') + '</li>'; }).join('') + '</ul>';
    if (ad.status) h += '<h3>Where things stand</h3><ul>' + ad.status.items.map(function (r) { return '<li>' + alink(r) + ', ' + esc(String(r.tag).toLowerCase()) + (r.sub ? ': ' + esc(r.sub) : '') + '</li>'; }).join('') + '</ul>';
    h += list('What got done', m.wins) + list('What was hard', m.hard) + list('What was learned', m.lessons) + list('What comes next', m.ahead);
    h += '<h3>The letter</h3><div class="pg-letter">' + (m.letter || []).map(function (p, i) { return '<p' + (i === 0 ? ' class="sal"' : '') + '>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('') + '</div>';
    return h;
  }

  /* runs in the exported page */
  function boot() {
    var S = window.Sonanno, data = JSON.parse(document.getElementById('yir-data').textContent);
    var m = data.model, look = data.look, host = document.getElementById('stage');
    var prog = document.getElementById('pg-note'), playBtn = document.getElementById('pg-play'), nextBtn = document.getElementById('pg-next'), prevBtn = document.getElementById('pg-prev');
    var sound = null, playing = false;
    function maxH() { return Math.max(430, window.innerHeight - 250); }
    var deck = S.mountDeck(host, m, look, { maxHeight: maxH(), interval: 5200, onChange: function (i, slide, n) {
      if (sound && playing) sound.setIntensity(S.intensityFor(slide.type));
      prog.textContent = (i + 1) + ' of ' + n;
    } });
    window.addEventListener('resize', function () { deck.fit(); });
    prevBtn.addEventListener('click', function () { deck.prev(); });
    nextBtn.addEventListener('click', function () { deck.next(); });
    if (!data.music) playBtn.textContent = 'Play through';
    playBtn.addEventListener('click', function () {
      if (!playing) {
        playing = true; playBtn.textContent = data.music ? 'Pause' : 'Pause'; playBtn.setAttribute('aria-pressed', 'true');
        if (data.music && S.createSoundtrack) {
          if (!sound) sound = S.createSoundtrack({ mood: m.mood, seed: data.seed });
          sound.start().then(function () { sound.setIntensity(S.intensityFor(deck.slides[deck.index].type)); });
        }
        deck.setAuto(true); deck.setPlaying(true);
        if (deck.index === deck.slides.length - 1) deck.go(0);
      } else {
        playing = false; playBtn.textContent = data.music ? 'Play with music' : 'Play through'; playBtn.setAttribute('aria-pressed', 'false');
        if (sound) sound.stop(); deck.setAuto(false); deck.setPlaying(false);
      }
    });
  }

  /* opts: {look, music, siteName, siteUrl, backLabel, noindex, credit, title, seed} */
  function buildExportPage(model, opts) {
    opts = opts || {};
    var A = S.ASSETS;
    if (!A) throw new Error('assets.generated.js is not loaded');
    var look = S.LOOKS[opts.look] ? opts.look : 'loud', th = THEME[look];
    var name = who(model), y = model.year;
    var title = opts.title || (poss(model) + ' ' + y + ' in review');
    var desc = (name ? name + '’s' : 'A') + ' ' + y + ' in review: a story to tap through, a generated soundtrack and a closing letter.';
    var data = { model: model, look: look, music: opts.music !== false, seed: (S.tinyHash ? S.tinyHash(String(model.words) + (model.name || '') + y) : 7) };
    var back = opts.siteUrl ? '<a href="' + esc(opts.siteUrl) + '">← ' + esc(opts.backLabel || opts.siteName || 'Back') + '</a>' : '<span></span>';
    var credit = opts.credit !== false ? '<p>Made with Sonanno. The cards and the music were built in the browser from the writer’s own words.</p>' : '';
    var h = [];
    h.push('<!doctype html>', '<html lang="en">', '<head>', '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
      '<title>' + esc(title) + '</title>', '<meta name="description" content="' + esc(desc) + '">',
      opts.noindex ? '<meta name="robots" content="noindex, nofollow">' : '',
      '<meta property="og:title" content="' + esc(title) + '">', '<meta property="og:description" content="' + esc(desc) + '">', '<meta property="og:type" content="article">',
      '<meta name="theme-color" content="' + th.bg + '">',
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
      '<link rel="stylesheet" href="' + S.fontsUrl(look) + '">',
      '<style>' + A.css + '\n' + pageCss(th) + '</style>', '</head>', '<body data-look="' + look + '">',
      '<a class="skip" href="#read">Skip to the written version</a>',
      '<header class="pg-bar">' + back + '<span>' + esc(y + ' in review') + '</span></header>',
      '<main class="pg-main" id="top">',
      '<h1>' + esc(title) + '</h1>',
      '<p class="pg-lead">Tap through the cards, or use the arrow keys.' + (data.music ? ' The music is made in your browser and starts when you press play.' : '') + '</p>',
      '<div class="pg-stage" id="stage"><noscript><p>This page needs JavaScript for the cards. The written version is below.</p></noscript></div>',
      '<div class="pg-controls"><button class="pg-btn" id="pg-prev" type="button">Back</button><button class="pg-btn pg-btn--main" id="pg-play" type="button" aria-pressed="false">' + (data.music ? 'Play with music' : 'Play through') + '</button><button class="pg-btn" id="pg-next" type="button">Next</button></div>',
      '<p class="pg-note" id="pg-note" role="status"></p>',
      model.link ? '<div class="pg-full"><a class="pg-btn pg-btn--link" href="' + esc(model.link.url) + '" target="_blank" rel="noopener noreferrer">Read the full year in review ↗<small>' + esc(model.link.host) + '</small></a>' + qrFigure(model.link) + '</div>' : '',
      '<article class="pg-read" id="read">' + writtenVersion(model) + '</article>',
      '</main>',
      '<footer class="pg-foot">' + credit + '</footer>',
      '<script id="yir-data" type="application/json">' + safeJSON(data) + '</script>',
      '<script>' + safeScript(A.looks) + '</script>',
      '<script>' + safeScript(A.sound) + '</script>',
      '<script>(' + safeScript(boot.toString()) + ')();</script>',
      '</body>', '</html>');
    return h.filter(Boolean).join('\n');
  }

  function navSnippet(opts) {
    return '<a href="' + esc(opts.filename) + '">' + esc(opts.year + ' in review') + '</a>';
  }
  function cardSnippet(opts) {
    return [
      '<a class="yir-card" href="' + esc(opts.filename) + '" style="display:block;max-width:420px;padding:20px 22px;border:1px solid currentColor;border-radius:14px;text-decoration:none;color:inherit">',
      '  <span style="display:block;font-size:13px;opacity:.7">' + esc(opts.year) + '</span>',
      '  <strong style="display:block;font-size:20px;margin:4px 0">My ' + esc(opts.year) + ' in review</strong>',
      '  <span style="display:block;font-size:15px;opacity:.85">A story to tap through, a soundtrack and a letter.</span>',
      '</a>'
    ].join('\n');
  }

  S.exportPage = { build: buildExportPage, navSnippet: navSnippet, cardSnippet: cardSnippet, THEME: THEME };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
