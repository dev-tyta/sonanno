/* home page: the six looks as live covers, and a quick start that hands the writing to the Make page */
(function () {
  'use strict';
  var S = window.Sonanno;
  var six = document.getElementById('home-six');
  if (six && S.SAMPLES) {
    var smp = S.SAMPLES.filter(function (x) { return x.id === 'blog'; })[0] || S.SAMPLES[0];
    var model = S.analyze(smp.text, { name: smp.name, year: 2026, mood: smp.mood });
    S.LOOK_ORDER.forEach(function (k) {
      var f = document.createElement('figure');
      f.innerHTML = '<a class="pick" href="looks.html#' + k + '" aria-label="See the ' + S.LOOKS[k].name + ' look">' + S.stillHTML(model, k, 'cover') + '</a><figcaption><strong>' + S.LOOKS[k].name + '</strong><br>' + S.LOOKS[k].short + '</figcaption>';
      six.appendChild(f);
    });
    S.fitStills(six);
    window.addEventListener('resize', function () { S.fitStills(six); });
  }
  var form = document.getElementById('quick');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = form.elements.text.value.trim(), look = form.elements.look.value, mood = form.elements.mood.value;
    try { S.store.save({ tab: 'paste', text: text, look: look, mood: mood, sample: '' }); } catch (x) {}
    location.href = 'make.html';
  });
})();
