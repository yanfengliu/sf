// Places that a film keeps free (src/world/life/kept.js): with the real people of both days, as the helper of the page moves them. Nobody of the city may stand there or walk through while the film runs, nobody may
// come or go in sight because of it, everybody moves without a leap, and round the place there have to be about as many people as before.
//   node tools/life/keeping.mjs [--day 190]
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { ROOT, args, memory } from './open.mjs'; import { lights } from './lights.mjs'; import { unpack } from '../bake/pack.mjs';
import { sheetsNear } from '../../src/world/sheets.js'; import { Stream, PIECE } from '../../src/world/life/stream.js'; import { Kept, apart } from '../../src/world/life/kept.js'; import { keptFree, standing } from '../../src/app/film/free.js'; import { onRoad, shownOf, sizeOf } from '../../src/app/film/road.js'; import { BIKES, Driving } from '../../src/world/life/driving.js'; import { Cabs } from '../../src/world/life/cabs.js';
const LIFE = path.join(ROOT, 'public/world/life'), read = f => unpack(fs.readFileSync(path.join(LIFE, f))), has = f => fs.existsSync(path.join(LIFE, f)), hyp = Math.hypot;

{ // the measure by itself
  assert.equal(apart([0, 0], [2, 2], [0, 2], [2, 0]), 0); assert.ok(Math.abs(apart([0, 0], [4, 0], [1, 3], [9, 3]) - 3) < 1e-9); assert.ok(Math.abs(apart([0, 0], [0, 0], [3, 4], [3, 4]) - 5) < 1e-9);
  const K = new Kept([{ line: [[0, 0], [10, 0]], r: 2 }]), walk = (a, b, t0, t1) => ({ n: 2, X: [a[0], b[0]], Z: [a[1], b[1]], T: [t0, t1] }); assert.ok(K.holds(5, 1.9) && !K.holds(5, 2.1) && !K.holds(13, 0));
  assert.ok(K.bars([walk([5, -9], [5, 9], 100, 120)], 90)); assert.ok(!K.bars([walk([5, -9], [5, 9], 100, 120)], 140), 'long gone'); assert.ok(!K.bars([walk([-9, 4], [20, 4], 100, 120)], 90), 'beside it');
  const S = new Kept([{ line: [[0, 0]], r: 2, until: 1030 }]); assert.ok(S.bars([walk([0, -9], [0, 9], 20, 30)], 0, 1000)); assert.ok(!S.bars([walk([0, -9], [0, 9], 40, 50)], 0, 1000), 'after the film');
}

{ // what a film asks for: places of its own, and the way of its lens only where that is low
  const got = keptFree({ a: { kind: 'free', at: [3, '~0', 4], r: 2 }, b: { kind: 'free', way: 'camera', r: 5, to: 3 }, c: { kind: 'person', at: [0, 0] }, d: { kind: 'free', at: [9, 9], off: true } }, { lens: t => [t, t > 2 && t < 4 ? 40 : 1.6, 7], ground: () => 0, length: 6, until: t => 1000 + t });
  assert.equal(got.length, 3); assert.deepEqual(got[0], { line: [[3, 4]], r: 2, until: 1006 }); assert.ok(got[1].line.at(-1)[0] <= 2.01 && got[2].line[0][0] >= 3.99 && got[2].until === 1003);
  const here = standing({ a: { kind: 'person', at: [1, '~0', 2], from: -8 }, b: { kind: 'person', walk: [[0, 0], [20, 0]], t: 0, started: 5, pace: 1 }, c: { kind: 'dogs', list: [{ dog: 'corgi', at: [7, 7] }] }, d: { kind: 'van', path: [] } }, { length: 4, until: t => 1000 + Math.max(0, t) });
  assert.deepEqual(here[0], [1, 2, 992, 1004.5]); const way = here.filter(q => q[1] === 0); assert.ok(way.length > 5 && way.every(q => q[3] - q[2] < 2.5 && q[0] > 0 && q[0] < 15)); const mid = way.reduce((a, q) => Math.abs((q[2] + q[3]) / 2 - 1002) < Math.abs((a[2] + a[3]) / 2 - 1002) ? q : a); assert.ok(Math.abs(mid[0] - 7.5) < 0.5, 'two seconds later, two and a half metres on'); assert.equal(here.filter(q => q[0] === 7).length, 1);
}

