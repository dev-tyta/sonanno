/* Garden: every month grows a flower. The hardest one is still a seedling. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, f1, block, label, smooth, move } = S.draw;
  const VG = '#1B5138', LF = '#7DBB5C', RE = '#E8432E', OR = '#FF7A5C', YE = '#FFC93C', SO = '#3A211B', SKY = '#CFE6F5', BE = 'Besley';
  const PAIR = [[RE, OR], ['#8E5BD0', '#B48BE6'], [YE, '#FFDD7A'], ['#F0719B', '#F89DBB'], ['#2E74C9', '#7FB2EE']], FULL = Array(8).fill(8);
  const big = (t, size, more) => ({ t, font: BE, size, lh: 1, weight: 800, ls: -0.035, ...more }), say = (t, size, more) => ({ t, font: BE, size, lh: 1.28, weight: 500, gap: 14, ...more });
  const leaf = (x, y, turn, l, w, c) => `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)})" d="M0 0C${f1(w)} ${f1(-l * 0.3)} ${f1(w)} ${f1(-l * 0.75)} 0 ${f1(-l)}C${f1(-w)} ${f1(-l * 0.75)} ${f1(-w)} ${f1(-l * 0.3)} 0 0z" fill="${c}"></path>`;
  const bloom = (cx, cy, R, c, core, vals = FULL) => vals.map((v, i) => leaf(cx, cy, i * 360 / vals.length, R * (0.42 + 0.058 * v), R * 0.2, i % 2 ? c[0] : c[1])).join('') + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 0.2)}" fill="${core}"></circle>`;
  const stem = (x, y1, y2, w, n = 2, c = VG) => `<path d="M${f1(x)} ${f1(y2)}V${f1(y1)}" stroke="${c}" stroke-width="${w}"></path>${Array.from({ length: n }, (_, i) => leaf(x, y2 - (y2 - y1) * (0.2 + i * 0.26), i % 2 ? -58 : 58, w * 7, w * 2.2, LF)).join('')}`;
  const pot = (x, y, c) => `<path d="M${x - 36} ${f1(y)}h72l-9 70h-54z" fill="${c}"></path><rect x="${x - 41}" y="${f1(y - 9)}" width="82" height="18" fill="${c}"></rect>`;
  const core = (i) => (i % 5 === 2 ? SO : YE);

  const draw = {
    cover(c, x, H) {
      const t = block(24, 54, 342, 150, [big(x.word, 78), say([x.name, x.year].filter(Boolean).join(', '), 27, { gap: 8 })]), r = Math.min(212, (H - 130 - t.bottom) / 1.75), y = t.bottom + 16 + r;
      return stem(195, y, H, 13, 2) + bloom(195, y, r, PAIR[0], YE, x.months) + t.svg;
    },
    months(c, x, H) {
      const t = block(24, 50, 342, 130, [big(`Tallest in ${MON[x.best]}, smallest in ${MON[x.low]}`, 41, { lh: 1.06 })]), base = H - 154, k = (base - t.bottom - 66) / 380;
      return t.svg + x.months.map((v, i) => { const px = 30 + i * 30, y = base - 26 - v * 34 * k; return stem(px, y, base + 4, 4, v > 5 ? 2 : v > 2 ? 1 : 0) + (v > 2 ? bloom(px, y, 9 + v * 3.2, PAIR[i % 4], core(i % 4)) : leaf(px, y + 8, 0, 22, 8, LF) + leaf(px, y + 14, 50, 18, 6, LF)); }).join('') + `<path d="M0 ${f1(base)}H390V${H}H0z" fill="${SO}"></path>` + MON.map((m, i) => label(30 + i * 30, base + 30, m[0], { font: BE, size: 17, weight: 700, fill: i === x.best || i === x.low ? YE : '#F6E3D6', anchor: 'middle' })).join('');
    },
    done(c, x, H) {
      const n = c.n ? Math.max(1, Math.min(4, parseInt(c.n, 10) || 1)) : 1, t = block(24, 50, 342, H * 0.42, [big([c.n, c.title].filter(Boolean).join(' '), 60, { lh: 0.98 }), say(c.text, 25)]), shelf = H - 112, free = shelf - 70 - t.bottom, R = n === 1 ? Math.min(120, free / 2.1) : 54;
      return t.svg + Array.from({ length: n }, (_, i) => { const px = n === 1 ? 195 : 195 + (i - (n - 1) / 2) * 89, y = Math.max(t.bottom + 14 + R, shelf - 70 - Math.min(270, free) + R + [70, 0, 100, 30][i % 4] * Math.min(1, free / 330)); return stem(px, y, shelf - 68, n === 1 ? 9 : 6, free > 190 ? 2 : 0) + bloom(px, y, R, PAIR[[0, 1, 3, 4][i]], SO) + pot(px, shelf - 70, '#C7502E'); }).join('') + `<path d="M0 ${shelf}H390" stroke="${SO}" stroke-width="6"></path>`;
    },
    best(c, x, H) {
      const t = block(24, 50, 342, H * 0.55, [big(c.title, 120, { lh: 0.95 }), say(c.text, 30)]), floor = t.bottom + 20;
      return [[60, 0.5, 0], [140, 0.16, 1], [226, 0.42, 4], [318, 0.06, 0], [100, 0.78, 3], [270, 0.8, 1], [186, 0.74, 2], [356, 0.66, 3], [20, 0.9, 2]].map(([px, f, p], i) => { const R = i < 4 ? 62 : 46, y = floor + R + (H - floor - R * 2) * f; return stem(px, y, H, 6, 1) + bloom(px, y, R, PAIR[p], core(p)); }).join('') + t.svg;
    },
    hard(c, x, H) {
      const t = block(24, 236, 240, H - 350, [big(c.title, 62), say(c.text, 29)]);
      return `<path d="M0 0H390V196H0z" fill="${SKY}"></path>${stem(312, 150, 200, 5, 0)}${leaf(312, 154, -48, 34, 11, LF)}${leaf(312, 154, 48, 34, 11, LF)}<g fill="none" stroke="#FCE4D8" stroke-linecap="round" opacity=".8"><path d="M312 196C312 320 340 380 326 520S346 680 312 800" stroke-width="5"></path><path d="M320 330C352 360 358 400 382 420M330 470C300 520 304 560 286 600M330 610C354 640 356 690 376 720" stroke-width="3.5"></path></g>` + t.svg;
    },
    who(c, x, H, D) {
      const t = block(24, 46, 342, H * 0.48, [big(c.title, 112, { lh: 0.95 }), say(c.text, 31, { lh: 1.22 })]), dy = Math.max(D, t.bottom + 20 - 290);
      return move(0, dy, `<path d="M214 300V1100" stroke="#9A5B32" stroke-width="18"></path><path d="${smooth([[244, 1050], [184, 980], [244, 910], [184, 840], [244, 770], [184, 700], [244, 630], [184, 560], [244, 490], [184, 420], [226, 350]])}" fill="none" stroke="${VG}" stroke-width="9"></path>${[910, 840, 770, 700, 630, 560, 490, 420].map((y, i) => (i % 2 ? leaf(184, y, -70, 62, 20, LF) + bloom(120, y - 34, 34, PAIR[0], YE) : leaf(244, y, 70, 62, 20, LF) + bloom(316, y - 38, 36, PAIR[3], YE))).join('')}${bloom(226, 336, 46, PAIR[0], YE)}`) + t.svg;
    },
    list(c, x, H) {
      const t = block(24, 50, 342, 130, [big(c.title, 66, { lh: 0.96 })]), n = c.items.length, top = t.bottom + 24, pitch = Math.min(172, (H - 100 - top) / n), h = pitch - Math.min(14, pitch * 0.12), k = h / 158, col = [VG, '#8A3A22', '#8A6A0E', '#5B3E8C'];
      const art = [(q) => leaf(48, 134, 6, 126, 46, q) + '<path d="M48 134L60 16" stroke="#fff" stroke-width="2"></path>', (q) => Array.from({ length: 9 }, (_, j) => leaf(50, 126 - Math.floor(j / 2) * 22, j === 8 ? 0 : j % 2 ? -56 : 56, j === 8 ? 36 : 46, 12, q)).join('') + `<path d="M50 138V30" stroke="${q}" stroke-width="3"></path>`, (q) => Array.from({ length: 7 }, (_, j) => leaf(50, 96, -84 + j * 28, 78 - Math.abs(3 - j) * 10, 12, q)).join('') + `<path d="M50 138V90" stroke="${q}" stroke-width="4"></path>`];
      return t.svg + c.items.map((it, i) => { const y = top + i * pitch, ax = 40 + 100 * k, w = 346 - ax - 14, size = Math.min(25, h * 0.5), b = block(ax + 14, y, w, h - 8, [big(it.t, size, { weight: 700, ls: -0.02, lh: 1.12, fill: SO }), say(it.v, size * 0.72, { gap: 4, fill: SO })]); return `<rect x="24" y="${f1(y)}" width="342" height="${f1(h)}" fill="#fff"></rect><g transform="translate(32 ${f1(y + 8 * k)}) scale(${k.toFixed(3)})">${art[i % 3](col[i % 4])}</g>` + move(0, (h - (b.bottom - y)) / 2, b.svg); }).join('');
    },
    next(c, x, H) {
      const soil = H - 230, t = block(24, 52, 342, soil - 90, [say(c.title, 28), big(c.items.join('\n'), 62, { gap: 14 }), say(c.text, c.items.length ? 26 : 42, { gap: 18 })]);
      return t.svg + `<path d="M0 ${soil}H390V${H}H0z" fill="${SO}"></path>` + [44, 120, 196, 272, 346].map((px, i) => { const y = soil + 52 + (i % 2) * 22; return `<ellipse cx="${px}" cy="${y}" rx="11" ry="17" transform="rotate(${i * 34 - 50} ${px} ${y})" fill="${PAIR[i][1]}"></ellipse>${i % 2 ? '' : `<path d="M${px} ${y - 16}V${soil - 10}" stroke="${LF}" stroke-width="4"></path>` + leaf(px, soil - 4, -42, 26, 8, LF) + leaf(px, soil - 4, 42, 26, 8, LF)}`; }).join('');
    },
    end(c, x, H) {
      const t = block(24, 54, 342, 200, [big(c.title, 84)]), r = Math.min(150, (H - 120 - t.bottom) / 2.6), y = t.bottom + 30 + r;
      return [[70, 1.35, 3], [322, 1.25, 1]].map(([px, f, p]) => { const b = y + r * (f - 0.6); return stem(px, b, H, 7, 1, LF) + bloom(px, b, r * 0.5, PAIR[p], YE); }).join('') + stem(195, y, H, 10, 1, LF) + bloom(195, y, r, PAIR[0], YE, x.months) + t.svg;
    }
  };
  S.cards.add('garden', { photo: { font: BE, weight: 800, frame: 'arch' },
    name: 'Garden', note: 'Every month grows a flower. The hardest one is still a seedling.', fonts: ['800 20px Besley', '500 20px Besley'], draw,
    tone: { cover: ['#F8C6D6', VG], months: [SKY, VG], done: ['#FFD65C', SO], best: ['#FFF1C9', VG], hard: [SO, '#FCE4D8'], who: ['#D6E8C0', VG], list: ['#E6DAF6', SO], learned: ['#D6E8C0', VG], next: [SKY, VG], end: [VG, '#F8C6D6'] }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
