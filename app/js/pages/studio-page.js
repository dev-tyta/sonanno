/* studio page: the add-ons panel (coding hours, GitHub projects, what I mainly worked on).
   The maker itself is app/js/pages/make-page.js; this file only edits st.extras and tells it to redraw. */
(function () {
  'use strict';
  var S = window.Sonanno, X = S.extras, U = S.util, $ = function (id) { return document.getElementById(id); };
  if (!$('addons')) return;
  var st = S.store.load(), x = X.clean(st.extras), t = null;

  function persist() { st = S.store.save({ extras: X.any(x) || x.hours.value || x.github.repos.length || x.projects.length ? x : null }); window.dispatchEvent(new Event('sonanno:change')); }
  function say(id, msg, tone) { var e = $(id); e.textContent = msg || ''; e.dataset.tone = tone || ''; }
  function year() { return +S.store.load().year || new Date().getFullYear(); }

  /* ---- toggles */
  [['ad-on-hours', 'hours'], ['ad-on-shipped', 'shipped'], ['ad-on-status', 'status']].forEach(function (p) {
    $(p[0]).checked = x.on[p[1]];
    $(p[0]).addEventListener('change', function () { x.on[p[1]] = $(p[0]).checked; persist(); });
  });

  /* ---- coding hours */
  function setHours(res, from) {
    x.hours = { value: Math.round(res.hours), source: 'wakatime', range: res.range || '', top: res.top || [] };
    $('ad-hours').value = x.hours.value; persist();
    var langs = x.hours.top.map(function (l) { return l.name; });
    say('ad-waka-out', 'Read ' + Math.round(res.hours).toLocaleString() + ' hours' + (res.range ? ' (' + res.range + ')' : '') + (langs.length ? ', mostly ' + langs.join(', ') : '') + '. This is the range WakaTime gave, so check it covers the year you mean.');
  }
  $('ad-waka-read').addEventListener('click', function () {
    var b = $('ad-waka-read'); b.disabled = true; say('ad-waka-out', 'Reading it…');
    X.fetchWaka($('ad-waka-url').value).then(function (r) {
      b.disabled = false;
      if (r.ok) setHours(r); else { say('ad-waka-out', r.error, 'warn'); if (/browser could not read|answered/.test(r.error)) $('ad-waka-json').closest('details').open = true; }
    });
  });
  $('ad-waka-parse').addEventListener('click', function () {
    var r = X.parseWaka($('ad-waka-json').value);
    if (r.ok) setHours(r); else say('ad-waka-out', r.error, 'warn');
  });
  $('ad-hours').addEventListener('input', function () {
    var v = $('ad-hours').value;
    x.hours = { value: v === '' ? '' : Math.max(0, Math.round(parseFloat(v) || 0)), source: 'manual', range: '', top: [] };
    say('ad-waka-out', ''); clearTimeout(t); t = setTimeout(persist, 350);
  });
  if (x.hours.value) { $('ad-hours').value = x.hours.value; say('ad-waka-out', x.hours.source === 'wakatime' ? 'From WakaTime' + (x.hours.range ? ', ' + x.hours.range : '') + '.' : 'Typed by you.'); }

  /* ---- GitHub */
  $('ad-gh-user').value = x.github.user || ''; $('ad-gh-forks').checked = !!x.github.includeForks;
  function renderRepos() {
    var box = $('ad-gh-list'), g = x.github;
    if (!g.repos.length) { box.hidden = true; box.innerHTML = ''; return; }
    var picked = g.repos.filter(function (r) { return r.pick; }).length;
    box.hidden = false;
    box.innerHTML = '<p class="label">Pick up to ' + X.SHOW + ' for the card <span class="hint">(' + picked + ' picked)</span></p>' + g.repos.map(function (r, i) {
      return '<label class="ad-repo"><input type="checkbox" data-i="' + i + '"' + (r.pick ? ' checked' : '') + (!r.pick && picked >= X.SHOW ? ' disabled' : '') + '><span><b>' + S.esc(r.name) + '</b>' + (r.language ? ' <em>' + S.esc(r.language) + '</em>' : '') + (r.description ? '<small>' + S.esc(r.description) + '</small>' : '') + '</span></label>';
    }).join('');
    [].forEach.call(box.querySelectorAll('input'), function (c) { c.addEventListener('change', function () { g.repos[+c.dataset.i].pick = c.checked; persist(); renderRepos(); }); });
  }
  function ghSummary() {
    var g = x.github; if (!g.user) return;
    var langs = g.languages.slice(0, 3).map(function (l) { return l.name; });
    say('ad-gh-out', g.pushed ? g.pushed + ' public ' + (g.pushed === 1 ? 'repo' : 'repos') + ' pushed to in ' + (g.year || year()) + (langs.length ? ', mostly ' + langs.join(', ') : '') + '.' + (g.truncated ? ' You have more than 100 repos, so only the 100 most recently pushed were read.' : '') : 'No public repos pushed to in ' + (g.year || year()) + (g.includeForks ? '' : ' (forks are left out)') + '. Add what you worked on by hand below.', g.pushed ? '' : 'warn');
  }
  $('ad-gh-read').addEventListener('click', function () {
    var u = $('ad-gh-user').value.trim().replace(/^@/, '');
    if (!X.validUser(u)) { say('ad-gh-out', 'That does not look like a GitHub username.', 'warn'); return; }
    var b = $('ad-gh-read'); b.disabled = true; say('ad-gh-out', 'Reading ' + u + '…');
    X.fetchGithub(u, year(), { includeForks: $('ad-gh-forks').checked }).then(function (r) {
      b.disabled = false;
      if (!r.ok) { say('ad-gh-out', r.error, 'warn'); return; }
      x.github = r.github; persist(); renderRepos(); ghSummary();
    });
  });
  $('ad-gh-forks').addEventListener('change', function () { x.github.includeForks = $('ad-gh-forks').checked; if (x.github.repos.length) say('ad-gh-out', 'Read your repos again to apply this.'); });
  $('ad-gh-user').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('ad-gh-read').click(); } });
  $('ad-demo').hidden = false;
  $('ad-demo').addEventListener('click', function () { $('ad-gh-user').value = 'dev-tyta'; U.toast('Filled in dev-tyta. Press Read my public repos.'); $('ad-gh-user').focus(); });
  renderRepos(); ghSummary();

  /* ---- what I mainly worked on */
  var list = $('ad-projects');
  function statusOptions(sel) { return X.STATUS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + s.label + '</option>'; }).join(''); }
  function rowHtml(p, i) {
    p = p || { name: '', what: '', status: 'building', note: '', url: '' };
    return '<div class="prow" data-i="' + i + '">' +
      '<div class="field"><label>Name</label><input class="p-name" type="text" maxlength="40" autocomplete="off" value="' + S.esc(p.name) + '"></div>' +
      '<div class="field"><label>Status</label><select class="p-status">' + statusOptions(p.status) + '</select></div>' +
      '<div class="field field--full"><label>What it is</label><input class="p-what" type="text" maxlength="90" autocomplete="off" value="' + S.esc(p.what) + '"></div>' +
      '<div class="field field--full"><label>Where it stands <span class="hint">(for example: billing done, onboarding next)</span></label><input class="p-note" type="text" maxlength="90" autocomplete="off" value="' + S.esc(p.note) + '"></div>' +
      '<div class="field field--full"><label>Link <span class="hint">(optional)</span></label><input class="p-url" type="url" inputmode="url" autocomplete="off" value="' + S.esc(p.url) + '"></div>' +
      '<div class="btn-row"><button class="btn btn--secondary btn--sm p-del" type="button">Remove</button></div></div>';
  }
  function readRows() {
    return [].map.call(list.querySelectorAll('.prow'), function (r) {
      return { name: r.querySelector('.p-name').value, status: r.querySelector('.p-status').value, what: r.querySelector('.p-what').value, note: r.querySelector('.p-note').value, url: r.querySelector('.p-url').value };
    });
  }
  function saveRows() { x.projects = X.clean({ projects: readRows() }).projects; persist(); }
  function drawRows(items) {
    list.innerHTML = items.map(rowHtml).join('');
    $('ad-add').disabled = items.length >= X.MAX_PROJECTS;
  }
  list.addEventListener('input', function () { clearTimeout(t); t = setTimeout(saveRows, 350); });
  list.addEventListener('change', function () { saveRows(); });
  list.addEventListener('click', function (e) {
    var d = e.target.closest('.p-del'); if (!d) return;
    var row = d.closest('.prow'); row.remove(); $('ad-add').disabled = list.querySelectorAll('.prow').length >= X.MAX_PROJECTS; saveRows();
  });
  $('ad-add').addEventListener('click', function () {
    if (list.querySelectorAll('.prow').length >= X.MAX_PROJECTS) return;
    list.insertAdjacentHTML('beforeend', rowHtml(null, list.children.length)); $('ad-add').disabled = list.querySelectorAll('.prow').length >= X.MAX_PROJECTS;
    list.lastElementChild.querySelector('.p-name').focus();
  });
  $('ad-example').addEventListener('click', function () {
    drawRows([
      { name: 'Atlas', what: 'A billing service rewritten from scratch', status: 'live', note: 'Cut over in March, watching the numbers', url: '' },
      { name: 'Lumen', what: 'An open source charting library', status: 'beta', note: 'Docs done, API freeze next', url: '' },
      { name: 'Quill', what: 'A writing tool for my own blog', status: 'building', note: 'The editor works, publishing is next', url: '' }
    ]);
    saveRows(); U.toast('Loaded a fictional example. Replace it with your own.');
  });
  drawRows(x.projects.length ? x.projects : []);

  $('ad-clear').addEventListener('click', function () {
    x = X.empty(); st = S.store.save({ extras: null });
    ['ad-waka-url', 'ad-waka-json', 'ad-hours', 'ad-gh-user'].forEach(function (id) { $(id).value = ''; });
    $('ad-gh-forks').checked = false; ['ad-on-hours', 'ad-on-shipped', 'ad-on-status'].forEach(function (id) { $(id).checked = true; });
    say('ad-waka-out', ''); say('ad-gh-out', ''); renderRepos(); drawRows([]);
    window.dispatchEvent(new Event('sonanno:change')); U.toast('Removed the add-ons');
  });
})();
