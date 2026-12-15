// Checks that can fail: the reading rules, link safety, every look, and the exported page's escaping.
// Run after `node tools/build.mjs`:  node tools/test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
for (const f of ['analyze', 'samples', 'looks', 'sound', 'qr', 'store', 'extras', 'assets.generated', 'exportpage']) require('../app/js/' + f + '.js');
const S = globalThis.Sonanno;
let n = 0; const jobs = [];
// sync and async checks both count; a failure rejects the final await and the process exits non-zero
const ok = (name, fn) => { jobs.push(Promise.resolve().then(fn).then(() => { n++; console.log('ok  ' + name); })); };

ok('every sample reads into a model with a letter', () => {
  for (const s of S.SAMPLES) {
    const m = S.analyze(s.text, { name: s.name, year: 2026, mood: s.mood });
    assert.ok(m.words > 40, s.id + ' words');
    assert.ok(m.letter.length >= 3, s.id + ' letter paragraphs');
    assert.ok(!m.needsMore, s.id + ' needsMore');
  }
});

ok('the blog sample finds its number and busiest month', () => {
  const s = S.SAMPLES.find(x => x.id === 'blog');
  const m = S.analyze(s.text, { name: s.name, year: 2026, mood: s.mood });
  assert.equal(m.headline.value, '22,000');
  assert.equal(S.MONTHS[m.peakMonth], 'July');
  assert.equal(m.peakEvidence, 'mentioned');
});

ok('very short writing asks for more instead of inventing a year', () => {
  assert.equal(S.analyze('I had a year.', { name: 'X', year: 2026 }).needsMore, true);
});

ok('links: only http(s) with a real domain are kept', () => {
  const L = S.store.normalizeLink;
  assert.equal(L(''), null);
  assert.equal(L('example.com/a').url, 'https://example.com/a');
  assert.equal(L('https://www.ada.dev/2026').host, 'ada.dev');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://a.example.com', 'http://localhost:3000', 'https://u:p@example.com', 'not a link']) {
    assert.equal(L(bad).error, true, bad);
  }
});

ok('all six looks build a deck that ends on the letter', () => {
  const s = S.SAMPLES[0], m = S.analyze(s.text, { name: s.name, year: 2026, mood: s.mood });
  assert.equal(S.LOOK_ORDER.length, 6);
  for (const k of S.LOOK_ORDER) {
    const slides = S.buildSlides(m, k);
    assert.ok(slides.length >= 8, k);
    assert.equal(slides[slides.length - 1].type, 'letter', k);
  }
});

ok('the month card only appears when the writing names a month', () => {
  const m = S.analyze('I shipped a lot this year. I learned to rest. I want to write more next year. It was a good year and I am proud of it. I read many books and met kind people.', { name: 'X', year: 2026 });
  assert.notEqual(m.peakEvidence, 'mentioned');
  assert.ok(!S.buildSlides(m, 'loud').some(x => x.type === 'months'));
});

ok('an exported page escapes the writer, keeps the link safe and can be switched to noindex', () => {
  const s = S.SAMPLES[0], m = S.analyze(s.text, { name: '</script><img src=x onerror=alert(1)>', year: 2026, mood: s.mood });
  m.link = S.store.normalizeLink('ada.dev/2026');
  const o = { look: 'letter', music: true, credit: true, noindex: true, siteName: 'Site <b>', siteUrl: 'https://example.com/', backLabel: 'example.com', filename: 'a.html', year: 2026 };
  const html = S.exportPage.build(m, o);
  assert.ok(!html.includes('</script><img'), 'raw script break-out');
  assert.ok(!/<img src=x/.test(html), 'raw tag from the name');
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.ok(/name="robots"[^>]*noindex/.test(html));
  assert.ok(!/name="robots"/.test(S.exportPage.build(m, { ...o, noindex: false })));
});

// ---- add-ons (WakaTime, GitHub, projects). The fixtures follow the documented response shapes; none of this calls the network.
const X = S.extras;
const day = (date, secs, langs) => ({ grand_total: { total_seconds: secs }, range: { date }, languages: langs || [] });

