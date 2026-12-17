/* delete the account (with a plain question first), or clear this device */
(function () {
  'use strict';
  const S = window.Sonanno, A = S.api, $ = (s) => document.querySelector(s);
  $('#delete').hidden = !A.signedIn(); $('#sign').hidden = !A.on || A.signedIn();
  $('#delete').addEventListener('click', async () => {
    if (!confirm('Delete your account, every year you saved, your letters and your links? This cannot be undone.')) return;
    try { await A.call('DELETE', '/v1/me'); await A.signOut(); location.replace('index.html'); }
    catch (e) { $('.error').textContent = e.message; }
  });
  $('#forget').addEventListener('click', async () => {
    if (!confirm('Forget your answers, pictures and song on this device?')) return;
    S.review.clear(); await S.keep.clear().catch(() => {}); try { localStorage.removeItem('sonanno:left'); localStorage.removeItem('sonanno:song'); localStorage.removeItem('sonanno:v1'); } catch (e) { /* fine */ }
    $('#forget').textContent = 'Done';
  });
})();
