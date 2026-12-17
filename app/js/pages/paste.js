/* paste, sort, then the two questions that need no writing (word and months), then Studio. Sign-in comes first, because the sorting runs on our server */
(function () {
  'use strict';
  const S = window.Sonanno, R = S.review, A = S.api, P = S.paste, form = document.getElementById('paste');
  if (!A.signedIn()) return location.replace('signin.html?next=paste.html');
  const box = form.text, count = document.getElementById('count'), err = form.querySelector('.error'), old = document.getElementById('old');
  const KEY = 'sonanno:paste';
  try { box.value = sessionStorage.getItem(KEY) || ''; } catch (e) { /* nothing kept */ }
  if (P.oldDraft()) old.hidden = false;
  old.addEventListener('click', () => { box.value = P.oldDraft(); show(); });

  function show() {
    const n = box.value.length, cut = P.split(box.value);
    count.textContent = n ? `${n.toLocaleString('en')} letters${cut.sentences ? `, ${cut.sentences.length} sentences` : ''}` : '';
    try { sessionStorage.setItem(KEY, box.value); } catch (e) { /* fine */ }
  }
  box.addEventListener('input', show); show();

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const cut = P.split(box.value); if (cut.error) { err.textContent = cut.error; return; }
    const btn = form.querySelector('.btn'); btn.disabled = true; btn.textContent = 'Sorting…';
    let places = null;
    try { places = (await A.call('POST', '/v1/sort', { sentences: cut.sentences })).places; }
    catch (x) { if (x.code === 'not_signed_in') return location.replace('signin.html?next=paste.html'); err.textContent = x.message + ' Every sentence is waiting for you under "Left out" in Studio.'; }
    const r = R.load(), kept = r.lines.filter((l) => !l.pasted), { lines, left } = P.place(cut.sentences, places);
    left.push(...lines.splice(Math.max(0, 40 - kept.length)).map((l) => l.text)); // a review holds 40 lines; the rest wait under "Left out", never lost
    r.lines = kept.concat(lines);
    R.save(r);
    try { localStorage.setItem('sonanno:left', JSON.stringify(left)); sessionStorage.removeItem(KEY); sessionStorage.setItem('sonanno:after', 'studio'); } catch (x) { /* fine */ }
    setTimeout(() => location.assign('questions.html#1'), places ? 0 : 2500);
  });
})();