ok('WakaTime coding activity JSON is summed into hours with a date range and top languages', () => {
  const r = X.parseWaka({ data: [day('2026-01-02', 3600, [{ name: 'Python', total_seconds: 2400 }, { name: 'Go', total_seconds: 1200 }]), day('2026-03-10', 7200, [{ name: 'Python', total_seconds: 7200 }]), day('2026-12-01', 1800)] });
  assert.equal(r.ok, true);
  assert.equal(r.seconds, 12600); assert.equal(r.hours, 3.5);
  assert.equal(r.start, '2026-01-02'); assert.equal(r.end, '2026-12-01');
  assert.equal(r.range, '2 Jan to 1 Dec 2026');
  assert.equal(r.top[0].name, 'Python');
});

ok('WakaTime language charts and stats shapes are read too, and nonsense is refused', () => {
  assert.equal(X.parseWaka(JSON.stringify({ data: [{ name: 'Rust', total_seconds: 7200 }, { name: 'C', total_seconds: 3600 }] })).hours, 3);
  assert.equal(X.parseWaka({ data: { total_seconds: 36000, languages: [{ name: 'Go', total_seconds: 36000 }], start: '2026-01-01T00:00:00Z', end: '2026-06-30T00:00:00Z' } }).hours, 10);
  for (const bad of ['not json', '{}', '{"data":[]}', '{"data":[{"x":1}]}', 'null']) assert.equal(X.parseWaka(bad).ok, false, bad);
});

ok('only a WakaTime share link is ever requested', () => {
  assert.ok(X.wakaShareUrl('https://wakatime.com/share/@ada/abc-123.json'));
  for (const bad of ['https://evil.example.com/share/x.json', 'http://wakatime.com/share/x.json', 'https://wakatime.com/api/v1/users/current/stats', 'javascript:alert(1)', 'https://wakatime.com.evil.com/share/x']) assert.equal(X.wakaShareUrl(bad), '', bad);
});

const repo = (name, pushed, o = {}) => ({ name, pushed_at: pushed, created_at: o.created || '2024-01-01T00:00:00Z', language: o.language === undefined ? 'TypeScript' : o.language, stargazers_count: o.stars || 0, fork: !!o.fork, private: !!o.private, description: o.description === undefined ? null : o.description, html_url: 'https://github.com/ada/' + name });
ok('GitHub repos are filtered to public, this year and not forks, newest first', () => {
  const rows = [repo('old', '2025-12-31T10:00:00Z'), repo('new-a', '2026-11-02T10:00:00Z', { stars: 3, description: 'A thing' }), repo('forked', '2026-10-01T00:00:00Z', { fork: true }), repo('secret', '2026-10-01T00:00:00Z', { private: true }), repo('new-b', '2026-02-05T00:00:00Z', { language: 'Python', created: '2026-01-20T00:00:00Z' })];
  const g = X.summarizeGithub(rows, { user: 'ada', year: 2026 });
  assert.deepEqual(g.repos.map(r => r.name), ['new-a', 'new-b']);
  assert.equal(g.pushed, 2); assert.equal(g.created, 1); assert.equal(g.stars, 3);
  assert.equal(g.repos[0].month, 10);
  assert.equal(X.summarizeGithub(rows, { user: 'ada', year: 2026, includeForks: true }).pushed, 3);
});

ok('GitHub usernames are validated before a request, and bad responses become messages', async () => {
  assert.equal((await X.fetchGithub('not a user!', 2026)).ok, false);
  const fake = (status, body, headers = {}) => () => Promise.resolve({ status, ok: status < 300, headers: { get: k => headers[k] || null }, json: () => Promise.resolve(body) });
  assert.match((await X.fetchGithub('ghost', 2026, { fetchImpl: fake(404, {}) })).error, /no user/i);
  assert.match((await X.fetchGithub('ada', 2026, { fetchImpl: fake(403, {}, { 'x-ratelimit-reset': '1800000000' }) })).error, /limiting/i);
  const ok2 = await X.fetchGithub('ada', 2026, { fetchImpl: fake(200, [repo('a', '2026-05-05T00:00:00Z')]) });
  assert.equal(ok2.ok, true); assert.equal(ok2.github.repos.length, 1);
});

