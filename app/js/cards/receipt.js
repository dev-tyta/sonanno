/* Receipt: one long receipt, printed month by month. The ink fades through the hardest one. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, TAU, f1, block, label, move, poss } = S.draw;
  const I = '#2A2350', G = '#B7A4F5', PAP = '#FDFDFB', A = '#FF5A36', RED = '#D63A17', MM = 'Martian Mono', DT = 'Doto', X = 52, IW = 286;
  const tall = (t, size, more) => ({ t: String(t).toUpperCase(), font: MM, size, lh: 1, weight: 800, ls: -0.02, ...more });
  const doto = (t, size, more) => ({ t: String(t).toUpperCase(), font: DT, size, lh: 0.84, weight: 900, ...more });
  const body = (t, size, more) => ({ t, font: MM, size, lh: 1.42, weight: 600, gap: 18, ...more });

  function paper(top, bottom, up, down) {
    const edge = (y, dir) => Array.from({ length: 23 }, (_, i) => `${f1(28 + i * 334 / 22)} ${f1(y + (i % 2 ? 9 * dir : 0))}`);
    const pts = (up ? edge(top, 1) : [`28 ${top}`, `362 ${top}`]).concat(down ? edge(bottom, -1).reverse() : [`362 ${bottom}`, `28 ${bottom}`]).join('L');
    return `<path d="M${pts}z" fill="${I}" opacity=".16" transform="translate(0 9)"></path><path d="M${pts}z" fill="${PAP}"></path>`;
  }
  const dash = (y) => `<path d="M${X} ${f1(y)}h${IW}" stroke="${I}" stroke-width="2" stroke-dasharray="6 5"></path>`;
  const row = (y, a, b, size = 16) => label(X, y, a, { font: MM, size, w: 190 }) + label(X + IW, y, b, { font: MM, size, w: 160, weight: 700, anchor: 'end' });
  function bars(s, x, y, w, h) {
    let at = 0, i = 0, o = '';
    while (at < w - 6) { const c = s.charCodeAt(i % s.length) + i * 7, b = 1.5 + (c % 4) * 1.5; o += `<rect x="${f1(x + at)}" y="${f1(y)}" width="${b}" height="${f1(h)}" fill="${I}"></rect>`; at += b + 2 + (c % 3) * 1.5; i++; }
    return o;
  }
  const cells = (x, y, v, c) => Array.from({ length: 10 }, (_, i) => `<rect x="${x + i * 17.5}" y="${f1(y)}" width="14" height="16" fill="${i < v ? c : 'none'}" stroke="${c}" opacity="${i < v ? 1 : 0.35}"></rect>`).join('');
  const TILE = [
    () => [54, 44, 34, 24, 14, 5].map((r) => `<circle cx="60" cy="60" r="${r}" stroke-width="4"></circle>`).join(''),
    () => [14, 32, 50, 68, 86, 104].map((y) => `<path d="M0 ${y}q15 -16 30 0t30 0t30 0t30 0" stroke-width="5"></path>`).join(''),
    () => Array.from({ length: 36 }, (_, i) => `<circle cx="${10 + (i % 6) * 20}" cy="${10 + Math.floor(i / 6) * 20}" r="${2 + (i * 5) % 7}" fill="${I}" stroke="none"></circle>`).join(''),
    () => Array.from({ length: 6 }, (_, i) => `<path d="M${i * 20} 120L120 ${i * 20}M0 ${120 - i * 20}L${120 - i * 20} 0" stroke-width="${3 + i % 3 * 2}"></path>`).join('')
  ];

  const draw = {
    cover(c, x, H) {
      const g = H / 844, t = block(X - 3, 92, IW + 6, 200 * g, [doto(`${x.name || 'My'}\n${x.year}`, 119)]);
      const rows = [x.said && ['Mood', x.said], x.best !== null && ['High', MON[x.best]], x.low !== null && ['Low', MON[x.low]], x.done && ['Finished', String(x.done)]].filter(Boolean), step = 38 * g; let y = t.bottom + 24;
      let o = dash(y); y += 34; rows.forEach(([a, b]) => { o += row(y, a, b); y += step; }); o += dash(y - 8 * g); y += 30 * g;
      o += row(y, 'TOTAL', '1 YEAR', 22); y += 22;
      return paper(56, H + 20, true, false) + t.svg + o + bars((x.name + x.year + x.word).toUpperCase(), X, y, IW, 64 * g) + (x.calm ? '' : label(195, y + 64 * g + 30, 'No refunds. No exchanges.', { font: MM, size: 15, anchor: 'middle' }));
    },
    months(c, x, H) {
      const t = block(X, 44, IW, 120, [tall('How it\nfelt', 60)]), top = t.bottom + 34, h = Math.min(44, (H - 106 - top) / 12);
      return paper(-20, H + 20) + t.svg + dash(top - 16) + MON.map((m, i) => {
        const y = top + i * h, hi = i === x.best, ink = hi ? PAP : i === x.low ? RED : I;
        return `<g fill="${ink}">${hi ? `<rect x="${X - 10}" y="${f1(y)}" width="${IW + 20}" height="${f1(h - 4)}" fill="${I}"></rect>` : ''}${label(X, y + h / 2 + 4, m.slice(0, 3), { font: MM, size: 16, weight: hi ? 700 : 400, fill: ink })}${cells(X + 52, y + h / 2 - 10, x.months[i], ink)}${label(X + IW, y + h / 2 + 4, String(x.months[i]), { font: MM, size: 16, weight: 700, fill: ink, anchor: 'end' })}</g>`;
      }).join('');
    },
    done(c, x, H) {
      const tiles = c.n ? Math.max(1, Math.min(4, parseInt(c.n, 10) || 1)) : 0, room = H - 110;
      const t = block(X, 50, IW, tiles ? room - 50 - 150 : room - 170, [c.n && doto(c.n + 'x', 200, { lh: 0.8 }), tall(c.title, c.n ? 29 : 54, { lh: 1.14, gap: 18 }), body(c.text, 18, { weight: 400, lh: 1.5 })].filter(Boolean));
      const top = t.bottom + 24, size = Math.min(tiles === 1 ? 240 : 137, (room - top - (tiles > 2 ? 12 : 0)) / (tiles > 2 ? 2 : 1));
      return paper(-20, H + 20) + t.svg + (tiles ? Array.from({ length: tiles }, (_, i) => `<g transform="translate(${f1(X + (i % 2) * (size + 12))} ${f1(top + (i >> 1) * (size + 12))}) scale(${(size / 120).toFixed(3)})"><g stroke="${I}" fill="none">${TILE[i]()}<rect width="120" height="120" stroke-width="3"></rect></g></g>`).join('') : dash(top) + bars(c.title, X, top + 22, IW, Math.min(120, room - top - 22)));
    },
    best(c, x, H) {
      const t = block(X, 48, IW, H - 420, [tall(c.title, 96), body(c.text, 23)]), y = t.bottom + 24, cy = Math.max(y + 150, (y + H - 100) / 2);
      return paper(-20, H + 20) + t.svg + dash(y) + move(195, cy, `<g transform="rotate(-12)"><circle r="112" fill="none" stroke="${RED}" stroke-width="6"></circle><circle r="98" fill="none" stroke="${RED}" stroke-width="2"></circle>${label(0, -26, 'BEST OF', { font: MM, size: 24, weight: 800, fill: RED, anchor: 'middle' })}${label(0, 40, String(x.year), { font: MM, size: 66, weight: 800, ls: -0.02, fill: RED, anchor: 'middle' })}${label(0, 72, 'PAID IN FULL', { font: MM, size: 15, weight: 700, fill: RED, anchor: 'middle' })}</g>`);
    },
    hard(c, x, H) {
      const t = block(X, 44, IW, H - 300, [tall(c.title, 80), body(c.text, 23)]), y = t.bottom + 24, has = x.low !== null && c.title === MON[x.low];
      return paper(-20, H + 20) + t.svg + dash(y) + (has ? Array.from({ length: Math.max(0, Math.floor((H - 104 - y) / 33)) }, (_, i) => `<g opacity="${f1(Math.max(0.05, 0.92 - i * 0.085) * 100) / 100}">${label(X, y + 34 + i * 33, `${c.title.slice(0, 3)} ${String(i + 1).padStart(2, '0')}`, { font: MM, size: 16 })}${label(195, y + 34 + i * 33, '................', { font: MM, size: 16, anchor: 'middle' })}${label(X + IW, y + 34 + i * 33, String(x.months[x.low]), { font: MM, size: 16, anchor: 'end' })}</g>`).join('') : '');
    },
    who(c, x, H, D) {
      const t = block(X, 56, IW, H - 440, [doto(c.title, 158), body(c.text, 24, { lh: 1.4 })]), y = Math.max(430 + D, t.bottom + 46), own = /^just me$/i.test(c.title) ? 'My' : poss(c.title);
      return paper(-20, H + 20) + t.svg + dash(t.bottom + 20) + `<g transform="translate(14 ${f1(y)}) rotate(-4 173 113)"><rect y="9" width="346" height="226" rx="14" fill="${I}" opacity=".2"></rect><rect width="346" height="226" rx="14" fill="${A}"></rect>${label(22, 42, own + ' loyalty card', { font: MM, size: 20, w: 300, weight: 700, fill: I })}${MON.map((m, i) => move(46 + (i % 6) * 51, 88 + Math.floor(i / 6) * 54, `<ellipse rx="21" ry="22" fill="${PAP}"></ellipse>` + label(0, 8, m[0], { font: DT, size: 23, weight: 900, fill: I, anchor: 'middle', more: `transform="rotate(${(i * 37) % 24 - 12})"` }))).join('')}${label(22, 204, 'Full card. Start another.', { font: MM, size: 14, fill: I })}</g>`;
    },
    list(c, x, H) {
      const t = block(X, 44, IW, 150, [tall(c.title, 68)]), n = c.items.length, top = t.bottom + 30, bottom = H - 118, h = Math.min(130, (bottom - top) / n), code = h > 78;
      return paper(-20, H - 74, false, true) + t.svg + dash(top - 10) + c.items.map((it, i) => { const y = top + i * h, size = Math.min(20, h * 0.5); return (it.v ? label(X, y + size * 1.15, it.t, { font: MM, size, w: 190, weight: 700 }) + label(X + IW, y + size * 1.15, it.v, { font: MM, size: size * 0.8, w: 90, anchor: 'end' }) : label(X, y + size * 1.15, it.t, { font: MM, size, w: IW, weight: 700 })) + (code ? bars(it.t || 'x', X, y + 36, IW, h - 54) : ''); }).join('');
    },
    next(c, x, H) {
      const t = block(X, 44, IW, 130, [tall(c.title, 46, { lh: 1.16 })]), items = c.items, rows = block(X + 40, t.bottom + 44, IW - 40, H - 300 - t.bottom, items.map((i, n) => body(i, 25, { gap: n ? 16 : 0, lh: 1.2 })));
      let o = ''; const ys = [...rows.svg.matchAll(/<text [^>]*font-size="([\d.]+)"[^>]*><tspan x="[^"]*" y="([\d.]+)"/g)];
      ys.forEach(([, s, y]) => { o += `<rect x="${X}" y="${f1(+y - s * 0.86)}" width="22" height="22" fill="none" stroke="${I}" stroke-width="3"></rect>`; });
      const y = items.length ? rows.bottom + 26 : t.bottom + 20, b = block(X, y + 24, IW, H - 190 - y, [body(c.text, items.length ? 21 : 28)]);
      return paper(-20, H + 20) + t.svg + dash(t.bottom + 20) + rows.svg + o + (items.length && c.text ? dash(y) : '') + b.svg + (H - 110 - b.bottom > 80 ? bars(c.title, X, Math.max(b.bottom + 24, H - 176), IW, 64) : '');
    },
    end(c, x, H) {
      const t = block(X, 100, IW, H * 0.4, [tall(c.title, 84)]), y = t.bottom + 30;
      return paper(56, H - 74, true, true) + t.svg + dash(y) + (x.said ? row(y + 40, 'In one word', x.said, 18) : '') + bars(String(x.year) + x.word, X, y + 66, IW, Math.max(60, H - 170 - y - 66));
    }
  };
  const t = [G, I];
  S.cards.add('receipt', { photo: { font: MM, weight: 800, frame: 'print' }, name: 'Receipt', note: 'One long receipt, printed month by month. The ink fades through the hardest one.', fonts: ["400 20px 'Martian Mono'", "900 20px Doto"], draw, tone: { next: t } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