{ // a bicycle and a truck of a film: told to the page second by second, the front wheel where it is, and gone when the film is over
  const way = w => ({ at: [3 * w, 0, 50], ahead: [1, 0, 0] }), [row] = onRoad([{ ...sizeOf('bicycle'), rail: false, path: way }], 6, { step: 0.1, before: 12 }), Y = new Driving({ wheels: true }); Y.region = () => {}; Y.live = true; Y.R = { list: [] }; Y.off = 990; Y.show([{ ...shownOf({ kind: 'bicycle', who: 'x' }), ...row, who: 5 }]);
  let states = 0, last = null; for (let T = 0; T < 24; T += 0.1) { const o = Y.begin(T, 0, 50, null); for (const c of Y.shown) Y.plays(c, T, 0.1); if (!states && o.n) { assert.deepEqual(o.come.map(q => q.slice(0, 3)), [[0, -1, 0]]); assert.equal(o.buses[0].model, 'bicycle'); } if (o.n) { states++; const [slot, , x, z, rx, rz] = o.states; assert.equal(slot, 0); assert.ok(Math.abs(z - 50) < 1e-3 && x > rx && Math.abs(hyp(x - rx, z - rz) - Y.shown[0].wb) < 1e-3); if (last !== null) assert.ok(Math.abs(x - last - 0.3) < 0.02, `${x - last}`); last = x; } if (o.go.length) { assert.equal(o.go[0][0], 0); states = -states; break; } }
  assert.ok(states < -170 && states > -190, `${states} states`); assert.equal(new Cabs({}, {}, Y).rider(Y.shown[0]).body, 5); assert.ok(sizeOf('stepvan').L > 8 && sizeOf('bicycle').W < 0.8 && sizeOf('van').L === 5.6);
  Y.show([{ ...shownOf({ kind: 'ebike' }), ...row, who: 1 }]); let n = 0; for (let T = 0; T < 1; T += 0.1) { const o = Y.begin(T, 0, 50, null); for (const c of Y.shown) Y.plays(c, T, 0.1); n += o.n; } assert.ok(n >= 9); Y.show([]); assert.equal(Y.begin(2, 0, 50, null).go.length, 1, 'the page hears of it');
}

const PLACES = [
  ['the crossing of Hyde and Lombard Street', 16.7, [[-18.2, -58], [9, -62.6]], 5, 6.6],
  ['the Music Concourse', 17, [[-4274.9, 3468.6], [-4290, 3440]], 4, 20],
  ['the turntable at Powell and Market Street', 16.7, [[873, 1745], [880, 1725]], 4, 20],
];
const L = await lights().catch(() => null), days = args.day ? [+args.day] : [179, 190], about = JSON.parse(fs.readFileSync(path.join(LIFE, 'about.json'), 'utf8')), kids = new Set((about.bodies ?? []).flatMap((n, i) => /Child/.test(n) ? [i] : []));
const toLine = (line, x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++) d = Math.min(d, apart(line[i - 1], line[i], [x, z], [x, z])); return d; };

