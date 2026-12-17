/* Sonanno page.js: the year as one HTML file the person can keep or put on their own website.
   Cards, music, letter, pictures and fonts are all inside it; it works without us. Only what they kept goes in. */
(function (root) {
  'use strict';
  const S = root.Sonanno, R = S.review;
  const text = (p) => fetch(new URL(p, document.baseURI)).then((r) => { if (!r.ok) throw new Error(p); return r.text(); });
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* r with its photos (data addresses); letter: the lines a friend may read, or null */
  async function build(r, letter) {
    const files = ['app/js/review.js', 'app/js/tracks.js', 'app/js/sound.js', 'app/js/vendor/qrcode.js', 'app/js/qr.js', 'app/js/cards/draw.js', `app/js/cards/${r.look}.js`, 'app/js/site.js', 'app/js/pages/review.js'];
    const [css, player, ...code] = await Promise.all([text('app/css/site.css'), text('review.html'), ...files.map(text)]);
    const main = new DOMParser().parseFromString(player, 'text/html').querySelector('main').outerHTML;
    const svgs = R.toCards(r).map((c) => S.cards.render(r.look, r, c, 844));
    const fonts = await S.paint.fontCSS(new Set([...S.paint.used(svgs), 'Familjen Grotesk', 'Literata']));
    const track = !(r.sound && r.sound.own) && S.tracks && S.tracks.find(r.track);
    const trackSrc = track ? await fetch(track.file).then((x) => x.blob()).then(S.paint.dataURL) : undefined; // the song goes inside, so the page plays without us
    const data = { review: { ...R.forServer(r), year: r.year, name: r.name }, letter, pictures: r.photos || {}, mine: new URL('index.html', document.baseURI).href, trackSrc };
    const title = (r.name ? r.name + '’s ' : 'My ') + r.year;
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1B0F14">
<title>${esc(title)}</title>
<style>${fonts}${css}</style>
</head>
<body>
${main}
<script type="application/json" id="data">${json(data)}</script>
${code.map((c) => `<script>${c.replace(/<\/script/gi, '<\\/script')}</script>`).join('\n')}
</body>
</html>
`;
  }

  S.page = { build };
})(typeof globalThis !== 'undefined' ? globalThis : this);
