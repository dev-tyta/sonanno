// Checks for the parts that run on the person's device: pasting, running files, links. Run: node tools/test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
const require = createRequire(import.meta.url);
// browsers have had 'deflate-raw' since 2023; older Node does not, so the test brings its own
try { new DecompressionStream('deflate-raw'); } catch (e) {
  const Real = DecompressionStream;
  globalThis.DecompressionStream = class { constructor(f) { if (f !== 'deflate-raw') return new Real(f); const z = zlib.createInflateRaw(); this.writable = new WritableStream({ write: (c) => { z.write(c); }, close: () => { z.end(); } }); this.readable = new ReadableStream({ start: (c) => { z.on('data', (d) => c.enqueue(new Uint8Array(d))); z.on('end', () => c.close()); } }); } };
}
for (const f of ['review', 'paste', 'moves', 'qr']) require('../app/js/' + f + '.js');
const S = globalThis.Sonanno;
let n = 0; const jobs = [];
const ok = (name, fn) => { jobs.push(Promise.resolve().then(fn).then(() => { n++; console.log('ok  ' + name); })); };

// ---- pasting
ok('pasted writing becomes numbered sentences, lists and line breaks included', () => {
  const { sentences } = S.paste.split('My year.\n\n- Ran a marathon in April! Then rested.\n2. Mum helped… every day "Thank you." She was right.');
  assert.deepEqual(sentences, ['My year.', 'Ran a marathon in April!', 'Then rested.', 'Mum helped… every day "Thank you."', 'She was right.']);
});
ok('a sentence too long for a card is cut where it breathes, never lost', () => {
  const long = 'I moved to Lagos in January, found a flat near the lagoon, started a new job at a small studio, learned to cook egusi properly, and called my mother every single Sunday without fail.';
  const { sentences } = S.paste.split(long);
  assert.ok(sentences.length > 1 && sentences.every((s) => s.length <= 160));
  assert.equal(sentences.join(' '), long);
});
ok('too much writing is refused with a reason, and nothing to sort is said', () => {
  assert.match(S.paste.split('x'.repeat(20001)).error, /20,000/);
  assert.match(S.paste.split(Array(151).fill('One.').join(' ')).error, /150/);
  assert.match(S.paste.split(' \n -- \n').error, /nothing/);
});
ok('sorted sentences become lines; a loss is a hard line that says so; the rest is left out', () => {
  const out = S.paste.place(['a', 'b', 'c', 'd'], ['done', 'loss', 'none', 'oops']);
  assert.deepEqual(out.lines, [{ kind: 'done', title: '', text: 'a', pasted: true }, { kind: 'hard', title: '', text: 'b', pasted: true, loss: true }]);
  assert.deepEqual(out.left, ['c', 'd']);
  assert.deepEqual(S.paste.place(['a'], null), { lines: [], left: ['a'] }); // the AI was down: everything waits for the person
});

// ---- running and walking
const STRAVA = 'Activity ID,Activity Date,Activity Name,Activity Type,Elapsed Time,Distance,Max Heart Rate,Distance\n' +
  '1,"Jan 5, 2026, 7:01:22 AM",Morning Run,Run,1800,5.20,150,5200.0\n' +
  '2,"Apr 20, 2026, 6:00:00 AM",Marathon,Run,14000,42.20,170,42200.0\n' +
  '3,"Apr 22, 2026, 6:00:00 AM",Spin,Ride,3600,30.00,120,30000.0\n' +
  '4,"Dec 30, 2025, 6:00:00 AM",Old,Run,1800,5.00,150,5000.0\n';
ok('a Strava CSV: runs only, this year only, the first distance column', async () => {
  const m = await S.moves.read(Object.assign(new Blob([STRAVA]), { name: 'activities.csv' }), 2026);
  assert.deepEqual([+m.km.toFixed(1), m.longest, m.best, m.count], [47.4, 42.2, 3, 2]);
  assert.deepEqual(S.moves.addon(m, true), { type: 'moves', title: 'On foot', items: [{ t: 'Distance', v: '47.4 km' }, { t: 'Longest', v: '42.2 km' }, { t: 'Best month', v: 'April' }], from_file: true });
});
ok('distances in metres or miles are read as such', () => {
  assert.equal(S.moves.fromCSV('date,distance\n2026-01-02,5000\n2026-02-02,10000\n')[1].km, 10);
  assert.equal(+S.moves.fromCSV('Date,Distance (mi)\n2026-01-02,"1,000"\n')[0].km.toFixed(0), 1609);
});
const HEALTH = '<?xml version="1.0"?><HealthData><Record type="x" value="1"/>' +
  '<Workout workoutActivityType="HKWorkoutActivityTypeRunning" totalDistance="10" totalDistanceUnit="km" startDate="2026-03-04 07:00:00 +0100"/>' +
  '<Workout workoutActivityType="HKWorkoutActivityTypeWalking" startDate="2026-07-01 07:00:00 +0100"><WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" startDate="x" sum="3.1" unit="mi"/></Workout>' +
  '<Workout workoutActivityType="HKWorkoutActivityTypeSwimming" totalDistance="2" totalDistanceUnit="km" startDate="2026-07-02 07:00:00 +0100"/></HealthData>';
