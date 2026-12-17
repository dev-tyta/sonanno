/* Record: the year pressed into vinyl. Good months push the grooves out, hard ones pull them in. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, TAU, f1, block, label, feel, move, uid } = S.draw;
  const K = '#1B0F14', M = '#FFB51F', P = '#4A1030', R = '#FFB9CC', B = '#9CD0F5', T = '#FF6F42', L = '#CDBDF7', W = '#FFFFFF', F = 'Familjen Grotesk';
  const RINGS = [M, '#A85C7E', R, T, B, L], AMP = [7, 3, 6, 9, 5, 6], BEAT = [14, 26, 9, 17, 11, 20];
  const big = (t, size, lh, more) => ({ t, font: F, size, lh, weight: 700, ls: -0.04, ...more });
  const mid = (t, size, lh, more) => ({ t, font: F, size, lh, weight: 500, ls: -0.015, ...more });

  /* three grooves of one colour; the wobble grows with the month */
  const kept = new Map();
  function ring(i, months) {
    const key = i + ':' + months.join(); if (kept.has(key)) return kept.get(key);
    let d = '';
    for (let g = 0; g < 3; g++) {
      const n = BEAT[i] > 13 ? 180 : 120; let px = 0, py = 0;
      for (let s = 0; s <= n; s++) {
        const t = s / n, v = feel(t % 1, months), r = 67 + i * 20 + g * 5 + (v - 0.5) * 12 + AMP[i] * Math.pow(v, 1.7) * Math.sin(BEAT[i] * TAU * t), x = f1(200 + r * Math.sin(TAU * t)), y = f1(200 - r * Math.cos(TAU * t));
        d += s ? `l${f1(x - px)} ${f1(y - py)}` : `M${x} ${y}`; px = x; py = y;
      }
      d += 'z';
    }
    kept.set(key, d); return d;
  }
  /* a whole record. o: {vinyl, label, rot, col(i), sw(i), op(i), word, year, spin} */
  function disc(cx, cy, r, months, o = {}) {
    const inner = `<circle cx="200" cy="200" r="199" fill="${o.vinyl || K}"></circle><g${o.spin ? ` class="${o.spin}"` : ''} transform="rotate(${o.rot || 0} 200 200)">${RINGS.map((c, i) => `<path d="${ring(i, months)}" fill="none" stroke="${o.col ? o.col(i) : c}" stroke-width="${o.sw ? o.sw(i) : i === 1 ? 1.5 : 2.6}" opacity="${o.op ? o.op(i) : 1}"></path>`).join('')}</g><circle cx="200" cy="200" r="48" fill="${o.label || T}"></circle>${o.word ? label(200, 185, String(o.year), { font: F, size: 12, weight: 500, fill: K, anchor: 'middle' }) + label(200, 223, o.word, { font: F, size: 22, w: 78, weight: 700, fill: K, anchor: 'middle' }) : ''}<circle cx="200" cy="200" r="6" fill="${o.vinyl || K}"></circle>`;
    return `<g transform="translate(${f1(cx - r)} ${f1(cy - r)}) scale(${(r / 200).toFixed(3)})">${inner}</g>`;
  }
  /* the months as one shape: fourteen grooves, wide where the month was good */
  function grooves(months) {
    return Array.from({ length: 14 }, (_, k) => { let d = ''; for (let s = 0; s < 72; s++) { const t = s / 72, q = 34 + (k + 1) * (2.4 + 6.2 * feel(t, months)); d += (s ? 'L' : 'M') + f1(q * Math.sin(TAU * t)) + ' ' + f1(-q * Math.cos(TAU * t)); } return d + 'z'; });
  }
  const GROOVE = [...RINGS, W];
  /* art drawn for the tallest card moves up on a shorter one, but never over the words */
  const below = (art, bottom, D, gap = 26) => Math.max(D, bottom + gap - art);

  const draw = {
    cover(c, x, H) {
      const t = block(24, 52, 342, 190, [big(`${x.whose}\n${x.year}`, 88, 0.88)]), top = Math.max(t.bottom + 50, 240), r = Math.min(310, (H - 100 - top) / 1.24);
      return disc(205, top + r, r, x.months, { word: x.said, year: x.year, spin: 'spin' }) + t.svg;
    },
    months(c, x, H) {
      const t = block(24, 52, 342, 120, [big(`High in ${MON[x.best]},\nlow in ${MON[x.low]}.`, 54, 0.96)]), R0 = Math.min(190, (H - 104 - t.bottom - 24) / 2), k = R0 / 190, cy = (t.bottom + H - 80) / 2;
      const names = MON.map((m, i) => { const hi = i === x.best || i === x.low, a = TAU * i / 12; return label(177 * Math.sin(a), 5 - 177 * Math.cos(a), m.slice(0, 3), { font: F, size: hi ? 17 : 14, weight: hi ? 700 : 500, fill: K, anchor: 'middle' }); }).join('');
      return t.svg + `<g transform="translate(195 ${f1(cy)}) scale(${k.toFixed(3)})">${names}<circle r="158" fill="${K}"></circle>${grooves(x.months).map((d, i) => `<path d="${d}" fill="none" stroke="${GROOVE[i >> 1]}" stroke-width="3"></path>`).join('')}<circle r="27" fill="${T}"></circle><circle r="5" fill="${K}"></circle></g>`;
    },
    done(c, x, H, D) {
      let y = 52, svg = '';
      if (c.n) { const tall = Math.min(421, H - 400), n = block(12, 30, 366, tall, [big(c.n, 540, 0.78)]); svg = n.svg; y = Math.max(n.bottom + 24, 200); }
      const t = block(24, y, 342, H - 112 - y, [big(c.title, c.n ? 60 : 96, 0.92), mid(c.text, c.n ? 25 : 32, 1.26, { gap: 18 })]);
      return svg + disc(330, 960 + (c.n ? below(720, t.bottom, D) : below(560, t.bottom, D - 160)), 240, x.months) + t.svg;
    },
    best(c, x, H, D) {
      const t = block(24, 48, 342, H * 0.56, [big(c.title, 138, 0.84), mid(c.text, 31, 1.16, { gap: 20 })]);
      return disc(195, 1010 + below(420, t.bottom, D), 590, x.months, { rot: -150, sw: () => 3.2 }) + t.svg;
    },
    hard(c, x, H, D) {
      const t = block(24, 56, 342, H * 0.56, [big(c.title, 104, 0.84), mid(c.text, 33, 1.18, { gap: 22 })]);
      return disc(195, 1010 + below(420, t.bottom, D), 590, x.months, { rot: -210, sw: () => 0.7, op: (i) => (i === 1 ? 0.95 : 0.3), col: (i) => (i === 1 ? '#D97FA6' : '#8E5B74'), label: '#6B2447' }) + t.svg;
    },
    who(c, x, H, D) {
      const t = block(24, 46, 342, H * 0.52, [big(c.title, 152, 0.8), mid(c.text, 37, 1.1, { gap: 22 })]), dy = below(382, t.bottom, D);
      return disc(140, 690 + dy, 250, x.months, { vinyl: P }) + disc(304, 490 + dy, 108, x.months, { label: M }) + t.svg;
    },
    list(c, x, H) {
      const t = block(24, 52, 342, 170, [big(c.title, 92, 0.88)]), n = c.items.length, top = Math.max(t.bottom + 56, H - 480), h = Math.min(112, (H - 104 - top) / n);
      const r = Math.min(150, top - 40 - t.bottom);
      return (r > 60 ? disc(300, top - 24, r, x.months) : '') + t.svg + c.items.map((it, i) => {
        const y = top + i * h, right = it.v || String(i + 1), size = Math.min(31, h * 0.5), rw = S.draw.measure(right, { font: F, weight: 500 }, Math.min(17, size));
        return `<rect y="${f1(y)}" width="390" height="${f1(h + 0.5)}" fill="${[M, R, B, L, T][i % 5]}"></rect>` + label(24, y + h / 2 + size * 0.33, it.t, { font: F, size, w: 330 - rw, weight: 700, ls: -0.03, fill: K }) + label(366, y + h / 2 + 6, right, { font: F, size: Math.min(17, size), weight: 500, fill: K, anchor: 'end' });
      }).join('');
    },
    next(c, x, H, D) {
      const t = block(24, 56, 342, H - 300, [mid(c.title, 30, 1.1), big(c.items.join('\n'), 76, 0.92, { gap: 16 }), mid(c.text, c.items.length ? 28 : 46, 1.16, { gap: 22 })]);
      const blank = Array.from({ length: 12 }, (_, i) => `<circle r="${70 + i * 15}" fill="none" stroke="${RINGS[i >> 1]}" stroke-width="2.6" opacity=".9"></circle>`).join('');
      return move(195, 790 + below(540, t.bottom, D), `<circle r="250" fill="${K}"></circle>${blank}<circle r="54" fill="${T}"></circle><circle r="7" fill="${K}"></circle>`) + t.svg; // next year is not pressed yet
    },
    end(c, x, H) {
      const t = block(24, 52, 342, 200, [big(c.title, 88, 0.9)]), top = Math.max(t.bottom + 50, 250), r = Math.min(250, (H - 110 - top) / 2);
      return disc(195, top + r, r, x.months, { vinyl: '#33222A', word: x.said, year: x.year, spin: 'spin' }) + t.svg;
    }
  };
  S.cards.add('record', { photo: { font: F, weight: 700, frame: 'square' },
    name: 'Record', note: 'Good months push the grooves out. Hard ones pull them in.', fonts: ["700 40px 'Familjen Grotesk'"], draw,
    tone: { cover: [M, K], months: [B, K], done: [T, K], best: [L, K], hard: [P, R], who: [R, P], learned: [B, K], list: [K, W], next: [M, K], end: [K, M] }
  });
  S.record = { disc, grooves, GROOVE };
})(typeof globalThis !== 'undefined' ? globalThis : this);
