/* Sonanno add-ons: the things a person can add that are particular to them.
   - coding hours, read from a WakaTime "embeddable chart" JSON (or typed by hand)
   - a summary of public GitHub repos pushed to in the year
   - a short list of what they mainly worked on, with where each one stands
   Everything is plain data. apply() turns it into m.addons (strings only), which looks.js, video.js and the exported page draw.
   Nothing here asks for a secret: WakaTime API keys and GitHub tokens are never read or stored. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var STATUS = [
    { id: 'idea', label: 'Idea' }, { id: 'building', label: 'Building' }, { id: 'beta', label: 'In beta' },
    { id: 'live', label: 'Live' }, { id: 'paused', label: 'Paused' }, { id: 'done', label: 'Finished' }
  ];
  var MAX_PROJECTS = 6, SHOW = 4;

  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  var CTRL = new RegExp('[\\u0000-\\u001f\\u007f\\u2028\\u2029]+', 'g');
  function txt(v, max) { return String(v == null ? '' : v).replace(CTRL, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 120); }
  function num(v) { var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function list(a) { a = a.filter(Boolean); return a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  /* http(s) only, a real dotted host, no credentials. Same rule as Sonanno.store.normalizeLink. */
  function safeUrl(raw) {
    var s = txt(raw, 300); if (!s) return '';
    if (/^[a-z][a-z0-9+.\-]*:/i.test(s) && !/^https?:/i.test(s)) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    try { var u = new URL(s); if (!/^https?:$/.test(u.protocol) || !u.hostname || u.hostname.indexOf('.') < 0 || u.username || u.password) return ''; return u.href; } catch (e) { return ''; }
  }

  function empty() {
    return {
      on: { hours: true, shipped: true, status: true },
      hours: { value: '', source: '', range: '', top: [] },
      github: { user: '', year: 0, includeForks: false, repos: [], pushed: 0, created: 0, stars: 0, languages: [], truncated: false },
      projects: []
    };
  }

  /* ---- WakaTime ----------------------------------------------------------------
     Accepts what an Embeddable Chart (JSON) returns, or the same shapes pasted in:
       Coding Activity: { data: [ { grand_total: { total_seconds }, range: { date | start, end }, languages: [...] }, ... ] }
       Languages / Projects / Editors: { data: [ { name, total_seconds }, ... ] }
       Stats: { data: { total_seconds, languages: [...], start, end } }
     Returns { ok, seconds, hours, start, end, days, top: [{ name, hours, pct }] } or { ok: false, error }. */
  function dateOf(v) { if (!v) return null; var d = new Date(String(v).length === 10 ? v + 'T12:00:00Z' : v); return isNaN(d.getTime()) ? null : d; }
  function rangeText(a, b) {
    if (!a || !b) return '';
    if (a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10)) return a.getUTCDate() + ' ' + MON3[a.getUTCMonth()] + ' ' + a.getUTCFullYear();
    var ma = MON3[a.getUTCMonth()], mb = MON3[b.getUTCMonth()], ya = a.getUTCFullYear(), yb = b.getUTCFullYear();
    return ya === yb ? a.getUTCDate() + ' ' + ma + ' to ' + b.getUTCDate() + ' ' + mb + ' ' + yb : a.getUTCDate() + ' ' + ma + ' ' + ya + ' to ' + b.getUTCDate() + ' ' + mb + ' ' + yb;
  }
  function topOf(map, total) {
    return Object.keys(map).map(function (k) { return { name: k, seconds: map[k] }; }).filter(function (x) { return x.seconds > 0; })
      .sort(function (a, b) { return b.seconds - a.seconds; }).slice(0, 3)
      .map(function (x) { return { name: txt(x.name, 30), hours: Math.round(x.seconds / 360) / 10, pct: total > 0 ? Math.round(100 * x.seconds / total) : 0 }; });
  }
  function parseWaka(input) {
    var j = input;
    if (typeof input === 'string') { try { j = JSON.parse(input); } catch (e) { return { ok: false, error: 'That is not valid JSON. Open the share link in your browser, select everything and paste it.' }; } }
    if (!j || typeof j !== 'object') return { ok: false, error: 'I could not find anything in that.' };
    var data = j.data !== undefined ? j.data : j, seconds = 0, langs = {}, start = null, end = null, days = 0;
    function addLangs(arr) { (arr || []).forEach(function (l) { if (l && l.name) langs[l.name] = (langs[l.name] || 0) + num(l.total_seconds); }); }
    function bounds(a, b) { a = dateOf(a); b = dateOf(b); if (a && (!start || a < start)) start = a; if (b && (!end || b > end)) end = b; }
    if (Array.isArray(data)) {
      var summaries = data.some(function (d) { return d && d.grand_total; });
      if (summaries) {
        data.forEach(function (d) {
          if (!d || !d.grand_total) return;
          var s = num(d.grand_total.total_seconds); seconds += s; if (s > 0) days++;
          addLangs(d.languages);
          if (d.range) bounds(d.range.date || d.range.start, d.range.date || d.range.end);
        });
      } else if (data.length && data.every(function (d) { return d && typeof d === 'object' && 'name' in d && 'total_seconds' in d; })) {
        data.forEach(function (d) { var s = num(d.total_seconds); seconds += s; langs[d.name] = (langs[d.name] || 0) + s; });
      } else return { ok: false, error: 'I found a list, but not one WakaTime makes for coding time. Pick the Coding Activity chart, with the JSON format.' };
    } else if (data && typeof data === 'object') {
      seconds = num(data.total_seconds_including_other_language || data.total_seconds);
      if (!seconds && data.grand_total) seconds = num(data.grand_total.total_seconds);
      addLangs(data.languages); bounds(data.start, data.end); days = num(data.days_including_holidays) || 0;
    }
    if (!(seconds > 0)) return { ok: false, error: 'I could not find a total number of seconds in that. Pick the Coding Activity chart, with the JSON format.' };
    return { ok: true, seconds: seconds, hours: Math.round(seconds / 360) / 10, start: start ? start.toISOString().slice(0, 10) : '', end: end ? end.toISOString().slice(0, 10) : '', days: days, range: rangeText(start, end), top: topOf(langs, seconds) };
  }
  /* only a WakaTime share link; anything else is refused before a request is made */
  function wakaShareUrl(raw) {
    var u = safeUrl(raw); if (!u) return '';
    try { var p = new URL(u); return p.protocol === 'https:' && p.hostname === 'wakatime.com' && /^\/share\//.test(p.pathname) ? p.href : ''; } catch (e) { return ''; }
  }
  function fetchWaka(raw, fetchImpl) {
    var url = wakaShareUrl(raw);
    if (!url) return Promise.resolve({ ok: false, error: 'That is not a WakaTime share link. It starts with https://wakatime.com/share/ and ends in .json.' });
    var f = fetchImpl || (root.fetch && root.fetch.bind(root));
    if (!f) return Promise.resolve({ ok: false, error: 'This browser cannot fetch it. Paste the JSON instead.' });
    return f(url, { credentials: 'omit', headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) return { ok: false, error: 'WakaTime answered ' + r.status + '. Check that the chart is shared publicly, or paste the JSON instead.' };
      return r.json().then(parseWaka);
    }).catch(function () { return { ok: false, error: 'The browser could not read that link. Open it, select everything and paste the JSON below instead.' }; });
  }

  /* ---- GitHub -------------------------------------------------------------------
     Public repos only, from GET /users/{user}/repos. This counts repos pushed to in the year, not commits,
     and it cannot see private work. */
  function validUser(u) { return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(String(u || '')); }
  function summarizeGithub(repos, o) {
    o = o || {}; var year = o.year || new Date().getFullYear(), user = txt(o.user, 39), forks = !!o.includeForks;
    var all = (Array.isArray(repos) ? repos : []).filter(function (r) { return r && r.name && !r.private && (forks || !r.fork); });
    var pushed = all.filter(function (r) { var d = dateOf(r.pushed_at); return d && d.getUTCFullYear() === year; })
      .sort(function (a, b) { return String(b.pushed_at).localeCompare(String(a.pushed_at)); });
    var created = all.filter(function (r) { var d = dateOf(r.created_at); return d && d.getUTCFullYear() === year; }).length;
    var langs = {}, stars = 0;
    pushed.forEach(function (r) { if (r.language) langs[r.language] = (langs[r.language] || 0) + 1; stars += num(r.stargazers_count); });
    var repoList = pushed.slice(0, 12).map(function (r, i) {
      var url = String(r.html_url || ''); if (url.indexOf('https://github.com/') !== 0) url = 'https://github.com/' + encodeURIComponent(user || (r.owner && r.owner.login) || '') + '/' + encodeURIComponent(r.name);
      return { name: txt(r.name, 60), description: txt(r.description, 90), language: txt(r.language, 24), stars: num(r.stargazers_count), url: url, month: dateOf(r.pushed_at).getUTCMonth(), fork: !!r.fork, pick: i < SHOW };
    });
    var languages = Object.keys(langs).map(function (k) { return { name: k, count: langs[k] }; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 4);
    var last = (Array.isArray(repos) ? repos : []).slice(-1)[0];
    return { user: user, year: year, includeForks: forks, repos: repoList, pushed: pushed.length, created: created, stars: stars, languages: languages, truncated: !!(repos && repos.length >= 100 && last && dateOf(last.pushed_at) && dateOf(last.pushed_at).getUTCFullYear() >= year) };
  }
  function fetchGithub(user, year, o) {
    o = o || {}; user = txt(user, 39).replace(/^@/, '');
    if (!validUser(user)) return Promise.resolve({ ok: false, error: 'That does not look like a GitHub username.' });
    var f = o.fetchImpl || (root.fetch && root.fetch.bind(root));
    if (!f) return Promise.resolve({ ok: false, error: 'This browser cannot fetch it.' });
    return f('https://api.github.com/users/' + encodeURIComponent(user) + '/repos?per_page=100&sort=pushed&type=owner', { credentials: 'omit', headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
      if (r.status === 404) return { ok: false, error: 'GitHub has no user called ' + user + '.' };
      if (r.status === 403 || r.status === 429) {
        var reset = r.headers && r.headers.get && r.headers.get('x-ratelimit-reset');
        var when = reset ? new Date(parseInt(reset, 10) * 1000) : null;
        return { ok: false, error: 'GitHub is limiting requests from this network for now' + (when && !isNaN(when) ? ' (it lifts around ' + when.toTimeString().slice(0, 5) + ')' : '') + '. You can try again later, or add your projects by hand below.' };
      }
      if (!r.ok) return { ok: false, error: 'GitHub answered ' + r.status + '.' };
      return r.json().then(function (rows) { return { ok: true, github: summarizeGithub(rows, { user: user, year: year, includeForks: !!o.includeForks }) }; });
    }).catch(function () { return { ok: false, error: 'Could not reach GitHub from this browser. You can add your projects by hand below.' }; });
  }

  /* ---- cleaning what is stored -------------------------------------------------- */
  function clean(raw) {
    var x = empty(); raw = raw && typeof raw === 'object' ? raw : {};
    var on = raw.on || {}; x.on = { hours: on.hours !== false, shipped: on.shipped !== false, status: on.status !== false };
    var h = raw.hours || {};
    x.hours = { value: h.value === '' || h.value == null ? '' : Math.max(0, Math.min(8784, Math.round(num(h.value)))) || '', source: h.source === 'wakatime' ? 'wakatime' : (h.value ? 'manual' : ''), range: txt(h.range, 60), top: (Array.isArray(h.top) ? h.top : []).slice(0, 3).map(function (t) { return { name: txt(t && t.name, 30), hours: num(t && t.hours), pct: Math.round(num(t && t.pct)) }; }).filter(function (t) { return t.name; }) };
    var g = raw.github || {};
    x.github = { user: txt(g.user, 39).replace(/^@/, ''), year: Math.round(num(g.year)) || 0, includeForks: !!g.includeForks, pushed: Math.round(num(g.pushed)), created: Math.round(num(g.created)), stars: Math.round(num(g.stars)), truncated: !!g.truncated,
      languages: (Array.isArray(g.languages) ? g.languages : []).slice(0, 4).map(function (l) { return { name: txt(l && l.name, 24), count: Math.round(num(l && l.count)) }; }).filter(function (l) { return l.name; }),
      repos: (Array.isArray(g.repos) ? g.repos : []).slice(0, 12).map(function (r) {
        var url = String((r && r.url) || ''); if (!/^https:\/\/github\.com\//.test(url)) url = '';
        return { name: txt(r && r.name, 60), description: txt(r && r.description, 90), language: txt(r && r.language, 24), stars: Math.round(num(r && r.stars)), url: url, month: Math.max(0, Math.min(11, Math.round(num(r && r.month)))), fork: !!(r && r.fork), pick: !!(r && r.pick) };
      }).filter(function (r) { return r.name; }) };
    x.projects = (Array.isArray(raw.projects) ? raw.projects : []).slice(0, MAX_PROJECTS).map(function (p) {
      p = p || {}; var st = STATUS.some(function (s) { return s.id === p.status; }) ? p.status : 'building';
      return { name: txt(p.name, 40), what: txt(p.what, 90), status: st, note: txt(p.note, 90), url: safeUrl(p.url) };
    }).filter(function (p) { return p.name; });
    return x;
  }
  function statusLabel(id) { for (var i = 0; i < STATUS.length; i++) if (STATUS[i].id === id) return STATUS[i].label; return 'Building'; }
  function any(x) { return !!((x.hours.value && x.on.hours) || (x.github.repos.some(function (r) { return r.pick; }) && x.on.shipped) || (x.projects.length && x.on.status)); }

  /* ---- turning it into cards ----------------------------------------------------- */
  function apply(m, raw) {
    delete m.addons;
    var x = clean(raw), add = {}, bits = [], names = [];
    if (x.on.hours && x.hours.value) {
      var top = x.hours.top.slice(0, 3).map(function (t) { return t.name; });
      add.hours = {
        value: fmt(x.hours.value), unit: 'hours of coding', cap: 'Your coding hours', raw: x.hours.value, source: x.hours.source,
        sentence: (x.hours.source === 'wakatime' ? 'Counted by WakaTime' + (x.hours.range ? ', ' + x.hours.range : '') + '.' : 'Added by you.') + (top.length ? ' Mostly ' + list(top) + '.' : '')
      };
      bits.push('you logged about ' + fmt(x.hours.value) + ' hours of coding');
    }
    var picks = x.github.repos.filter(function (r) { return r.pick; }).slice(0, SHOW);
    if (x.on.shipped && picks.length) {
      var langs = x.github.languages.slice(0, 3).map(function (l) { return l.name; });
      add.shipped = {
        cap: x.github.pushed + ' public ' + (x.github.pushed === 1 ? 'repo' : 'repos') + ' pushed to in ' + (x.github.year || m.year) + (langs.length ? '. Mostly ' + list(langs) : '') + '.',
        items: picks.map(function (r) { return { title: r.name, tag: r.language, sub: r.description || ('Last pushed in ' + MON[r.month] + (r.stars ? ' · ' + r.stars + (r.stars === 1 ? ' star' : ' stars') : '')), url: r.url }; })
      };
      bits.push('on GitHub you pushed to ' + x.github.pushed + ' public ' + (x.github.pushed === 1 ? 'repo' : 'repos'));
    }
    if (x.on.status && x.projects.length) {
      add.status = {
        cap: 'What you mainly worked on, and where it stands.',
        items: x.projects.slice(0, SHOW).map(function (p) { return { title: p.name, tag: statusLabel(p.status), status: p.status, sub: p.note || p.what, what: p.what, note: p.note, url: p.url }; })
      };
      names = x.projects.slice(0, 3).map(function (p) { return p.name; });
    }
    if (add.hours || add.shipped || add.status) {
      m.addons = add;
      var line = '';
      if (bits.length) line = 'The numbers agree with you: ' + list(bits) + '.';
      if (names.length) line += (line ? ' ' : '') + 'The work you pointed to was ' + list(names) + '.';
      if (line && m.letter && m.letter.length >= 3) {
        var at = -1; m.letter.forEach(function (p, i) { if (at < 0 && /what you said you did/i.test(p)) at = i; });
        m.letter.splice(at >= 0 ? at + 1 : 2, 0, line);
      }
    }
    return m;
  }
  function describe(m) {
    var a = (m && m.addons) || {}, parts = [];
    if (a.hours) parts.push(a.hours.value + ' hours');
    if (a.shipped) parts.push(a.shipped.items.length + ' repos');
    if (a.status) parts.push(a.status.items.length + (a.status.items.length === 1 ? ' project' : ' projects'));
    return parts.join(', ');
  }

  S.extras = { STATUS: STATUS, MAX_PROJECTS: MAX_PROJECTS, SHOW: SHOW, empty: empty, clean: clean, any: any, apply: apply, describe: describe, parseWaka: parseWaka, wakaShareUrl: wakaShareUrl, fetchWaka: fetchWaka, summarizeGithub: summarizeGithub, fetchGithub: fetchGithub, validUser: validUser, safeUrl: safeUrl, statusLabel: statusLabel };
})(typeof globalThis !== 'undefined' ? globalThis : this);
