/* export page: one self-contained page, snippets, a video and a picture card */
(function () {
  'use strict';
  var S = window.Sonanno, U = S.util, $ = function (id) { return document.getElementById(id); };
  var st = S.store.load(), model = null, isSample = false, html = '', timer = null, abort = null, vblob = null, vurl = null;
  var SAMPLE = S.SAMPLES.filter(function (x) { return x.id === 'blog'; })[0];

  var qLook = U.qs('look');
  if (qLook && S.LOOKS[qLook]) st = S.store.save({ exp: { look: qLook } });

  function ex() { return st.exp || {}; }
  function activeLook() { return S.LOOKS[ex().look] ? ex().look : (S.LOOKS[st.look] ? st.look : 'loud'); }

  /* looks */
  var looks = $('x-looks');
  S.LOOK_ORDER.forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.key = k;
    b.innerHTML = '<span class="chip__sw">' + S.LOOKS[k].swatch.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' + S.LOOKS[k].name;
    b.addEventListener('click', function () { st = S.store.save({ exp: { look: k } }); mark(); refresh(0); });
    looks.appendChild(b);
  });
  function mark() { [].forEach.call(looks.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.key === activeLook())); }); }

  function fill() {
    var e = ex();
    $('x-site').value = e.siteName === 'My portfolio' ? '' : (e.siteName || ''); $('x-back').value = e.backLabel || ''; $('x-url').value = e.siteUrl || '';
    $('x-file').value = e.filename || ''; $('x-link').value = st.link || ''; $('x-qr').checked = st.qr !== false;
    $('x-music').checked = e.music !== false; $('x-credit').checked = e.credit !== false; $('x-noindex').checked = !!e.noindex;
    $('p-card').innerHTML = '';
    mark();
  }
  function bind(id, key, evt) {
    $(id).addEventListener(evt || 'input', function () {
      var el = $(id), v = el.type === 'checkbox' ? el.checked : el.value, o = {}; o[key] = v;
      st = S.store.save({ exp: o }); refresh(el.type === 'checkbox' ? 0 : 400);
    });
  }
  bind('x-site', 'siteName'); bind('x-back', 'backLabel'); bind('x-file', 'filename');
  bind('x-music', 'music', 'change'); bind('x-credit', 'credit', 'change'); bind('x-noindex', 'noindex', 'change');
  $('x-url').addEventListener('input', function () {
    var v = $('x-url').value, n = S.store.normalizeLink(v), bad = !!(n && n.error);
    $('x-url-err').hidden = !bad; $('x-url').setAttribute('aria-invalid', String(bad));
    st = S.store.save({ exp: { siteUrl: v } }); refresh(400);
  });
  $('x-qr').addEventListener('change', function () { st = S.store.save({ qr: $('x-qr').checked }); refresh(200); });
  $('x-link').addEventListener('input', function () {
    var v = $('x-link').value, n = S.store.normalizeLink(v), bad = !!(n && n.error);
    $('x-link-err').hidden = !bad; $('x-link').setAttribute('aria-invalid', String(bad));
    st = S.store.save({ link: v }); refresh(400);
  });
  $('x-demo').addEventListener('click', function () {
    st = S.store.save({ exp: { siteName: 'Testimony Adekoya', siteUrl: 'https://dev-tyta.github.io/', backLabel: 'dev-tyta.github.io', filename: 'year-in-review-' + (st.year || 2026) + '.html' } });
    fill(); refresh(0); U.toast('Filled in with the demo site');
  });

  /* what gets built */
  function opts() {
    var e = ex(), year = model.year, site = S.store.normalizeLink(e.siteUrl);
    var file = (e.filename && U.slug(e.filename.replace(/\.html?$/i, '')) ? U.slug(e.filename.replace(/\.html?$/i, '')) : 'year-in-review-' + year) + '.html';
    return {
      look: activeLook(), music: e.music !== false, credit: e.credit !== false, noindex: !!e.noindex,
      siteName: (e.siteName || '').trim() || 'My portfolio', siteUrl: site && !site.error ? site.url : '', backLabel: (e.backLabel || '').trim() || ((site && !site.error) ? site.host : ''), filename: file, year: year
    };
  }
  function refresh(ms) { clearTimeout(timer); timer = setTimeout(build, ms || 0); }
  function build() {
    st = S.store.load();
    var m = S.store.model(st);
    isSample = !!m.needsMore;
    if (isSample) { m = S.analyze(SAMPLE.text, { name: SAMPLE.name, year: st.year, mood: SAMPLE.mood }); var lk = S.store.linkModel(st); if (lk && !lk.error) m.link = lk;  if (S.extras && st.extras) S.extras.apply(m, st.extras); }
    model = m;
    $('x-sample').hidden = !isSample;
    var o = opts();
    try { html = S.exportPage.build(model, o); } catch (e) { $('x-status').textContent = 'Could not build the page: ' + e.message; return; }
    $('x-frame').srcdoc = html;
    $('x-size').textContent = 'The page is ' + Math.round(html.length / 1024) + ' KB. It loads the look’s web fonts and nothing else.';
    $('x-nav').textContent = S.exportPage.navSnippet(o);
    var base = o.siteUrl || 'https://yourname.github.io/';
    var final = ''; try { final = new URL(o.filename, base).href; } catch (e) { final = base + o.filename; }
    $('x-final').textContent = final;
    var host = o.siteUrl ? new URL(o.siteUrl).hostname : 'yourname.github.io';
    $('x-repo').textContent = host;
    $('x-tree').innerHTML = host + '/\n├── index.html\n├── now.html\n├── <b>' + o.filename + '</b>   ← the new file\n└── …';
    var sel = $('p-card'), cur = sel.value;
    sel.innerHTML = S.deckContent(model).map(function (c) { return '<option value="' + c.type + '">' + S.esc(c.label) + '</option>'; }).join('');
    if (cur) sel.value = cur;
    var sup = S.video.supported(), est = Math.round(S.video.plan(model, o.look, false, null).total);
    $('v-go').disabled = !sup;
    $('v-status').textContent = sup ? 'About ' + est + ' seconds, recorded as ' + sup.ext + '.' : 'This browser cannot record video. Use Chrome, Edge or Firefox on a computer. The page and picture card still work.';
    if (vurl) { URL.revokeObjectURL(vurl); vurl = null; vblob = null; $('v-out').hidden = true; }
  }

  $('x-dl').addEventListener('click', function () {
    var o = opts(); U.download(o.filename, html, 'text/html');
    $('x-status').textContent = 'Saved ' + o.filename + '. Put it in your site’s top folder.';
  });
  $('x-open').addEventListener('click', function () {
    var url = URL.createObjectURL(new Blob([html], { type: 'text/html' })), w = window.open(url, '_blank');
    if (!w) $('x-status').textContent = 'Your browser blocked the new tab. Use the preview on this page, or download the file.';
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  });
  $('x-copy-nav').addEventListener('click', function () { U.copy(S.exportPage.navSnippet(opts())).then(function (ok) { U.toast(ok ? 'Copied the nav link' : 'Could not copy'); }); });
  $('x-copy-card').addEventListener('click', function () { U.copy(S.exportPage.cardSnippet(opts())).then(function (ok) { U.toast(ok ? 'Copied the card' : 'Could not copy'); }); });

  /* video */
  $('v-go').addEventListener('click', function () {
    var o = opts(), bar = $('v-bar'), fillBar = bar.firstElementChild;
    abort = new AbortController();
    $('v-go').disabled = true; $('v-stop').hidden = false; bar.hidden = false; $('v-out').hidden = true; fillBar.style.width = '0%';
    S.video.record(model, o.look, {
      music: o.music, seed: S.tinyHash(String(model.words) + (model.name || '') + model.year), signal: abort.signal,
      onProgress: function (p, sec, total) { fillBar.style.width = Math.round(p * 100) + '%'; $('v-status').textContent = 'Recording… ' + Math.round(sec) + ' of ' + Math.round(total) + ' seconds. Keep this tab open.'; }
    }).then(function (blob) {
      vblob = blob; vurl = URL.createObjectURL(blob);
      var v = $('v-video'); v.src = vurl; $('v-out').hidden = false;
      $('v-status').textContent = (abort && abort.signal.aborted ? 'Stopped early. ' : 'Done. ') + Math.round(blob.size / 1024) + ' KB.';
    }, function (e) { $('v-status').textContent = e && e.message ? e.message : 'Recording failed.'; })
      .then(function () { $('v-go').disabled = false; $('v-stop').hidden = true; bar.hidden = true; abort = null; });
  });
  $('v-stop').addEventListener('click', function () { if (abort) abort.abort(); });
  $('v-dl').addEventListener('click', function () { if (vblob) U.download('sonanno-' + activeLook() + '-' + model.year + '.' + (vblob.type.indexOf('mp4') >= 0 ? 'mp4' : 'webm'), vblob); });

  /* picture */
  $('p-go').addEventListener('click', function () {
    var type = $('p-card').value || 'cover';
    S.video.png(model, activeLook(), type, { width: 1080 }).then(function (b) { U.download('sonanno-' + activeLook() + '-' + type + '.png', b); U.toast('Saved the picture'); }, function () { U.toast('Could not draw the card in this browser'); });
  });

  fill(); build();
})();
