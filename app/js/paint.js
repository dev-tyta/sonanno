/* Sonanno paint.js: cards drawn into pictures and video, on this device.
   A card is SVG; drawn as an image it can only use what is inside it, so its fonts and pictures go in as data addresses. */
(function (root) {
  'use strict';
  const S = root.Sonanno, R = S.review, C = S.cards;
  let faces = null; const kept = new Map();
  const dataURL = (blob) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); });

  /* every face in look-fonts.css: [{family, rule}] where rule is its @font-face with the file inside */
  async function fonts() {
    if (faces) return faces;
    const at = new URL('app/css/look-fonts.css', document.baseURI), css = await (await fetch(at)).text();
    faces = [...css.matchAll(/@font-face\{([^}]*)\}/g)].map(([, body]) => ({ family: /font-family:'([^']+)'/.exec(body)[1], body, url: new URL(/url\(([^)]+)\)/.exec(body)[1], at).href }));
    return faces;
  }
  /* @font-face rules for the families named, files inside */
  async function fontCSS(families) {
    const out = [];
    for (const f of (await fonts()).filter((x) => families.has(x.family))) {
      if (!kept.has(f.url)) kept.set(f.url, await fetch(f.url).then((r) => r.blob()).then(dataURL));
      out.push(`@font-face{${f.body.replace(/url\([^)]+\)/, 'url(' + kept.get(f.url) + ')')}}`);
    }
    return out.join('');
  }
  const used = (svgs) => new Set([...svgs.join('').matchAll(/font-family="'([^']+)'/g)].map((m) => m[1]));

  /* SVG cards as images W wide, with their fonts */
  async function images(svgs, W, H) {
    const css = await fontCSS(used(svgs));
    return Promise.all(svgs.map(async (svg) => {
      const full = svg.replace('<svg ', `<svg width="${W}" height="${H}" `).replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
      const img = new Image(), url = URL.createObjectURL(new Blob([full], { type: 'image/svg+xml' }));
      img.src = url; await img.decode(); URL.revokeObjectURL(url);
      return img;
    }));
  }
  const canvas = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const blob = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q));
  const tall = (W, H) => Math.round((390 * H) / W); // a card drawn for a W by H frame

  /* one card as a picture, phone shaped: 1080 by 1920 */
  async function picture(r, card) {
    const W = 1080, H = 1920, [img] = await images([C.render(r.look, r, card, tall(W, H))], W, H), c = canvas(W, H);
    c.getContext('2d').drawImage(img, 0, 0, W, H);
    return blob(c, 'image/jpeg', 0.9);
  }

  /* the cover on its own colour, 1200 by 630, for a link's preview. Kept under the server's 300 KB */
  async function preview(r) {
    const card = { type: 'cover' }, [bg] = C.tone(r.look, card), [img] = await images([C.render(r.look, r, card, 640)], 390, 640), c = canvas(1200, 630), x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 1200, 630); x.drawImage(img, 1200 / 2 - 192, 0, 384, 630);
    let q = 0.86, out;
    do { out = await blob(c, 'image/jpeg', q); q -= 0.12; } while (out.size > 280000 && q > 0.3);
    return out;
  }

  /* MP4 where the browser can make it, as WhatsApp and Instagram want; WebM otherwise */
  function kind() {
    if (!root.MediaRecorder) return null;
    return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || null;
  }

  /* the year as a video with its music, 720 by 1280 at 30 frames a second. It plays in real time, so a minute takes a minute.
     onstep(fraction) reports progress. Resolves {blob, ext} */
  async function video(r, onstep) {
    const type = kind(); if (!type) throw new Error('This browser cannot make videos. Try Chrome or Safari, or send a picture instead.');
    const W = 720, H = 1280, cards = R.toCards(r), each = R.seconds(cards.length), total = each * cards.length;
    const imgs = await images(cards.map((card) => C.render(r.look, r, card, tall(W, H))), W, H);
    const c = canvas(W, H), x = c.getContext('2d'), music = S.music(r, total);
    if (music.load) await music.load();
    const stream = c.captureStream(30);
    try { music.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); } catch (e) { /* a silent video is still a video */ }
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2000000, audioBitsPerSecond: 128000 }), parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const stopped = new Promise((ok) => (rec.onstop = ok));
    x.drawImage(imgs[0], 0, 0, W, H);
    rec.start(1000); await music.start();
    const t0 = performance.now();
    await new Promise((done) => {
      (function frame() {
        const t = (performance.now() - t0) / 1000; if (t >= total) return done();
        const i = Math.min(cards.length - 1, Math.floor(t / each)), into = t - i * each;
        x.globalAlpha = 1; x.drawImage(imgs[i > 0 && into < 0.25 ? i - 1 : i], 0, 0, W, H);
        if (i > 0 && into < 0.25) { x.globalAlpha = into / 0.25; x.drawImage(imgs[i], 0, 0, W, H); }
        music.setIntensity(R.loud(r, cards[i], into / each));
        if (onstep) onstep(t / total);
        setTimeout(frame, 1000 / 30);
      })();
    });
    rec.stop(); await stopped; music.stop();
    return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
  }

  /* hand a file to the phone's share sheet (WhatsApp, Instagram…), or save it where that is not possible */
  async function share(blob, name, title) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; } }
    S.site.download(blob, name); return 'saved';
  }

  S.paint = { picture, preview, video, share, kind, fontCSS, used, dataURL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
