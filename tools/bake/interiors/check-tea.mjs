// The tea that is made by hand in house 77: numbers and meshes. node tools/bake/interiors/check-tea.mjs
//   The same second always gives the same water, in whatever order the seconds are asked for. From one twentieth of a millisecond to the next nothing jumps: not the rope of water, not a bead, not the level, in a film (when) and over a whole round of everyday life with its seam.
//   The water runs in one piece between the two seconds a film names, begins at the mouth of the spout and goes through the mouth of the pot, never over its rim; the pot fills from 0.15 to 1.5 litres and stays under its neck. Kettle and pot never touch.
import assert from 'node:assert/strict';
import { HELD, INSIDE, PERIOD, POT, TABLE, TIMES, beads, levelAt, same, span, streamAt, streamPoint, teaAt, turn, wavesAt } from '../../../src/world/interiors/close/tea.js';
import { BALL, DOWN, KIND, kettleShape, potShape } from '../../../src/world/interiors/close/set.js';
import { BEADS, SLACK } from '../../../src/world/interiors/close/water.js';

const t0 = performance.now(), W = [997, 1014], all = (c, w = W) => { const s = streamAt(c, w); return { s, points: [0, 0.25, 0.5, 0.75, 1].map(f => streamPoint(s, s.fall * f)), beads: beads(s), level: levelAt(s.now.level), waves: wavesAt(s) }; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), text = o => JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : v), mm = v => (v * 1000).toFixed(4) + ' mm';
{ // the same again, forwards, backwards and after other seconds
  const T = Array.from({ length: 60 }, (_, i) => 994 + i * 0.397), A = T.map(t => text(all(t))); [...T.keys()].reverse().forEach(i => assert.equal(text(all(T[i])), A[i])); assert.ok(A.every(a => !/null/.test(a.replace(/"when":null/g, ''))), 'a number is missing'); // JSON writes null for NaN and Infinity
}
{ // when the water runs, and that it does not falter in between
  const flow = t => streamAt(t, W).now.flow; assert.ok(flow(996.9) < 0.02 && flow(1014.5) < 0.02, `water before or after: ${flow(996.9)}, ${flow(1014.5)}`); let least = 1; for (let t = 998; t <= 1013; t += 0.01) least = Math.min(least, flow(t)); assert.ok(least > 0.98, `it falters to ${least.toFixed(2)}`);
  assert.deepEqual(span([1, 2]), [1, 2]); assert.deepEqual(span(1003), [1000, 1017]); assert.equal(span(null), null); assert.ok(same(null, null) && same([1, 2], [1, 2]) && !same(null, [1, 2]) && !same([1, 2], [1, 3]));
}
let step = 0, size = 0, level = 0, most = 0, wide = 0, over = 1, thick = 0;
for (const [when, from, n] of [[W, 996.9, 9000], [W, 1005, 6000], [W, 1009.8, 6000], [W, 1013.4, 20000], [null, TIMES.run[0] - 0.1, 9000], [null, TIMES.run[1] - 0.6, 24000], [null, PERIOD - 0.1, 4000]]) { // no jumps
  const DT = 5e-5; let a = all(from, when); for (let i = 1; i <= n; i++) {
    const b = all(from + i * DT, when); if (a.s.runs && b.s.runs) { a.points.forEach((p, k) => { step = Math.max(step, far(p.at, b.points[k].at)); }); const old = new Map(a.beads.map(p => [p.k, p])); for (const p of b.beads) { const q = old.get(p.k); if (!q) continue; if (p.age > 0 && q.age > 0) step = Math.max(step, far(p.at, q.at) - 1.9 * DT); size = Math.max(size, Math.abs(p.r - q.r)); } }
    level = Math.max(level, Math.abs(a.level.y - b.level.y)); most = Math.max(most, b.beads.length); a = b;
    if (i % 40 === 0 && b.s.runs) for (let age = 0; age <= b.s.fall; age += b.s.fall / 40) { const p = streamPoint(b.s, age), r = Math.hypot(p.at[0] - POT.x, p.at[2] - POT.z), h = p.at[1] - POT.rim; thick = Math.max(thick, p.r); if (p.flow > 0.02 && h < 0.004 && h > -0.03) wide = Math.max(wide, r + p.r); if (h > 0) over = Math.min(over, h); } } }
