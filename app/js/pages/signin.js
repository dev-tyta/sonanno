/* email, code, first name. Then this device's answers and the saved ones meet: if both exist, the person chooses */
(function () {
  'use strict';
  const S = window.Sonanno, R = S.review, A = S.api, $ = (s) => document.querySelector(s);
  const next = new URLSearchParams(location.search).get('next');
  const go = () => location.replace(/^[a-z]+\.html(#[\w-]*)?$/.test(next || '') ? next : 'studio.html');
  let email = '';
  if (!A.on) { $('#off').hidden = false; $('#ask').hidden = true; return; }
  if (A.signedIn()) return go();

  function busy(form, on) { form.querySelector('.btn').disabled = on; }
  async function send() {
    const f = $('#ask'); busy(f, true); f.querySelector('.error').textContent = '';
    try {
      await A.ask(email);
      $('#sent').textContent = `We sent a code to ${email}. It works for 10 minutes.`;
      f.hidden = true; $('#check').hidden = false; $('#check [name=code]').focus();
    } catch (e) {
      if (e.code === 'slow_down') { $('#sent').textContent = `We sent a code to ${email} a moment ago. Use that one, or ask again in a minute.`; f.hidden = true; $('#check').hidden = false; }
      else ($('#check').hidden ? f : $('#check')).querySelector('.error').textContent = e.message;
    }
    busy(f, false);
  }
  $('#ask').addEventListener('submit', (e) => { e.preventDefault(); email = e.target.email.value.trim(); send(); });
  $('#again').addEventListener('click', send);

  /* true when there is something on this device worth keeping */
  const answered = (r) => !!(r.word || r.months || r.lines.length || r.addons.length);
  function choose(year) {
    const d = $('#both'); d.querySelector('[data-year]').textContent = year;
    return new Promise((ok) => { d.querySelectorAll('button').forEach((b) => (b.onclick = () => { d.close(); ok(b.value); })); d.showModal(); });
  }

  $('#check').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; busy(f, true); f.querySelector('.error').textContent = '';
    try {
      const name = f.first.value.trim();
      const user = await A.verify(email, f.code.value.trim(), name || undefined);
      const here = R.load(); here.name = user.name || name;
      let saved = null;
      try { saved = await A.call('GET', '/v1/reviews/' + here.year); } catch (err) { if (err.status !== 404) throw err; }
      if (saved && answered(here) && (await choose(here.year)) === 'here') {
        const out = await A.call('PUT', '/v1/reviews/' + here.year, { revision: saved.revision, name: here.name, content: R.forServer(here) });
        R.save({ ...here, rev: out.revision, letter: out.letter });
      } else if (saved) R.save({ ...here, ...saved.content, name: saved.name || here.name, rev: saved.revision, letter: saved.letter });
      else if (answered(here)) { const out = await A.call('PUT', '/v1/reviews/' + here.year, { revision: 0, name: here.name, content: R.forServer(here) }); R.save({ ...here, rev: out.revision }); }
      else R.save(here);
      go();
    } catch (err) { f.querySelector('.error').textContent = err.message; busy(f, false); }
  });
})();