ok('add-ons become cards, a letter sentence and a text version, and respect the on/off switches', () => {
  const s = S.SAMPLES[0], base = () => S.analyze(s.text, { name: s.name, year: 2026, mood: s.mood });
  const gh = X.summarizeGithub([repo('atlas', '2026-06-01T00:00:00Z', { language: 'Go', description: 'Billing' })], { user: 'ada', year: 2026 });
  const raw = { hours: { value: 1240, source: 'wakatime', range: '2 Jan to 1 Dec 2026', top: [{ name: 'Go', hours: 400, pct: 32 }] }, github: gh, projects: [{ name: 'Lumen', what: 'Charts', status: 'beta', note: 'API freeze next', url: 'lumen.dev' }] };
  const m = X.apply(base(), raw);
  assert.equal(m.addons.hours.value, '1,240');
  assert.match(m.addons.hours.sentence, /Counted by WakaTime, 2 Jan to 1 Dec 2026/);
  assert.equal(m.addons.shipped.items[0].title, 'atlas');
  assert.equal(m.addons.status.items[0].tag, 'In beta');
  assert.equal(m.addons.status.items[0].url, 'https://lumen.dev/');
  assert.ok(m.letter.some(p => /1,240 hours of coding/.test(p) && /Lumen/.test(p)));
  const types = S.buildSlides(m, 'loud').map(x => x.type);
  assert.deepEqual(types.filter(t => ['hours', 'shipped', 'status'].includes(t)), ['hours', 'shipped', 'status']);
  assert.equal(types[types.length - 1], 'letter');
  assert.match(S.textOf(m), /Coding hours: 1,240/);
  for (const k of S.LOOK_ORDER) assert.ok(S.buildSlides(m, k).length >= 12, k);
  const off = X.apply(base(), { ...raw, on: { hours: false, shipped: false, status: true } });
  assert.equal(off.addons.hours, undefined); assert.equal(off.addons.shipped, undefined); assert.ok(off.addons.status);
  assert.equal(X.apply(base(), null).addons, undefined);
});

