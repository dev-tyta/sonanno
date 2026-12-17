/* Sonanno moves.js: running and walking, read on this device from the file an app exports.
   Strava's export (.zip or activities.csv), Apple Health's export.zip, Samsung Health's "Download personal data" zip, or any CSV with a date and a distance.
   Nothing here is uploaded. It adds up three numbers the person can still correct. */
(function (root) {
  'use strict';
  const S = (root.Sonanno = root.Sonanno || {});
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const ON_FOOT = /run|walk|hike|jog|trek|trail/i;
  const UNIT = { km: 1, kilometers: 1, kilometres: 1, m: 0.001, meters: 0.001, metres: 0.001, mi: 1.609344, miles: 1.609344, mile: 1.609344, ft: 0.0003048 };

  /* {year, month 0-11} from the date forms these files use, or null */
  function when(s) {
    s = String(s || '');
    let m = /(\d{4})-(\d{2})-\d{2}/.exec(s);
    if (m) return { year: +m[1], month: +m[2] - 1 };
    m = /\b([A-Za-z]{3})[a-z]*\.?\s+\d{1,2},?\s+(\d{4})/.exec(s) || /\b\d{1,2}\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/.exec(s);
    if (m && MON.includes(m[1].toLowerCase())) return { year: +m[2], month: MON.indexOf(m[1].toLowerCase()) };
    const t = Date.parse(s);
    return isNaN(t) ? null : { year: new Date(t).getFullYear(), month: new Date(t).getMonth() };
  }

  /* RFC 4180 rows, quotes and all */
  function rows(text) {
    const out = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); out.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); out.push(row); }
    return out.filter((r) => r.some((c) => c.trim()));
  }

  /* Samsung Health names its workouts by number. shortcut: the common ones on foot; others are left out */
  const SAMSUNG = { 1001: 'walking', 1002: 'running', 1003: 'trail running', 13001: 'hiking' };

  /* activities from a CSV: [{year, month, km}]. The first distance column wins; its unit comes from the header, else from the sizes */
  function fromCSV(text) {
    let [head, ...body] = rows(text.replace(/^\uFEFF/, '')); if (!head) return [];
    if (head.length <= 3 && body[0] && body[0].length > 3) [head, ...body] = body; // Samsung puts a label line above the header
    const type = head.indexOf('com.samsung.health.exercise.exercise_type');
    if (type >= 0) { // Samsung: numbered workouts, distances in metres, long column names
      body = body.map((r) => { const c = r.slice(); c[type] = SAMSUNG[c[type]] || 'other'; return c; });
      head = head.map((h) => ({ 'com.samsung.health.exercise.start_time': 'date', 'com.samsung.health.exercise.distance': 'distance (m)', 'com.samsung.health.exercise.exercise_type': 'activity type' }[h] || '-'));
    }
    const find = (re) => head.findIndex((h) => re.test(h));
    const d = find(/date|start|when/i), k = find(/distance|kilomet|km\b|miles/i), t = find(/activity type|^type$|sport/i);
    if (d < 0 || k < 0) return [];
    const unit = (/\((\w+)\)|\b(km|mi|miles|meters|metres|kilometers|kilometres)\b/i.exec(head[k]) || []).slice(1).find(Boolean);
    const list = body.filter((r) => t < 0 || ON_FOOT.test(r[t] || '')).map((r) => ({ at: when(r[d]), v: parseFloat(String(r[k]).replace(/,/g, '')) })).filter((x) => x.at && x.v > 0);
    const sorted = list.map((x) => x.v).sort((a, b) => a - b), mid = sorted[sorted.length >> 1] || 0;
    const scale = unit ? UNIT[unit.toLowerCase()] || 1 : mid > 200 ? 0.001 : 1; // a usual walk or run is under 200 km, so bigger numbers are metres
    return list.map((x) => ({ year: x.at.year, month: x.at.month, km: x.v * scale }));
  }

  /* one Apple Health <Workout>: older exports carry totalDistance, newer ones a WorkoutStatistics child */
  function workout(xml) {
    const attr = (src, name) => { const m = new RegExp('\\b' + name + '="([^"]*)"').exec(src); return m ? m[1] : ''; };
    if (!ON_FOOT.test(attr(xml, 'workoutActivityType'))) return null;
    let v = parseFloat(attr(xml, 'totalDistance')), unit = attr(xml, 'totalDistanceUnit');
    if (!(v > 0)) { const st = /<WorkoutStatistics[^>]*DistanceWalkingRunning[^>]*>/.exec(xml); if (st) { v = parseFloat(attr(st[0], 'sum')); unit = attr(st[0], 'unit'); } }
    const at = when(attr(xml, 'startDate'));
    return at && v > 0 ? { year: at.year, month: at.month, km: v * (UNIT[unit] || 1) } : null;
  }

  /* text arriving in pieces; whole workouts are taken out as they complete, so a file of gigabytes never sits in memory */
  async function fromXML(stream) {
    const reader = stream.getReader(), out = [];
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (value) buf += value;
      for (;;) {
        const i = buf.indexOf('<Workout '); if (i < 0) { buf = buf.slice(-16); break; }
        const tag = buf.indexOf('>', i); if (tag < 0) { buf = buf.slice(i); break; }
        const end = buf[tag - 1] === '/' ? tag + 1 : buf.indexOf('</Workout>', tag) + 10;
        if (end < 10) { buf = buf.slice(i); break; }
        const w = workout(buf.slice(i, end)); if (w) out.push(w);
        buf = buf.slice(end);
      }
      if (done) return out;
    }
  }

  /* a file inside a zip, as a stream of text. shortcut: no zip64, so archives over 4 GB are refused; Apple and Strava exports are smaller */
  async function unzip(file, want) {
    const bytes = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer());
    const tail = await bytes(Math.max(0, file.size - 65557), file.size), dv = new DataView(tail.buffer);
    let e = tail.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('That zip could not be opened.');
    const count = dv.getUint16(e + 10, true), at = dv.getUint32(e + 16, true), size = dv.getUint32(e + 12, true);
    const dir = await bytes(at, at + size), d = new DataView(dir.buffer), dec = new TextDecoder();
    for (let p = 0, n = 0; n < count && p < dir.length; n++) {
      const method = d.getUint16(p + 10, true), packed = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), local = d.getUint32(p + 42, true);
      const name = dec.decode(dir.subarray(p + 46, p + 46 + nl));
      if (want.test(name)) {
        const lh = new DataView((await bytes(local, local + 30)).buffer), start = local + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
        const raw = file.slice(start, start + packed).stream();
        const plain = method === 8 ? raw.pipeThrough(new DecompressionStream('deflate-raw')) : raw;
        return { name, text: plain.pipeThrough(new TextDecoderStream()) };
      }
      p += 46 + nl + xl + cl;
    }
    return null;
  }

  const textOf = async (stream) => { let s = ''; const r = stream.getReader(); for (;;) { const { value, done } = await r.read(); if (value) s += value; if (done) return s; } };

  /* the year's walking and running from a file: {km, longest, best, count}. Throws an Error with words for the person */
  async function read(file, year) {
    let list;
    if (/\.zip$/i.test(file.name)) {
      const hit = (await unzip(file, /(^|\/)activities\.csv$/i)) || (await unzip(file, /(^|\/)export\.xml$/i)) || (await unzip(file, /(^|\/)com\.samsung\.shealth\.exercise\.\d+\.csv$/i));
      if (!hit) throw new Error('That zip has no workouts in it. Use the file from Strava, Apple Health or Samsung Health.');
      list = /\.xml$/i.test(hit.name) ? await fromXML(hit.text) : fromCSV(await textOf(hit.text));
    } else if (/\.xml$/i.test(file.name)) list = await fromXML(file.stream().pipeThrough(new TextDecoderStream()));
    else list = fromCSV(await file.text());
    list = list.filter((a) => a.year === year);
    if (!list.length) throw new Error(`No runs or walks from ${year} were found in that file.`);
    const months = Array(12).fill(0); let km = 0, longest = 0;
    list.forEach((a) => { km += a.km; months[a.month] += a.km; longest = Math.max(longest, a.km); });
    return { km, longest, best: months.indexOf(Math.max(...months)), count: list.length };
  }

  const short = (km) => (km >= 100 ? Math.round(km).toLocaleString('en') : km.toFixed(1)) + ' km';
  /* the three boxes, as an add-on */
  const addon = (m, fromFile) => ({ type: 'moves', title: 'On foot', items: [{ t: 'Distance', v: short(m.km) }, { t: 'Longest', v: short(m.longest) }, { t: 'Best month', v: S.review ? S.review.MONTHS[m.best] : MON[m.best] }], ...(fromFile ? { from_file: true } : {}) });

  S.moves = { read, addon, fromCSV, fromXML, workout, when, unzip };
})(typeof globalThis !== 'undefined' ? globalThis : this);
