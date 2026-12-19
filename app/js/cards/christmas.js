/* Christmas: a string of lights, one bulb a month. The better the month, the brighter it glows. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, TAU, f1, block, label } = S.draw;
  const RED = '#B5162B', PINE = '#0F3B2C', FIR = '#185A40', HOLLY = '#2E7D4F', NIGHT = '#14213D', GOLD = '#F4B740', CREAM = '#FFF4E2', CRAN = '#7A1626', CAP = '#2A3B33', SLATE = '#1C2838', LB = 'Lobster', LT = 'Literata';
  const LIGHTS = ['#FF4A3D', '#FFC23D', '#3FD07A', '#4FA3FF', '#FF7EB6'], BALLS = ['#E8433A', GOLD, '#D9DDE3', '#4FA3FF', '#FF7EB6'];
  const big = (t, size, more) => ({ t, font: LB, size, lh: 1.04, weight: 400, ...more }), say = (t, size, more) => ({ t, font: LT, size, lh: 1.3, weight: 500, gap: 14, ...more });
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const rnd = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  const op = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;

  /* one bulb hanging from (x, y). v (0 to 1) is how good its month was: the glass fills with colour and the glow spreads */
  function bulb(x, y, s, c, v, turn = 0, g = 1) {
    const glass = mix(mix(c, '#26272E', 0.72), c, op(v)), q = (k) => f1(k * s);
    const halo = v > 0.25 ? `<g class="twinkle"><circle cy="${q(1.45)}" r="${q((1.2 + 2.6 * v) * g)}" fill="${c}" opacity="${op(0.06 + 0.16 * v)}"></circle><circle cy="${q(1.45)}" r="${q((0.9 + 1.2 * v) * Math.sqrt(g))}" fill="${c}" opacity="${op(0.14 + 0.3 * v)}"></circle></g>` : '';
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)})">${halo}<path d="M${q(-0.26)} ${q(0.5)}C${q(-0.95)} ${q(0.95)} ${q(-0.7)} ${q(1.95)} 0 ${q(2.3)}C${q(0.7)} ${q(1.95)} ${q(0.95)} ${q(0.95)} ${q(0.26)} ${q(0.5)}Z" fill="${glass}"></path><rect x="${q(-0.32)}" width="${q(0.64)}" height="${q(0.6)}" rx="${q(0.1)}" fill="${CAP}"></rect><ellipse cx="${q(-0.3)}" cy="${q(1.2)}" rx="${q(0.11)}" ry="${q(0.34)}" transform="rotate(18 ${q(-0.3)} ${q(1.2)})" fill="#FFFFFF" opacity="${op(0.15 + 0.5 * v)}"></ellipse></g>`;
  }
  /* a wire through the points, sagging between them */
  function wire(pts, sag, c, w = 2.5) {
    let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [p, q] = pts[i]; d += `Q${f1((a + p) / 2)} ${f1((b + q) / 2 + sag * 2)} ${f1(p)} ${f1(q)}`; }
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"></path>`;
  }
  const snow = (n, H, seed, o = 0.6, top = 0) => `<g fill="#FFFFFF" opacity="${o}">${Array.from({ length: n }, (_, i) => `<circle cx="${f1(rnd(seed + i) * 390)}" cy="${f1(top + rnd(seed + i + 500) * (H - top))}" r="${f1(1.2 + rnd(seed + i + 900) * 2.6)}"></circle>`).join('')}</g>`;
  const star = (cx, cy, R, c, k = 0.45) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - TAU / 4, r = i % 2 ? R * k : R; return (i ? 'L' : 'M') + f1(cx + r * Math.cos(a)) + ' ' + f1(cy + r * Math.sin(a)); }).join('')}Z" fill="${c}"></path>`;
  const sparkle = (x, y, r, c) => `<path class="twinkle" d="M${f1(x)} ${f1(y - r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x - r)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - r)}Z" fill="${c}"></path>`;
  const glow = (cx, cy, R, c) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.9)}" fill="${c}" opacity=".1"></circle><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.3)}" fill="${c}" opacity=".18"></circle>`;

  /* a tree with the year wound round it: three swags of four bulbs, January at the top, and a star */
  function tree(cx, top, h, months) {
    const W = h * 0.86, s = h * 0.034, tiers = [0, 1, 2].map((k) => ({ y0: top + h * (0.06 + 0.24 * k), y1: top + h * (0.4 + 0.27 * k), hw: (W / 2) * (0.5 + 0.25 * k) }));
    let o = `<rect x="${f1(cx - h * 0.05)}" y="${f1(top + h * 0.9)}" width="${f1(h * 0.1)}" height="${f1(h * 0.14)}" fill="#5A3420"></rect>`;
    tiers.forEach(({ y0, y1, hw }, k) => { o += `<path d="M${f1(cx)} ${f1(y0)}L${f1(cx + hw)} ${f1(y1)}Q${f1(cx)} ${f1(y1 + h * 0.05)} ${f1(cx - hw)} ${f1(y1)}Z" fill="${k % 2 ? FIR : PINE}"></path>`; });
    tiers.forEach(({ y0, y1, hw }, k) => {
      const at = (f) => [hw * 0.9 * f, y0 + (y1 - y0) * f], [ea, ya] = at(0.55), [eb, yb] = at(0.78), L = k % 2 ? [cx + ea, ya] : [cx - ea, ya], R = k % 2 ? [cx - eb, yb] : [cx + eb, yb], C = [cx, (ya + yb) / 2 + (y1 - y0) * 0.26];
      o += `<path d="M${f1(L[0])} ${f1(L[1])}Q${f1(C[0])} ${f1(C[1])} ${f1(R[0])} ${f1(R[1])}" fill="none" stroke="${GOLD}" stroke-width="${f1(Math.max(1.2, h * 0.005))}" opacity=".85"></path>`;
      [0.14, 0.38, 0.62, 0.86].forEach((u, j) => { const i = k * 4 + j, px = (1 - u) ** 2 * L[0] + 2 * u * (1 - u) * C[0] + u * u * R[0], py = (1 - u) ** 2 * L[1] + 2 * u * (1 - u) * C[1] + u * u * R[1]; o += bulb(px, py, s, LIGHTS[i % 5], months[i] / 10, 0, 0.55); });
    });
    return o + glow(cx, top + h * 0.04, h * 0.07, GOLD) + star(cx, top + h * 0.04, h * 0.075, GOLD);
  }
  function present(cx, base, w, h, box, rib) {
    const x = cx - w / 2, y = base - h, lid = Math.min(h * 0.2, 26), b = w * 0.22;
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${box}"></rect><rect x="${f1(x - w * 0.04)}" y="${f1(y)}" width="${f1(w * 1.08)}" height="${f1(lid)}" fill="${mix(box, '#000000', 0.18)}"></rect><rect x="${f1(cx - w * 0.07)}" y="${f1(y)}" width="${f1(w * 0.14)}" height="${f1(h)}" fill="${rib}"></rect><g fill="${rib}"><ellipse cx="${f1(cx - b * 0.75)}" cy="${f1(y - b * 0.4)}" rx="${f1(b * 0.8)}" ry="${f1(b * 0.42)}" transform="rotate(-24 ${f1(cx - b * 0.75)} ${f1(y - b * 0.4)})"></ellipse><ellipse cx="${f1(cx + b * 0.75)}" cy="${f1(y - b * 0.4)}" rx="${f1(b * 0.8)}" ry="${f1(b * 0.42)}" transform="rotate(24 ${f1(cx + b * 0.75)} ${f1(y - b * 0.4)})"></ellipse><circle cx="${f1(cx)}" cy="${f1(y - b * 0.12)}" r="${f1(b * 0.32)}"></circle></g>`;
  }
  const leaf = (x, y, turn, l, w, c) => `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)})" d="M0 0C${f1(w)} ${f1(-l * 0.3)} ${f1(w)} ${f1(-l * 0.7)} 0 ${f1(-l)}C${f1(-w)} ${f1(-l * 0.7)} ${f1(-w)} ${f1(-l * 0.3)} 0 0z" fill="${c}"></path>`;
  function wreath(cx, cy, R) {
    let o = '';
    for (let i = 0; i < 30; i++) { const a = i * TAU / 30, r = R * (0.78 + (i % 3) * 0.08); o += leaf(cx + r * Math.cos(a), cy + r * Math.sin(a), a * 180 / Math.PI + 90 + (i % 2 ? 40 : -40), R * 0.42, R * 0.13, i % 2 ? HOLLY : PINE); }
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3, x = cx + R * 0.86 * Math.cos(a), y = cy + R * 0.86 * Math.sin(a); o += [[0, 0], [7, 4], [2, 8]].map(([dx, dy]) => `<circle cx="${f1(x + dx)}" cy="${f1(y + dy)}" r="${f1(R * 0.055)}" fill="${RED}"></circle>`).join(''); }
    const by = cy + R * 0.95;
    return o + `<g fill="${RED}"><path d="M${f1(cx)} ${f1(by)}l-26 64l18 -6l8 14z"></path><path d="M${f1(cx)} ${f1(by)}l26 64l-18 -6l-8 14z"></path><ellipse cx="${f1(cx - 26)}" cy="${f1(by - 6)}" rx="30" ry="16" transform="rotate(-18 ${f1(cx - 26)} ${f1(by - 6)})"></ellipse><ellipse cx="${f1(cx + 26)}" cy="${f1(by - 6)}" rx="30" ry="16" transform="rotate(18 ${f1(cx + 26)} ${f1(by - 6)})"></ellipse><circle cx="${f1(cx)}" cy="${f1(by - 4)}" r="11"></circle></g>`;
  }
  function bauble(cx, cy, r, c) {
    return `<path d="M${f1(cx)} ${f1(cy - r * 1.3)}V${f1(cy - r * 2.4)}" stroke="${GOLD}" stroke-width="1.5"></path><rect x="${f1(cx - r * 0.3)}" y="${f1(cy - r * 1.28)}" width="${f1(r * 0.6)}" height="${f1(r * 0.34)}" rx="2" fill="${GOLD}"></rect><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${c}"></circle><path d="M${f1(cx - r * 0.96)} ${f1(cy)}q${f1(r * 0.24)} ${f1(-r * 0.22)} ${f1(r * 0.48)} 0t${f1(r * 0.48)} 0t${f1(r * 0.48)} 0t${f1(r * 0.48)} 0" fill="none" stroke="${CREAM}" stroke-width="${f1(r * 0.12)}" opacity=".85"></path><ellipse cx="${f1(cx - r * 0.38)}" cy="${f1(cy - r * 0.42)}" rx="${f1(r * 0.2)}" ry="${f1(r * 0.12)}" transform="rotate(-35 ${f1(cx - r * 0.38)} ${f1(cy - r * 0.42)})" fill="#FFFFFF" opacity=".55"></ellipse>`;
  }
  const hill = (y, H, c) => `<path d="M0 ${f1(y)}Q195 ${f1(y - 30)} 390 ${f1(y)}V${H}H0z" fill="${c}"></path>`;

  const draw = {
    cover(c, x, H) {
      const t = block(24, 54, 342, 170, [big(x.word, 80), say([x.name, x.year].filter(Boolean).join(', '), 26, { gap: 6 })]), ground = H - 70, h = Math.min(480, (ground - 6 - t.bottom - 34) / 1.04);
      return snow(44, H, 1, 0.5) + hill(ground, H, CREAM) + tree(195, ground - 6 - h * 1.04, h, x.months) + t.svg;
    },
    months(c, x, H) {
      const t = block(24, 50, 342, 140, [big(`Brightest in ${MON[x.best]}, dimmest in ${MON[x.low]}`, 44, { lh: 1.08 })]), top = t.bottom + 34, row = (H - 96 - top) / 3, s = Math.min(23, row / 5.3), xs = [60, 150, 240, 330];
      return snow(30, H, 3, 0.22) + t.svg + [0, 1, 2].map((r) => {
        const y = top + r * row;
        return wire([[-10, y - 10], ...xs.map((px) => [px, y]), [400, y - 10]], 9, '#55685E') + xs.map((px, j) => {
          const i = r * 4 + j, hi = i === x.best || i === x.low;
          return bulb(px, y, s, LIGHTS[i % 5], x.months[i] / 10, 0, 0.7) + (i === x.best ? sparkle(px + s * 1.6, y + s * 0.5, s * 0.6, CREAM) : '') + label(px, y + s * 2.3 + 26, MON[i].slice(0, 3), { font: LT, size: hi ? 18 : 15, weight: hi ? 600 : 500, fill: hi ? GOLD : CREAM, anchor: 'middle' });
        }).join('');
      }).join('');
    },
    done(c, x, H) {
      const n = c.n ? Math.max(1, Math.min(4, parseInt(c.n, 10) || 1)) : 1, t = block(24, 50, 342, H * 0.42, [big([c.n, c.title].filter(Boolean).join(' '), 60, { lh: 1 }), say(c.text, 25)]), floor = H - 92, free = Math.max(60, floor - t.bottom - 50);
      const w = n === 1 ? Math.min(190, free * 1.05) : Math.min(84, 330 / n - 10), hs = n === 1 ? [Math.min(190, free * 0.78)] : [1, 0.7, 0.88, 0.6].map((k) => Math.max(40, Math.min(150, free * 0.8) * k));
      const BOX = [RED, HOLLY, GOLD, '#2F5DA8'], RIB = [GOLD, CREAM, RED, GOLD];
      return t.svg + `<path d="M0 ${floor}H390V${H}H0z" fill="#EAD9BF"></path>` + Array.from({ length: n }, (_, i) => present(195 + (i - (n - 1) / 2) * (w + 14), floor, w, hs[i], BOX[i], RIB[i])).join('');
    },
    best(c, x, H) {
      const t = block(24, 50, 342, H * 0.52, [big(c.title, 110, { lh: 0.98 }), say(c.text, 29)]), room = H - 70 - t.bottom, R = Math.max(44, Math.min(110, (room - 20) / 2.9)), cy = t.bottom + 10 + 1.85 * R + Math.max(0, (room - 20 - 2.9 * R) / 2), a = room - 20 < 2.9 * R ? 0.4 : 1; // the rays stay clear of the words
      const rays = Array.from({ length: 16 }, (_, i) => { const ang = i * TAU / 16, l = i % 2 ? 1.45 : 1.85; return `M${f1(195 + Math.cos(ang) * R * 1.12)} ${f1(cy + Math.sin(ang) * R * 1.12)}L${f1(195 + Math.cos(ang) * R * l)} ${f1(cy + Math.sin(ang) * R * l)}`; }).join('');
      const twinkles = [[48, 0.15, 12], [340, 0.3, 16], [70, 0.85, 10], [326, 0.9, 13], [30, 0.5, 8], [362, 0.62, 9]].map(([px, f, r]) => sparkle(px, t.bottom + 20 + (H - 90 - t.bottom) * f, r, CREAM)).join('');
      return `<g opacity="${a}">${glow(195, cy, R, GOLD)}<path class="twinkle" d="${rays}" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"></path>${star(195, cy, R, '#FFD45C')}${star(195, cy - R * 0.06, R * 0.5, CREAM)}</g>` + twinkles + t.svg;
    },
    hard(c, x, H) {
      const t = block(24, 52, 342, H - 330, [big(c.title, 70), say(c.text, 27)]), wx = 214, ww = 140, wy = H - 252, wh = 150, cx = wx + ww / 2, fy = wy + wh - 58;
      return snow(40, H, 11, 0.4) + `<rect x="${wx - 8}" y="${wy - 8}" width="${ww + 16}" height="${wh + 16}" fill="#3A4A60"></rect><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="#26344A"></rect><path d="M${cx} ${wy}V${wy + wh}M${wx} ${wy + wh / 2}H${wx + ww}" stroke="#3A4A60" stroke-width="6"></path>${glow(cx, fy, 26, '#FFC96B')}<rect x="${cx - 10}" y="${wy + wh - 44}" width="20" height="44" rx="2" fill="${CREAM}"></rect><path d="M${cx} ${wy + wh - 44}v-4" stroke="#3A4A60" stroke-width="2"></path><ellipse class="twinkle" cx="${cx}" cy="${fy}" rx="6" ry="11" fill="${GOLD}"></ellipse><rect x="${wx - 18}" y="${wy + wh + 6}" width="${ww + 36}" height="12" fill="#3A4A60"></rect>` + t.svg; // one candle in the window, no jokes
    },
    who(c, x, H) {
      const t = block(24, 46, 342, H * 0.5, [big(c.title, 110, { lh: 0.98 }), say(c.text, 30)]), R = 104;
      return wreath(258, Math.max(t.bottom + 34 + R, H - 70 - R), R) + t.svg;
    },
    list(c, x, H) {
      const t = block(24, 50, 342, 140, [big(c.title, 64, { lh: 1 })]), n = c.items.length, top = t.bottom + 30, pitch = Math.min(110, (H - 100 - top) / n), r = Math.min(24, pitch * 0.3), size = Math.min(26, pitch * 0.38), tx = 52 + r + 22;
      return t.svg + c.items.map((it, i) => {
        const cy = top + i * pitch + pitch / 2, up = it.v ? size * 0.42 : 0;
        return bauble(52, cy, r, BALLS[i % 5]) + label(tx, cy + size * 0.34 - up, it.t, { font: LT, size, w: 366 - tx, weight: 600, fill: CREAM }) + (it.v ? label(tx, cy + size * 0.34 + size * 0.6, it.v, { font: LT, size: size * 0.72, w: 366 - tx, weight: 500, fill: GOLD }) : '');
      }).join('');
    },
    next(c, x, H) {
      const wy = H - 250, t = block(24, 52, 342, wy - 96, [say(c.title, 28), big(c.items.join('\n'), 62, { gap: 12 }), say(c.text, c.items.length ? 26 : 40, { gap: 18 })]), a = [40, 115, 195, 275, 350], b = [78, 156, 234, 312];
      const strand = (y, xs, from) => wire([[-10, y - 10], ...xs.map((px) => [px, y]), [400, y - 10]], 12, PINE, 2) + xs.map((px, i) => bulb(px, y, 20, LIGHTS[(from + i) % 5], from + i ? 0.05 : 0.9, (i % 2 ? 6 : -6), 0.6)).join('');
      return t.svg + strand(wy, a, 0) + strand(wy + 104, b, 5); // next year's lights are up, and only the first one is on
    },
    end(c, x, H) {
      const t = block(24, 52, 342, 190, [big(c.title, 80)]), ground = H - 60, h = Math.min(440, (ground - 6 - t.bottom - 34) / 1.04);
      return snow(60, H, 7, 0.55) + hill(ground, H, CREAM) + tree(195, ground - 6 - h * 1.04, h, x.months) + present(88, ground - 8, 56, 42, RED, GOLD) + present(304, ground - 8, 62, 50, HOLLY, CREAM) + t.svg;
    }
  };
  S.cards.add('christmas', { photo: { font: LB, weight: 400, frame: 'bauble', small: LT },
    name: 'Christmas', note: 'A string of lights, one bulb a month. The better the month, the brighter it glows.', fonts: ['400 20px Lobster', '500 20px Literata', '600 20px Literata'], draw,
    tone: { cover: [RED, CREAM], months: [NIGHT, CREAM], done: [CREAM, PINE], best: [PINE, GOLD], hard: [SLATE, '#DCE6F2'], who: ['#F7E6CF', CRAN], list: ['#1E5A40', CREAM], learned: ['#E3EEDC', PINE], next: [CREAM, PINE], end: [NIGHT, GOLD] }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
