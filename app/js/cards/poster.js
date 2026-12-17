/* Poster: letters as tall as the month was good. */
(function (root) {
  'use strict';
  const S = root.Sonanno, { MON, f1, esc, block } = S.draw;
  const QR = '#FF4326', QP = '#FFC4DD', QC = '#2036E8', QB = '#FFE46B', QG = '#0A5A44', QK = '#141114', W = '#FFFFFF', AN = 'Anton', BC = 'Barlow Condensed';
  const say = (t, size, fill) => ({ t, font: BC, size, lh: 1.08, weight: 600, fill });
  const marked = (t) => /[̀-ͯ]/.test(t.normalize('NFD'));
  /* one line of letters stretched to exactly w by h. Letters with marks above or below give them room */
  function row(t, y, h, fill, w = 342) {
    t = String(t).normalize('NFC').toUpperCase(); const m = marked(t), k = m ? h * 0.7 : h;
    return `<text transform="translate(24 ${f1(y + (m ? h * 0.83 : h))}) scale(1 ${(k / 86).toFixed(3)})" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-family="Anton, Impact, sans-serif" font-size="100" fill="${fill}">${esc(t)}</text>`;
  }
  /* words cut into at most `max` lines of about the same length */
  function cut(t, max) {
    const words = String(t).trim().split(/\s+/), want = Math.min(max, words.length, Math.max(1, Math.round(String(t).length / 8))), out = []; let left = String(t).length;
    words.forEach((w) => { const last = out[out.length - 1]; if (last === undefined || (out.length < want && last.length + w.length / 2 >= left / (want - out.length + 1))) { if (last !== undefined) left -= last.length; out.push(w); } else out[out.length - 1] += ' ' + w; });
    return out;
  }
  /* rows filling y to y + h, taller where `parts` is bigger */
  function rows(lines, y, h, fills, parts, gap = 12) {
    const p = parts || lines.map(() => 1), k = (h - gap * (lines.length - 1)) / p.reduce((a, b) => a + b, 0);
    return lines.map((t, i) => { const s = row(t, y, p[i] * k, fills[i % fills.length]); y += p[i] * k + gap; return s; }).join('');
  }
  /* big letters on top, a sentence under them, the sentence getting the room it needs */
  function bill(H, lines, fills, text, size, fill, parts) {
    const end = H - 100, probe = text ? block(24, 0, 342, (end - 48) * 0.55, [say(text, size, fill)]).bottom : 0, t = text ? block(24, end - probe, 342, probe + 1, [say(text, size, fill)]).svg : '';
    return rows(lines, 48, end - 48 - (text ? probe + 22 : 0), fills, parts) + t;
  }

  const draw = {
    cover(c, x, H) {
      const w = Array.from(x.word), lines = w.length > 5 && !/\s/.test(x.word) ? [w.slice(0, Math.ceil(w.length / 2)).join(''), w.slice(Math.ceil(w.length / 2)).join('')] : cut(x.word, 2), h = 64 * H / 844, foot = H - 104 - h;
      return rows(lines, 48, foot - 62, [QP]) + row([x.name, x.year].filter(Boolean).join(' '), foot, h, QK);
    },
    months(c, x, H) { return rows(MON, 48, H - 148, MON.map((m, i) => (i === x.best ? W : QB)), x.months, 7); },
    done(c, x, H) { const l = cut(c.title, c.n ? 2 : 3); return c.n ? bill(H, [c.n, ...l], [QR, QK, QK], c.text, 29, QK, [5.6, ...l.map(() => 0.95)]) : bill(H, l, [QR, QK], c.text, 32, QK); },
    best(c, x, H) { return bill(H, cut(c.title, 3), [QB], c.text, 38, W); },
    hard(c, x, H) { return block(24, 48, 342, H - 200, [say(c.text, 50, '#AEBBFF')]).svg + row(c.title, H - 126, 20, '#AEBBFF'); },
    who(c, x, H) { const short = Array.from(c.title).length <= 12; return bill(H, short ? Array(5).fill(c.title) : cut(c.title, 4), short ? [QC, QC, QC, QC, QR] : [QC, QR], c.text, 44, QC, short ? [34, 58, 92, 138, 196] : null); },
    list(c, x, H) {
      const lines = [c.title], fills = [QP], parts = [0.4]; const few = c.items.length <= 4;
      c.items.forEach((it, i) => (!few ? [[it.t, it.v].filter(Boolean).join(' ')] : it.v ? [it.t, it.v] : cut(it.t, 2)).forEach((l) => { lines.push(l); fills.push(i % 2 ? QP : QB); parts.push(few ? Math.max(0.7, 1.5 - l.length * 0.05) : 1); }));
      return rows(lines, 48, H - 148, fills, parts, few ? 14 : 8);
    },
    next(c, x, H) { const l = c.items.length ? c.items : cut(c.title, 3); return bill(H, c.items.length ? [c.title, ...l] : l, [W, ...l.map(() => QP)], c.text, 34, W, c.items.length ? [0.35, ...l.map(() => 1)] : null); },
    end(c, x, H) { return rows(['That was', String(x.year)], 48, H - 148, [QP, QB], [1, 2.6]); }
  };
  S.cards.add('poster', { photo: { font: AN, weight: 400, frame: 'bleed' },
    name: 'Poster', note: 'The better the month, the taller its name.', fonts: ['400 20px Anton', "600 20px 'Barlow Condensed'"], draw,
    tone: { cover: [QR, QP], months: [QC, QB], done: [QB, QR], best: ['#C42A10', QB], hard: [QK, '#AEBBFF'], who: [QP, QC], list: [QG, QB], learned: [QG, W], next: [QC, QP], end: [QK, QB] }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
