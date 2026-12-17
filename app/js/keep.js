/* Sonanno keep.js: pictures and a song kept in this browser (IndexedDB), never sent anywhere until a link is switched on.
   Pictures are made smaller first, which also drops the place and time a camera hides inside a photo. */
(function (root) {
  'use strict';
  const S = (root.Sonanno = root.Sonanno || {}), MAX_SIDE = 1280, MAX_BYTES = 280000;
  let opened = null;
  function db() {
    return (opened = opened || new Promise((ok, no) => {
      const q = indexedDB.open('sonanno', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('files');
      q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
    }));
  }
  async function run(mode, job) {
    const store = (await db()).transaction('files', mode).objectStore('files');
    return new Promise((ok, no) => { const q = job(store); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  }
  const put = (key, blob) => run('readwrite', (s) => s.put(blob, key));
  const get = (key) => run('readonly', (s) => s.get(key));
  const del = (key) => run('readwrite', (s) => s.delete(key));
  const clear = () => run('readwrite', (s) => s.clear());

  /* a photo, smaller and without its hidden details: {id, blob}. Saved under "p:" + id */
  async function picture(file) {
    const bmp = await createImageBitmap(file), k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let blob, q = 0.86;
    do { blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)); q -= 0.12; } while (blob.size > MAX_BYTES && q > 0.3);
    const id = Math.random().toString(36).slice(2, 10);
    await put('p:' + id, blob);
    return { id, blob };
  }
  const dataURL = (blob) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); });

  /* the pictures this review uses, as data addresses (cards are drawn into pictures and video, where only those work) */
  async function photos(r) {
    const out = {};
    for (const l of r.lines) if (l.photo && !out[l.photo]) { const b = await get('p:' + l.photo).catch(() => null); if (b) out[l.photo] = await dataURL(b); }
    return out;
  }

  S.keep = { put, get, del, clear, picture, photos, dataURL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