console.log(`in 0.05 ms: the water ${mm(step)} beyond its fall, sizes ${mm(size)}, level ${mm(level)}; at the rim the water stays within ${mm(wide)} of the axis, the mouth is ${mm(POT.mouth)}; ${most} beads at once; the stream is ${mm(thick * 2)} thick at most`);
assert.ok(step < 9e-5 && size < 9e-5 && level < 2e-6 && most <= BEADS && wide < POT.mouth - 0.008 && thick * 1.35 < SLACK, `${step} ${size} ${level} ${most} ${wide}`);
{ // the mouth of the spout; the pot fills as much as it should and never above its shoulder
  for (let t = 997; t < 1014; t += 0.37) { const s = streamAt(t, W); assert.ok(far(streamPoint(s, 0).at, s.now.tip) < 1e-6); } const [a, b] = [levelAt(0), levelAt(1)], v = h => { let q = 0; for (let y = INSIDE[0][1]; y < h; y += 1e-4) { const i = Math.max(1, INSIDE.findIndex(p => p[1] >= y)), [m, n] = [INSIDE[i - 1], INSIDE[i]], r = m[0] + (n[0] - m[0]) * (y - m[1]) / (n[1] - m[1]); q += Math.PI * r * r * 1e-4; } return q * 1000; }; assert.ok(Math.abs(v(a.y - TABLE) - HELD[0]) < 0.01 && Math.abs(v(b.y - TABLE) - HELD[1]) < 0.02, `${v(a.y - TABLE)} and ${v(b.y - TABLE)} litres`); assert.ok(b.y < POT.rim - 0.05);
}
{ // meshes: no bad numbers, faces look where their normals say, every bore looks at its own axis and the water up
  for (const f of [potShape, kettleShape]) for (const fine of [1, 0.3]) { const g = f(fine); assert.ok(g.position.subarray(0, g.n * 3).every(Number.isFinite)); let up = 0, all = 0; for (let i = 0; i < g.m; i += 3) { const [a, b, c] = [g.index[i], g.index[i + 1], g.index[i + 2]], v = (q, k) => g.position[q * 3 + k], u = [0, 1, 2].map(k => v(b, k) - v(a, k)), w = [0, 1, 2].map(k => v(c, k) - v(a, k)), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; assert.ok([0, 1, 2].reduce((s, k) => s + x[k] * (g.aN[a * 4 + k] + g.aN[b * 4 + k] + g.aN[c * 4 + k]), 0) >= 0); if (g.aK[a * 4] === KIND.WATER) { all += Math.hypot(...x); up += x[1]; } } if (all) assert.ok(up / all > 0.99, 'the water looks down');
    const rings = new Map(); for (let i = 0; i < g.n; i++) if (g.aK[i * 4] === KIND.INNER) { const q = rings.get(g.aUv[i * 2 + 1].toFixed(6)) ?? []; q.push(i); rings.set(g.aUv[i * 2 + 1].toFixed(6), q); } for (const q of rings.values()) { const m = [0, 1, 2].map(k => q.reduce((s, i) => s + g.position[i * 3 + k], 0) / q.length); for (const i of q.slice(1, -1)) assert.ok([0, 1, 2].reduce((s, k) => s + (m[k] - g.position[i * 3 + k]) * g.aN[i * 4 + k], 0) > 0, 'a bore is inside out'); } }
}
{ // kettle and pot: the nearest two of their points, all the way
  const pot = potShape(0.3), ket = kettleShape(0.3), P = []; for (let i = 0; i < pot.n; i++) if (pot.aK[i * 4] === KIND.GLAZE && pot.aK[i * 4 + 1] !== 1) P.push([pot.position[i * 3] + POT.x, pot.position[i * 3 + 1] + POT.rim, pot.position[i * 3 + 2] + POT.z]); let near = 9, low = 9; for (let t = 994; t < 1018; t += 0.25) { const { at, turn: q } = teaAt(t, W).handle; for (let i = 0; i < ket.n; i += 2) { const k = turn(q, [ket.position[i * 3], ket.position[i * 3 + 1], ket.position[i * 3 + 2]]).map((v, c) => v + at[c]); low = Math.min(low, k[1] - TABLE); if (k[1] > POT.rim + 0.12) continue; for (let j = 0; j < P.length; j += 3) near = Math.min(near, far(P[j], k)); } }
  console.log(`kettle and pot stay ${mm(near)} apart, the kettle's lowest point is ${mm(low)} above the table`); assert.ok(near > 0.012 && low > -0.0006, 'they touch'); void BALL; void DOWN;
}
console.log(`check-tea: in order (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
