/* Sonanno site.js: the twelve month sliders and the record they shape, used by the landing page and the questions */
(function (root) {
  'use strict';
  const S = root.Sonanno, MON = S.review.MONTHS;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* fills el with twelve sliders. onset(i, value) runs when a person moves one. Returns show(months) */
  function bars(el, onset) {
    el.classList.add('bars');
    el.innerHTML = MON.map((m) => `<label class="month"><span><i></i><input type="range" min="1" max="10" value="5" aria-label="How ${m} felt, 1 to 10"></span>${m.slice(0, 3)}</label>`).join('');
    const months = [...el.children], inputs = months.map((m) => m.querySelector('input'));
    inputs.forEach((input, i) => input.addEventListener('input', () => onset(i, +input.value)));
    months.forEach((m, i) => {
      const box = m.querySelector('span'), at = (e) => { const b = box.getBoundingClientRect(); onset(i, Math.max(1, Math.min(10, Math.ceil((b.bottom - e.clientY) / b.height * 10)))); };
      box.addEventListener('pointerdown', (e) => { e.preventDefault(); box.setPointerCapture(e.pointerId); inputs[i].focus({ preventScroll: true }); at(e); });
      box.addEventListener('pointermove', (e) => { if (box.hasPointerCapture(e.pointerId)) at(e); });
    });
    return function show(v) {
      const p = S.review.peaks({ months: v, best: null, low: null });
      months.forEach((m, i) => { m.querySelector('i').style.transform = `scaleY(${v[i] / 10})`; inputs[i].value = Math.round(v[i]); m.classList.toggle('is-best', !!p && p.best === i); m.classList.toggle('is-low', !!p && p.low === i); });
    };
  }
  /* redraws the grooves inside an svg made by the build */
  const shape = (svg, months) => { const d = S.record.grooves(months); svg.querySelectorAll('.groove').forEach((g, i) => g.setAttribute('d', d[i])); };

  /* the header shows "Studio" to someone signed in, "Sign in" to everyone else, and nothing when there is no server */
  function who() {
    const on = S.api && S.api.on, inside = on && S.api.signedIn();
    document.querySelectorAll('[data-signin]').forEach((a) => (a.hidden = !on || inside));
    document.querySelectorAll('[data-studio]').forEach((a) => (a.hidden = !inside));
  }
  /* a file the person keeps */
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; } }
  const slug = (s) => String(s || 'my-year').toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'my-year';

  S.site = { calm, bars, shape, who, download, copy, slug };
  if (root.document) document.addEventListener('DOMContentLoaded', who);
})(globalThis);