ok('add-on text is escaped in cards and in the exported page, and unsafe project links are dropped', () => {
  const s = S.SAMPLES[0], m = S.analyze(s.text, { name: s.name, year: 2026, mood: s.mood });
  X.apply(m, { projects: [{ name: '<img src=x onerror=alert(1)>', what: '"><script>alert(1)</script>', status: 'live', note: 'ok', url: 'javascript:alert(1)' }, { name: 'Safe', status: 'nonsense', url: 'https://example.com/a' }] });
  assert.equal(m.addons.status.items[0].url, '');
  assert.equal(m.addons.status.items[1].tag, 'Building');
  const card = S.buildSlides(m, 'log').find(x => x.type === 'status').html;
  assert.ok(!card.includes('<img src=x') && !card.includes('<script>alert'), 'raw markup in a card');
  const html = S.exportPage.build(m, { look: 'loud', music: true, credit: true, noindex: true, siteName: 'x', siteUrl: '', backLabel: '', filename: 'a.html', year: 2026 });
  assert.ok(!html.includes('<img src=x') && !html.includes('<script>alert(1)'), 'raw markup in the export');
  assert.ok(!/href="javascript:/i.test(html));
  assert.match(html, /Where things stand/);
});

ok('every page that builds a model loads extras.js before store.js, so add-ons reach the exports', async () => {
  const fs = await import('node:fs');
  for (const page of ['make', 'studio', 'export']) {
    const meta = JSON.parse(fs.readFileSync(new URL('../src/pages/' + page + '.html', import.meta.url), 'utf8').match(/^<!--(\{[\s\S]*?\})-->/)[1]);
    const a = meta.scripts.indexOf('app/js/extras.js'), b = meta.scripts.indexOf('app/js/store.js');
    assert.ok(a >= 0 && a < b, page + ' must load extras.js before store.js');
  }
});

ok('the studio is unlisted: noindex, and no other page links to it', async () => {
  const fs = await import('node:fs');
  const dir = new URL('../', import.meta.url);
  assert.match(fs.readFileSync(new URL('studio.html', dir), 'utf8'), /<meta name="robots" content="noindex, nofollow">/);
  const linkers = fs.readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'studio.html' && /href="studio\.html/.test(fs.readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(linkers, []);
});

ok('the Log cover turns a name with accents and dotted letters into a clean path', () => {
  assert.equal(S.slug('Ọlájídé Adéṣọlá'), 'olajide-adesola');
  assert.equal(S.slug('Ada'), 'ada');
  assert.equal(S.slug('ẸỌṢ!!'), 'eos');
  assert.equal(S.slug('%%%'), 'you');
});

ok('QR codes: a real grid with finder patterns, and nothing for empty, long or unusable links', () => {
  const q = S.qr.encode('https://dev-tyta.github.io/sonanno/2026-in-review/');
  assert.ok(q && q.n >= 21 && q.n <= 57 && (q.n - 21) % 4 === 0, 'size ' + (q && q.n));
  assert.equal(q.rows.length, q.n);
  assert.ok(q.rows.every(r => r.length === q.n && /^[01]+$/.test(r)));
  const finder = (r0, c0) => [0, 6].every(d => [...Array(7).keys()].every(i => q.rows[r0 + d][c0 + i] === '1' && q.rows[r0 + i][c0 + d] === '1'));
  assert.ok(finder(0, 0) && finder(0, q.n - 7) && finder(q.n - 7, 0), 'three finder squares');
  assert.equal(S.qr.encode(''), null);
  assert.equal(S.qr.encode('https://example.com/' + 'a'.repeat(S.qr.MAX)), null);
  assert.deepEqual(S.qr.encode('https://example.com/a'), S.qr.encode('https://example.com/a'));
});

ok('the QR follows the link and the switch, and is only drawn for a safe link', () => {
  const base = { text: S.SAMPLES[0].text, name: 'Ada', sample: 'blog', mood: 'driven' };
  const on = S.store.model(Object.assign({}, S.store.DEFAULTS, base, { link: 'https://example.com/2026', qr: true }));
  assert.ok(on.link && on.link.qr && on.link.qr.n >= 21);
  const off = S.store.model(Object.assign({}, S.store.DEFAULTS, base, { link: 'https://example.com/2026', qr: false }));
  assert.ok(off.link && !off.link.qr);
  const bad = S.store.model(Object.assign({}, S.store.DEFAULTS, base, { link: 'javascript:alert(1)', qr: true }));
  assert.ok(!bad.link || !bad.link.qr);
  assert.match(S.qrSvg(on.link.qr), /^<svg[^>]*viewBox/);
});

ok('every page that draws a link loads the QR encoder before store.js', async () => {
  const fs = await import('node:fs');
  for (const page of ['make', 'studio', 'export']) {
    const meta = JSON.parse(fs.readFileSync(new URL('../src/pages/' + page + '.html', import.meta.url), 'utf8').match(/^<!--(\{[\s\S]*?\})-->/)[1]);
    const v = meta.scripts.indexOf('app/js/vendor/qrcode.js'), q = meta.scripts.indexOf('app/js/qr.js'), st = meta.scripts.indexOf('app/js/store.js');
    assert.ok(v >= 0 && v < q && q < st, page + ': vendor/qrcode.js, then qr.js, then store.js');
  }
});

ok('the exported page carries the QR twice and keeps it off when the switch is off', () => {
  const base = { text: S.SAMPLES[0].text, name: 'Ada', sample: 'blog', mood: 'driven' };
  const mk = qr => S.exportPage.build(S.store.model(Object.assign({}, S.store.DEFAULTS, base, { link: 'https://example.com/2026', qr })), { look: 'album', music: false, credit: true, noindex: true, siteName: 'x', siteUrl: '', backLabel: '', filename: 'a.html', year: 2026 });
  assert.equal((mk(true).match(/class="pg-qr"/g) || []).length, 2);
  assert.equal((mk(false).match(/class="pg-qr"/g) || []).length, 0);
});

await Promise.all(jobs);
console.log('\n' + n + ' checks passed');