function zip(name, text) { // one deflated file, enough for the reader
  const data = zlib.deflateRawSync(Buffer.from(text)), nm = Buffer.from(name), u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; }, u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v); return b; };
  const local = Buffer.concat([u32(0x04034b50), u16(20), u16(0), u16(8), u16(0), u16(0), u32(0), u32(data.length), u32(text.length), u16(nm.length), u16(0), nm, data]);
  const dir = Buffer.concat([u32(0x02014b50), u16(20), u16(20), u16(0), u16(8), u16(0), u16(0), u32(0), u32(data.length), u32(text.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(0), nm]);
  return Buffer.concat([local, dir, u32(0x06054b50), u16(0), u16(0), u16(1), u16(1), u32(dir.length), u32(local.length), u16(0)]);
}
ok('an Apple Health export.zip, read in pieces: old and new workouts, walking and running only', async () => {
  const m = await S.moves.read(Object.assign(new Blob([zip('apple_health_export/export.xml', HEALTH)]), { name: 'export.zip' }), 2026);
  assert.deepEqual([+m.km.toFixed(2), m.best, m.count], [14.99, 2, 2]);
});
ok('a Strava zip finds its activities.csv', async () => {
  const m = await S.moves.read(Object.assign(new Blob([zip('export_123/activities.csv', STRAVA)]), { name: 'export_123.zip' }), 2026);
  assert.equal(m.count, 2);
});
const SAMSUNG = 'com.samsung.shealth.exercise,7014003,18\n' +
  'com.samsung.health.exercise.duration,com.samsung.health.exercise.start_time,com.samsung.health.exercise.exercise_type,com.samsung.health.exercise.incline_distance,com.samsung.health.exercise.distance,\n' +
  '3600000,2026-03-02 07:00:00.000,1001,90,5000.0,\n' + '3600000,2026-03-09 07:00:00.000,1002,12,10000.0,\n' + '3600000,2026-04-01 07:00:00.000,11007,0,30000.0,\n' + '3600000,2025-12-05 19:09:37.000,1001,0,4000.0,\n';
ok('a Samsung Health zip: its label line, numbered workouts and metres', async () => {
  const m = await S.moves.read(Object.assign(new Blob([zip('samsunghealth_x/com.samsung.shealth.exercise.2026.csv', SAMSUNG)]), { name: 'samsunghealth_x.zip' }), 2026);
  assert.deepEqual([m.km, m.longest, m.best, m.count], [15, 10, 2, 2]); // the bike ride and last year's walk are left out
  const other = zip('samsunghealth_x/com.samsung.shealth.exercise.extension.2026.csv', 'x');
  await assert.rejects(S.moves.read(Object.assign(new Blob([other]), { name: 'x.zip' }), 2026), /no workouts/);
});
ok('a workout split across two pieces of the file is still read', async () => {
  const parts = [HEALTH.slice(0, 120), HEALTH.slice(120, 125), HEALTH.slice(125)];
  const stream = new ReadableStream({ pull(c) { if (parts.length) c.enqueue(parts.shift()); else c.close(); } });
  assert.equal((await S.moves.fromXML(stream)).length, 2);
});
ok('a file with nothing from that year says so', async () => {
  await assert.rejects(S.moves.read(Object.assign(new Blob([STRAVA]), { name: 'a.csv' }), 2024), /No runs or walks from 2024/);
});

// ---- codes
ok('a link the code can carry, and one it cannot', () => {
  assert.ok(S.qr.encode('https://example.com/my-2026'));
  assert.equal(S.qr.encode('https://example.com/' + 'x'.repeat(300)), null);
});

await Promise.all(jobs);
console.log('\n' + n + ' checks passed');
