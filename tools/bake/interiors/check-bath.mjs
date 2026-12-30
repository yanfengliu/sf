// Small synthetic bathroom fixtures. No scene data, renderer or clock.
import assert from 'node:assert/strict';
import { Room } from '../../../src/world/interiors/placing.js';
import { furnish } from '../../../src/world/interiors/furnish.js';
import { FITTINGS } from '../../../src/world/interiors/fittings.js';
import { Pen } from '../../../src/world/interiors/pen.js';

function bath(w, d, seed = 1) {
  const z = { id: 0, name: 'bath', use: 'home', home: 0, h: 2.6, y: 0, k: 0, area: w * d / 1e6 };
  const P = { r: { seed }, F: { era: 'modern' }, stairs: [], zones: [z], homes: [{ id: 0, kind: 'home' }] };
  const loop = [[0, d], [0, 0], [w, 0], [w, d]];
  const segs = loop.map((a, i) => {
    const b = loop[(i + 1) % 4], L = i & 1 ? w : d;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { a, b, L, t, n: [-t[1], t[0]], wins: [], parts: [], doors: [] };
  });
  return { P, z, room: { loops: [loop], segs, area: z.area } };
}

function pictures(kind, mirror, wall, at, w, d, h, n = [0, 1]) {
  const { P, z, room } = bath(1800, 1700);
  let count = 0;
  const pieces = [], c = new Room(P, z, room, () => { count++; return 0.1; }, { hobbies: [], clutter: 0 }, pieces, []);
  c.add(kind, at, n, w, d, h, { mirror, s: room.segs[wall], s0: 0, s1: w });
  c.dress();
  return { count, art: pieces.filter(p => p.kind === 'picture').map(p => p.at) };
}
function fit(w, d, seed, lid) {
  const { P, room } = bath(w, d, seed);
  room.lid = lid;
  room.segs[3].doors.push({ s0: 50, s1: 830, door: { a: 0, b: 1, kind: 'one' } });
  return furnish(P, new Map([[0, room]]));
}

if (!process.argv.includes('--fixtures-only')) {
  for (const [name, w, d, h] of [['basin', 520, 300, 820], ['vanity', 1050, 520, 850], ['dresser', 1050, 480, 900]]) {
    const a = pictures(name, false, 1, [713, d / 2 + 15], w, d, h);
    const b = pictures(name, true, 1, [713, d / 2 + 15], w, d, h);
    assert.equal(a.count, b.count);
    assert.ok(a.art.some(p => p[1] === 14));
    assert.deepEqual(b.art, a.art.filter(p => p[1] !== 14));
  }
  const shower = z => pictures('shower', false, 0, [382, z], 760, 760, 2050, [1, 0]).art;
  assert.ok(shower(760).some(p => p[1] === 14));
  assert.ok(shower(380).every(p => p[1] !== 14));
  // A picture just beside the mirror can hang above the wider base.
  const side = pictures('dresser', true, 1, [1307, 255], 950, 480, 900);
  assert.ok(side.art.some(p => p[1] === 14));
}
if (!process.argv.includes('--frames-only')) {
  for (const [width, seed] of [[1345, 1], [1350, 2]]) {
    const { uses, pieces } = fit(2240, width, seed);
    assert.deepEqual(uses.map(u => u.piece), ['shower', 'toilet', 'basin']);
    const [stall, toilet, sink] = pieces;
    assert.deepEqual(toilet.at, [1875, 240]);
    assert.deepEqual([sink.w, sink.d], [520, 300]);
    assert.deepEqual(stall.n, sink.n);
    assert.ok(sink.at[1] - stall.at[1] > (sink.w + stall.w) / 2);
    assert.ok(sink.mirror && sink.small);
    assert.ok(uses[2].at[0] - sink.at[0] > sink.d / 2 + 240);
  }
  const item = s => s.pieces.find(p => p.kind === 'basin');
  // The old corner is too low for a light. The opposite wall fits the
  // whole washstand. With no tall wall, keep the sink alone.
  const corner = { at: (x, z) => x < 400 && z > 900 ? 1990 : 2600 };
  const another = item(fit(2240, 1345, 1, corner));
  assert(another.mirror && another.at[0] - another.w / 2 > 400);
  assert.equal(item(fit(2240, 1345, 1, { at: () => 1990 })).mirror, false);
  const slim = fit(1079, 2940, 7);
  assert.deepEqual(slim.uses.map(q => q.piece), ['shower', 'toilet', 'basin']);
  assert(slim.pieces.find(p => p.kind === 'toilet').hung);
  assert.equal(item(fit(2050, 1090, 9)), undefined);
  assert.equal(item(fit(2240, 1345, 6)).w, 620);
  assert.equal(fit(2550, 1730, 12).pieces[0].kind, 'tub');
}
// The narrow tank and seat used to overhang the floor reserved for
// the toilet. Check both lid positions and the wall-mounted variant.
for (const [w, d, hung] of [[.39, .52, true], [.42, .66], [.46, .69], [.48, .7]]) {
  for (const lod of [0, 1, 2]) for (const draw of [.24, .8]) {
    const pen = new Pen(lod);
    FITTINGS.toilet({ pen, p: { hung }, w, d, R: () => draw, side: [.29, .29] });
    assert(pen.n > 20 && pen.m > 10);
    for (let i = 0; i < pen.n * 3; i += 3) {
      assert(Math.abs(pen.pos[i]) <= w / 2 + 1e-5);
      assert(Math.abs(pen.pos[i + 2]) <= d / 2 + 1e-5);
      assert(pen.pos[i + 1] >= (hung ? .12 : -1e-5) && pen.pos[i + 1] <= 1);
    }
  }
}
console.log('Bathroom checks passed.');
