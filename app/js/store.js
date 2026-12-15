/* Sonanno store.js
   What you typed lives in this browser only (localStorage, in try/catch), so Make and Export agree.
   Nothing here is sent anywhere. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});
  var KEY = 'sonanno:v1';
  var mem = null;

  var DEFAULTS = {
    tab: 'paste', text: '', name: '', link: '', qr: true, year: new Date().getFullYear(), mood: '', look: 'loud', sample: '',
    details: { wins: '', hard: '', biggestMonth: '', number: '', person: '', ahead: '' },
    letterEdit: null,
    extras: null,
    exp: { siteName: 'My portfolio', siteUrl: '', backLabel: '', filename: '', music: true, credit: true, noindex: false, look: '' }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, extra) {
    var out = clone(base);
    Object.keys(extra || {}).forEach(function (k) {
      if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && out[k] && typeof out[k] === 'object') out[k] = merge(out[k], extra[k]);
      else out[k] = extra[k];
    });
    return out;
  }
  function load() {
    if (mem) return clone(mem);
    var raw = null;
    try { raw = root.localStorage && root.localStorage.getItem(KEY); } catch (e) { raw = null; }
    var st = clone(DEFAULTS);
    if (raw) { try { st = merge(DEFAULTS, JSON.parse(raw)); } catch (e) { st = clone(DEFAULTS); } }
    mem = st;
    return clone(st);
  }
  function save(patch) {
    var st = merge(load(), patch || {});
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'letterEdit')) st.letterEdit = patch.letterEdit;
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'extras')) st.extras = patch.extras;
    mem = st;
    try { root.localStorage && root.localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode or full: keep going in memory */ }
    return clone(st);
  }
  function reset() { mem = null; try { root.localStorage && root.localStorage.removeItem(KEY); } catch (e) {} return load(); }

  /* an original link: only http and https, no logins in it. Returns {url, host}, null for empty, {error:true} for a bad one */
  function normalizeLink(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(s) && !/^https?:/i.test(s)) return { error: true };
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    var u;
    try { u = new URL(s); } catch (e) { return { error: true }; }
    if (!/^https?:$/.test(u.protocol) || !u.hostname || u.hostname.indexOf('.') < 0 || u.username || u.password) return { error: true };
    return { url: u.href, host: u.hostname.replace(/^www\./, '') };
  }

  /* the link for a saved state: {url, host} plus the QR grid unless the person turned it off. null for none or a bad one */
  function linkModel(st) {
    var lk = normalizeLink(st && st.link);
    if (!lk || lk.error) return lk;
    if (st.qr !== false && S.qr) { var q = S.qr.encode(lk.url); if (q) lk.qr = q; }
    return lk;
  }

  /* the model for the state, with any letter edits applied */
  function model(st) {
    st = st || load();
    var m;
    var opts = { name: st.name, year: +st.year || new Date().getFullYear(), mood: st.mood || undefined };
    if (st.tab === 'details') {
      var d = st.details || {};
      m = S.fromDetails({
        name: st.name, year: opts.year, mood: st.mood || 'hopeful',
        wins: String(d.wins || '').split(/\n+/), hard: d.hard, biggestMonth: d.biggestMonth, number: d.number, person: d.person, ahead: d.ahead
      });
    } else {
      m = S.analyze(st.text || '', opts);
      if (!m.needsMore && !m.letter && S.refresh) m = S.refresh(m);
    }
    var lk = linkModel(st);
    if (lk && !lk.error) m.link = lk;
    if (lk && lk.error) m.linkError = true;
    if (S.extras && st.extras && !m.needsMore) S.extras.apply(m, st.extras);
    if (st.letterEdit && !m.needsMore) {
      m.letter = String(st.letterEdit).split(/\n\s*\n/).map(function (p) { return p.replace(/\s+$/, ''); }).filter(Boolean);
    }
    return m;
  }

  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function download(name, blobOrText, type) {
    var blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type: type || 'text/plain' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function copy(text) {
    if (root.navigator && navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
    function fallback() {
      try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; }
    }
  }
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }
  function qs(name) { try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; } }

  S.store = { load: load, save: save, reset: reset, model: model, normalizeLink: normalizeLink, linkModel: linkModel, DEFAULTS: DEFAULTS };
  S.util = { slug: slug, download: download, copy: copy, toast: toast, qs: qs };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
