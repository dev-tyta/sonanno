/* Sonanno review.js
   One person's year as plain data: what they answered, which cards that makes, in what order and for how long.
   Nothing here draws anything. Saved in this browser; Studio also sends `forServer(r)` to the server once someone signs in. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});
  var KEY = 'sonanno:v2', mem = null;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var KINDS = ['done', 'best', 'hard', 'who', 'learned', 'next'];
  var QUIET = 'Rather not say', SERIOUS = /lost someone|health/i;
  var LIMITS = { word: 14, title: 60, text: 160, done: 5, who: 3 };
  var ADDONS = ['list', 'github', 'hours', 'moves'];

  function yearFor(d) { return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; }
  /* rev: the server's copy this one started from. letter: the server's letter, kept to show it. sound: { own, at } for a song on this device */
  function blank(d) { return { year: yearFor(d || new Date()), name: '', word: '', months: null, best: null, low: null, lines: [], addons: [], look: 'record', full_url: '', track: '', rev: 0, letter: null, sound: { own: false, at: 0 } }; }

  /* the best and lowest month: the one the person picked, else the earliest. null when the months say nothing */
  function peaks(r) {
    var m = r.months; if (!m) return null;
    var hi = Math.max.apply(null, m), lo = Math.min.apply(null, m); if (hi === lo) return null;
    return { best: r.best === null ? m.indexOf(hi) : r.best, low: r.low === null ? m.indexOf(lo) : r.low };
  }

  function questions(r) {
    var p = peaks(r);
    return [
      { id: 'word', tap: true, ask: 'One word for your ' + r.year + '?', chips: ['Stubborn', 'Heavy', 'Lucky', 'Slow', 'Loud', 'New', 'Brave'] },
      { id: 'months', tap: true, ask: 'How did each month feel?' },
      { id: 'done', ask: 'What did you finish?', chips: ['A project', 'A course', 'A painting', 'A move', 'A habit', 'A hard thing'], more: 'How did it feel? One line is plenty.', max: LIMITS.done },
      { id: 'best', ask: p ? MONTHS[p.best] + ' was your best month. What happened?' : 'What was the best part?', chips: ['New job', 'Good news', 'A trip', 'Met someone'], more: 'Say a bit more, if you want.', max: 1 },
      { id: 'hard', many: true, ask: p ? MONTHS[p.low] + ' was the lowest. What was hard?' : 'What was hard?', chips: ['Tired', 'Work', 'Money', 'Health', 'Lost someone', QUIET], more: 'In your own words, if you want.', max: 1 },
      { id: 'who', ask: 'Who was there for you?', chips: ['Mum', 'Dad', 'A friend', 'My partner', 'My team', 'Just me'], more: 'What did they do?', max: LIMITS.who },
      { id: 'next', many: true, tap: true, ask: 'What do you want more of next year?', chips: ['Making things', 'Friends', 'Rest', 'Travel', 'Money', 'Quiet'], more: 'Anything to add?', max: 1 }
    ];
  }

  function join(a, b) { return !a ? b : !b ? a : a + (/[.!?…]$/.test(a) ? ' ' : '. ') + b; }

  /* the cards, in the order they play. A card exists only when there are words for it */
  function toCards(r) {
    var p = peaks(r), out = [{ type: 'cover' }];
    if (p) out.push({ type: 'months' });
    var photos = r.photos || {};
    function each(kind, make) {
      r.lines.forEach(function (l) {
        if (l.kind !== kind || !(l.title || l.text)) return;
        var c = make(l); if (!c) return;
        out.push(c);
        if (l.photo && photos[l.photo]) out.push({ type: 'photo', src: photos[l.photo], title: c.n ? c.n + ' ' + c.title : l.title || c.title });
      });
    }
    each('done', function (l) {
      var m = /^(\d[\d,.]*)\s+(\S.*)$/.exec(l.title), n = m && !/^(19|20)\d\d$/.test(m[1]) ? m[1] : '';
      return { type: 'done', n: n, title: n ? m[2] : l.title || l.text, text: l.title ? l.text : '' };
    });
    each('best', function (l) { return { type: 'best', title: p ? MONTHS[p.best] : 'The best part', text: join(l.title, l.text) }; });
    each('hard', function (l) {
      if (l.title.indexOf(QUIET) >= 0) return null;
      return { type: 'hard', title: p ? MONTHS[p.low] : 'The hard part', text: l.text || l.title, serious: !!l.loss || SERIOUS.test(l.title) };
    });
    each('who', function (l) { return { type: 'who', title: l.title || 'Someone', text: l.text }; });
    each('learned', function (l) { return { type: 'learned', title: 'What I learned', items: [], text: join(l.title, l.text) }; });
    r.addons.forEach(function (a) { if (a.items.length) out.push({ type: 'list', title: a.title, items: a.items }); });
    each('next', function (l) { return { type: 'next', title: 'More, next year', items: l.title ? l.title.split(', ') : [], text: l.text }; });
    var q = quote(r);
    if (q) out.push({ type: 'quote', title: q.letter ? 'From your letter' : 'In your words', items: [], text: '“' + q.text + '”\nWith you, your ' + r.year + '.' });
    var song = r.track && S.tracks && S.tracks.find(r.track) && !(r.sound && r.sound.own);
    out.push({ type: 'end', title: 'That was ' + r.year + '.', credit: song ? S.tracks.short(S.tracks.find(r.track)) : '' });
    var link = r.full_url && normalizeLink(r.full_url);
    if (link && !link.error) out.push({ type: 'qr', title: 'Read the whole year', url: link.url, host: link.host });
    return out;
  }

  /* one line of the person's own words for the end: one the letter quoted, else the best part. Never a hard or quiet line */
  function quote(r) {
    var L = r.letter;
    if (L && !L.old && L.paragraphs) {
      var kept = L.paragraphs.filter(function (_, i) { return !L.keep || L.keep.indexOf(i) >= 0; }).join(' ');
      var m = /[“"]([^”"]{12,140})[”"]/.exec(kept);
      if (m) return { text: m[1].trim(), letter: true };
    }
    var best = r.lines.filter(function (l) { return l.kind === 'best' && (l.text || l.title); })[0];
    return best ? { text: best.text || best.title, letter: false } : null;
  }

  /* a link someone typed, made safe: {url, host}, null for none, {error: true} for one we won't use */
  function normalizeLink(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(s) && !/^https?:/i.test(s)) return { error: true };
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    var u;
    try { u = new URL(s); } catch (e) { return { error: true }; }
    if (!/^https?:$/.test(u.protocol) || !u.hostname || u.hostname.indexOf('.') < 0 || u.username || u.password || u.href.length > 220) return { error: true };
    return { url: u.href, host: u.hostname.replace(/^www\./, '') };
  }

  /* how loud the music is on a card: as loud as the month it is about. at: 0 to 1 through the card */
  function loud(r, card, at) {
    var m = r.months, p = peaks(r); if (!m) return 0.5;
    if (card.type === 'months') return m[Math.min(11, Math.floor((at || 0) * 12))] / 10;
    if (card.type === 'best') return p ? m[p.best] / 10 : 0.9;
    if (card.type === 'hard') return p ? m[p.low] / 20 : 0.1;
    return card.type === 'end' || card.type === 'quote' || card.type === 'qr' ? 0.2 : card.type === 'cover' ? 0.4 : 0.6;
  }
  /* the same answers always make the same tune */
  function seed(r) { var n = 7, t = JSON.stringify([r.word, r.months, r.lines.map(function (l) { return [l.kind, l.title, l.text]; })]); for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) >>> 0; return n; }

  function seconds(count) { return count > 10 ? 60 / count : 6; }

  /* which of the four tunes fits: low all year, climbing, up and down, or none of those */
  function mood(m) {
    if (!m) return 'hopeful';
    function avg(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
    if (avg(m) < 4.5) return 'tender';
    if (avg(m.slice(8)) - avg(m.slice(0, 4)) >= 2) return 'driven';
    return avg(m.slice(1).map(function (v, i) { return Math.abs(v - m[i]); })) >= 2.5 ? 'restless' : 'hopeful';
  }

  function str(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
  function month(v) { return Number.isInteger(v) && v >= 0 && v < 12 ? v : null; }
  /* storage can hold anything, so only known fields of the right kind come back */
  function clean(o) {
    var b = blank(); if (!o || typeof o !== 'object') return b;
    if (Number.isInteger(o.year) && o.year > 1999 && o.year < 2101) b.year = o.year;
    b.name = str(o.name, 40); b.word = str(o.word, LIMITS.word); b.look = str(o.look, 20) || b.look; b.best = month(o.best); b.low = month(o.low);
    if (Array.isArray(o.months) && o.months.length === 12 && o.months.every(function (v) { return v >= 1 && v <= 10; })) b.months = o.months.slice();
    if (Array.isArray(o.lines)) b.lines = o.lines.filter(function (l) { return l && KINDS.indexOf(l.kind) >= 0; }).slice(0, 40).map(function (l) {
      var x = { kind: l.kind, title: str(l.title, LIMITS.title), text: str(l.text, LIMITS.text) };
      if (/^[a-z0-9]{1,16}$/.test(l.photo)) x.photo = l.photo;
      if (l.pasted) x.pasted = true;
      if (l.loss && l.kind === 'hard') x.loss = true;
      return x;
    });
    if (Array.isArray(o.addons)) b.addons = o.addons.filter(function (a) { return a && Array.isArray(a.items); }).slice(0, 50).map(function (a) {
      var x = { type: ADDONS.indexOf(a.type) >= 0 ? a.type : 'list', title: str(a.title, 60), items: a.items.slice(0, 12).map(function (i) { return { t: str(i && i.t, 80), v: str(i && i.v, 20) }; }) };
      if (a.from_file) x.from_file = true;
      return x;
    });
    var link = normalizeLink(o.full_url); if (link && !link.error) b.full_url = link.url;
    if (/^[a-z0-9-]{1,40}$/.test(o.track)) b.track = o.track;
    if (Number.isInteger(o.rev) && o.rev > 0) b.rev = o.rev;
    if (o.letter && Array.isArray(o.letter.paragraphs)) b.letter = { paragraphs: o.letter.paragraphs.map(function (p) { return str(p, 2000); }), keep: Array.isArray(o.letter.keep) ? o.letter.keep.filter(Number.isInteger) : [], old: !!o.letter.old };
    if (o.sound && typeof o.sound === 'object') b.sound = { own: !!o.sound.own, at: Math.max(0, Math.min(3600, +o.sound.at || 0)) };
    return b;
  }
  function load() {
    if (!mem) { try { mem = clean(JSON.parse(root.localStorage.getItem(KEY))); } catch (e) { mem = blank(); } }
    return JSON.parse(JSON.stringify(mem));
  }
  function save(r) {
    mem = clean(r);
    try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* private mode or full: keep going in memory */ }
  }
  /* what the server keeps: the answers, not this device's song, letter copy or revision */
  function forServer(r) {
    return { word: r.word, months: r.months, best: r.best, low: r.low, lines: r.lines, addons: r.addons, look: r.look, full_url: r.full_url, track: r.track };
  }
  function clear() { mem = null; try { root.localStorage.removeItem(KEY); } catch (e) { /* nothing to remove */ } }

  var SAMPLE = {
    year: 2026, name: 'Kemi', word: 'Stubborn', months: [4, 3, 5, 6, 7, 9, 7, 1, 3, 6, 8, 7], best: null, low: null, look: 'record',
    lines: [
      { kind: 'done', title: '4 small canvases', text: 'They are not good, but I loved making them.' },
      { kind: 'best', title: 'I got promoted to team lead', text: 'I could not stop smiling for a week.' },
      { kind: 'hard', title: 'Tired', text: 'I was tired all the time and I doubted myself.' },
      { kind: 'who', title: 'Mum', text: 'We cooked together every Sunday.' },
      { kind: 'next', title: 'Making things, Friends', text: 'Paint more. Call my friends more often.' }
    ],
    addons: [{ title: 'Three books', items: [{ t: 'Americanah', v: '' }, { t: 'Stay With Me', v: '' }, { t: 'Half of a Yellow Sun', v: '' }] }]
  };

  S.review = { MONTHS: MONTHS, LIMITS: LIMITS, SAMPLE: SAMPLE, yearFor: yearFor, blank: blank, peaks: peaks, questions: questions, toCards: toCards, quote: quote, loud: loud, seed: seed, seconds: seconds, mood: mood, load: load, save: save, clear: clear, clean: clean, forServer: forServer, normalizeLink: normalizeLink, KINDS: KINDS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
