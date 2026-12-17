// Sonanno build: no framework, no bundler. Run with `node tools/build.mjs`.
// Every src/pages/*.html gets the shared head and is written to the repo root.
// SONANNO_API (the server's address, e.g. https://api.example.com) switches on sign-in, Studio and sharing; without it the site works alone.
// The player page is also written as backend/app/templates/shared.html, the page a shared link opens, with its files on the site.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
for (const f of ['review', 'cards/draw', 'cards/record']) require(path.join(root, 'app/js', f + '.js'));
const S = globalThis.Sonanno;
const API = process.env.SONANNO_API === '/' ? '/' : (process.env.SONANNO_API || '').replace(/\/+$/, '');
if (API && API !== '/' && !/^https?:\/\/[^\s"<>]+$/.test(API)) throw new Error('SONANNO_API must be a plain http(s) address, or / when the server shares the site\'s address');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const head = (m) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${m.title}</title>
<meta name="description" content="${m.desc}">
${m.noindex ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${m.title}">
<meta property="og:description" content="${m.desc}">
<meta property="og:image" content="${m.image || 'share.jpg'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="sonanno-api" content="${esc(API)}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="${m.ground || '#FFFFFF'}">
<link rel="preload" href="assets/fonts/looks/familjen-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="app/css/look-fonts.css">
<link rel="stylesheet" href="app/css/site.css">
${(m.scripts || []).map((s) => `<script defer src="${s}"></script>`).join('\n')}
</head>`;

const PARTS = {
  words: S.review.questions(S.review.blank())[0].chips.map((w) => `<a class="btn" href="questions.html#word=${w}">${w}</a>`).join(''),
  disc: S.record.disc(200, 200, 200, S.review.SAMPLE.months, { spin: 'turn' }),
  grooves: S.record.grooves(S.review.SAMPLE.months).map((d, i) => `<path class="groove" d="${d}" stroke="${S.record.GROOVE[i >> 1]}"></path>`).join(''),
  play: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"></path></svg>',
  top: '<header class="top"><a class="brand" href="index.html">Sonanno</a><nav class="who" aria-label="Account"><a class="plain" href="signin.html" data-signin>Sign in</a><a class="plain" href="studio.html" data-studio hidden>Studio</a></nav></header>',
  foot: '<footer class="foot"><span class="brand">Sonanno</span><nav aria-label="Footer"><a class="plain" href="samples.html">Samples</a><a class="plain" href="how.html">How it works</a><a class="plain" href="privacy.html">Privacy</a><a class="plain" href="https://github.com/dev-tyta/sonanno">Source code</a></nav></footer>'
};

const page = (meta, body) => `${head(meta)}
<body${meta.bodyClass ? ` class="${meta.bodyClass}"` : ''}>
${body.replace(/<!--@(\w+)-->/g, (_, k) => PARTS[k])}
</body>
</html>
`;

const pagesDir = path.join(root, 'src/pages');
for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
  const src = fs.readFileSync(path.join(pagesDir, f), 'utf8');
  const m = src.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) throw new Error(f + ': first line must be a <!--{json}--> block');
  const meta = JSON.parse(m[1]);
  let html;
  if (meta.go) { // an old address: send people on, also without scripts
    html = page({ ...meta, noindex: true, scripts: [] }, `<meta http-equiv="refresh" content="0; url=${meta.go}"><script>location.replace(${JSON.stringify(meta.go)} + (location.hash && !${JSON.stringify(meta.go)}.includes('#') ? location.hash : ''))</script><main class="page"><p>This page moved. <a href="${meta.go}">Go on</a>.</p></main>`);
  } else html = page(meta, src.slice(m[0].length).trim());
  fs.writeFileSync(path.join(root, f), html);
  console.log('built', f, (html.length / 1024).toFixed(1) + ' KB');

  if (f === 'review.html') { // the shared page: the same player, its files fetched from the site, the year inside
    const shared = page({ ...meta, title: '__TITLE__ | Sonanno', desc: 'A year as cards, with music made from its months.', image: '__URL__/0.jpg', noindex: true }, src.slice(m[0].length).trim())
      .replace(/(href|src)="(?!https?:|#|data:|__)([^"]+)"/g, '$1="__SITE__/$2"')
      .replace('<meta name="sonanno-api" content="' + esc(API) + '">', '<meta property="og:url" content="__URL__">')
      .replace('</body>', '<script type="application/json" id="data">__DATA__</script>\n</body>');
    fs.writeFileSync(path.join(root, 'backend/app/templates/shared.html'), shared);
    console.log('built backend/app/templates/shared.html');
  }
}

// ---- dist/: only what visitors may load, for Cloudflare (wrangler.jsonc serves this folder)
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
const copy = (p) => fs.cpSync(path.join(root, p), path.join(dist, p), { recursive: true });
fs.readdirSync(root).filter((f) => f.endsWith('.html')).forEach(copy);
['favicon.svg', 'share.jpg', 'app/css', 'app/js', 'assets/fonts/looks', 'assets/music'].filter((p) => fs.existsSync(path.join(root, p))).forEach(copy);
const api = API && API !== '/' ? ' ' + API : '';
fs.writeFileSync(path.join(dist, '_headers'), `# written by tools/build.mjs
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:${api}; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'${api}; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'
/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *
/assets/music/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *
/app/*
  Cache-Control: public, max-age=300
/studio.html
  X-Robots-Tag: noindex
/signin.html
  X-Robots-Tag: noindex
`);
// old addresses; the small pages written above do the same on hosts without _redirects
fs.writeFileSync(path.join(dist, '_redirects'), '/make.html /questions.html#1 301\n/export.html /studio.html#share 301\n/looks.html /#looks-part 301\n');
console.log('built dist/ for Cloudflare' + (API ? ' with the server at ' + API : ' without a server'));
