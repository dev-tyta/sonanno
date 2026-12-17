/* Merge: the year as a branch. A hard month is a conflict. For people who write code. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, f1, block, label, smooth, move, measure } = S.draw;
  const N = '#0E1230', NF = '#E9ECFF', NA = '#163F7A', NB = '#B9DAFF', RD = '#6A2A18', RF = '#FFD0BC', NL = '#7C87D6', Y = '#FFD25E', G = 'Geist', GM = 'Geist Mono';
  const head = (t, size, more) => ({ t, font: G, size, lh: 0.96, weight: 700, ls: -0.045, ...more }), mono = (t, size, more) => ({ t, font: GM, size, lh: 1.4, weight: 500, gap: 18, ...more });
  const slug = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

  /* lines of a diff, each on its own ground. rows: {s: sign, t, bg, fg, size} */
  function diff(y, room, rows) {
    let k = 1, laid;
    for (; ; k *= 0.94) { let at = y; laid = rows.map((r) => { const b = block(60, at + 9, 306, 9999, [mono(r.t, r.size * k, { fill: r.fg })]), h = b.bottom - at + 9, o = { at, h, b, r }; at += h + (r.gap || 0); return o; }); if (at - y <= room || k < 0.3) break; }
    return { svg: laid.map(({ at, h, b, r }) => `<rect y="${f1(at)}" width="390" height="${f1(h + 0.5)}" fill="${r.bg}"></rect>${r.s ? label(26, at + 9 + r.size * k * 1.05, r.s, { font: GM, size: r.size * k, weight: 500, fill: r.fg }) : ''}${b.svg}`).join(''), bottom: laid.length ? laid[laid.length - 1].at + laid[laid.length - 1].h : y };
  }
  const dot = (x, y, r, fill, stroke, w = 9) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"></circle>`;
  const yy = (n) => String(n).slice(2);

  const draw = {
    cover(c, x, H, D) {
      const t = block(24, 52, 342, 240, [head(`Merge ${x.year} into ${x.year + 1}`, 78)]), tag = [slug(x.name), slug(x.word)].filter(Boolean).join('/'), size = Math.min(21, 310 / measure(tag, { font: GM, weight: 500 }, 1)), y = t.bottom + 20, w = measure(tag, { font: GM, weight: 500 }, size) + 28;
      const top = y + 64, k = Math.min(1, (H - 84 - top) / 430);
      return t.svg + `<rect x="24" y="${f1(y)}" width="${f1(w)}" height="42" rx="8" fill="${NA}"></rect>${label(38, y + 28, tag, { font: GM, size, weight: 500, fill: NB })}` + `<g transform="translate(0 ${f1(top)})"><path d="M300 0V600" stroke="${NL}" stroke-width="10"></path><path d="${smooth([[300, 0], [110, 84 * k], [150, 144 * k], [80, 204 * k], [130, 264 * k], [300, 364 * k]])}" fill="none" stroke="${Y}" stroke-width="10"></path>${[[110, 84], [150, 144], [80, 204], [130, 264]].map(([px, py]) => dot(px, py * k, 15, N, Y)).join('')}${dot(300, 0, 15, N, NL)}<circle cx="300" cy="${f1(364 * k)}" r="30" fill="${Y}"></circle><path d="M286 ${f1(364 * k)}l10 11 19-21" fill="none" stroke="${N}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path>${label(330, 7, yy(x.year), { font: GM, size: 19, fill: NF })}${label(342, 364 * k + 8, yy(x.year + 1), { font: GM, size: 19, fill: NF })}</g>`;
    },
    months(c, x, H) {
      const t = block(24, 50, 342, 130, [head('Twelve commits', 64)]), top = t.bottom + 36, step = Math.min(45, (H - 116 - top) / 11), pts = x.months.map((v, i) => [104 + v * 17, top + i * step]);
      return t.svg + `<path d="${smooth(pts)}" fill="none" stroke="${Y}" stroke-width="8"></path>` + pts.map(([px, y], i) => { const hi = i === x.best, lo = i === x.low; return label(24, y + 7, MON[i].slice(0, 3).toLowerCase(), { font: GM, size: 19, weight: hi || lo ? 700 : 400, fill: lo ? RF : NF }) + dot(px, y, hi ? 18 : 12, hi ? Y : lo ? RF : N, lo ? RF : Y, 7) + (hi || lo ? label(px > 240 ? px - 30 : px + 30, y + 7, hi ? 'high' : 'low', { font: GM, size: 19, weight: 700, fill: hi ? Y : RF, anchor: px > 240 ? 'end' : '' }) : ''); }).join('');
    },
    done(c, x, H) {
      const band = Math.min(290, H - 480), n = block(16, 70, 358, band - 28, [head('+' + (c.n || '1'), 300, { lh: 0.8, ls: -0.07, fill: NB })]), t = block(24, 56 + band + 30, 342, 130, [head(c.title, 62)]);
      return `<rect y="56" width="390" height="${f1(band)}" fill="${NA}"></rect>` + n.svg + t.svg + (c.text ? diff(t.bottom + 24, H - 100 - t.bottom - 24, [{ s: '+', t: c.text, bg: NA, fg: NB, size: 25 }]).svg : '');
    },
    best(c, x, H) {
      const t = block(24, 52, 342, 140, [head(x.best === null ? c.title : `Shipped in ${c.title}`, 72)]), tag = `v${x.year}` + (x.best === null ? '' : '.' + (x.best + 1)), d = diff(t.bottom + 28, H * 0.42, [{ s: '+', t: c.text, bg: NA, fg: NB, size: 28 }]);
      const y = Math.max(d.bottom + 60, (d.bottom + H - 110) / 2);
      return t.svg + d.svg + `<path d="M0 ${f1(y)}H390" stroke="${Y}" stroke-width="10"></path>${dot(60, y, 15, N, Y)}${dot(140, y, 15, N, Y)}<circle cx="268" cy="${f1(y)}" r="42" fill="${Y}"></circle><path d="M248 ${f1(y)}l14 16 27-30" fill="none" stroke="${N}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"></path>${label(268, y + 76, tag, { font: GM, size: 22, weight: 700, fill: Y, anchor: 'middle' })}`;
    },
    hard(c, x, H) {
      const m = x.low, up = m === null ? -1 : x.months.findIndex((v, i) => i > m && v >= Math.max(5, x.months[m] + 2));
      if (c.serious || m === null) { const t = block(24, 52, 342, 150, [head(c.title, 84)]), d = diff(t.bottom + 28, H - 130 - t.bottom, [{ s: '', t: c.text, bg: RD, fg: RF, size: 30 }]); return t.svg + d.svg; }
      const t = block(24, 52, 342, 150, [head(`Conflict in ${c.title}`, 66)]), rows = [{ s: '<', t: c.title.toLowerCase(), bg: RD, fg: RF, size: 19 }, { s: '−', t: c.text, bg: RD, fg: RF, size: 29 }];
      if (up > 0) rows.push({ t: '=======', bg: N, fg: '#A9B2F0', size: 19 }, { s: '+', t: `Back up to ${x.months[up]} by ${MON[up]}.`, bg: NA, fg: NB, size: 29 }, { s: '>', t: MON[up].toLowerCase(), bg: NA, fg: NB, size: 19 });
      return t.svg + diff(t.bottom + 40, H - 140 - t.bottom, rows).svg;
    },
    who(c, x, H, D) {
      const t = block(24, 52, 342, H * 0.5, [head(`Written ${/^just me$/i.test(c.title) ? 'by me' : 'with ' + c.title}`, 82), mono(c.text, 29, { lh: 1.28 })]), a = [], b = [];
      for (let i = 0; i <= 6; i++) { a.push([i % 2 ? 110 : 280, i * 92]); b.push([i % 2 ? 280 : 110, i * 92]); }
      return move(0, 424 + Math.max(D, t.bottom + 34 - 404), `<path d="${smooth(a)}" fill="none" stroke="${Y}" stroke-width="14"></path><path d="${smooth(b)}" fill="none" stroke="${N}" stroke-width="26"></path><path d="${smooth(b)}" fill="none" stroke="${RF}" stroke-width="14"></path>${a.map(([px, y]) => `<circle cx="${px}" cy="${y}" r="20" fill="${Y}"></circle>`).join('')}${b.map(([px, y]) => `<circle cx="${px}" cy="${y}" r="20" fill="${RF}"></circle>`).join('')}`) + t.svg;
    },
    list(c, x, H) {
      const t = block(24, 52, 342, 170, [head(c.title, 78)]), top = t.bottom + 26, nums = c.items.map((i) => parseFloat(String(i.v).replace(/,/g, '')) || 0), most = Math.max(...nums), squares = c.items.length <= 4 && most ? 7 : 0, room = H - 100 - top - (squares ? 190 : 0);
      if (!most) return t.svg + diff(top, room, c.items.map((i) => ({ s: '+', t: [i.t, i.v].filter(Boolean).join(' '), bg: NA, fg: NB, size: 25, gap: 4 }))).svg;
      const h = Math.min(62, room / c.items.length), size = Math.min(19, h * 0.4);
      return t.svg + c.items.map((it, i) => label(24, top + i * h + size, it.t, { font: GM, size, w: 210, weight: 500, fill: NF }) + label(366, top + i * h + size, it.v, { font: GM, size, w: 124, weight: 500, fill: NF, anchor: 'end' }) + `<rect x="24" y="${f1(top + i * h + size * 1.5)}" width="${f1(Math.max(4, 342 * nums[i] / most))}" height="${f1(Math.min(16, h * 0.3))}" fill="${Y}"></rect>`).join('') + (squares ? move(24, H - 278, MON.map((m, i) => Array.from({ length: 6 }, (_, j) => `<rect x="${f1(i * 28.8)}" y="${f1(j * 28.8)}" width="24" height="24" rx="3" fill="${NB}" opacity="${f1(Math.max(0.1, Math.min(1, x.months[i] / 9 - ((i * 7 + j * 11 + (i * j) % 4 * 3) % 6) * 0.13)))}"></rect>`).join('')).join('')) : '');
    },
    next(c, x, H, D) {
      const t = block(24, 52, 342, 140, [head(c.title, 66)]), d = diff(t.bottom + 28, H - 130 - t.bottom, c.items.map((i) => ({ s: '+', t: i, bg: NA, fg: NB, size: 28, gap: 4 })).concat(c.text ? [{ s: '', t: c.text, bg: N, fg: NF, size: c.items.length ? 23 : 34 }] : []));
      const y = Math.max(d.bottom + 34, H - 270);
      return t.svg + d.svg + `<path d="M110 ${f1(y)}V${H}" stroke="${NL}" stroke-width="10"></path><path d="${smooth([[110, y + 24], [290, y + 110]])}V${H}" fill="none" stroke="${Y}" stroke-width="10" stroke-dasharray="3 17" stroke-linecap="round"></path>${dot(110, y + 24, 15, N, NL)}${label(140, y + 18, yy(x.year + 1), { font: GM, size: 19, fill: NF })}`;
    },
    end(c, x, H) {
      const t = block(24, 52, 342, 200, [head(c.title, 88)]), y = (t.bottom + 20 + H - 110) / 2, r = Math.min(120, (H - 130 - t.bottom) / 2.4);
      return `<path d="M195 ${f1(t.bottom + 30)}V${H}" stroke="${NL}" stroke-width="10"></path><circle cx="195" cy="${f1(y)}" r="${f1(r)}" fill="${Y}"></circle>` + move(195, y - r * 0.12, `<g transform="scale(${(r / 120).toFixed(3)})"><path d="M-44 -6l32 36 60-68" fill="none" stroke="${N}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"></path>${label(0, 76, 'merged', { font: GM, size: 26, weight: 700, fill: N, anchor: 'middle' })}</g>`) + t.svg;
    }
  };
  S.cards.add('merge', { photo: { font: G, weight: 700, frame: 'file', mono: GM }, name: 'Merge', note: 'For developers. The year as a branch, a hard month as a conflict.', fonts: ['700 20px Geist', "500 20px 'Geist Mono'"], draw, tone: { next: [N, NF] } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
