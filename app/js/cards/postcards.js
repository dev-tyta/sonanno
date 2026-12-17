/* Postcards: sent from every month. The sun sits higher in better ones. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, f1, block, label, move, uid, poss, measure } = S.draw;
  const CP = '#FFFEFA', CI = '#21356B', SEA = '#0F4C6B', CO = '#FF6A55', SA = '#FFD27A', SK = '#9FD6F0', GR = '#2F8F6B', RAIN = '#3B4E78', SH = 'Shrikhand', HA = 'Shantell Sans';
  const sign = (t, size, more) => ({ t, font: SH, size, lh: 1, ...more }), hand = (t, size, more) => ({ t, font: HA, size, lh: 1.3, weight: 500, gap: 16, ...more });
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

  function scene(w, h, v, sun) {
    const sky = v < 0.5 ? mix(RAIN, SK, v * 2) : v < 0.7 ? mix(SK, '#E4F1EE', (v - 0.5) * 5) : mix('#FFF0CF', '#FFC861', (v - 0.7) / 0.3), y = h * (sun === undefined ? 0.7 - 0.52 * v : sun), q = f1;
    return `<rect width="${w}" height="${h}" fill="${sky}"></rect><circle cx="${q(w * 0.66)}" cy="${q(y)}" r="${q(Math.min(w, h) * 0.17)}" fill="${v < 0.35 ? '#E9C9B8' : CO}"></circle><path d="M0 ${q(h * 0.62)}C${q(w * 0.22)} ${q(h * 0.4)} ${q(w * 0.36)} ${q(h * 0.5)} ${q(w * 0.56)} ${q(h * 0.62)}S${q(w * 0.86)} ${q(h * 0.5)} ${w} ${q(h * 0.54)}V${h}H0z" fill="${mix('#1E4A4C', GR, Math.min(1, v * 1.3))}"></path><path d="M0 ${q(h * 0.76)}H${w}V${h}H0z" fill="${SEA}"></path>${[0.82, 0.89, 0.96].map((k, i) => `<path d="M${q(w * (0.08 + i * 0.16))} ${q(h * k)}h${q(w * 0.34)}" stroke="${SK}" stroke-width="${q(Math.max(1, h * 0.008))}" stroke-linecap="round" opacity=".7"></path>`).join('')}`;
  }
  const stamp = (x, y, w, h, v, t, bg, turn = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${turn} ${w / 2} ${h / 2})"><rect width="${w}" height="${h}" fill="${CP}"></rect><rect width="${w}" height="${h}" fill="none" stroke="${bg}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 10.5"></rect><svg x="9" y="9" width="${w - 18}" height="${h - 36}">${scene(w - 18, h - 36, v)}</svg>${label(10, h - 11, t, { font: HA, size: 13, w: w - 20, weight: 700, fill: CI })}</g>`;
  function mark(cx, cy, r, top, year, c = CI) {
    const id = uid(), arc = r * 1.44 * 1.45, size = Math.min(r * 0.23, arc / Math.max(1, measure(top, { font: HA, weight: 700, ls: 0.06 }, 1)));
    return `<g fill="none" stroke="${c}" stroke-width="2.5"><circle cx="${cx}" cy="${cy}" r="${r}"></circle><circle cx="${cx}" cy="${cy}" r="${f1(r * 0.62)}"></circle></g><path id="${id}" d="M${f1(cx - r * 0.72)} ${cy}a${f1(r * 0.72)} ${f1(r * 0.72)} 0 0 1 ${f1(r * 1.44)} 0" fill="none"></path><text font-family="'${HA}', sans-serif" font-size="${f1(size)}" font-weight="700" fill="${c}" letter-spacing="1"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${S.draw.esc(top)}</textPath></text>${label(cx, cy + r * 0.14, String(year), { font: HA, size: r * 0.4, weight: 700, fill: c, anchor: 'middle' })}`;
  }
  const squig = (x, y, n, c = CI) => [0, 1, 2, 3].map((i) => `<path d="M${x} ${y + i * 13}${'q12 -9 24 0t24 0'.repeat(n)}" fill="none" stroke="${c}" stroke-width="2.5"></path>`).join('');
  const whose = (x) => `${poss(x.name).toUpperCase()} YEAR`;
  const ART = [
    `<rect width="120" height="150" fill="${CO}"></rect><circle cx="60" cy="70" r="36" fill="${SA}"></circle><rect y="104" width="120" height="46" fill="${SEA}"></rect>`,
    `<rect width="120" height="150" fill="${SK}"></rect><path d="M0 110L40 46L72 98L92 70L120 110V150H0z" fill="${GR}"></path>`,
    `<rect width="120" height="150" fill="${SEA}"></rect><circle cx="42" cy="52" r="26" fill="${CO}"></circle><circle cx="80" cy="96" r="34" fill="${SA}"></circle>`,
    `<rect width="120" height="150" fill="${CP}"></rect><path d="M14 130C20 60 60 120 60 60S100 70 106 18" fill="none" stroke="${CO}" stroke-width="15" stroke-linecap="round"></path><circle cx="32" cy="36" r="14" fill="${SEA}"></circle>`];
  const picture = (x, y, turn, i, k) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)}) rotate(${turn})"><rect x="-4" y="5" width="152" height="186" fill="#9A6A1E" opacity=".35"></rect><rect x="-8" y="-8" width="152" height="186" fill="${CP}"></rect><g transform="translate(4 4) scale(1.067)">${ART[i]}</g></g>`;
  /* a written card laid over a scene, right under y or, with `low`, down by the water so the sun shows */
  function note(y, H, items, turn = -2, low) {
    let t = block(48, y + 24, 270, H - 190 - y, items); if (low) { const at = Math.max(y, H - 124 - (t.bottom - y)); if (at > y) { t = block(48, at + 24, 270, t.bottom - y, items); y = at; } }
    return `<g transform="rotate(${turn} 195 ${f1(y)})"><rect x="24" y="${f1(y)}" width="316" height="${f1(t.bottom - y + 24)}" fill="${CP}"></rect>${t.svg}</g>`;
  }

  const draw = {
    cover(c, x, H, D) {
      const word = x.said || String(x.year), t = block(24, 64, 342, 46, [sign('Greetings from', 40, { fill: CI })]), o = { font: S.cards.face(SH, word), weight: 400 }, size = Math.min(104, 330 / measure(word, o, 1)), y = t.bottom + 18 + size * 0.86;
      const w = (dx, fill, stroke) => `<text x="${24 + dx}" y="${f1(y + dx)}" fill="${fill}" stroke="${stroke}" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${S.draw.esc(word)}</text>`;
      return scene(390, H, 0.86, 0.45) + `<g font-family="${S.draw.family(o.font)}" font-size="${f1(size)}">${[6, 4, 2].map((d) => w(d, CI, CI)).join('')}${w(0, CO, CP)}</g>` + t.svg + stamp(232, 566 + D, 126, 160, 0.9, x.name || String(x.year), SEA, 5) + mark(164, 646 + D, 58, whose(x), x.year, CP) + squig(10, 624 + D, 2, CP);
    },
    months(c, x, H) {
      const t = block(24, 50, 342, 44, [sign('Twelve months', 40)]), top = t.bottom + 28, k = Math.min(1, (H - 96 - top) / 590);
      return t.svg + `<g transform="translate(${f1(195 - 171 * k)} ${f1(top)}) scale(${k.toFixed(3)})">${MON.map((m, i) => stamp((i % 3) * 117, Math.floor(i / 3) * 149, 108, 140, x.months[i] / 10, m, SEA)).join('')}</g>`;
    },
    done(c, x, H) {
      const n = c.n ? Math.max(1, Math.min(4, parseInt(c.n, 10) || 1)) : 4, t = block(24, 50, 342, H * 0.36, [sign([c.n, c.title].filter(Boolean).join(' '), 58, { lh: 0.98 }), hand(c.text, 27)]), top = t.bottom + 40, rows = n > 2 ? 2 : 1, k = Math.min(n === 1 ? 1.7 : 1.05, (H - 100 - top) / (rows * 206));
      const spots = [[38, 10, -8], [208, 0, 6], [44, 216, 5], [206, 226, -6]];
      return t.svg + (n === 1 ? picture(195 - 68 * k, top + 8, -5, 0, k) : spots.slice(0, n).map(([px, py, turn], i) => picture(195 + (px - 195) * Math.max(k, 0.8) , top + py * k, turn, i, k)).join(''));
    },
    best(c, x, H) {
      const t = block(24, 56, 342, 170, [x.best !== null && sign('Greetings from', 30, { fill: CI }), sign(c.title, 96, { fill: CO })].filter(Boolean));
      return scene(390, H, 1, (t.bottom + 104) / H) + t.svg + note(t.bottom + 34, H, [hand(c.text, 29, { fill: CI })], 2, true);
    },
    hard(c, x, H) {
      const t = block(24, 56, 342, 150, [!c.serious && x.low !== null && sign('Greetings from', 30, { fill: CP }), sign(c.title, 88, { fill: CP })].filter(Boolean));
      return scene(390, H, 0.1) + Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 71) % 400} ${(i * 127) % (H - 220)}l-9 30" stroke="${SK}" stroke-width="2.5" stroke-linecap="round" opacity=".5"></path>`).join('') + t.svg + note(t.bottom + 34, H, [hand(c.text, 29, { fill: CI })]);
    },
    who(c, x, H, D) {
      const t = block(44, 74, 302, H - 400, [sign(c.title, 88, { fill: CO }), hand(c.text, 35, { fill: CI, gap: 20 })]), dy = Math.max(D, t.bottom + 22 - 420), by = 48 + dy;
      const to = /^just me$/i.test(c.title) ? 'me' : c.title;
      return `<rect x="20" y="48" width="350" height="${690 + D}" fill="${CP}"></rect>` + t.svg + move(20, by, `<path d="M24 372H326" stroke="${CI}" stroke-width="2.5"></path>` + (dy - D < 40 ? `<path d="M24 604H326M24 656H326" stroke="${CI}" stroke-width="2"></path>${label(28, 594, `To ${to},`, { font: HA, size: 27, w: 290, weight: 600, fill: CI })}${label(28, 646, `from ${x.name || 'me'}`, { font: HA, size: 27, w: 290, weight: 600, fill: CI })}` : '') + stamp(206, 396, 120, 150, 0.8, 'Thank you', CP, 3) + `<rect x="203" y="393" width="126" height="156" fill="none" stroke="${CI}" stroke-width="1.5" opacity=".35" transform="rotate(3 266 471)"></rect>` + squig(24, 432, 2) + mark(190, 452, 52, whose(x), x.year));
    },
    list(c, x, H) {
      const t = block(24, 50, 342, 130, [sign(c.title, 62, { fill: CO, lh: 0.98 })]), n = c.items.length, top = t.bottom + 26;
      if (n <= 3 && c.items.every((i) => i.t.length <= 12 && !i.v)) {
        const k = (H - 96 - top) / 560, spot = [[120, 102, 98, CI], [262, 288, 98, '#C93A24'], [132, 466, 86, '#1C6E50']];
        return t.svg + `<g transform="translate(${f1(195 - 195 * k)} ${f1(top)}) scale(${k.toFixed(3)})">${squig(150, 82, 5) + squig(-20, 268, 4) + squig(190, 448, 4)}${c.items.map((it, i) => { const [cx, cy, r, col] = spot[i]; return `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="${CP}"></circle>` + mark(cx, cy, r, it.t.toUpperCase(), x.year, col); }).join('')}</g>`;
      }
      const h = Math.min(92, (H - 104 - top) / n), size = Math.min(29, h * 0.5);
      return t.svg + c.items.map((it, i) => { const y = top + i * h; return label(24, y + h * 0.66, it.t, { font: HA, size, w: it.v ? 236 : 342, weight: 600, fill: CI }) + (it.v ? label(366, y + h * 0.66, it.v, { font: HA, size: size * 0.75, w: 96, weight: 500, fill: CI, anchor: 'end' }) : '') + `<path d="M24 ${f1(y + h * 0.88)}H366" stroke="${[CO, SEA, GR, '#D99A1C'][i % 4]}" stroke-width="3"></path>`; }).join('');
    },
    next(c, x, H, D) {
      const t = block(24, 56, 342, 110, [sign(c.title, 46, { fill: CI })]);
      return scene(390, H, 0.78, (t.bottom + 104) / H) + t.svg + note(t.bottom + 28, H, [hand(c.items.join('\n'), 34, { fill: CI, weight: 700, lh: 1.24 }), hand(c.text, c.items.length ? 25 : 34, { fill: CI })], 1.5, true);
    },
    end(c, x, H, D) {
      const t = block(24, 60, 342, 190, [sign(c.title, 80, { fill: CP })]);
      return scene(390, H, 0.3, 0.52) + t.svg + stamp(226, 540 + D, 126, 160, 0.95, x.word, SEA, 4) + mark(158, 620 + D, 58, whose(x), x.year, CP) + squig(4, 598 + D, 2, CP);
    }
  };
  S.cards.add('postcards', { photo: { font: SH, weight: 400, frame: 'postcard' },
    name: 'Postcards', note: 'Twelve stamps. The sun sits higher in better months.', fonts: ['400 20px Shrikhand', "500 20px 'Shantell Sans'"], draw,
    tone: { cover: ['#FFDC94', CI], months: [SEA, CP], done: [SA, CI], best: ['#FFC861', CI], hard: ['#4A6386', CP], who: [CO, CI], list: [CP, CI], learned: [SK, CI], next: ['#FFE5B2', CI], end: ['#77A0BF', CP] }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
