// Checks for the review object and the eight looks. Run: node tools/test-cards.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
require('../app/js/review.js');
const S = globalThis.Sonanno, R = S.review;
let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const types = (r) => R.toCards(r).map((c) => c.type);
const fresh = (more) => ({ ...R.blank(new Date(2026, 11, 16)), ...more });

ok('the year is this one from July and last one before', () => {
  assert.equal(R.yearFor(new Date(2026, 11, 16)), 2026);
  assert.equal(R.yearFor(new Date(2026, 6, 1)), 2026);
  assert.equal(R.yearFor(new Date(2027, 0, 3)), 2026);
});
ok('best and lowest month: earliest wins a tie, a choice wins over both, equal months give none', () => {
  const tie = [5, 9, 5, 9, 5, 2, 2, 5, 5, 5, 5, 5];
  assert.deepEqual(R.peaks(fresh({ months: tie })), { best: 1, low: 5 });
  assert.deepEqual(R.peaks(fresh({ months: tie, best: 3, low: 6 })), { best: 3, low: 6 });
  assert.equal(R.peaks(fresh({ months: Array(12).fill(5) })), null);
  assert.equal(R.peaks(fresh({ months: null })), null);
});
ok('cards come in order', () => {
  assert.deepEqual(types(R.SAMPLE), ['cover', 'months', 'done', 'best', 'hard', 'who', 'list', 'next', 'quote', 'end']);
});
ok('a review with every question skipped still opens and closes', () => {
  assert.deepEqual(types(fresh()), ['cover', 'end']);
  assert.deepEqual(types(fresh({ months: Array(12).fill(5) })), ['cover', 'end']);
});
ok('"Rather not say" makes no card; loss and health are marked serious', () => {
  const hard = (title) => R.toCards(fresh({ lines: [{ kind: 'hard', title, text: '' }] })).find((c) => c.type === 'hard');
  assert.equal(hard('Rather not say'), undefined);
  assert.equal(hard('Tired').serious, false);
  assert.equal(hard('Lost someone').serious, true);
  assert.equal(hard('Tired, Health').serious, true);
});
ok('a number at the start of something finished is set apart; the words are kept', () => {
  const done = (title) => R.toCards(fresh({ lines: [{ kind: 'done', title, text: 'x' }] })).find((c) => c.type === 'done');
  assert.deepEqual([done('4 small canvases').n, done('4 small canvases').title], ['4', 'small canvases']);
  assert.deepEqual([done('A course').n, done('A course').title], ['', 'A course']);
  assert.deepEqual([done('2026').n, done('2026').title], ['', '2026']);
});
ok('titles use the month that was picked, or plain words without months', () => {
  const r = { ...R.SAMPLE, lines: R.SAMPLE.lines };
  assert.equal(R.toCards(r).find((c) => c.type === 'best').title, 'June');
  assert.equal(R.toCards({ ...r, months: null }).find((c) => c.type === 'hard').title, 'The hard part');
  assert.match(R.questions(r)[3].ask, /^June was your best month/);
  assert.match(R.questions({ ...r, months: null })[3].ask, /^What was the best part/);
});
ok('seven questions, three of them taps', () => {
  const q = R.questions(R.SAMPLE);
  assert.equal(q.length, 7);
  assert.equal(q.filter((x) => x.tap).length, 3);
});
ok('six seconds a card, and never more than a minute', () => {
  assert.equal(R.seconds(8), 6); assert.equal(R.seconds(10), 6); assert.equal(R.seconds(20), 3);
});
ok('the mood follows the months', () => {
  assert.equal(R.mood(null), 'hopeful');
  assert.equal(R.mood([3, 3, 2, 4, 3, 4, 3, 3, 4, 3, 3, 4]), 'tender');
  assert.equal(R.mood([3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8]), 'driven');
  assert.equal(R.mood([9, 2, 9, 2, 9, 2, 9, 2, 9, 2, 9, 2]), 'restless');
  assert.equal(R.mood([7, 7, 7, 8, 7, 7, 7, 7, 7, 7, 7, 7]), 'hopeful');
});
ok('saving survives blocked and damaged storage', () => {
  R.clear(); globalThis.localStorage = { getItem: () => '{oops', setItem: () => { throw new Error('full'); }, removeItem: () => {} };
  assert.equal(R.load().word, '');
  R.save({ ...R.load(), word: 'Brave' });
  assert.equal(R.load().word, 'Brave');
  R.clear(); globalThis.localStorage = { getItem: () => '{"months":"x","lines":7,"word":12}', setItem() {}, removeItem() {} };
  assert.deepEqual([R.load().months, R.load().lines, R.load().word], [null, [], '']);
  delete globalThis.localStorage; R.clear();
});

