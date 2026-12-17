/* the sample year's cover in every look, each a link to play it */
(function () {
  'use strict';
  const S = window.Sonanno, C = S.cards, R = S.review, el = document.getElementById('samples');
  el.innerHTML = C.LOOKS.map((l) => `<a href="review.html?sample=${l.id}" data-look="${l.id}"><span class="frame"></span>${l.name}<span class="note">${l.note}</span></a>`).join('');
  C.LOOKS.forEach((l) => C.ready(l.id, R.SAMPLE).then(() => { el.querySelector(`[data-look=${l.id}] .frame`).innerHTML = C.render(l.id, { ...R.SAMPLE, look: l.id }, { type: 'cover' }, 700); }));
})();
