/* Sonanno cards/draw.js
   Every card is one SVG string, 390 wide and 640 to 844 tall, so the page, a picture and a video can share it.
   A look file calls add(id, look); pages call render(id, review, card, height). */
(function (root) {
  'use strict';
  const S = (root.Sonanno = root.Sonanno || {});
  const LOOKS = [], MON = S.review.MONTHS, TAU = Math.PI * 2;
  const f1 = (n) => +n.toFixed(1);
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* faces that cannot write every Yoruba letter hand the whole line to a close relative that can */
  const STANDIN = { Doto: 'Martian Mono', Shrikhand: 'Lobster', Besley: 'Bitter' };
  const odd = (t) => /[^\u0000-ſ‐-…−]/.test(String(t).normalize('NFC'));
  const face = (font, t) => (STANDIN[font] && odd(t) ? STANDIN[font] : font);
  const REST = { Literata: 'Georgia, serif', Besley: 'Georgia, serif', Bitter: 'Georgia, serif', Doto: 'monospace', 'Martian Mono': 'monospace', 'Geist Mono': 'monospace' };
  const family = (font) => `'${font}', ${REST[font] || 'sans-serif'}`;

  /* width of a line at 1px; without a browser (tests) every letter counts as 0.6 */
  let pen = null; const seen = new Map();
  function width(t, font, weight) {
    if (!root.document) return Array.from(t).length * 0.6;
    const key = weight + font + '\n' + t; let w = seen.get(key);
    if (w === undefined) { pen = pen || document.createElement('canvas').getContext('2d'); pen.font = `${weight} 100px ${family(font)}`; seen.set(key, w = pen.measureText(t).width / 100); }
    return w;
  }
  const measure = (t, o, size) => (width(t, o.font, o.weight) + (o.ls || 0) * Array.from(t).length) * size;

  function wrap(t, o, size, w) {
    const out = [];
    String(t).split('\n').forEach((part) => {
      let line = '';
      part.split(/\s+/).filter(Boolean).forEach((word) => {
        const next = line ? line + ' ' + word : word;
        if (line && measure(next, o, size) > w) { out.push(line); line = word; } else line = next;
      });
      if (line) out.push(line);
    });
    return out;
  }
  /* same number of lines, but as even as they go */
  function even(t, o, size, w) {
    const lines = wrap(t, o, size, w); if (lines.length < 2) return lines;
    let lo = w * 0.4, hi = w;
    for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2, l = wrap(t, o, size, mid); if (l.length > lines.length || l.some((x) => measure(x, o, size) > mid)) lo = mid; else hi = mid; }
    return wrap(t, o, size, hi);
  }

  /* text items one under another from y, shrunk until they fit in w by h: headings first, sentences stay near 21px as long as they can. items: {t, font, size, weight, lh, ls, fill, gap, w} */
  function block(x, y, w, h, items) {
    const its = items.filter((i) => i.t).map((i) => {
      const t = String(i.t).normalize('NFC'), o = { weight: 400, lh: 1.2, ls: 0, gap: 0, w, ...i, t, font: face(i.font, t) };
      const widest = Math.max(...t.split(/\s+/).map((word) => measure(word, o, 1)));
      return { ...o, size: Math.min(o.size, o.w / widest), lh: /[\u0300-\u036f]/.test(t.normalize('NFD')) ? Math.max(o.lh, 1.16) : o.lh }; // a single long word sets its own limit; marks need air between lines
    });
    let k = 1, total, laid;
    for (; ; k *= 0.95) {
      total = 0;
      laid = its.map((o, i) => { const size = o.size * (o.size > 50 ? k : Math.max(k, Math.min(1, 21 / o.size)) * Math.min(1, k / 0.45)), lines = even(o.t, o, size, o.w); total += (i ? o.gap : 0) + lines.length * size * o.lh; return { o, size, lines }; });
      if (total <= h || k < 0.2) break;
    }
    let top = y, svg = '';
    laid.forEach(({ o, size, lines }, i) => {
      if (i) top += o.gap;
      const at = o.anchor === 'middle' ? x + o.w / 2 : x;
      svg += `<text font-family="${family(o.font)}" font-size="${f1(size)}" font-weight="${o.weight}" letter-spacing="${f1(o.ls * size * 10) / 10}" fill="${o.fill || 'currentColor'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}>${lines.map((l, n) => `<tspan x="${f1(at)}" y="${f1(top + size * (o.lh * (n + 0.5) + 0.35))}">${esc(l)}</tspan>`).join('')}</text>`;
      top += lines.length * size * o.lh;
    });
    return { svg, bottom: top };
  }
  /* one line of small text at a baseline, shrunk to w */
  function label(x, y, t, o) {
    t = String(t).normalize('NFC'); o = { weight: 400, ls: 0, ...o }; o.font = face(o.font, t);
    const size = o.w ? Math.min(o.size, o.w / measure(t, o, 1)) : o.size;
    return `<text x="${f1(x)}" y="${f1(y)}" font-family="${family(o.font)}" font-size="${f1(size)}" font-weight="${o.weight}" letter-spacing="${f1(o.ls * size * 10) / 10}" fill="${o.fill || 'currentColor'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.more ? ' ' + o.more : ''}>${esc(t)}</text>`;
  }

  /* how good the year was at t (0 to 1 around the clock), smooth between months */
  function feel(t, months) { const x = t * 12, a = Math.floor(x) % 12, u = (1 - Math.cos(Math.PI * (x - Math.floor(x)))) / 2; return (months[a] * (1 - u) + months[(a + 1) % 12] * u) / 10; }
  const smooth = (p) => p.map((q, i) => { if (!i) return `M${f1(q[0])} ${f1(q[1])}`; const o = p[i - 1], m = (o[1] + q[1]) / 2; return `C${f1(o[0])} ${f1(m)} ${f1(q[0])} ${f1(m)} ${f1(q[0])} ${f1(q[1])}`; }).join('');
  const move = (x, y, inner) => `<g transform="translate(${f1(x)} ${f1(y)})">${inner}</g>`;
  let ids = 0; const uid = () => 'k' + (++ids);
  const poss = (name) => (name ? name + '’s' : 'Your');

  /* what a look needs to know about the year, besides the card itself */
  function facts(r) {
    const p = S.review.peaks(r);
    return { year: r.year, name: r.name, whose: poss(r.name), said: r.word, word: r.word || 'My year', months: r.months || Array(12).fill(5), best: p ? p.best : null, low: p ? p.low : null, done: r.lines.filter((l) => l.kind === 'done').length, calm: r.lines.some((l) => l.kind === 'hard' && (l.loss || /lost someone|health/i.test(l.title))) };
  }
  /* the card in plain words, for people who listen to the page */
  function words(r, card) {
    const x = facts(r);
    if (card.type === 'cover') return `${x.whose} ${x.year}. ${r.word}`.trim();
    if (card.type === 'months') return MON.map((m, i) => `${m} ${x.months[i]}`).join(', ') + ', out of 10.';
    if (card.type === 'photo') return 'A picture: ' + card.title;
    if (card.type === 'qr') return `${card.title}: a code for ${card.host}`;
    return [card.n, card.title, (card.items || []).map((i) => (typeof i === 'string' ? i : [i.t, i.v].filter(Boolean).join(' '))).join(', '), card.text].filter(Boolean).join('. ').replace(/([.!?])\. /g, '$1 ');
  }

  const find = (id) => LOOKS.find((l) => l.id === id) || LOOKS[0];
  const tone = (id, card) => { const t = find(id).tone; return t[card.type] || (card.type === 'qr' ? t.end : card.type === 'photo' ? t.cover : null) || t.next; };

  /* a picture someone added, framed the look's own way. o: {font, weight, frame, small: the face for small print, when `font` is only for big words} */
  function photo(L, c, H, fg) {
    const o = L.photo, id = uid(), at = (t, size, more) => ({ t, font: o.font, size, lh: 1, weight: o.weight, ls: -0.02, fill: fg, ...more });
    const img = (x, y, w, h, more = '') => `<image href="${esc(c.src)}" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"${more}></image>`;
    if (o.frame === 'bleed') {
      const t = block(24, H - 210, 342, 140, [at(c.title, 72, { fill: '#FFFFFF' })]);
      return `<defs><clipPath id="${id}"><rect width="390" height="${H}"></rect></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"></stop><stop offset="1" stop-color="#000" stop-opacity=".75"></stop></linearGradient></defs>${img(0, 0, 390, H)}<rect width="390" height="${H}" fill="url(#${id}g)"></rect>${t.svg}`;
    }
    const t = block(24, 52, 342, 150, [at(c.title, 54)]), top = t.bottom + 28, room = H - 100 - top, w = Math.min(342, room * 0.82), x = (390 - w) / 2, h = Math.min(room, w * 1.2);
    const clip = (shape) => `<defs><clipPath id="${id}">${shape}</clipPath>${o.frame === 'print' ? `<filter id="${id}f"><feColorMatrix type="saturate" values="0"></feColorMatrix><feComponentTransfer><feFuncR type="linear" slope="1.35" intercept="-.12"></feFuncR><feFuncG type="linear" slope="1.35" intercept="-.12"></feFuncG><feFuncB type="linear" slope="1.35" intercept="-.12"></feFuncB></feComponentTransfer></filter>` : ''}</defs>`;
    if (o.frame === 'bauble') { const r = Math.max(60, Math.min(150, (room - 34) / 2)), cy = top + 34 + r; return `<path d="M195 ${f1(top - 6)}V${f1(top + 18)}" stroke="${fg}" stroke-width="2"></path><rect x="171" y="${f1(top + 14)}" width="48" height="20" rx="3" fill="#F4B740"></rect>` + clip(`<circle cx="195" cy="${f1(cy)}" r="${f1(r)}"></circle>`) + img(195 - r, cy - r, 2 * r, 2 * r) + `<circle cx="195" cy="${f1(cy)}" r="${f1(r)}" fill="none" stroke="#F4B740" stroke-width="6"></circle>` + t.svg; }
    if (o.frame === 'arch') return clip(`<path d="M${f1(x)} ${f1(top + h)}V${f1(top + w / 2)}A${f1(w / 2)} ${f1(w / 2)} 0 0 1 ${f1(x + w)} ${f1(top + w / 2)}V${f1(top + h)}Z"></path>`) + img(x, top, w, h) + t.svg;
    if (o.frame === 'postcard') return `<g transform="rotate(-2.5 195 ${f1(top + h / 2)})"><rect x="${f1(x - 12)}" y="${f1(top - 12)}" width="${f1(w + 24)}" height="${f1(h + 24)}" fill="#FFFEFA"></rect>${clip(`<rect x="${f1(x)}" y="${f1(top)}" width="${f1(w)}" height="${f1(h)}"></rect>`)}${img(x, top, w, h)}</g>` + t.svg;
    if (o.frame === 'file') return `<rect x="${f1(x)}" y="${f1(top)}" width="${f1(w)}" height="30" fill="${fg}" opacity=".12"></rect>` + label(x + 12, top + 20, '+ photo.jpg', { font: o.mono, size: 13, weight: 500, fill: fg }) + clip(`<rect x="${f1(x)}" y="${f1(top + 30)}" width="${f1(w)}" height="${f1(h - 30)}"></rect>`) + img(x, top + 30, w, h - 30) + `<rect x="${f1(x)}" y="${f1(top)}" width="4" height="${f1(h)}" fill="#3FB950"></rect>` + t.svg;
    return clip(`<rect x="${f1(x)}" y="${f1(top)}" width="${f1(w)}" height="${f1(h)}"${o.frame === 'print' ? '' : ' rx="4"'}></rect>`) + img(x, top, w, h, o.frame === 'print' ? ` filter="url(#${id}f)"` : '') + t.svg;
  }

  /* the link to a full written review, as a code a phone can read */
  function qr(L, c, H, bg, fg) {
    const code = S.qr && S.qr.encode(c.url); if (!code) return '';
    const t = block(24, 52, 342, 200, [{ t: c.title, font: L.photo.font, size: 64, lh: 0.95, weight: L.photo.weight, ls: -0.03, fill: fg }]), side = Math.min(260, H - t.bottom - 190), cell = side / (code.n + 8), x = (390 - side) / 2, y = t.bottom + 40;
    let dots = '';
    code.rows.forEach((row, j) => { for (let i = 0; i < code.n; i++) if (row[i]) dots += `M${f1(x + (i + 4) * cell)} ${f1(y + (j + 4) * cell)}h${f1(cell + 0.1)}v${f1(cell + 0.1)}h-${f1(cell + 0.1)}z`; });
    return t.svg + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(side)}" height="${f1(side)}" rx="12" fill="#FFFFFF"></rect><path d="${dots}" fill="#111111"></path>` + label(195, y + side + 40, c.host, { font: L.photo.small || L.photo.font, size: 22, w: 320, weight: L.photo.weight, fill: fg, anchor: 'middle' });
  }

  function render(id, r, card, height) {
    const L = find(id), H = Math.max(640, Math.min(844, Math.round(height || 844))), [bg, fg] = tone(id, card);
    let inner = card.type === 'photo' ? photo(L, card, H, fg) : card.type === 'qr' ? qr(L, card, H, bg, fg) : (L.draw[card.type] || L.draw.next)(card, facts(r), H, H - 844);
    if (card.credit) inner += `<rect y="${H - 34}" width="390" height="34" fill="${bg}" opacity=".82"></rect>` + label(195, H - 13, card.credit, { font: L.photo.small || (L.photo.font === 'Anton' ? 'Barlow Condensed' : L.photo.font), size: 11, w: 360, weight: 500, fill: fg, anchor: 'middle' });
    return `<svg class="card" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 ${H}" role="img" aria-label="${esc(words(r, card))}" style="background: ${bg}; color: ${fg}"><rect width="390" height="${H}" fill="${bg}"></rect>${inner}</svg>`;
  }
  /* sizes depend on the real letters, so a look is drawn only once its faces are here */
  function ready(id, r) {
    if (!root.document || !document.fonts) return Promise.resolve();
    const L = find(id), own = odd(JSON.stringify(r || '')) ? L.fonts.concat(L.fonts.map((f) => { const k = Object.keys(STANDIN).find((s) => f.includes(s)); return k ? f.replace(k, STANDIN[k]) : f; })) : L.fonts;
    return Promise.all(own.map((f) => document.fonts.load(f).catch(() => {}))).then(() => seen.clear());
  }
  function add(id, look) { LOOKS.push({ id, ...look }); }

  S.cards = { LOOKS, add, render, ready, tone, words, esc, face };
  S.draw = { MON, TAU, f1, esc, block, label, measure, feel, smooth, move, uid, poss, family };
})(typeof globalThis !== 'undefined' ? globalThis : this);