// ---- the looks
require('../app/js/qr.js');
require('../app/js/tracks.js');
require('../app/js/cards/draw.js');
for (const f of ['record', 'receipt', 'postcards', 'merge', 'poster', 'garden', 'christmas', 'newyear']) require('../app/js/cards/' + f + '.js');
const C = S.cards, long = 'I kept going even when every single thing in me wanted to stop, rest, hide, give it all away and start again somewhere quiet and warm, near the sea, with you.'.padEnd(160, '!');
const NAME = 'Ṣẹ́gun Ọláṣùbọ̀mí';
const REVIEWS = {
  sample: R.SAMPLE,
  empty: fresh(),
  long: { ...R.SAMPLE, name: 'Oluwafunmilayo-Grace', word: 'Incontrovertib', lines: ['done', 'best', 'hard', 'who', 'learned', 'next'].map((kind) => ({ kind, title: kind === 'next' ? 'Making things, Friends, Rest, Travel, Money, Quiet' : 'Donaudampfschifffahrtsgesellschaft and everything after', text: long })), addons: [{ title: 'Twelve very good books', items: Array.from({ length: 12 }, (_, i) => ({ t: 'Book with quite a long name ' + i, v: i + ' hours' })) }] },
  hostile: { ...R.SAMPLE, name: '<b>"&', word: '</text>', lines: R.SAMPLE.lines.map((l) => ({ ...l, title: '<script>alert(1)</script>&"', text: '"><img src=x onerror=1>' })) },
  yoruba: { ...R.SAMPLE, name: NAME, word: 'Ẹ̀bùn', lines: R.SAMPLE.lines.map((l) => ({ ...l, title: NAME, text: NAME })) },
  extras: { ...R.SAMPLE, full_url: 'https://example.com/my-2026-in-review', photos: { a1: 'data:image/jpeg;base64,/9j/', b2: 'x"><script>' }, letter: { paragraphs: ['You wrote “I could not stop smiling for a week.” and meant it.'], keep: [0], old: false }, lines: R.SAMPLE.lines.map((l, i) => (i < 2 ? { ...l, photo: ['a1', 'b2'][i] } : l)) },
  sparse: { ...R.SAMPLE, name: '', word: '', months: null, addons: [], lines: R.SAMPLE.lines.map((l) => ({ kind: l.kind, title: l.title, text: '' })) }
};
ok('eight looks', () => assert.deepEqual(C.LOOKS.map((l) => l.id), ['record', 'receipt', 'postcards', 'merge', 'poster', 'garden', 'christmas', 'newyear']));
for (const { id } of C.LOOKS) for (const [name, r] of Object.entries(REVIEWS)) ok(`${id}: ${name} draws cleanly at every height`, () => {
  for (const H of [640, 700, 844]) for (const card of R.toCards(r)) {
    const svg = C.render(id, r, card, H), at = `${id} ${card.type} ${H}`;
    assert.ok(!/undefined|NaN|Infinity|\[object/.test(svg), at + ' has a broken value: ' + (svg.match(/.{30}(undefined|NaN|Infinity|\[object).{20}/) || [''])[0]);
    assert.ok(!/<script|<img|<b>/.test(svg), at + ' lets markup through');
    const open = [];
    for (const [, close, tag, self] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (self) continue; if (close) assert.equal(open.pop(), tag, at + ' tags'); else open.push(tag); }
    assert.equal(open.length, 0, at + ' tags left open');
    for (const [, y] of svg.matchAll(/<tspan x="[^"]*" y="([^"]*)"/g)) assert.ok(+y > 10 && +y < H - 70, `${at} words at ${y} run under the buttons or off the card`);
  }
});
ok('sentences stay readable on a short phone', () => {
  for (const { id } of C.LOOKS) for (const r of [R.SAMPLE, REVIEWS.sparse]) for (const card of R.toCards(r).filter((c) => c.text)) {
    const svg = C.render(id, r, card, 640), at = svg.indexOf('>' + card.text.split(' ')[0]), size = +/font-size="([\d.]+)"[^"]*(?:"[^"]*"[^"]*)*$/.exec(svg.slice(svg.lastIndexOf('<text', at), at))[1];
    assert.ok(size >= 18, `${id} ${card.type} sentence is ${size}px`);
  }
});
ok('no word typed: the year is not said twice', () => {
  for (const { id } of C.LOOKS) { const t = C.render(id, REVIEWS.sparse, { type: 'cover' }).replace(/aria-label="[^"]*"/, '').replace(/<[^>]+>/g, '|'); assert.ok(!/Mood/.test(t) && (id === 'postcards' || (t.match(/2026/g) || []).length < 2), id + ': ' + t.replace(/\|+/g, '|')); }
});
ok('jokes stay away from loss', () => {
  for (const { id } of C.LOOKS) {
    const r = { ...R.SAMPLE, lines: [id === 'merge' ? { kind: 'hard', title: '', text: 'My grandmother died.', loss: true } : { kind: 'hard', title: 'Lost someone', text: 'My grandmother died.' }] }, card = R.toCards(r).find((c) => c.type === 'hard');
    const svg = C.render(id, r, card) + C.render(id, r, { type: 'cover' });
    assert.ok(!/Conflict|Greetings from<\/tspan><\/text>[^]*August|refunds|Back up/.test(id === 'postcards' ? C.render(id, r, card).replace(/Greetings/g, 'Conflict') : svg), id);
  }
});
ok('pictures follow their line, the quote and the code close the year', () => {
  const r = REVIEWS.extras;
  assert.deepEqual(types(r), ['cover', 'months', 'done', 'photo', 'best', 'photo', 'hard', 'who', 'list', 'next', 'quote', 'end', 'qr']);
  assert.match(R.toCards(r).find((c) => c.type === 'quote').text, /^“I could not stop smiling for a week\.”/);
  assert.equal(R.toCards({ ...r, photos: {} }).filter((c) => c.type === 'photo').length, 0);
  assert.ok(!C.render('record', r, R.toCards(r)[5]).includes('<script'));
});
ok('an old letter is never quoted; without one the best part is', () => {
  const r = { ...REVIEWS.extras, letter: { ...REVIEWS.extras.letter, old: true } };
  assert.match(R.toCards(r).find((c) => c.type === 'quote').text, /^“I could not stop smiling for a week\.”/);
  assert.equal(R.quote(r).letter, false);
  assert.equal(R.quote({ ...R.SAMPLE, lines: [] }), null);
});
ok('a pasted line sorted as a loss is serious', () => {
  const card = R.toCards(fresh({ lines: [{ kind: 'hard', title: '', text: 'My grandmother died in June.', loss: true, pasted: true }] })).find((c) => c.type === 'hard');
  assert.equal(card.serious, true);
});
ok('only safe links make a code', () => {
  assert.deepEqual(R.normalizeLink('example.com/x'), { url: 'https://example.com/x', host: 'example.com' });
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'https://user:pw@example.com', 'localhost', 'https://example.com/' + 'x'.repeat(230)]) assert.deepEqual(R.normalizeLink(bad), { error: true }, bad);
  assert.equal(R.normalizeLink('  '), null);
  assert.equal(types({ ...R.SAMPLE, full_url: 'javascript:alert(1)' }).includes('qr'), false);
});
ok('storage keeps only known fields; the server gets only the answers', () => {
  R.clear(); let kept = null;
  globalThis.localStorage = { getItem: () => kept, setItem: (k, v) => { kept = v; }, removeItem() {} };
  R.save({ ...REVIEWS.extras, rev: 3, secret: 1, lines: [{ kind: 'hard', title: 'x', loss: true, photo: 'BAD ID', pasted: 1 }, { kind: 'done', title: 'y', loss: true }], addons: [{ type: 'evil', title: 't', items: [], from_file: 1 }] });
  R.clear(); const back = R.load();
  assert.deepEqual(back.lines, [{ kind: 'hard', title: 'x', text: '', pasted: true, loss: true }, { kind: 'done', title: 'y', text: '' }]);
  assert.deepEqual(back.addons, [{ type: 'list', title: 't', items: [], from_file: true }]);
  assert.equal(back.rev, 3); assert.equal(back.secret, undefined); assert.equal(back.photos, undefined);
  assert.deepEqual(Object.keys(R.forServer(back)).sort(), ['addons', 'best', 'full_url', 'lines', 'look', 'low', 'months', 'track', 'word']);
  delete globalThis.localStorage; R.clear();
});
ok('a library song is credited on the last card in every look; their own song is not named', () => {
  const r = { ...R.SAMPLE, track: 'carefree' }, end = R.toCards(r).find((c) => c.type === 'end');
  assert.match(end.credit, /Carefree.*Kevin MacLeod.*CC BY 4\.0/);
  for (const { id } of C.LOOKS) assert.ok(C.render(id, r, end, 700).includes('Kevin MacLeod'), id);
  assert.equal(R.toCards({ ...r, sound: { own: true, at: 0 } }).find((c) => c.type === 'end').credit, '');
  assert.equal(R.toCards({ ...r, track: 'nope' }).find((c) => c.type === 'end').credit, '');
  for (const t of S.tracks.TRACKS) assert.match(S.tracks.credit(t), /^“.+” Kevin MacLeod \(incompetech\.com\)\. Licensed under Creative Commons: By Attribution 4\.0/);
});
console.log('\n' + n + ' checks passed');