function run(S, T0, long, line, r, kept, cast = []) { // what a visitor sees from the first picture of the film to its last
  const [x, z] = line[0], on = new Map(), seen = { near: new Set(), round: new Set(), leaps: 0, came: 0, went: 0, low: 1e9, at: [], through: new Set() }; S.keepFree(kept ? [{ line, r, until: T0 + long }] : [], kept ? cast : []); S.zero = T0 - 20; S.jump(T0 - 20, x, z);
  for (let T = T0 - 20, now = []; T <= T0 + long; T += 0.25) {
    const o = S.step(T, x, z); for (const [slot] of o.go) { const q = on.get(slot); if (q && T > T0 && q.d < 40) seen.went++; on.delete(slot); } for (const [slot, id] of o.come) on.set(slot, { id, x: NaN, z: NaN, d: 1e9, fresh: T > T0 });
    for (let i = 0; i < o.n; i++) { const a = i * PIECE, P = o.pieces; now.push([P[a], P[a + 2], P[a + 3], P[a + 5] + S.zero, P[a + 6], P[a + 7], P[a + 9] + S.zero, P[a + 11]]); } now = now.filter(q => q[6] > T - 1);
    for (const [slot, x0, z0, t0, x1, z1, t1, car] of now) { if (car > 0 || t0 > T || t1 < T) continue; const q = on.get(slot); if (!q) continue; const u = Math.min(1, Math.max(0, (T - t0) / (t1 - t0 || 1))), X = x0 + (x1 - x0) * u, Z = z0 + (z1 - z0) * u, d = toLine(line, X, Z);
      if (T >= T0) { if (q.x === q.x && hyp(X - q.x, Z - q.z) > 2.2) seen.leaps++; if (q.fresh && d < 40 && q.x !== q.x) seen.came++; if (d < r - 0.02) seen.near.add(q.id); else if (d < r + 25) seen.round.add(q.id); seen.low = Math.min(seen.low, d); if (T === T0 && d > r + 1 && d < r + 20) seen.at.push([X, Z]); for (const [i, c] of cast.entries()) if (hyp(c[0] - X, c[1] - Z) < 0.42) seen.through.add(q.id + ':' + i); } q.x = X; q.z = Z; q.d = d; }
  }
  return seen;
}
let bad = 0;
for (const day of days) {
  const folk = await read(`folk/${day}.bin`); for (const [name, hour, line, r, long] of PLACES) {
    const T0 = Math.round(((hour + 20) % 24) * 3600), S = new Stream({ reach: 120, most: 6000 }); S.kids = kids; if (L) S.setLights(L, 0); S.addFolk(folk);
    for (const n of sheetsNear(line[0][0], line[0][1], 120)) { if (!has(`${n}/net.bin`)) continue; S.addNet(n, await read(`${n}/net.bin`)); for (const h of new Set([Math.floor((T0 - 60) / 3600), Math.floor((T0 + long) / 3600)])) if (has(`${n}/${day}/${h}.bin`)) S.addHour(n, h, await read(`${n}/${day}/${h}.bin`)); }
    { // a film is over and the camera flies to another part of the city: what it leaves behind goes, the guests of the film do not stand in the way of that
      S.keepFree([], [[line[0][0], line[0][1], T0 - 30, T0 + long]]); S.zero = T0 - 20; S.jump(T0 - 20, ...line[0]); const [n, hours] = [[...S.nets.keys()][0], [...S.files.keys()]], K = hours.filter(k => k.startsWith(n + '/')); assert.ok(K.length); S.drop(n); assert.ok(!S.nets.has(n) && !K.some(k => S.files.has(k))); S.step(T0 - 19.75, ...line[0]);
      S.addNet(n, await read(`${n}/net.bin`)); for (const k of K) S.addHour(n, +k.split('/').at(-1), await read(`${n}/${day}/${k.split('/').at(-1)}.bin`)); }
    const was = run(S, T0, long, line, r, false), is = run(S, T0, long, line, r, true), again = run(S, T0, long, line, r, false), cast = was.at.filter((_, i) => i % 2 === 0).slice(0, 12).map(([x, z]) => [x, z, T0 - 20, T0 + long + 1]), crowd = run(S, T0, long, line, r, true, cast), plain = run(S, T0, long, line, r, false, cast), ok = crowd.through.size <= plain.through.size * 0.2 && crowd.leaps <= was.leaps && !crowd.near.size && !is.near.size && is.leaps <= was.leaps && is.came <= was.came && is.went <= was.went + 1 && is.round.size >= was.round.size * 0.6 && again.near.size === was.near.size; if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'BAD'} ${day} ${name}: in the place ${was.near.size} → ${is.near.size} (nearest ${is.low.toFixed(1)} m of ${r}), round it ${was.round.size} → ${is.round.size}, came ${was.came} → ${is.came}, went ${was.went} → ${is.went}, leaps ${was.leaps} → ${is.leaps}, afterwards ${again.near.size}; ${cast.length} guests, somebody stands in or walks through one ${plain.through.size} → ${crowd.through.size} times`);
  }
}
// The same for cars: nobody drives under a lens that moves low over a street, the traffic round it stays, and without the wish they come again
for (const day of days) {
  const T0 = Math.round(((16.1 + 20) % 24) * 3600), long = 6.6, r = 16, eye = t => [-1181.34 + 6.12 * t / long, 65 + 3 * t / long, 2737.46 + 41.6 * t / long], lens = keptFree({ a: { kind: 'free', way: 'camera', r, of: 'cars' } }, { lens: eye, ground: () => 60, length: long, until: t => 1000 + t }), roads = await read('roads.bin'), D = new Driving({ reach: 1100, most: 800 }), Y = new Driving({ ...BIKES, wheels: true }); assert.ok(lens.length === 1 && lens[0].lens.length > 10 && !lens[0].line);
  for (const w of [D, Y]) { if (L) w.setLights(L, 0); w.addRoads(roads); w.zero = T0; w.off = 1000 - T0; } Y.other = D; D.other = Y; for (let k = Math.floor(T0 / 1200) - 2; k <= Math.floor((T0 + long) / 1200); k++) { const it = await read(`drives/${day}/${k}.bin`), w = it.find(i => i.name === 'bikes'); D.addTrips(k, it); if (w) Y.addTrips(k, [w]); }
  const look = kept => { for (const w of [D, Y]) w.keepFree(kept ? lens : []); const [x0, , z0] = eye(0), near = new Set(), round = new Set(); D.jump(T0, x0, z0); for (let T = T0; T <= T0 + long - 1; T += .1) { D.step(T, x0, z0, null); const t = D.t - T0; if (t > long) break; const [x, , z] = eye(Math.max(0, t)); for (const w of [D, Y]) for (const c of w.cars) { const d = Math.min(hyp(c.x - x, c.z - z), hyp(c.rx - x, c.rz - z)); if (d < r) near.add(c.key); if (d < 250) round.add(c.key); } } return { near, round }; };
  const was = look(false), is = look(true), again = look(false), ok = !is.near.size && is.round.size >= was.round.size * .6 && [...was.near].every(k => again.near.has(k)); if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${day} under the lens over Steiner Street: ${was.near.size} → ${is.near.size} drive within ${r} m of it, ${was.round.size} → ${is.round.size} within 250 m, afterwards ${again.near.size}`);
}
console.log(memory()); if (bad) { console.error(`${bad} places are not kept free`); process.exit(1); }
