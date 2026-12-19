/* New Year: twelve fireworks, one a month. Better months burst higher and wider. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, TAU, f1, block, label, move, measure } = S.draw;
  const MID = '#0B1030', DEEP = '#070A22', VIO = '#2B1658', PLUM = '#3A1450', NIGHT = '#11142A', GOLD = '#F6C453', CHAMP = '#FFE9B0', PINK = '#FF4F8B', CYAN = '#4FD8F7', LIME = '#B8F36B', LILAC = '#B48CFF', SILV = '#CDD1EC', ORANGE = '#FF8A2A', DT = 'Doto', FG = 'Familjen Grotesk';
  const SPARK = [GOLD, PINK, CYAN, LIME, LILAC];
  const dots = (t, size, more) => ({ t: String(t).toUpperCase(), font: DT, size, lh: 0.86, weight: 900, ...more });
  const head = (t, size, more) => ({ t, font: FG, size, lh: 1.02, weight: 700, ls: -0.03, ...more });
  const say = (t, size, more) => ({ t, font: FG, size, lh: 1.24, weight: 500, ls: -0.01, gap: 16, ...more });
  const rnd = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  const at = (cx, cy, r, a) => [f1(cx + r * Math.cos(a)), f1(cy + r * Math.sin(a))].join(' ');

  /* one firework: rays in two colours, a dot at the end of each, a ring of sparks inside */
  function burst(cx, cy, R, c, c2, n = 18, rot = 0, o = 1) {
    let a = '', b = '', da = '', db = '';
    for (let k = 0; k < n; k++) {
      const ang = rot + k * TAU / n, l = k % 2 ? 0.74 : 1, ray = `M${at(cx, cy, R * 0.24, ang)}L${at(cx, cy, R * l * 0.86, ang)}`, end = `M${at(cx, cy, R * l, ang)}h0.01`, ring = `M${at(cx, cy, R * 0.5, ang + TAU / n / 2)}h0.01`;
      if (k % 2) { b += ray; db += end; } else { a += ray; da += end; }
      db += ring;
    }
    const w = f1(Math.max(1.2, R * 0.032)), d = f1(Math.max(2.6, R * 0.085));
    return `<g opacity="${o}"><circle class="twinkle" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 0.62)}" fill="${c}" opacity=".12"></circle><g stroke-linecap="round" fill="none"><path d="${a}" stroke="${c}" stroke-width="${w}"></path><path d="${b}" stroke="${c2}" stroke-width="${w}"></path><path d="${da}" stroke="${c}" stroke-width="${d}"></path><path d="${db}" stroke="${c2}" stroke-width="${d}"></path></g><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Math.max(1.5, R * 0.07))}" fill="#FFFFFF"></circle></g>`;
  }
  const trail = (x, y0, y1, c) => `<path d="M${f1(x)} ${f1(y0)}Q${f1(x + 5)} ${f1((y0 + y1) / 2)} ${f1(x)} ${f1(y1)}" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="1.5 5" stroke-linecap="round" opacity=".75"></path>`;
  const sparkle = (x, y, r, c) => `<path class="twinkle" d="M${f1(x)} ${f1(y - r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x - r)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - r)}Z" fill="${c}"></path>`;
  const stars = (n, top, bottom, seed, o = 0.6) => `<g fill="${SILV}" opacity="${o}">${Array.from({ length: n }, (_, i) => `<circle cx="${f1(rnd(seed + i) * 390)}" cy="${f1(top + rnd(seed + i + 300) * (bottom - top))}" r="${f1(0.7 + rnd(seed + i + 600) * 1.4)}"></circle>`).join('')}</g>`;
  /* rooftops along the bottom, a few windows still lit */
  function skyline(base, H, c, win, seed, lit = 0.35) {
    let x = -6, i = 0, o = '';
    while (x < 396) {
      const w = 28 + rnd(seed + i) * 34, top = base - 18 - rnd(seed + i + 40) * 62;
      o += `<rect x="${f1(x)}" y="${f1(top)}" width="${f1(w + 1)}" height="${f1(H - top)}" fill="${c}"></rect>`;
      for (let r = 0; top + 12 + r * 16 < base - 6; r++) for (let q = 0; q < Math.floor((w - 8) / 12); q++) if (rnd(seed + i * 31 + r * 7 + q) < lit) o += `<rect x="${f1(x + 7 + q * 12)}" y="${f1(top + 10 + r * 16)}" width="5" height="7" fill="${win}"></rect>`;
      x += w; i++;
    }
    return o + `<rect y="${f1(base)}" width="390" height="${f1(H - base)}" fill="${c}"></rect>`;
  }
  function confetti(top, bottom, n, seed) {
    if (bottom - top < 40) return '';
    return Array.from({ length: n }, (_, i) => { const x = 20 + rnd(seed + i) * 350, y = top + rnd(seed + i + 70) * (bottom - top), c = SPARK[i % 5], turn = f1(rnd(seed + i + 140) * 180); return i % 3 ? `<rect x="${f1(x - 3)}" y="${f1(y - 6)}" width="6" height="12" rx="1" fill="${c}" transform="rotate(${turn} ${f1(x)} ${f1(y)})"></rect>` : `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.5" fill="${c}"></circle>`; }).join('');
  }
  /* a flip-clock card with one character on it */
  function flip(x, y, w, h, ch) {
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(w * 0.1)}" fill="#170B33"></rect><rect x="${f1(x)}" y="${f1(y + h / 2)}" width="${f1(w)}" height="${f1(h / 2)}" rx="${f1(w * 0.1)}" fill="#1F1042"></rect>` + label(x + w / 2, y + h / 2 + h * 0.3, ch, { font: DT, size: h * 0.72, weight: 900, fill: CHAMP, anchor: 'middle' }) + `<path d="M${f1(x)} ${f1(y + h / 2)}h${f1(w)}" stroke="${VIO}" stroke-width="3"></path>`;
  }
  function rocket(x, y, c) {
    return `<path d="M${x} ${y + 64}V${y + 150}" stroke="${SILV}" stroke-width="3"></path><path d="M${x - 12} ${y + 50}l-10 18h10zM${x + 12} ${y + 50}l10 18h-10z" fill="${GOLD}"></path><rect x="${x - 12}" y="${y}" width="24" height="64" rx="3" fill="${c}"></rect><path d="M${x - 12} ${y}L${x} ${y - 24}L${x + 12} ${y}z" fill="${GOLD}"></path><path d="M${x - 12} ${y + 22}h24" stroke="${CHAMP}" stroke-width="4"></path><path d="M${x} ${y + 64}q8 10 2 20" fill="none" stroke="${CHAMP}" stroke-width="2"></path>` + sparkle(x + 2, y + 88, 9, GOLD);
  }

  const draw = {
    cover(c, x, H) {
      const t = block(24, 54, 342, 200, [dots(x.word, 84), say([x.name, x.year].filter(Boolean).join(', '), 26, { gap: 14 })]), R = Math.min(165, (H - 150 - t.bottom - 24) / 2), cy = t.bottom + 24 + R;
      /* the year as one firework: twelve rays, January at the top, as long as their months were good */
      let rays = '';
      x.months.forEach((v, i) => {
        const ang = -TAU / 4 + i * TAU / 12, L = R * (0.35 + 0.065 * v), col = SPARK[i % 5];
        for (let j = 0; j < 6; j++) { const r = R * 0.16 + (L - R * 0.16) * j / 5; rays += `<circle cx="${f1(195 + r * Math.cos(ang))}" cy="${f1(cy + r * Math.sin(ang))}" r="${f1((1 + j * 0.55) * R / 150)}" fill="${col}"></circle>`; }
        rays += i === x.best ? sparkle(195 + L * 1.08 * Math.cos(ang), cy + L * 1.08 * Math.sin(ang), R * 0.12, CHAMP) : '';
      });
      const fine = Array.from({ length: 36 }, (_, k) => { const ang = k * TAU / 36 + 0.09; return `M${at(195, cy, R * 0.1, ang)}L${at(195, cy, R * 0.3, ang)}`; }).join('');
      return stars(46, 20, H - 80, 3, 0.55) + skyline(H - 64, H, DEEP, '#3B3570', 51, 0.25) + burst(62, cy + R * 0.72, R * 0.28, CYAN, CHAMP, 14, 0.2, 0.8) + burst(334, cy - R * 0.5, R * 0.24, PINK, GOLD, 12, 0.4, 0.8) + `<circle cx="195" cy="${f1(cy)}" r="${f1(R * 0.9)}" fill="${GOLD}" opacity=".06"></circle><path d="${fine}" stroke="${SILV}" stroke-width="1.2" stroke-linecap="round" opacity=".7"></path>` + rays + `<circle cx="195" cy="${f1(cy)}" r="${f1(R * 0.06)}" fill="#FFFFFF"></circle>` + t.svg;
    },
    months(c, x, H) {
      const t = block(24, 50, 342, 130, [head(`Highest in ${MON[x.best]}, lowest in ${MON[x.low]}`, 40)]), base = H - 150, ceil = t.bottom + 60;
      return stars(30, t.bottom, base - 60, 5, 0.45) + x.months.map((v, i) => {
        const px = 30 + i * 30, col = SPARK[i % 5];
        if (v <= 2) return trail(px, base, base - 26, col) + [[-4, -30], [3, -34], [0, -38]].map(([dx, dy]) => `<circle cx="${px + dx}" cy="${f1(base + dy)}" r="1.6" fill="${col}" opacity=".7"></circle>`).join(''); // it never quite went up
        const R = 5 + v * 2.5, cy = base - 30 - ((v - 1) / 9) * (base - 30 - ceil);
        return trail(px, base, cy + R * 0.3, col) + burst(px, cy, R, col, CHAMP, 14, i * 0.3);
      }).join('') + skyline(base, H, DEEP, '#3B3570', 9, 0.3) + t.svg + MON.map((m, i) => label(30 + i * 30, base + 34, m[0], { font: FG, size: 17, weight: 700, fill: i === x.best || i === x.low ? GOLD : SILV, anchor: 'middle' })).join('');
    },
    done(c, x, H) {
      let y = 52, svg = '';
      if (c.n) { const ch = Array.from(c.n).slice(0, 7), w = Math.min(100, (342 - (ch.length - 1) * 10) / ch.length), h = w * 1.4, x0 = 195 - (ch.length * w + (ch.length - 1) * 10) / 2; svg = ch.map((d, i) => flip(x0 + i * (w + 10), 52, w, h, d)).join(''); y = 52 + h + 30; }
      const t = block(24, y, 342, H - 120 - y, [head(c.title, c.n ? 50 : 80), say(c.text, c.n ? 25 : 30)]);
      return confetti(t.bottom + 30, H - 80, 26, 17) + svg + t.svg;
    },
    best(c, x, H) {
      const t = block(24, 48, 342, H * 0.54, [dots(c.title, 116), say(c.text, 30)]), room = H - 70 - t.bottom, R = Math.max(70, Math.min(140, room * 0.42)), cy = t.bottom + Math.max(R * 0.95, room * 0.55), o = room < 2.1 * R ? 0.4 : 1;
      return burst(195, cy, R, GOLD, PINK, 24, 0, o) + burst(66, cy - R * 0.55, R * 0.38, CYAN, CHAMP, 14, 0.3, o) + burst(330, cy - R * 0.15, R * 0.44, PINK, GOLD, 14, 0.1, o) + [[40, 0.9, 9], [350, 0.75, 11], [300, 0.98, 7], [120, 1.05, 8]].map(([px, f, r]) => sparkle(px, Math.min(H - 70, cy + R * f), r, CHAMP)).join('') + t.svg;
    },
    hard(c, x, H) {
      const t = block(24, 190, 342, H - 350, [dots(c.title, 76), say(c.text, 27)]);
      return stars(36, 20, H - 160, 21, 0.35) + `<circle cx="306" cy="104" r="40" fill="${SILV}"></circle><circle cx="290" cy="92" r="37" fill="${NIGHT}"></circle>` + skyline(H - 70, H, '#090B1C', '#E8C77A', 33, 0.08) + t.svg; // no fireworks tonight
    },
    who(c, x, H, D) {
      const t = block(24, 46, 342, H * 0.5, [dots(c.title, 104), say(c.text, 30)]), dy = Math.max(D, t.bottom + 24 - 498);
      const tip = (x0, y0, x1, y1, c1, c2, r) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#7D7590" stroke-width="5" stroke-linecap="round"></path><path d="M${f1(x0 + (x1 - x0) * 0.74)} ${f1(y0 + (y1 - y0) * 0.74)}L${x1} ${y1}" stroke="#4A4458" stroke-width="7" stroke-linecap="round"></path>` + burst(x1, y1, 74, c1, c2, 28, r);
      return move(0, dy, tip(176, 836, 238, 572, ORANGE, '#E0247A', 0.1) + tip(338, 836, 268, 578, '#7A3CFF', ORANGE, 0.25) + sparkle(204, 540, 9, ORANGE) + sparkle(306, 530, 7, '#7A3CFF') + sparkle(250, 520, 6, '#E0247A')) + t.svg;
    },
    list(c, x, H) {
      const t = block(24, 50, 342, 140, [dots(c.title, 58)]), n = c.items.length, top = t.bottom + 28, pitch = Math.min(104, (H - 100 - top) / n), h = pitch - Math.min(10, pitch * 0.14), size = Math.min(26, h * 0.42), num = Math.min(40, h * 0.6);
      return t.svg + c.items.map((it, i) => {
        const y = top + i * pitch, vs = size * 0.72, vw = it.v ? Math.min(110, measure(it.v, { font: FG, weight: 500 }, vs)) + 14 : 0, tx = 24 + h + 14;
        return `<rect x="24" y="${f1(y)}" width="342" height="${f1(h)}" rx="8" fill="#161B45"></rect><rect x="24" y="${f1(y)}" width="${f1(h)}" height="${f1(h)}" rx="8" fill="#252C6A"></rect>` + label(24 + h / 2, y + h / 2 + num * 0.36, String(n - i), { font: DT, size: num, weight: 900, fill: GOLD, anchor: 'middle' }) + label(tx, y + h / 2 + size * 0.35, it.t, { font: FG, size, w: 352 - tx - vw, weight: 700, fill: CHAMP }) + (it.v ? label(352, y + h / 2 + vs * 0.35, it.v, { font: FG, size: vs, w: 110, weight: 500, fill: SILV, anchor: 'end' }) : '');
      }).join('');
    },
    next(c, x, H) {
      const t = block(24, 52, 342, H - 290, [say(c.title, 28), dots(c.items.join('\n'), 58, { gap: 14, lh: 0.9 }), say(c.text, c.items.length ? 26 : 40, { gap: 20 })]), y = H - 128;
      const count = Array.from({ length: 10 }, (_, i) => `<circle cx="${40 + i * 23}" cy="${y}" r="${f1(2.4 + i * 0.5)}" fill="${i === 9 ? GOLD : SILV}" opacity="${f1(0.3 + i * 0.07)}"></circle>`).join(''); // counting down to it
      return skyline(H - 56, H, '#1E0E40', '#6B4FA8', 61, 0.2) + t.svg + count + rocket(328, H - 214, PINK);
    },
    end(c, x, H) {
      const t = block(24, 52, 342, 200, [dots(c.title, 76)]), r = Math.min(140, (H - 96 - t.bottom - 40) / 2), cy = t.bottom + 34 + r;
      /* the clock strikes twelve. Every hour mark is a month: January at one, December at midnight */
      const ticks = x.months.map((v, i) => { const ang = -TAU / 4 + (i + 1) * TAU / 12, col = SPARK[i % 5]; return `<path d="M${at(195, cy, r * 0.9, ang)}L${at(195, cy, r * (0.9 - 0.022 * v - 0.05), ang)}" stroke="${col}" stroke-width="${f1(2 + v * 0.45)}" stroke-linecap="round"></path><circle cx="${f1(195 + r * 1.1 * Math.cos(ang))}" cy="${f1(cy + r * 1.1 * Math.sin(ang))}" r="${f1(1 + v * 0.3)}" fill="${col}"></circle>`; }).join('');
      return stars(40, t.bottom, H - 60, 41, 0.5) + burst(62, cy - r * 0.5, 42, PINK, GOLD, 16, 0.2) + burst(332, cy - r * 0.35, 50, CYAN, CHAMP, 16, 0.5) + burst(58, cy + r * 0.85, 30, LIME, GOLD, 12, 0.1) + burst(336, cy + r * 0.95, 34, GOLD, PINK, 12, 0.3) + `<circle cx="195" cy="${f1(cy)}" r="${f1(r)}" fill="#141A4A" stroke="${CHAMP}" stroke-width="3"></circle>${ticks}<path d="M195 ${f1(cy)}V${f1(cy - r * 0.5)}" stroke="${CHAMP}" stroke-width="8" stroke-linecap="round"></path><path d="M195 ${f1(cy)}V${f1(cy - r * 0.76)}" stroke="${CHAMP}" stroke-width="4" stroke-linecap="round"></path><circle cx="195" cy="${f1(cy)}" r="7" fill="${GOLD}"></circle>` + t.svg;
    }
  };
  S.cards.add('newyear', { photo: { font: DT, weight: 900, frame: 'bleed', small: FG },
    name: 'New Year', note: 'Twelve fireworks, one a month. Better months burst higher and wider.', fonts: ['900 20px Doto', "500 20px 'Familjen Grotesk'", "700 20px 'Familjen Grotesk'"], draw,
    tone: { cover: [MID, CHAMP], months: [MID, CHAMP], done: [VIO, CHAMP], best: ['#1B0B3D', GOLD], hard: [NIGHT, SILV], who: ['#FFD9E6', PLUM], list: [MID, CHAMP], learned: ['#0F2A4A', CHAMP], next: [VIO, CHAMP], end: [MID, GOLD] }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
