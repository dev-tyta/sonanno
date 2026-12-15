/* Sonanno video.js
   Draws the same cards on a canvas, so they can leave as a PNG card or a .webm video with the soundtrack.
   Everything is drawn in 360 x 640 units and scaled up. Needs: looks.js (LOOKS, MOODS, deckContent), sound.js. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var PAD = 24;

  function ease(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
  function pick(arr, i) { return arr[i % arr.length]; }
  function font(spec, size) { return spec.replace('{s}', size); }
  function who(m) { return m.name && m.name.toLowerCase() !== 'you' ? m.name : ''; }

  function wrap(ctx, text, maxW) {
    var words = String(text).replace(/\s+/g, ' ').trim().split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW || !line) {
        if (ctx.measureText(test).width > maxW && !line) { // a single long word: break it
          var chunk = '';
          for (var i = 0; i < w.length; i++) { if (ctx.measureText(chunk + w[i]).width > maxW) { lines.push(chunk); chunk = ''; } chunk += w[i]; }
          line = chunk;
        } else line = test;
      } else { lines.push(line); line = w; }
    });
    if (line) lines.push(line);
    return lines;
  }
  function drawLines(ctx, lines, x, y, lh, maxLines, align) {
    var n = Math.min(lines.length, maxLines || lines.length);
    ctx.textAlign = align || 'left';
    for (var i = 0; i < n; i++) {
      var t = lines[i];
      if (i === n - 1 && n < lines.length) t = t.replace(/[\s,.;:]*$/, '') + '…';
      ctx.fillText(t, x, y + i * lh);
    }
    return y + n * lh;
  }
  function para(ctx, text, x, y, maxW, lh, maxLines, align) {
    var lines = wrap(ctx, text, maxW);
    return drawLines(ctx, lines, x, y, lh, maxLines, align);
  }

  /* palette for slide i of look */
  function pal(look, i, type) {
    var cv = S.LOOKS[look].cv;
    var p = { bg: pick(cv.bgs, i), fg: pick(cv.fgs, i), accent: pick(cv.accents, i), muted: pick(cv.muted, i), accent2: cv.accent2 || pick(cv.accents, i), line: 'rgba(255,255,255,.2)' };
    var lightBg = /^#(f|e|c)[0-9a-f]/i.test(p.bg);
    p.line = lightBg ? 'rgba(11,12,14,.2)' : 'rgba(255,255,255,.2)';
    p.bar = lightBg ? 'rgba(11,12,14,.24)' : 'rgba(255,255,255,.26)';
    if (look === 'album' && type === 'letter') { p.bg = '#f2f0ea'; p.fg = '#14110f'; p.muted = '#4b4640'; p.accent = '#b4421c'; p.line = 'rgba(20,17,15,.4)'; p.bar = 'rgba(20,17,15,.2)'; }
    if (look === 'receipt') { p.bar = '#cfc9b8'; p.line = '#1b1a17'; }
    if (look === 'waveform') { p.bar = '#5ce1e6'; }
    if (look === 'log') { p.bar = '#2a3340'; p.line = '#232b36'; }
    if (look === 'letter') { p.bar = '#b9c7bd'; p.line = '#c9a24b'; }
    return p;
  }
  function cvFont(look, kind, size) { var cv = S.LOOKS[look].cv; return font(cv[kind] || (kind === 'letter' && cv.serif) || cv.body, size); }

  function title(ctx, look, p, text, y, size, opts) {
    opts = opts || {};
    var f = cvFont(look, 'display', size);
    ctx.font = f; ctx.fillStyle = p.fg;
    var prefix = look === 'log' && !opts.noPrefix ? '$ ' : '';
    var txt = (look === 'receipt' ? text.toUpperCase() : text);
    var lines = wrap(ctx, prefix + txt, 360 - PAD * 2);
    var align = look === 'receipt' ? 'center' : 'left', x = look === 'receipt' ? 180 : PAD;
    var end = drawLines(ctx, lines, x, y, Math.round(size * 1.08), opts.maxLines || 3, align);
    if (look === 'receipt') { ctx.strokeStyle = p.fg; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PAD, end - size * 0.6); ctx.lineTo(360 - PAD, end - size * 0.6); ctx.stroke(); ctx.setLineDash([]); end += 10; }
    return end;
  }
  function kicker(ctx, look, p, text) {
    ctx.font = cvFont(look, 'mono', 12) || cvFont(look, 'body', 12);
    ctx.fillStyle = look === 'receipt' ? p.fg : (look === 'letter' ? '#3d6b54' : p.accent);
    ctx.textAlign = 'left';
    ctx.fillText(look === 'receipt' ? String(text).toUpperCase() : text, PAD, 58);
  }
  function monoFont(look, size) { var cv = S.LOOKS[look].cv; return font(cv.mono || cv.body, size); }

  function drawers(ctx, look, m, it, p, t, idx, total, settled) {
    var mood = S.MOODS[m.mood] || S.MOODS.hopeful;
    var a = settled ? 1 : ease(t * 3.2); // quick fade-in at the start of each slide; a picture card is drawn already settled
    ctx.globalAlpha = a;
    var cv = S.LOOKS[look].cv;
    switch (it.type) {
      case 'cover': {
        var cc = coverCopy(m, look, total);
        kicker(ctx, look, p, cc.kicker);
        // decoration
        if (look === 'album') {
          var cx = 180, cy = 250, R = 118, rot = t * 2.2;
          ctx.save(); ctx.translate(cx, cy);
          ctx.fillStyle = '#0b0908'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
          ctx.strokeStyle = '#2b2520'; ctx.lineWidth = 6; [100, 86, 72].forEach(function (r) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); });
          ctx.rotate(rot); ctx.fillStyle = '#ff6a3d'; ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.fill();
          ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(20,17,15,.35)'; ctx.fillRect(10, -3, 30, 6);
          ctx.restore();
        } else if (look === 'waveform') {
          var bw = (312 - 11 * 7) / 12, base = 280;
          (m.months || []).forEach(function (v, i) { var h = (14 + v * 120) * ease(t * 3 - i * 0.05); ctx.fillStyle = m.peakMonth === i && m.peakEvidence === 'mentioned' ? p.accent2 : p.accent; roundRect(ctx, PAD + i * (bw + 7), base - h / 2, bw, h, 6); ctx.fill(); });
        } else if (look === 'receipt') {
          ctx.fillStyle = p.fg; for (var bx = 44, k = 0; bx < 316; k++) { var w = [2, 3, 1, 4][k % 4]; ctx.fillRect(bx, 470, w, 76); bx += w + [3, 2, 4, 2][k % 4]; }
        } else if (look === 'letter') {
          ctx.fillStyle = '#c9a24b'; ctx.fillRect(PAD, 170, 56, 3);
        } else {
          ctx.fillStyle = '#c8ff3d'; ctx.beginPath(); ctx.arc(112, 330, 78, 0, 7); ctx.fill();
          ctx.fillStyle = '#0b0c0e'; ctx.beginPath(); ctx.arc(250, 382, 48, 0, 7); ctx.fill();
        }
        var tsize = { loud: 112, album: 64, waveform: 40, letter: 40, log: 24, receipt: 38 }[look];
        var ty = { loud: 530, album: 440, waveform: 400, letter: 250, log: 120, receipt: 130 }[look];
        var e = title(ctx, look, p, cc.title, ty, tsize, { noPrefix: look === 'log' || look === 'loud', maxLines: 3 });
        if (look === 'loud') { /* year in accent */ }
        ctx.font = cvFont(look, 'body', look === 'log' ? 13 : 17); ctx.fillStyle = look === 'receipt' ? p.fg : p.muted;
        para(ctx, cc.sub, look === 'receipt' ? 180 : PAD, e + 18, 312, look === 'log' ? 19 : 24, 3, look === 'receipt' ? 'center' : 'left');
        break;
      }
      case 'number': case 'hours': {
        kicker(ctx, look, p, it.cap);
        var ns = look === 'log' ? 72 : look === 'receipt' ? 78 : 92;
        ctx.font = cvFont(look, 'display', ns); ctx.fillStyle = look === 'receipt' || look === 'letter' ? p.fg : p.accent;
        var val = String(it.value) + (it.pct ? '%' : '');
        var cnt = parseFloat(String(it.value).replace(/,/g, ''));
        if (isFinite(cnt) && cnt > 0 && cnt < 1e7 && String(it.value).indexOf('.') < 0) { val = fmtNum(Math.round(cnt * ease(t * 2.4))) + (it.pct ? '%' : ''); }
        while (ctx.measureText(val).width > 312 && ns > 36) { ns -= 4; ctx.font = cvFont(look, 'display', ns); }
        ctx.textAlign = look === 'receipt' ? 'center' : 'left';
        ctx.fillText(val, look === 'receipt' ? 180 : PAD, 100 + ns);
        var yy = 112 + ns + 10;
        if (it.unit) { ctx.font = cvFont(look, 'display', look === 'log' ? 20 : 30); ctx.fillStyle = p.fg; yy = para(ctx, (look === 'log' ? '> ' : '') + (look === 'receipt' ? it.unit.toUpperCase() : it.unit), look === 'receipt' ? 180 : PAD, yy + 26, 312, 32, 2, look === 'receipt' ? 'center' : 'left'); }
        ctx.font = cvFont(look, 'body', look === 'log' || look === 'receipt' ? 13 : 15); ctx.fillStyle = p.muted;
        para(ctx, it.sentence || (m.source === 'details' ? 'From the details you filled in.' : 'Found in your writing.'), look === 'receipt' ? 180 : PAD, yy + 24, 312, 21, 6, look === 'receipt' ? 'center' : 'left');
        break;
      }
      case 'months': {
        var mentioned = it.mode === 'mentioned' && it.peak !== null && it.peak !== undefined;
        kicker(ctx, look, p, mentioned ? 'Your busiest month' : 'Your year, month by month');
        title(ctx, look, p, mentioned ? MONTHS[it.peak] : 'Part by part', 112, look === 'log' ? 22 : 32, { maxLines: 1 });
        var bw2 = (312 - 11 * 6) / 12, baseY = 430;
        m.months.forEach(function (v, i) {
          var h = Math.max(6, v * 190) * ease(t * 2.6 - i * 0.04);
          ctx.fillStyle = (mentioned && i === it.peak) ? (look === 'waveform' ? p.accent2 : p.accent) : p.bar;
          if (look === 'log' || look === 'receipt') ctx.fillRect(PAD + i * (bw2 + 6), baseY - h, bw2, h); else { roundRect(ctx, PAD + i * (bw2 + 6), baseY - h, bw2, h, 5); ctx.fill(); }
        });
        ctx.font = monoFont(look, 11); ctx.fillStyle = p.muted; ctx.textAlign = 'center';
        'JFMAMJJASOND'.split('').forEach(function (c, i) { ctx.fillText(c, PAD + i * (bw2 + 6) + bw2 / 2, baseY + 20); });
        ctx.font = cvFont(look, 'body', 15); ctx.fillStyle = p.muted;
        para(ctx, 'Taller means you wrote more about that month.', PAD, baseY + 56, 312, 21, 3);
        break;
      }
      case 'wins': case 'hard': case 'ahead': {
        var heads = { wins: ['What you did', 'What you got done'], hard: ['The hard part', 'What was hard'], ahead: ['Looking ahead', 'What comes next'] }[it.type];
        kicker(ctx, look, p, heads[0]);
        var ey = title(ctx, look, p, heads[1], 112, look === 'log' ? 22 : look === 'letter' ? 30 : 32, { maxLines: 2 });
        var y = ey + 22;
        ctx.font = cvFont(look, 'body', look === 'log' || look === 'receipt' ? 14 : 16);
        it.items.forEach(function (txt, i) {
          var shown = ease(t * 2.6 - i * 0.18);
          ctx.globalAlpha = a * shown;
          var mark = look === 'log' ? (it.type === 'hard' ? '!' : '+') : look === 'receipt' ? 'x1' : look === 'letter' ? '—' : (look === 'album' ? ('0' + (i + 1)) : String(i + 1));
          ctx.font = monoFont(look, 13); ctx.fillStyle = look === 'log' && it.type === 'hard' ? p.accent2 : (look === 'receipt' ? '#e4572e' : (look === 'letter' ? '#c9a24b' : p.accent)); ctx.textAlign = 'left';
          ctx.fillText(mark, PAD, y + 15);
          ctx.font = cvFont(look, 'body', look === 'log' || look === 'receipt' ? 14 : 16); ctx.fillStyle = p.fg;
          var endY = para(ctx, txt, PAD + 34, y + 16, 312 - 34, look === 'log' || look === 'receipt' ? 20 : 22, 5);
          y = endY + 10;
          if (look !== 'log') { ctx.strokeStyle = p.line; ctx.lineWidth = 1; if (look === 'receipt') ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(PAD, y - 4); ctx.lineTo(360 - PAD, y - 4); ctx.stroke(); ctx.setLineDash([]); }
          y += 12;
        });
        ctx.globalAlpha = a;
        if (it.type === 'hard') { ctx.font = cvFont(look, 'body', 15); ctx.fillStyle = p.muted; para(ctx, 'You wrote it down, and you are still here.', PAD, y + 10, 312, 21, 2); }
        break;
      }
      case 'shipped': case 'status': {
        var isShip = it.type === 'shipped';
        kicker(ctx, look, p, isShip ? 'On GitHub' : 'What you built');
        var ry = title(ctx, look, p, isShip ? 'What you worked on' : 'Where things stand', 112, look === 'log' ? 22 : look === 'letter' ? 30 : 32, { maxLines: 2 }) + 22;
        it.items.forEach(function (r, i) {
          ctx.globalAlpha = a * ease(t * 2.6 - i * 0.18);
          var tag = String(r.tag || '').toUpperCase();
          ctx.font = monoFont(look, 11); var tw = tag ? ctx.measureText(tag).width : 0;
          ctx.font = cvFont(look, 'display', look === 'log' || look === 'receipt' ? 15 : 17); ctx.fillStyle = p.fg; ctx.textAlign = 'left';
          var nm = (look === 'log' ? '> ' : '') + (look === 'receipt' ? String(r.title).toUpperCase() : String(r.title));
          var lines = wrap(ctx, nm, 312 - tw - 12);
          ctx.fillText(lines[0] + (lines.length > 1 ? '…' : ''), PAD, ry + 16);
          if (tag) { ctx.font = monoFont(look, 11); ctx.fillStyle = look === 'letter' ? '#8a6a1f' : p.accent; ctx.textAlign = 'right'; ctx.fillText(tag, 360 - PAD, ry + 15); ctx.textAlign = 'left'; }
          var ey2 = ry + 18;
          if (r.sub) { ctx.font = cvFont(look, 'body', look === 'log' || look === 'receipt' ? 12.5 : 14); ctx.fillStyle = p.muted; ey2 = para(ctx, r.sub, PAD, ry + 38, 312, 18, 2) - 2; }
          ry = ey2 + 10;
          if (look !== 'log') { ctx.strokeStyle = p.line; ctx.lineWidth = 1; if (look === 'receipt') ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(PAD, ry); ctx.lineTo(360 - PAD, ry); ctx.stroke(); ctx.setLineDash([]); }
          ry += 14;
        });
        ctx.globalAlpha = a;
        if (isShip && it.cap) { ctx.font = cvFont(look, 'body', 14); ctx.fillStyle = p.muted; para(ctx, it.cap, PAD, ry + 12, 312, 20, 3); }
        break;
      }
      case 'quote': {
        kicker(ctx, look, p, 'From your writing' + (it.month !== null && it.month !== undefined ? ' · ' + MONTHS[it.month] : ''));
        var qs = look === 'log' ? 18 : look === 'receipt' ? 17 : 25;
        ctx.font = cvFont(look, 'serif', qs); ctx.fillStyle = p.fg;
        var qy = 120;
        if (look === 'receipt') { var qlines = wrap(ctx, it.text, 280); ctx.strokeStyle = p.fg; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; roundRect(ctx, PAD, qy - 10, 312, Math.min(qlines.length, 12) * 24 + 36, 0); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = p.fg; drawLines(ctx, qlines, PAD + 16, qy + 20, 24, 12); }
        else para(ctx, (look === 'log' ? '# ' : '') + it.text, PAD, qy + 20, 312, Math.round(qs * 1.3), 11);
        break;
      }
      case 'sound': {
        kicker(ctx, look, p, 'Your soundtrack');
        var ey2 = title(ctx, look, p, mood.label, 112, 32, { maxLines: 1 });
        ctx.font = cvFont(look, 'body', 15); ctx.fillStyle = p.muted;
        para(ctx, mood.label + ' is ' + mood.desc + '. The music is generated in your browser from your writing, at ' + mood.bpm + ' beats a minute.', PAD, ey2 + 18, 312, 21, 6);
        var base3 = 500;
        for (var i = 0; i < 9; i++) {
          var h3 = 18 + (0.5 + 0.5 * Math.sin(t * 14 + i * 0.9)) * 78;
          ctx.fillStyle = look === 'receipt' ? p.fg : p.accent; if (look === 'log' || look === 'receipt') ctx.fillRect(PAD + i * 36, base3 - h3, 28, h3); else { roundRect(ctx, PAD + i * 36, base3 - h3, 28, h3, 4); ctx.fill(); }
        }
        ctx.font = monoFont(look, 13); ctx.fillStyle = p.fg; ctx.textAlign = 'center';
        ctx.strokeStyle = p.line; ctx.lineWidth = 1; roundRect(ctx, PAD, 560, 312, 38, 19); ctx.stroke();
        ctx.fillText(mood.track + ' · ' + mood.bpm + ' bpm', 180, 584);
        break;
      }
      case 'letter': {
        kicker(ctx, look, p, look === 'album' ? 'Liner notes · hidden track' : look === 'log' ? 'exit 0' : look === 'receipt' ? 'Thank you, come again' : 'One last thing');
        var tt = look === 'album' ? 'A letter, unlisted' : 'A letter from your year, to you';
        title(ctx, look, p, tt, 108, look === 'log' ? 20 : 24, { maxLines: 2 });
        // the letter rolls up like credits
        var lt = it._layout;
        var qrOn = !!(m.link && m.link.qr), QRS = 92;
        var viewTop = 170, viewH = 640 - viewTop - 20 - (m.link ? (qrOn ? QRS + 12 : 58) : 0);
        ctx.save(); ctx.beginPath(); ctx.rect(0, viewTop, 360, viewH); ctx.clip();
        var travel = Math.max(0, lt.height - viewH + 10);
        var off = travel * Math.max(0, Math.min(1, (t - 0.08) / 0.86));
        ctx.font = cvFont(look, 'letter', lt.size); ctx.fillStyle = p.fg; ctx.textAlign = 'left';
        lt.lines.forEach(function (ln) { var yy2 = viewTop + 18 + ln.y - off; if (yy2 > viewTop - 24 && yy2 < 640) { ctx.fillStyle = ln.salute ? (look === 'log' ? p.accent : p.fg) : p.fg; ctx.fillText(ln.t, PAD, yy2); } });
        ctx.restore();
        if (m.link) {
          var ph = qrOn ? QRS : 46, ly = 640 - 20 - ph, px = qrOn ? PAD + QRS + 10 : PAD, pw = qrOn ? 312 - QRS - 10 : 312;
          if (qrOn) drawQr(ctx, m.link.qr, PAD, ly, QRS);
          ctx.fillStyle = look === 'receipt' || look === 'log' ? 'rgba(0,0,0,0)' : (look === 'loud' ? '#c8ff3d' : look === 'album' ? '#14110f' : look === 'letter' ? '#14301f' : p.accent);
          roundRect(ctx, px, ly, pw, ph, qrOn ? (look === 'log' ? 6 : look === 'receipt' ? 0 : 16) : (look === 'log' ? 6 : look === 'receipt' ? 0 : 23)); ctx.fill();
          if (look === 'receipt' || look === 'log') { ctx.strokeStyle = look === 'log' ? p.accent : p.fg; ctx.lineWidth = look === 'receipt' ? 2 : 1; if (look === 'receipt') ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]); }
          ctx.fillStyle = look === 'loud' ? '#0b0c0e' : look === 'album' ? '#f3e9dc' : look === 'letter' ? '#f1f4f1' : look === 'log' ? p.accent : look === 'receipt' ? p.fg : p.bg;
          ctx.font = cvFont(look, 'body', 15); ctx.textAlign = 'left';
          var hostTxt = m.link.host, hostMax = qrOn ? pw - 28 : 130;
          if (qrOn) {
            ctx.fillText('Read the full version', px + 14, ly + ph / 2 - 4);
            ctx.font = monoFont(look, 12); while (ctx.measureText(hostTxt).width > hostMax && hostTxt.length > 6) hostTxt = hostTxt.slice(0, -2);
            if (hostTxt !== m.link.host) hostTxt += '…';
            ctx.fillText(hostTxt, px + 14, ly + ph / 2 + 18);
          } else {
            ctx.fillText('Read the full version', PAD + 16, ly + 28);
            ctx.font = monoFont(look, 12); ctx.textAlign = 'right'; while (ctx.measureText(hostTxt).width > hostMax && hostTxt.length > 6) hostTxt = hostTxt.slice(0, -2);
            if (hostTxt !== m.link.host) hostTxt += '…';
            ctx.fillText(hostTxt, 360 - PAD - 16, ly + 28);
          }
        }
        break;
      }
    }
    ctx.globalAlpha = 1;
  }
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, Math.abs(h) / 2); ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function coverCopy(m, look, n) {
    var w = who(m), y = m.year;
    var poss = w ? (/s$/i.test(w) ? w + '’' : w + '’s') : 'Your';
    return {
      loud: { kicker: 'Your year, out loud', title: String(y), sub: poss + ' year in review' },
      album: { kicker: 'Now playing', title: String(y), sub: 'A year in ' + (n - 1) + ' tracks and one letter' },
      waveform: { kicker: poss + ' ' + y + ', as sound', title: 'Your year has a sound.', sub: m.peakEvidence === 'mentioned' ? 'Each bar is a month. Taller means you wrote more.' : 'Each bar is a part of your year.' },
      letter: { kicker: y + ', a letter with sound', title: w ? 'A year, written down by ' + w + '.' : 'A year, written down.', sub: 'Made from your own words.' },
      log: { kicker: '~/' + (w ? S.slug(w) : 'you') + '/' + y, title: '$ review --year ' + y, sub: (m.words || 0) + ' words read.' },
      receipt: { kicker: 'Receipt no. ' + String(S.tinyHash(String(m.words) + (m.name || '') + m.year) % 9000 + 1000), title: y + ' receipt', sub: '01 Jan to 31 Dec · ' + (w || 'You') }
    }[look];
  }

  /* lay the letter out once */
  function layoutLetter(ctx, look, paras) {
    var size = look === 'log' || look === 'receipt' ? 13.5 : 16, lh = Math.round(size * 1.58);
    ctx.font = cvFont(look, 'letter', size);
    var lines = [], y = 0;
    paras.forEach(function (p, i) {
      wrap(ctx, String(p).replace(/\n/g, ' '), 312 - 6).forEach(function (t) { lines.push({ t: t, y: y, salute: i === 0 }); y += lh; });
      y += 12;
    });
    return { lines: lines, height: y, size: size };
  }

  var DUR = { cover: 3.2, number: 3.8, hours: 3.8, months: 4, wins: 4.6, shipped: 4.8, status: 4.8, hard: 4.2, quote: 4.6, ahead: 4, sound: 3.6 };
  function plan(model, look, fast, canvasCtx) {
    var items = S.deckContent(model);
    var t0 = 0, out = [];
    items.forEach(function (it, i) {
      var d;
      if (it.type === 'letter') {
        var words = (it.paras || []).join(' ').split(/\s+/).length;
        d = Math.max(9, Math.min(42, words / 3.0 + 4));
      } else d = DUR[it.type] || 4;
      if (fast) d = 0.5;
      var item = Object.assign({}, it);
      if (it.type === 'letter' && canvasCtx) item._layout = layoutLetter(canvasCtx, look, it.paras || []);
      out.push({ item: item, start: t0, dur: d, idx: i, n: items.length });
      t0 += d;
    });
    return { slides: out, total: t0 };
  }
  function drawAt(ctx, model, look, pl, sec) {
    var s = pl.slides[0];
    for (var i = 0; i < pl.slides.length; i++) { if (sec >= pl.slides[i].start) s = pl.slides[i]; }
    var t = Math.max(0, Math.min(1, (sec - s.start) / s.dur));
    var p = pal(look, s.idx, s.item.type);
    ctx.fillStyle = p.bg; ctx.fillRect(0, 0, 360, 640);
    // progress strip
    var n = pl.slides.length, gap = 4, w = (360 - 36 - gap * (n - 1)) / n;
    for (var k = 0; k < n; k++) {
      ctx.fillStyle = p.bar; ctx.fillRect(18 + k * (w + gap), 14, w, 3);
      var fill = k < s.idx ? 1 : (k === s.idx ? t : 0);
      ctx.fillStyle = look === 'letter' ? '#14301f' : p.accent; ctx.fillRect(18 + k * (w + gap), 14, w * fill, 3);
    }
    drawers(ctx, look, model, s.item, p, t, s.idx, n);
    return s;
  }

  /* a QR grid on a white rounded tile, with the 4-module quiet zone; each module is a whole pixel count when the canvas is scaled */
  function drawQr(ctx, qr, x, y, size) {
    var cell = size / (qr.n + 8), r, c;
    ctx.save();
    ctx.fillStyle = '#ffffff'; roundRect(ctx, x, y, size, size, 10); ctx.fill();
    ctx.fillStyle = '#000000';
    for (r = 0; r < qr.n; r++) for (c = 0; c < qr.n; c++) if (qr.rows[r].charAt(c) === '1') ctx.fillRect(x + (c + 4) * cell, y + (r + 4) * cell, cell + 0.4, cell + 0.4);
    ctx.restore();
  }
  function loadFonts(look, model) {
    var cv = S.LOOKS[look].cv, specs = [cv.display, cv.body, cv.serif, cv.mono].filter(Boolean);
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var text = model && S.textOf ? S.textOf(model) : ''; // so the faces for the dotted Yoruba letters load too, when the text has them
    return Promise.all(specs.map(function (sp) { return document.fonts.load(font(sp, 20), text).catch(function () {}); })).then(function () { return document.fonts.ready; });
  }
  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function supported() {
    if (!root.MediaRecorder || !root.HTMLCanvasElement || !HTMLCanvasElement.prototype.captureStream) return null;
    var tries = [['video/webm;codecs=vp9,opus', 'webm'], ['video/webm;codecs=vp8,opus', 'webm'], ['video/webm', 'webm'], ['video/mp4', 'mp4']];
    for (var i = 0; i < tries.length; i++) { try { if (MediaRecorder.isTypeSupported(tries[i][0])) return { mime: tries[i][0], ext: tries[i][1] }; } catch (e) {} }
    return null;
  }

  function png(model, look, type, opts) {
    opts = opts || {};
    var W = opts.width || 1080, H = Math.round(W * 640 / 360), c = makeCanvas(W, H), ctx = c.getContext('2d');
    return loadFonts(look, model).then(function () {
      var pl = plan(model, look, true, ctx);
      var s = pl.slides.filter(function (x) { return x.item.type === (type || 'cover'); })[0] || pl.slides[0];
      ctx.setTransform(W / 360, 0, 0, W / 360, 0, 0);
      var tmp = { slides: [Object.assign({}, s, { start: 0, dur: 1 })], total: 1 };
      tmp.slides[0].idx = s.idx; var n = pl.slides.length;
      // draw the real slide (t = 1 so everything has settled; the letter starts at its top)
      var p = pal(look, s.idx, s.item.type);
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, 360, 640);
      drawers(ctx, look, model, s.item, p, s.item.type === 'letter' ? 0.08 : 1, s.idx, n, true);
      return new Promise(function (res) { c.toBlob(res, 'image/png'); });
    });
  }

  /* record: the cards, in order, with the soundtrack. Real time (or fast for a test). */
  function record(model, look, opts) {
    opts = opts || {};
    var sup = supported();
    if (!sup) return Promise.reject(new Error('This browser cannot record video. Use Chrome, Edge or Firefox on a computer, or save the card as a picture.'));
    var W = opts.width || 540, H = Math.round(W * 640 / 360), c = makeCanvas(W, H), ctx = c.getContext('2d');
    var sound = null;
    return loadFonts(look, model).then(function () {
      var pl = plan(model, look, !!opts.fast, ctx);
      var vstream = c.captureStream(30), tracks = vstream.getVideoTracks().slice();
      var startAudio = Promise.resolve();
      if (opts.music !== false && S.createSoundtrack) {
        sound = S.createSoundtrack({ mood: model.mood, seed: opts.seed || 1 });
        startAudio = sound.start().then(function () { sound.stream.getAudioTracks().forEach(function (t) { tracks.push(t); }); });
      }
      return startAudio.then(function () {
        var stream = new MediaStream(tracks);
        var rec = new MediaRecorder(stream, { mimeType: sup.mime, videoBitsPerSecond: 2500000 });
        var chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        return new Promise(function (resolve, reject) {
          var t0 = 0, timer = null, lastType = '';
          rec.onerror = function (e) { clearInterval(timer); if (sound) sound.stop(); reject(e.error || new Error('Recording failed')); };
          rec.onstop = function () { clearInterval(timer); if (sound) sound.stop(); resolve(new Blob(chunks, { type: sup.mime.split(';')[0] })); };
          function frame() {
            var sec = (performance.now() - t0) / 1000;
            if (opts.signal && opts.signal.aborted) { clearInterval(timer); try { rec.stop(); } catch (e) {} return; }
            if (sec >= pl.total) { ctx.setTransform(W / 360, 0, 0, W / 360, 0, 0); drawAt(ctx, model, look, pl, pl.total - 0.001); setTimeout(function () { try { rec.stop(); } catch (e) {} }, 350); clearInterval(timer); return; }
            ctx.setTransform(W / 360, 0, 0, W / 360, 0, 0);
            var s = drawAt(ctx, model, look, pl, sec);
            if (sound && s.item.type !== lastType) { lastType = s.item.type; sound.setIntensity(S.intensityFor(s.item.type)); }
            if (opts.onProgress) opts.onProgress(Math.min(1, sec / pl.total), sec, pl.total);
          }
          rec.start(250);
          t0 = performance.now();
          timer = setInterval(frame, 1000 / 30);
          frame();
        });
      });
    });
  }

  S.video = { supported: supported, plan: plan, record: record, png: png, loadFonts: loadFonts };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
