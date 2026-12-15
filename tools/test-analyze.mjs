import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../app/js/analyze.js'); require('../app/js/samples.js');
const S = globalThis.Sonanno;
for (const s of S.SAMPLES) {
  const m = S.analyze(s.text, { name: s.name });
  console.log('==', s.id, '| year', m.year, '| mood', m.mood, '(auto)', '| words', m.words, '| peak', m.peakMonth === null ? '-' : S.MONTHS[m.peakMonth], m.peakEvidence);
  console.log(' headline:', m.headline && (m.headline.value + ' ' + m.headline.unit));
  console.log(' numbers :', m.numbers.map(n => n.value + ' ' + n.unit).join(' | '));
  console.log(' wins    :', m.wins.length, m.wins.slice(0, 3).map(x => x.slice(0, 70)));
  console.log(' hard    :', m.hard.map(x => x.slice(0, 70)));
  console.log(' lessons :', m.lessons.map(x => x.slice(0, 70)));
  console.log(' ahead   :', m.ahead.map(x => x.slice(0, 70)));
  console.log(' quote   :', m.quote && m.quote.text.slice(0, 80));
  console.log(' months  :', m.months.map(v => Math.round(v * 9)).join(''));
  console.log(' timeline:', m.timeline.length, m.timeline.map(t => t.label).join(','));
}
const m = S.analyze(S.SAMPLES[0].text, { name: 'Ada' });
console.log('\nLETTER:\n' + m.letter.join('\n\n'));
console.log('\nshort:', S.analyze('hi there. it was ok.').needsMore);
