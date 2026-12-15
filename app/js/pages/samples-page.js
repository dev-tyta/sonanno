(function () {
  'use strict';
  var S = window.Sonanno, grid = document.getElementById('sgrid');
  var NOTE = {
    blog: 'A short developer post with a few numbers and a hard stretch.',
    journal: 'Month by month. Month headings become the busiest-month card.',
    top5: 'A numbered list. Each line becomes an entry on a card.',
    reflection: 'Answers to year-end questions: proud of, hard, learned, next.',
    letter: 'Written to your future self. Reads well in the Letter look.',
    wrapped: 'Numbers first. Good for the Loud and Receipt looks.'
  };
  var FIT = { blog: 'loud', journal: 'album', top5: 'receipt', reflection: 'waveform', letter: 'letter', wrapped: 'log' };
  grid.innerHTML = '';
  S.SAMPLES.forEach(function (s) {
    var m = S.analyze(s.text, { name: s.name, year: 2026, mood: s.mood });
    var finds = [];
    if (m.headline) finds.push(m.headline.value + (m.headline.unit ? ' ' + m.headline.unit : '') + ' as the number');
    if (m.peakEvidence === 'mentioned' && m.peakMonth !== null) finds.push(S.MONTHS[m.peakMonth] + ' as the busiest month');
    finds.push((m.wins || []).length + ' wins');
    if ((m.hard || []).length) finds.push((m.hard || []).length + ' hard');
    var el = document.createElement('article'); el.className = 'scard';
    el.innerHTML = '<span class="tag">' + S.esc(s.format) + ' · ' + m.words + ' words</span><h3>' + S.esc(s.title) + '</h3><p>' + S.esc(NOTE[s.id] || '') + '</p>' +
      '<p class="t-small muted">Sonanno finds: ' + S.esc(finds.join(', ')) + '.</p>' +
      '<details><summary>Read the writing</summary><pre>' + S.esc(s.text) + '</pre></details>' +
      '<div class="btn-row"><a class="btn btn--primary btn--sm" href="make.html?sample=' + encodeURIComponent(s.id) + '&look=' + (FIT[s.id] || 'loud') + '">Try this sample</a></div>';
    grid.appendChild(el);
  });
})();
