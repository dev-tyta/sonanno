/* Sonanno analyze.js
   Reads a pasted writing (or a few filled-in details) and returns a model of the year:
   months, numbers, wins, hard moments, lessons, a quote and a closing letter.
   Everything runs in the browser. Nothing is uploaded. No AI is involved: the letter is
   assembled from your own sentences and a few plain templates. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var ABBR = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  var MONTH_RE = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?/gi;
  var MAY_OK = /(?:\b(?:in|of|until|since|by|early|late|mid|from|to|through|during|last|next)\s+|^|[\n(,:-]\s*)May\b|\bMay\s+\d|\d\s+May\b/;

  var WIN = /\b(shipped|launched|finished|completed|won|published|released|built|started|created|founded|passed|graduated|promoted|hired|earned|landed|secured|delivered|presented|spoke|joined|ran|wrote|reached|hit|opened|finally|proud|achiev\w+|accepted|awarded|received|signed|got|made|learned|learnt|moved|began|trained|sold|raised|grew|completed|submitted|defended|organi[sz]ed|taught|mentored|visited|travel(?:l)?ed|saved|paid off|ticked off)\b/i;
  var WIN_STRONG = /\b(shipped|launched|finished|completed|won|published|released|graduated|promoted|founded|landed|passed|earned|awarded|accepted|submitted|defended|proud|paid off)\b/i;
  var HARD = /\b(hard|hardest|difficult|struggl\w+|burn(?:ed|t)?[ -]?out|burnout|lost|failed|failure|rejected|rejection|tired|exhaust\w+|anxious|anxiety|overwhelm\w+|stuck|quit|laid off|fired|broke|broken|grief|sick|ill|rough|tough|lonely|doubt\w*|stress\w*|worst|scary|scared|setback|mistake|regret\w*|painful|pain|heavy|dark)\b/i;
  var LESSON = /\b(learn(?:ed|t)?|realis\w+|realiz\w+|lesson|taught me|i now|understood|discovered|turns out|noticed|figured out|what mattered|matters?|mattered|reminded)\b/i;
  var AHEAD = /\b(next year|in 20\d\d,? (?:i|we)|(?:i|we)(?:'ll| will| want to| plan to| hope to| am going to|'m going to| intend to| aim to)|my goals?|resolution|going to|plan to|hope to|want to|aim to)\b/i;

  var MOOD_WORDS = {
    hopeful: /\b(hope\w*|excit\w+|grateful|thankful|new|start(?:ed|ing)?|grow\w*|possible|proud|bright|begin\w*|began|open\w*|learn\w*|joy\w*|happy|lucky|dream\w*|better)\b/gi,
    driven: /\b(ship\w*|built|build\w*|work(?:ed|ing)?|goal\w*|launch\w*|deadline\w*|hustle|focus\w*|push\w*|pushed|deliver\w*|finish\w*|target\w*|promot\w+|career|client\w*|sprint\w*|grind\w*)\b/gi,
    tender: /\b(miss\w*|love\w*|family|friend\w*|mum|mom|dad|sister|brother|home|heal\w*|gentle|kind\w*|care\w*|rest\w*|quiet|soft\w*|slow\w*|grief|memor\w+|together)\b/gi,
    restless: /\b(tired|restless|anxious|chang\w+|moved|move|quit|unsure|stuck|lost|uncertain|trying|searching|wander\w*|late|sleep\w*|overwhelm\w*|rush\w*|scatter\w*|doubt\w*)\b/gi
  };

  var STOP = /^(of|in|and|to|on|for|at|the|a|an|i|we|my|our|it|is|was|were|that|this|with|from|by|as|but|or|so|then|when|while|than|if|be|been|are|had|has|have|do|did|not|no|just|about|into|over|after|before|since|until|up|out|off|more|most|some|all|any|each|every|many|much|few|other|another|per|only|also|even|still|really|very|too|you|your|he|she|they|them|their|his|her|its|without|within|during|because|though|now|today|later|again|already|ago|together|there|here|back|away|old|young|long|late|early|ever|never|always|often|soon|well|ok|okay|yet)$/i;

  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function words(s) { var m = s.match(/[A-Za-z0-9À-ɏ'’-]+/g); return m ? m.length : 0; }
  function clean(s) {
    return s.replace(/[*_`#>]+/g, '').replace(/\[(.*?)\]\(.*?\)/g, '$1').replace(/\s+/g, ' ').trim();
  }
  function seedHash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function trim(s, max) {
    s = clean(s).replace(/^(and|but|so|then|also|anyway|well|because)\s+/i, '');
    s = cap(s);
    if (s.length > max) {
      var cut = s.slice(0, max);
      var k = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf(' - '), cut.lastIndexOf('; '));
      if (k < max * 0.55) k = cut.lastIndexOf(' ');
      s = cut.slice(0, k > 0 ? k : max).replace(/[,;:\-\s]+$/, '') + '…';
    }
    if (!/[.!?…"”)]$/.test(s)) s += '.';
    return s;
  }

  function stripLabel(p) {
    var m = p.match(/^([A-Z][A-Za-z'’ ]{2,34}):\s+(.{12,})$/);
    if (m && m[1].split(' ').length <= 6 && !/\d/.test(m[1])) return m[2];
    return p;
  }

  /* month indexes named in a sentence */
  function monthsIn(sent) {
    var out = [], m;
    MONTH_RE.lastIndex = 0;
    while ((m = MONTH_RE.exec(sent))) {
      var tok = m[1].toLowerCase();
      var idx = ABBR.indexOf(tok.slice(0, 3));
      if (idx < 0) continue;
      if (idx === 4 && tok === 'may' && !MAY_OK.test(sent.slice(Math.max(0, m.index - 12), m.index + 8))) continue;
      out.push(idx);
    }
    var iso = sent.match(/\b20\d\d-(0[1-9]|1[0-2])-\d\d\b/g);
    if (iso) iso.forEach(function (d) { out.push(parseInt(d.slice(5, 7), 10) - 1); });
    return out;
  }

  /* split into paragraphs, then sentences */
  function segment(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var items = []; // {text, para, heading}
    var para = 0, buf = [];
    function flush() {
      if (!buf.length) return;
      var joined = buf.join(' ');
      var parts = joined.split(/(?<=[.!?])\s+(?=[A-Z0-9“"'(‘])/);
      parts.forEach(function (p) { p = stripLabel(clean(p)); if (p) items.push({ text: p, para: para }); });
      buf = [];
    }
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) { flush(); para++; return; }
      var bullet = /^([-*•]|\d+[.)])\s+/.test(line);
      var headingLike = line.length <= 48 && !/[.!?]$/.test(line) && monthsIn(line).length > 0 && words(line) <= 7;
      if (headingLike) { flush(); items.push({ text: clean(line.replace(/^#+\s*/, '')), para: para, heading: true, months: monthsIn(line) }); para++; return; }
      if (/^#{1,6}\s+/.test(line)) { flush(); para++; return; }
      if (bullet) { flush(); items.push({ text: stripLabel(clean(line.replace(/^([-*•]|\d+[.)])\s+/, ''))), para: para, bullet: true }); return; }
      buf.push(line);
    });
    flush();
    return items;
  }

  function pickYear(text, fallback) {
    var counts = {}, m, re = /\b(20[1-4]\d)\b/g, now = new Date().getFullYear();
    while ((m = re.exec(text))) { var y = +m[1]; if (y <= now + 1) counts[y] = (counts[y] || 0) + 1; }
    var best = fallback || now, bc = 0;
    Object.keys(counts).forEach(function (y) { if (counts[y] > bc) { bc = counts[y]; best = +y; } });
    return best;
  }

  function extractNumbers(items, year) {
    var out = [];
    var re = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(\s?[kKmM]\b)?(\s?%)?\s*([A-Za-z][A-Za-z'’-]*(?:\s[A-Za-z][A-Za-z'’-]*)?)?/g;
    items.forEach(function (it) {
      if (it.heading) return;
      var s = it.text, m;
      re.lastIndex = 0;
      while ((m = re.exec(s))) {
        var raw = m[1], val = parseFloat(raw.replace(/,/g, ''));
        var after = s.slice(m.index + m[0].length, m.index + m[0].length + 3);
        var before = s.slice(Math.max(0, m.index - 6), m.index);
        if (/[:/]\d?$/.test(before) || /^[:/]\d/.test(after)) continue; // times, ratios, dates
        if (/\d(?:st|nd|rd|th)\b/i.test(m[0])) continue;
        if (val >= 1900 && val <= 2100 && !m[3] && (!m[4] || STOP.test(m[4].split(' ')[0]))) continue; // a year
        if (/^(am|pm)$/i.test(m[4] || '')) continue;
        var mult = m[2] ? (/k/i.test(m[2]) ? 1000 : 1000000) : 1;
        var shown = raw + (m[2] ? m[2].trim() : '');
        var unit = '';
        if (m[3]) unit = '%';
        else if (m[4]) {
          var w = m[4].split(/\s+/);
          while (w.length && STOP.test(w[w.length - 1])) w.pop();
          if (w.length && !STOP.test(w[0])) unit = w.join(' ').toLowerCase();
        }
        if (monthsIn(m[0]).length) continue; // "14 March"
        if (!unit && val < 100) continue;
        var score = Math.log10(val * mult + 1) + (unit ? 1 : 0) + (WIN.test(s) ? 0.4 : 0) + (unit === '%' ? 0.3 : 0);
        out.push({ value: shown, raw: val * mult, unit: unit, sentence: s, score: score });
      }
    });
    out.sort(function (a, b) { return b.score - a.score; });
    var seen = {}, res = [];
    out.forEach(function (n) {
      var k = n.unit || n.value;
      if (seen[k]) return; seen[k] = 1; res.push(n);
    });
    return res.slice(0, 4);
  }

  function classify(sent) {
    var s = sent, w = words(s);
    var sc = { hard: 0, ahead: 0, lesson: 0, win: 0 };
    var h = s.match(new RegExp(HARD.source, 'gi')); if (h) sc.hard = h.length * 1.4;
    if (AHEAD.test(s)) sc.ahead = 2;
    var l = s.match(new RegExp(LESSON.source, 'gi')); if (l) sc.lesson = l.length * 1.5;
    var wn = s.match(new RegExp(WIN.source, 'gi')); if (wn) sc.win = wn.length * 1.0 + (WIN_STRONG.test(s) ? 1.5 : 0);
    if (/\b(i|we|my|our)\b/i.test(s)) { sc.win += 0.5; sc.hard += 0.3; sc.lesson += 0.3; }
    if (/\d/.test(s)) sc.win += 0.4;
    var quality = (w >= 6 && w <= 30) ? 0.6 : (w > 30 ? -0.4 : -1);
    if (w < 9 && /\b(that|this|it|you)\b[.!?]?$/i.test(s)) quality -= 1.6;
    Object.keys(sc).forEach(function (k) { if (sc[k] > 0) sc[k] += quality; });
    return sc;
  }

  function detectMood(text) {
    var best = 'hopeful', bv = -1;
    ['hopeful', 'driven', 'tender', 'restless'].forEach(function (k) {
      var m = text.match(MOOD_WORDS[k]); var c = m ? m.length : 0;
      if (c > bv) { bv = c; best = k; }
    });
    return best;
  }

  function assignMonths(items) {
    var weight = new Array(12).fill(0), assigned = new Array(items.length).fill(null);
    var cur = null, lastPara = -1;
    items.forEach(function (it, i) {
      if (it.heading) { cur = it.months[0]; lastPara = it.para + 1; assigned[i] = null; return; }
      var ms = monthsIn(it.text);
      if (ms.length) { assigned[i] = ms[0]; cur = ms[ms.length - 1]; lastPara = it.para; }
      else if (cur !== null && (it.para === lastPara || it.para === lastPara + 0)) assigned[i] = cur;
      if (assigned[i] !== null) weight[assigned[i]] += words(it.text);
    });
    return { weight: weight, assigned: assigned };
  }

  function evenSpread(items) {
    var weight = new Array(12).fill(0), assigned = new Array(items.length).fill(null);
    var total = items.reduce(function (a, it) { return a + (it.heading ? 0 : words(it.text)); }, 0) || 1;
    var run = 0;
    items.forEach(function (it, i) {
      if (it.heading) return;
      var w = words(it.text);
      var mid = (run + w / 2) / total;
      var m = Math.min(11, Math.floor(mid * 12));
      assigned[i] = m; weight[m] += w; run += w;
    });
    return { weight: weight, assigned: assigned };
  }

  function pickTop(arr, n) { return arr.sort(function (a, b) { return b.score - a.score; }).slice(0, n); }

  function composeLetter(m) {
    var who = m.name && m.name.toLowerCase() !== 'you' ? m.name : 'you';
    var P = [];
    var q = function (s) { return '“' + s.replace(/\s+$/, '') + '”'; };
    P.push('Dear ' + who + ',');
    var open = {
      hopeful: 'This was a year of starting things, and you wrote it down.',
      driven: 'This was a year of doing, and you kept a record of it.',
      tender: 'This was a year you felt deeply, and you were honest about it on the page.',
      restless: 'This was a year that kept moving, and you kept writing through it.'
    }[m.mood];
    P.push(open + (m.words >= 30 ? ' It came to ' + fmt(m.words) + ' words.' : ''));
    if (m.wins.length === 1) P.push('Here is what you said you did: ' + q(m.wins[0]) + ' That counts.');
    else if (m.wins.length > 1) P.push('Here is some of what you said you did: ' + q(m.wins[0]) + ' ' + q(m.wins[1]) + (m.wins[2] ? ' ' + q(m.wins[2]) : '') + ' Those are real things, and you did them.');
    if (m.peakMonth !== null && m.peakEvidence === 'mentioned') {
      P.push('Look at ' + MONTHS[m.peakMonth] + '. You wrote more about it than any other month. That is where your year was loudest.');
    }
    if (m.hard.length) P.push('You were honest about the hard parts too: ' + q(m.hard[0]) + ' You wrote it down, and you are still here. That counts.');
    if (m.lessons.length) P.push('You also learned something along the way: ' + q(m.lessons[0]));
    if (m.ahead.length) P.push('Looking ahead, you said: ' + q(m.ahead[0]) + ' Hold on to that.');
    var close = {
      hopeful: 'Keep going, and rest a little more than you think you should.',
      driven: 'Keep building. And stop now and then to notice what you have already built.',
      tender: 'Be as kind to yourself as you were to the people in these pages.',
      restless: 'You do not need to have it all worked out. Keep moving, and keep writing it down.'
    }[m.mood];
    P.push(close);
    P.push('With you,\nYour ' + m.year);
    return P;
  }

  function timeline(items, assigned, mode, scored) {
    var byMonth = {};
    items.forEach(function (it, i) {
      if (it.heading || assigned[i] === null) return;
      var sc = scored[i];
      var best = Math.max(sc.win, sc.hard, sc.lesson, sc.ahead, 0) + (words(it.text) >= 5 && words(it.text) <= 28 ? 0.5 : 0);
      var cur = byMonth[assigned[i]];
      if (!cur || best > cur.score) byMonth[assigned[i]] = { m: assigned[i], text: trim(it.text, 90), score: best };
    });
    var arr = Object.keys(byMonth).map(function (k) { return byMonth[k]; }).sort(function (a, b) { return a.m - b.m; });
    if (arr.length > 8) { arr = arr.sort(function (a, b) { return b.score - a.score; }).slice(0, 8).sort(function (a, b) { return a.m - b.m; }); }
    return arr.map(function (e, i) {
      return { m: e.m, label: mode === 'mentioned' ? MONTHS[e.m] : 'Part ' + (i + 1), text: e.text };
    });
  }

  /* main: analyze(text, {name, year, mood}) */
  function analyze(text, opts) {
    opts = opts || {};
    var raw = String(text || '');
    var items = segment(raw);
    var sentCount = items.filter(function (i) { return !i.heading; }).length;
    var total = words(raw);
    var year = opts.year || pickYear(raw, null);
    var model = {
      source: 'writing', year: year, name: (opts.name || '').trim() || 'you', words: total, sentences: sentCount,
      mood: opts.mood || detectMood(raw), moodAuto: !opts.mood
    };
    if (total < 25 || sentCount < 2) {
      model.needsMore = true;
      model.wins = []; model.hard = []; model.lessons = []; model.ahead = []; model.numbers = [];
      model.months = new Array(12).fill(0); model.peakMonth = null; model.peakEvidence = 'spread';
      model.timeline = []; model.quote = null; model.headline = null; model.letter = [];
      return model;
    }
    var am = assignMonths(items);
    var assignedWords = am.weight.reduce(function (a, b) { return a + b; }, 0);
    var distinct = am.weight.filter(function (w) { return w > 0; }).length;
    var mode = 'mentioned';
    if (distinct < 2 || assignedWords < total * 0.15) { am = evenSpread(items); mode = 'spread'; }
    var max = Math.max.apply(null, am.weight) || 1;
    model.months = am.weight.map(function (w) { return Math.round((w / max) * 100) / 100; });
    model.monthWords = am.weight;
    model.peakMonth = mode === 'mentioned' ? am.weight.indexOf(max) : null;
    model.peakEvidence = mode;
    // classify
    var scored = items.map(function (it) { return it.heading ? { hard: 0, ahead: 0, lesson: 0, win: 0 } : classify(it.text); });
    var buckets = { hard: [], ahead: [], lesson: [], win: [] };
    var order = ['hard', 'ahead', 'lesson', 'win'];
    items.forEach(function (it, i) {
      if (it.heading) return;
      var sc = scored[i], bestK = null, bestV = 0.9;
      order.forEach(function (k) { if (sc[k] > bestV) { bestV = sc[k]; bestK = k; } });
      if (bestK) buckets[bestK].push({ text: it.text, score: sc[bestK], i: i });
    });
    model.wins = pickTop(buckets.win, 5).map(function (x) { return trim(x.text, 140); });
    model.hard = pickTop(buckets.hard, 2).map(function (x) { return trim(x.text, 140); });
    model.lessons = pickTop(buckets.lesson, 2).map(function (x) { return trim(x.text, 140); });
    model.ahead = pickTop(buckets.ahead, 2).map(function (x) { return trim(x.text, 140); });
    model.numbers = extractNumbers(items, year);
    model.headline = model.numbers.length ? model.numbers[0] : null;
    // a quote: a reflective first-person line that is not already used
    var used = {};
    [].concat(model.wins, model.hard, model.lessons, model.ahead).forEach(function (s) { used[s] = 1; });
    var qc = [];
    items.forEach(function (it, i) {
      if (it.heading) return;
      var w = words(it.text);
      if (w < 7 || w > 26) return;
      var sc = scored[i];
      var sco = Math.max(sc.lesson, sc.hard * 0.8, sc.win * 0.7) + (/\bI\b/.test(it.text) ? 0.7 : 0);
      var t = trim(it.text, 130);
      if (used[t]) sco -= 1.5;
      qc.push({ text: t, score: sco, month: am.assigned[i] });
    });
    var qp = pickTop(qc, 1)[0];
    model.quote = qp ? { text: qp.text, month: mode === 'mentioned' ? qp.month : null } : null;
    model.timeline = timeline(items, am.assigned, mode, scored);
    model.letter = composeLetter(model);
    return model;
  }

  /* from the fill-in form: {name, year, mood, wins:[], hard, biggestMonth, number, person, ahead} */
  function fromDetails(d) {
    d = d || {};
    var wins = (d.wins || []).map(function (s) { return (s || '').trim(); }).filter(Boolean).map(function (s) { return trim(s, 140); });
    var hard = d.hard && d.hard.trim() ? [trim(d.hard.trim(), 140)] : [];
    var ahead = d.ahead && d.ahead.trim() ? [trim(d.ahead.trim(), 140)] : [];
    var year = d.year || new Date().getFullYear();
    var model = {
      source: 'details', year: year, name: (d.name || '').trim() || 'you', mood: d.mood || 'hopeful', moodAuto: false,
      words: 0, sentences: wins.length + hard.length + ahead.length,
      wins: wins, hard: hard, lessons: [], ahead: ahead, numbers: [], headline: null,
      months: new Array(12).fill(0.25), peakMonth: null, peakEvidence: 'spread', timeline: [], quote: null
    };
    if (d.biggestMonth !== undefined && d.biggestMonth !== '' && d.biggestMonth !== null) {
      var bm = +d.biggestMonth;
      if (bm >= 0 && bm < 12) { model.peakMonth = bm; model.peakEvidence = 'mentioned'; model.months = new Array(12).fill(0.3); model.months[bm] = 1; }
    }
    var num = (d.number || '').trim();
    if (num) {
      var m = num.match(/^(\d[\d,]*(?:\.\d+)?)\s*(%|.*)$/);
      if (m) { model.headline = { value: m[1], raw: parseFloat(m[1].replace(/,/g, '')), unit: (m[2] || '').trim().toLowerCase(), sentence: '' }; model.numbers = [model.headline]; }
    }
    if (d.person && d.person.trim()) model.person = d.person.trim();
    if (wins.length) model.quote = { text: wins[0], month: null };
    model.timeline = wins.map(function (w, i) { return { m: i, label: 'Part ' + (i + 1), text: w }; });
    model.needsMore = !(wins.length || hard.length);
    model.letter = composeLetter(model);
    return model;
  }

  /* rebuild the letter after the user edits the mood or name */
  function refresh(model, patch) {
    var m = Object.assign({}, model, patch || {});
    m.letter = composeLetter(m);
    return m;
  }

  S.MONTHS = MONTHS;
  S.analyze = analyze;
  S.fromDetails = fromDetails;
  S.refresh = refresh;
  S.fmt = fmt;
  S.seedHash = seedHash;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
