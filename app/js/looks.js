/* Sonanno looks.js
   The six looks, the card builder and the tap-through deck.
   buildSlides(model, look) -> [{type, label, html}]
   mountDeck(host, model, look, opts) -> deck controller
   Works in the pages and is inlined into exported portfolio pages. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var MOODS = {
    hopeful: { label: 'Hopeful', bpm: 96, desc: 'warm and rising', track: 'First Light' },
    driven: { label: 'Driven', bpm: 120, desc: 'steady and forward', track: 'Ignition' },
    tender: { label: 'Tender', bpm: 68, desc: 'slow and soft', track: 'Home Again' },
    restless: { label: 'Restless', bpm: 104, desc: 'moving and unsettled', track: 'Night Shift' }
  };

  var LOOKS = {
    loud: {
      name: 'Loud', short: 'Big numbers, saturated colour, cards you tap through.',
      like: 'The story-card recap that people share every December.',
      fonts: 'family=Bricolage+Grotesque:wght@500..800&family=Instrument+Sans:wght@400..700&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400',
      swatch: ['#1f2de6', '#c8ff3d', '#0b0c0e'],
      cv: { bgs: ['#1f2de6', '#c8ff3d', '#0b0c0e'], fgs: ['#ffffff', '#0b0c0e', '#f2f3f5'], accents: ['#c8ff3d', '#0b0c0e', '#c8ff3d'], muted: ['rgba(255,255,255,.82)', 'rgba(11,12,14,.78)', '#a9adb8'], display: '800 {s}px "Bricolage Grotesque", "Noto Sans", system-ui, sans-serif', body: '500 {s}px "Instrument Sans", "Noto Sans", system-ui, sans-serif', serif: 'italic 400 {s}px Newsreader, "Noto Serif", Georgia, serif', letter: '400 {s}px Newsreader, "Noto Serif", Georgia, serif' }
    },
    album: {
      name: 'Album', short: 'Your year as a record: tracks, a sleeve and liner notes.',
      like: 'A record sleeve, with the letter as the hidden last track.',
      fonts: 'family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=DM+Mono:wght@400;500&family=Instrument+Sans:wght@400..700',
      swatch: ['#14110f', '#ff6a3d', '#f3e9dc'],
      cv: { bgs: ['#14110f', '#1d1814', '#14110f'], fgs: ['#f3e9dc'], accents: ['#ff6a3d'], muted: ['#d9cdbd'], display: '600 {s}px Fraunces, "Noto Serif", Georgia, serif', body: '500 {s}px "Instrument Sans", "Noto Sans", system-ui, sans-serif', serif: '500 {s}px Fraunces, "Noto Serif", Georgia, serif', mono: '500 {s}px "DM Mono", "Noto Sans Mono", monospace', paperLetter: true }
    },
    waveform: {
      name: 'Waveform', short: 'Your year drawn as a sound wave, one bar a month.',
      like: 'An audio wave where each month is a bar and the peak is the loudest part.',
      fonts: 'family=Manrope:wght@500..800&family=DM+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400',
      swatch: ['#0a1020', '#5ce1e6', '#ffb547'],
      cv: { bgs: ['#0a1020', '#0f1830', '#0a1020'], fgs: ['#e8eef8'], accents: ['#5ce1e6'], accent2: '#ffb547', muted: ['#b7c3da'], display: '800 {s}px Manrope, "Noto Sans", system-ui, sans-serif', body: '500 {s}px Manrope, "Noto Sans", system-ui, sans-serif', serif: '400 {s}px Newsreader, "Noto Serif", Georgia, serif', mono: '500 {s}px "DM Mono", "Noto Sans Mono", monospace' }
    },
    letter: {
      name: 'Letter', short: 'Quiet and typeset. The words come first.',
      like: 'An annual letter or an essay, set in a calm serif with room to read.',
      fonts: 'family=Instrument+Serif&family=Literata:ital,opsz,wght@0,7..72,400..600;1,7..72,400&family=Instrument+Sans:wght@400..700',
      swatch: ['#f1f4f1', '#14301f', '#c9a24b'],
      cv: { bgs: ['#f1f4f1', '#e8ede9', '#f1f4f1'], fgs: ['#14301f'], accents: ['#c9a24b'], muted: ['#3d6b54'], display: '400 {s}px "Instrument Serif", "Noto Serif", Georgia, serif', body: '500 {s}px "Instrument Sans", "Noto Sans", system-ui, sans-serif', serif: '400 {s}px Literata, "Noto Serif", Georgia, serif' }
    },
    log: {
      name: 'Log', short: 'Your year as a terminal log. Made for developers.',
      like: 'A command-line printout: a prompt, a few lines, a clean exit.',
      fonts: 'family=JetBrains+Mono:wght@400;500;700',
      swatch: ['#0e1116', '#7ce38b', '#ffb547'],
      cv: { bgs: ['#0e1116', '#12161d', '#0e1116'], fgs: ['#d7dde5'], accents: ['#7ce38b'], accent2: '#ffb547', muted: ['#8b95a3'], display: '700 {s}px "JetBrains Mono", "Noto Sans Mono", monospace', body: '400 {s}px "JetBrains Mono", "Noto Sans Mono", monospace', serif: '400 {s}px "JetBrains Mono", "Noto Sans Mono", monospace', mono: '400 {s}px "JetBrains Mono", "Noto Sans Mono", monospace' }
    },
    receipt: {
      name: 'Receipt', short: 'Your year on a paper receipt. Easy to read and fun to share.',
      like: 'A shop receipt: line items, dotted leaders and a total.',
      fonts: 'family=IBM+Plex+Mono:wght@400;500;700',
      swatch: ['#f6f3ea', '#1b1a17', '#e4572e'],
      cv: { bgs: ['#f6f3ea', '#efebdf', '#f6f3ea'], fgs: ['#1b1a17'], accents: ['#e4572e'], muted: ['#6b665b'], display: '700 {s}px "IBM Plex Mono", "Noto Sans Mono", monospace', body: '400 {s}px "IBM Plex Mono", "Noto Sans Mono", monospace', serif: '400 {s}px "IBM Plex Mono", "Noto Sans Mono", monospace', mono: '500 {s}px "IBM Plex Mono", "Noto Sans Mono", monospace' }
    }
  };
  var ORDER = ['loud', 'album', 'waveform', 'letter', 'log', 'receipt'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* a QR grid ({n, rows}) as an inline svg: black modules on a white tile with the 4-module quiet zone, so any look can carry it */
  function qrSvg(qr) {
    var n = qr.n, d = '', r, c, start;
    for (r = 0; r < n; r++) {
      c = 0;
      while (c < n) {
        if (qr.rows[r].charAt(c) !== '1') { c++; continue; }
        start = c; while (c < n && qr.rows[r].charAt(c) === '1') c++;
        d += 'M' + (start + 4) + ' ' + (r + 4) + 'h' + (c - start) + 'v1h-' + (c - start) + 'z';
      }
    }
    var t = n + 8;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect width="' + t + '" height="' + t + '" fill="#fff"/><path fill="#000" d="' + d + '"/></svg>';
  }
  function tinyHash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  /* a file-path style name for the Log look: accents and dots under letters are dropped, so Ọlájídé becomes olajide, not -l-j-d- */
  function slug(w) { return String(w).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'you'; }
  function who(m) { return m.name && m.name.toLowerCase() !== 'you' ? m.name : ''; }
  function possessive(m) { var w = who(m); return w ? (/s$/i.test(w) ? w + '’' : w + '’s') : 'Your'; }
  function fontsUrl(look) {
    var ids = look && LOOKS[look] ? [look] : ORDER;
    return 'https://fonts.googleapis.com/css2?' + ids.map(function (k) { return LOOKS[k].fonts; }).join('&') + '&display=swap';
  }

  /* what the cards say, in order. The same for every look; the look decides how it is drawn. */
  function content(m) {
    var mood = MOODS[m.mood] || MOODS.hopeful;
    var c = [];
    var tracks = Math.max(m.timeline && m.timeline.length || 0, 3);
    c.push({ type: 'cover', label: 'Cover' });
    var hl = m.headline;
    if (hl) {
      c.push({ type: 'number', label: 'The number', value: hl.value, unit: hl.unit === '%' ? '' : hl.unit, pct: hl.unit === '%', sentence: hl.sentence || '', cap: 'The number that stands out' });
    } else if (m.words) {
      c.push({ type: 'number', label: 'The number', value: fmt(m.words), unit: 'words', sentence: '', cap: 'You wrote about your year' });
    }
    var ad = m.addons || {};
    if (ad.hours) c.push({ type: 'hours', label: 'Hours', value: ad.hours.value, unit: ad.hours.unit, sentence: ad.hours.sentence, cap: ad.hours.cap });
    if (m.peakEvidence === 'mentioned' && m.peakMonth !== null && m.peakMonth !== undefined) c.push({ type: 'months', label: 'Months', peak: m.peakMonth, mode: m.peakEvidence });
    if (m.wins && m.wins.length) c.push({ type: 'wins', label: 'Done', items: m.wins.slice(0, 3) });
    if (ad.shipped) c.push({ type: 'shipped', label: 'GitHub', items: ad.shipped.items, cap: ad.shipped.cap });
    if (ad.status) c.push({ type: 'status', label: 'Status', items: ad.status.items, cap: ad.status.cap });
    if (m.hard && m.hard.length) c.push({ type: 'hard', label: 'Hard', items: m.hard.slice(0, 2) });
    if (m.quote) c.push({ type: 'quote', label: 'Quote', text: m.quote.text, month: m.quote.month });
    if (m.ahead && m.ahead.length) c.push({ type: 'ahead', label: 'Next', items: m.ahead.slice(0, 2) });
    c.push({ type: 'sound', label: 'Sound', mood: mood });
    c.push({ type: 'letter', label: 'Letter', paras: m.letter || [], link: m.link || null });
    c.tracks = tracks;
    return c;
  }

  function coverCopy(m, look, nSlides) {
    var w = who(m), y = m.year, mood = MOODS[m.mood] || MOODS.hopeful;
    var base = {
      loud: { kicker: 'Your year, out loud', title: String(y), sub: possessive(m) + ' year in review' },
      album: { kicker: 'Now playing', title: String(y), sub: 'A year in ' + (nSlides - 1) + ' tracks and one letter' },
      waveform: { kicker: possessive(m) + ' ' + y + ', as sound', title: 'Your year has a sound.', sub: m.peakEvidence === 'mentioned' ? 'Each bar is a month. Taller means you wrote more.' : 'Each bar is a part of your year.' },
      letter: { kicker: y + ', a letter with sound', title: w ? 'A year, written down by ' + w + '.' : 'A year, written down.', sub: 'Made from your own words.' },
      log: { kicker: '~/' + (w ? slug(w) : 'you') + '/' + y, title: '$ review --year ' + y, sub: fmt(m.words || 0) + ' words read. ' + (function (n) { return n + (n === 1 ? ' line kept.' : ' lines kept.'); })((m.wins || []).length + (m.hard || []).length + (m.lessons || []).length) },
      receipt: { kicker: 'Receipt no. ' + String(tinyHash(String(m.words) + (m.name || '') + m.year) % 9000 + 1000), title: y + ' receipt', sub: '01 Jan to 31 Dec · ' + (w || 'You') }
    };
    return base[look] || base.loud;
  }

  function decor(look, m) {
    var bars = (m.months && m.months.length ? m.months : new Array(12).fill(0.4));
    if (look === 'album') return '<div class="sl-deco sl-disc" aria-hidden="true"><i></i></div>';
    if (look === 'waveform') return '<div class="sl-deco sl-wave" aria-hidden="true">' + bars.map(function (v, i) { return '<i style="height:' + Math.round(14 + v * 120) + 'px;--b:' + i + '"' + (m.peakMonth === i ? ' class="is-peak"' : '') + '></i>'; }).join('') + '</div>';
    if (look === 'receipt') return '<div class="sl-deco sl-code" aria-hidden="true"></div>';
    if (look === 'log') return '';
    if (look === 'letter') return '<div class="sl-deco sl-rule" aria-hidden="true"></div>';
    return '<div class="sl-deco sl-burst" aria-hidden="true"></div>';
  }

  function slideHTML(item, m, look, idx, total) {
    var mood = MOODS[m.mood] || MOODS.hopeful;
    var head = '<div class="sl-top"><span class="sl-kicker">';
    var out;
    switch (item.type) {
      case 'cover': {
        var cc = coverCopy(m, look, total);
        out = '<div class="sl-top"><span class="sl-kicker">' + esc(cc.kicker) + '</span></div>' + decor(look, m) +
          '<h2 class="sl-title sl-title--cover">' + esc(cc.title) + '</h2><p class="sl-sub">' + esc(cc.sub) + '</p>';
        break;
      }
      case 'number': case 'hours':
        out = '<div class="sl-top"><span class="sl-kicker">' + esc(item.cap) + '</span></div>' +
          '<p class="sl-num"' + (/^\d[\d,]*$/.test(String(item.value)) ? ' data-count="' + String(item.value).replace(/,/g, '') + '"' : '') + '>' + esc(item.value) + (item.pct ? '<small>%</small>' : '') + '</p>' +
          (item.unit ? '<p class="sl-unit">' + esc(item.unit) + '</p>' : '') +
          (item.sentence ? '<p class="sl-cap">' + esc(item.sentence) + '</p>' : '<p class="sl-cap">' + esc(m.source === 'details' ? 'From the details you filled in.' : 'Found in your writing.') + '</p>');
        break;
      case 'months': {
        var peak = item.peak, mentioned = item.mode === 'mentioned' && peak !== null && peak !== undefined;
        out = '<div class="sl-top"><span class="sl-kicker">' + (mentioned ? 'Your busiest month' : 'Your year, month by month') + '</span></div>' +
          (mentioned ? '<h2 class="sl-title">' + esc(MONTHS[peak]) + '</h2>' : '<h2 class="sl-title">Part by part</h2>') +
          '<div class="sl-chart" role="img" aria-label="Bars for each month of the year">' +
          m.months.map(function (v, i) { return '<i style="height:' + Math.max(6, Math.round(v * 100)) + '%;--b:' + i + '"' + (mentioned && i === peak ? ' class="is-peak"' : '') + '></i>'; }).join('') + '</div>' +
          '<div class="sl-axis" aria-hidden="true">' + 'JFMAMJJASOND'.split('').map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>' +
          '<p class="sl-cap">' + (mentioned ? 'Taller means you wrote more about that month.' : 'No months were named, so the bars are spread evenly. Add dates to see your real peak.') + '</p>';
        break;
      }
      case 'wins':
        out = '<div class="sl-top"><span class="sl-kicker">What you did</span></div><h2 class="sl-title">What you got done</h2>' +
          '<ol class="sl-list">' + item.items.map(function (t) { return '<li><span>' + esc(t) + '</span></li>'; }).join('') + '</ol>';
        break;
      case 'hard':
        out = '<div class="sl-top"><span class="sl-kicker">The hard part</span></div><h2 class="sl-title">What was hard</h2>' +
          '<ul class="sl-list sl-list--hard">' + item.items.map(function (t) { return '<li><span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' +
          '<p class="sl-cap">You wrote it down, and you are still here.</p>';
        break;
      case 'shipped': case 'status': {
        var isShip = item.type === 'shipped';
        out = '<div class="sl-top"><span class="sl-kicker">' + (isShip ? 'On GitHub' : 'What you built') + '</span></div><h2 class="sl-title">' + (isShip ? 'What you worked on' : 'Where things stand') + '</h2>' +
          '<ul class="sl-rows">' + item.items.map(function (r) { return '<li' + (r.status ? ' data-st="' + esc(r.status) + '"' : '') + '><b>' + esc(r.title) + '</b>' + (r.tag ? '<em>' + esc(r.tag) + '</em>' : '') + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</li>'; }).join('') + '</ul>' +
          (item.cap && isShip ? '<p class="sl-cap">' + esc(item.cap) + '</p>' : '');
        break;
      }
      case 'quote':
        var qw = String(item.text).split(/\s+/).filter(Boolean), qstep = Math.max(18, Math.min(55, Math.floor(1500 / Math.max(1, qw.length))));
        out = '<div class="sl-top"><span class="sl-kicker">From your writing' + (item.month !== null && item.month !== undefined ? ' · ' + esc(MONTHS[item.month]) : '') + '</span></div>' +
          '<blockquote class="sl-quote" style="--ws:' + qstep + 'ms"><p>' + qw.map(function (w, i) { return '<span class="w" style="--w:' + i + '">' + esc(w) + '</span>'; }).join(' ') + '</p></blockquote>';
        break;
      case 'ahead':
        out = '<div class="sl-top"><span class="sl-kicker">Looking ahead</span></div><h2 class="sl-title">What comes next</h2>' +
          '<ol class="sl-list">' + item.items.map(function (t) { return '<li><span>' + esc(t) + '</span></li>'; }).join('') + '</ol>';
        break;
      case 'sound':
        out = '<div class="sl-top"><span class="sl-kicker">Your soundtrack</span></div><h2 class="sl-title">' + esc(mood.label) + '</h2>' +
          '<p class="sl-cap">' + esc(mood.label) + ' is ' + esc(mood.desc) + '. The music is generated in your browser from your writing, at ' + mood.bpm + ' beats a minute. It lifts in your busiest part and fades for the letter.</p>' +
          '<div class="sl-eq" aria-hidden="true">' + [38, 72, 52, 90, 60, 82, 46, 68, 56].map(function (h, i) { return '<i style="--i:' + i + ';--h:' + h + '%"></i>'; }).join('') + '</div>' +
          '<p class="sl-track">' + esc(mood.track) + ' · ' + mood.bpm + ' bpm</p>';
        break;
      case 'letter':
        out = '<div class="sl-top"><span class="sl-kicker">' + (look === 'album' ? 'Liner notes · hidden track' : look === 'log' ? 'exit 0' : look === 'receipt' ? 'Thank you, come again' : 'One last thing') + '</span></div>' +
          '<h2 class="sl-title sl-title--letter">' + (look === 'album' ? 'A letter, unlisted' : 'A letter from your year, to you') + '</h2>' +
          '<div class="sl-letter" tabindex="0">' + (item.paras || []).map(function (p, i) {
            var safe = esc(p).replace(/\n/g, '<br>');
            return '<p style="--p:' + i + '"' + (i === 0 ? ' class="sl-salute"' : '') + '>' + safe + '</p>';
          }).join('') + '</div>' +
          (item.link ? '<div class="sl-linkrow' + (item.link.qr ? ' has-qr' : '') + '">' + (item.link.qr ? '<div class="sl-qr" role="img" aria-label="QR code that opens the full year in review">' + qrSvg(item.link.qr) + '</div>' : '') + '<a class="sl-link" href="' + esc(item.link.url) + '" target="_blank" rel="noopener noreferrer"><span>Read the full version</span><small>' + esc(item.link.host) + '</small></a></div>' : '');
        break;
    }
    if (look === 'log') {
      var d0 = 120;
      out = out.replace(/<h2 class="(sl-title[^"]*)">([^<]*)<\/h2>/g, function (_, c, t) { var n = t.length + 2; var r = '<h2 class="' + c + '" data-typed style="--n:' + n + ';--t0:' + d0 + 'ms">' + t + '</h2>'; d0 += n * 34 + 120; return r; })
        .replace(/<p class="sl-sub">([^<]*)<\/p>/, function (_, t) { return '<p class="sl-sub" data-typed style="--n:' + Math.max(8, t.length) + ';--t0:' + d0 + 'ms">' + t + '</p>'; });
    }
    return '<section class="slide s-' + item.type + '" data-type="' + item.type + '" aria-label="' + esc(item.label) + '" data-i="' + idx + '">' + out + '</section>';
  }

  function buildSlides(m, look) {
    look = LOOKS[look] ? look : 'loud';
    var items = content(m);
    return items.map(function (it, i) { return { type: it.type, label: it.label, html: slideHTML(it, m, look, i, items.length) }; });
  }

  function intensityFor(type) {
    return { cover: 0.35, number: 0.65, hours: 0.65, shipped: 0.8, status: 0.5, months: 1, wins: 0.8, hard: 0.25, quote: 0.4, ahead: 0.6, sound: 0.7, letter: 0.15 }[type] || 0.5;
  }

  function deckHTML(slides, look, opts) {
    var prog = slides.map(function () { return '<i></i>'; }).join('');
    return '<div class="deck" data-look="' + look + '" role="group" aria-roledescription="carousel" aria-label="Your year in review" tabindex="0">' +
      (opts.static ? '' : '<div class="deck-prog" aria-hidden="true">' + prog + '</div>') +
      '<div class="deck-slides">' + slides.map(function (s) { return s.html; }).join('') + '</div>' +
      (opts.static ? '' : '<button class="deck-hit deck-hit--prev" type="button" aria-label="Previous card"></button><button class="deck-hit deck-hit--next" type="button" aria-label="Next card"></button>') +
      '</div>';
  }

  function mountDeck(host, m, look, opts) {
    opts = opts || {};
    look = LOOKS[look] ? look : 'loud';
    var slides = buildSlides(m, look);
    var only = opts.only;
    if (only) slides = slides.filter(function (s) { return only.indexOf(s.type) >= 0; });
    host.innerHTML = '<div class="deck-fit">' + deckHTML(slides, look, opts) + '</div>';
    var wrap = host.querySelector('.deck-fit'), deck = host.querySelector('.deck');
    var els = [].slice.call(deck.querySelectorAll('.slide')), bars = [].slice.call(deck.querySelectorAll('.deck-prog i'));
    var idx = 0, timer = null, auto = !!opts.autoplay, interval = opts.interval || 5200, countRaf = 0;
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function countUp(slideEl) {
      cancelAnimationFrame(countRaf);
      var n = slideEl && slideEl.querySelector('.sl-num[data-count]');
      if (!n || reduce) return;
      if (n._orig === undefined) n._orig = n.firstChild ? n.firstChild.nodeValue || '' : ''; // the count is interrupted when a card is left early, so remember the finished text
      var end = parseInt(n.getAttribute('data-count'), 10), withCommas = /,/.test(n._orig);
      if (!isFinite(end) || end < 10) return;
      var small = n.querySelector('small'), t0 = null, dur = 1000, delay = 280;
      function txt(v) { var x = String(v); return withCommas ? x.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : x; }
      n.firstChild.nodeValue = txt(0);
      function step(ts) {
        if (t0 === null) t0 = ts;
        var t = Math.max(0, Math.min(1, (ts - t0 - delay) / dur)), e = 1 - Math.pow(1 - t, 3);
        n.firstChild.nodeValue = txt(Math.round(end * e));
        if (t < 1) countRaf = requestAnimationFrame(step); else n.firstChild.nodeValue = txt(end);
      }
      countRaf = requestAnimationFrame(step);
    }
    var api = { slides: slides, get index() { return idx; }, el: deck };

    function letterMore(el) {
      var l = el.querySelector('.sl-letter'); if (!l) return;
      var upd = function () { l.classList.toggle('has-more', l.scrollTop + l.clientHeight < l.scrollHeight - 6); };
      if (!l._mx) { l._mx = true; l.addEventListener('scroll', upd, { passive: true }); }
      upd();
    }
    function fit() {
      var w = wrap.clientWidth || 360, h = opts.maxHeight || Infinity;
      var s = Math.min(w / 360, h / 640);
      if (!isFinite(s) || s <= 0) s = 1;
      deck.style.transform = 'scale(' + s + ')';
      deck.style.marginLeft = Math.max(0, (w - 360 * s) / 2) + 'px';
      wrap.style.height = Math.round(640 * s) + 'px';
    }
    function schedule() {
      clearTimeout(timer);
      if (!auto) return;
      var t = slides[idx] && slides[idx].type;
      if (t === 'letter' || idx >= els.length - 1) return;
      timer = setTimeout(function () { go(idx + 1, true); }, interval);
    }
    function go(i, fromTimer) {
      i = Math.max(0, Math.min(els.length - 1, i));
      idx = i;
      els.forEach(function (el, k) { el.classList.toggle('is-on', k === i); el.classList.toggle('is-past', k < i); el.setAttribute('aria-hidden', k === i ? 'false' : 'true'); if (k !== i) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
      bars.forEach(function (b, k) { b.className = k < i ? 'is-done' : (k === i ? (auto && slides[i].type !== 'letter' ? 'is-now' : 'is-done') : ''); if (k === i) { b.style.setProperty('--dur', interval + 'ms'); } });
      deck.setAttribute('data-slide', slides[i].type);
      countUp(els[i]);
      letterMore(els[i]);
      var prev = deck.querySelector('.deck-hit--prev'), next = deck.querySelector('.deck-hit--next');
      if (prev) prev.hidden = i === 0 || slides[i].type === 'letter';
      if (next) next.hidden = i === els.length - 1 || slides[i].type === 'letter';
      if (opts.onChange) opts.onChange(i, slides[i], slides.length);
      schedule();
    }
    api.go = function (i) { go(i); };
    api.next = function () { go(idx + 1); };
    api.prev = function () { go(idx - 1); };
    api.setAuto = function (on) { auto = !!on; go(idx); };
    api.fit = fit;
    api.setPlaying = function (on) { deck.classList.toggle('is-playing', !!on); };
    api.destroy = function () { clearTimeout(timer); cancelAnimationFrame(countRaf); if (ro) ro.disconnect(); window.removeEventListener('resize', fit); };

    var hp = deck.querySelector('.deck-hit--prev'), hn = deck.querySelector('.deck-hit--next');
    if (hp) hp.addEventListener('click', api.prev);
    if (hn) hn.addEventListener('click', api.next);
    deck.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); api.next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); api.prev(); }
    });
    var sx = null;
    deck.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    deck.addEventListener('pointerup', function (e) {
      if (sx === null) return; var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 48) { if (dx < 0) api.next(); else api.prev(); }
    });
    var ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(fit); ro.observe(wrap); }
    window.addEventListener('resize', fit);
    fit();
    go(opts.start || 0);
    return api;
  }

  /* a still of one card, for the gallery */
  function stillHTML(m, look, type) {
    var slides = buildSlides(m, look).filter(function (s) { return s.type === type; });
    if (!slides.length) slides = buildSlides(m, look).slice(0, 1);
    var html = slides[0].html.replace('class="slide ', 'class="slide is-on ');
    return '<div class="deck-fit"><div class="deck deck--still" aria-hidden="true" data-look="' + look + '" data-slide="' + type + '"><div class="deck-slides">' + html + '</div></div></div>';
  }
  function fitStills(scope) {
    [].forEach.call((scope || document).querySelectorAll('.deck-fit'), function (wrap) {
      var deck = wrap.firstElementChild; if (!deck) return;
      var w = wrap.clientWidth || 360, s = w / 360;
      deck.style.transform = 'scale(' + s + ')'; wrap.style.height = Math.round(640 * s) + 'px';
    });
  }

  /* plain text of the whole review, for the page's text version and for sharing */
  function textOf(m) {
    var out = [];
    out.push(m.year + ' in review' + (who(m) ? ' · ' + who(m) : ''));
    if (m.headline) out.push('The number that stands out: ' + m.headline.value + (m.headline.unit ? ' ' + m.headline.unit : ''));
    if (m.peakMonth !== null && m.peakMonth !== undefined && m.peakEvidence === 'mentioned') out.push('Busiest month: ' + MONTHS[m.peakMonth]);
    var ad = m.addons || {};
    if (ad.hours) out.push('Coding hours: ' + ad.hours.value + ' (' + ad.hours.sentence + ')');
    if (ad.shipped) out.push('On GitHub (' + ad.shipped.cap + '):\n- ' + ad.shipped.items.map(function (r) { return r.title + (r.tag ? ' (' + r.tag + ')' : '') + (r.url ? ': ' + r.url : ''); }).join('\n- '));
    if (ad.status) out.push('Where things stand:\n- ' + ad.status.items.map(function (r) { return r.title + ', ' + r.tag.toLowerCase() + (r.sub ? ': ' + r.sub : '') + (r.url ? ' ' + r.url : ''); }).join('\n- '));
    if (m.wins && m.wins.length) out.push('What you got done:\n- ' + m.wins.join('\n- '));
    if (m.hard && m.hard.length) out.push('What was hard:\n- ' + m.hard.join('\n- '));
    if (m.lessons && m.lessons.length) out.push('What you learned:\n- ' + m.lessons.join('\n- '));
    if (m.ahead && m.ahead.length) out.push('What comes next:\n- ' + m.ahead.join('\n- '));
    out.push((m.letter || []).join('\n\n'));
    if (m.link) out.push('Read the full version: ' + m.link.url);
    return out.join('\n\n');
  }

  S.LOOKS = LOOKS; S.LOOK_ORDER = ORDER; S.MOODS = MOODS;
  S.buildSlides = buildSlides; S.mountDeck = mountDeck; S.stillHTML = stillHTML; S.fitStills = fitStills;
  S.deckContent = content; S.tinyHash = tinyHash; S.intensityFor = intensityFor; S.fontsUrl = fontsUrl; S.textOf = textOf; S.esc = esc; S.slug = slug; S.qrSvg = qrSvg;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
