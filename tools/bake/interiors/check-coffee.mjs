// The coffee that is poured by hand in house 77. node tools/bake/interiors/check-coffee.mjs
//   The same second always gives the same water, in whatever order the seconds are asked for. From one twentieth of a millisecond to the next nothing jumps: not the thread, not a bead, not a splash, not the level, over a whole round and across its seam.
//   The water starts and ends when sf.inside.pour(i, U) says, begins at the mouth of the spout and goes into the filter, never onto the paper.
import assert from 'node:assert/strict';
import { BEAT, FULL, MOST, PERIOD, SET, TIMES, beads, dripAt, levelAt, seedFor, splashes, streamAt, streamPoint, wavesAt } from '../../../src/world/interiors/close/coffee.js';
import { KIND, jugShape, kettleShape, setShape } from '../../../src/world/interiors/close/set.js';

const t0 = performance.now(), U = 1003.25, seed = seedFor(U), all = c => { const s = streamAt(c, seed); return { s, points: [0, 0.25, 0.5, 0.75, 1].map(f => streamPoint(s, s.fall * f)), beads: beads(s), drops: splashes(s), level: levelAt(s.t), drip: beads(dripAt(c, seed)), waves: wavesAt(s) }; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), text = o => JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : v);
assert.ok(seed >= 0 && seed < PERIOD / 3.7);
{ // the same again, forwards, backwards and after other seconds
  const T = Array.from({ length: 60 }, (_, i) => U - 4 + i * 0.217), A = T.map(t => text(all(t))); [...T.keys()].reverse().forEach(i => assert.equal(text(all(T[i])), A[i])); assert.ok(A.every(a => !/null/.test(a)), 'a number is missing'); // JSON writes null for NaN and Infinity
}
{ // when the water runs
  const flow = t => streamAt(U + t, seed).now.flow; assert.ok(flow(-0.08) < 0.02 && flow(0.7) > 0.9 && flow(4.0) > 0.9 && flow(4.6) < 0.02, `flow ${[-0.08, 0.7, 4.0, 4.6].map(t => flow(t).toFixed(2))}`); assert.ok(flow(-2.3) > 0.5, 'the short watering before it'); assert.ok(Math.abs(TIMES.long[1] - TIMES.long[0] - 4.45) < 1e-9);
}
let step = 0, size = 0, level = 0, born = 0, inside = -1, most = 0, aloft = 0;
{ // no jumps
  const DT = 5e-5; for (const [from, n] of [[-3.05, 3000], [-1.75, 3000], [0, 4000], [2.0, 4000], [4.3, 5000], [PERIOD - 6.1, 2000]]) { let a = all(U + from); for (let i = 1; i <= n; i++) {
    const b = all(U + from + i * DT); if (a.s.runs && b.s.runs) { a.points.forEach((p, k) => { step = Math.max(step, far(p.at, b.points[k].at)); }); for (const [L, M] of [[a.beads, b.beads], [a.drip, b.drip]]) { const old = new Map(L.map(p => [p.k, p])); for (const p of M) { const q = old.get(p.k); if (!q) continue; if (p.age > 0 && q.age > 0) step = Math.max(step, far(p.at, q.at) - 1.7 * DT); size = Math.max(size, Math.abs(p.r - q.r)); } } }
    const old = new Map(a.drops.map(p => [p.k, p])), now = new Map(b.drops.map(p => [p.k, p])); for (const p of b.drops) { const q = old.get(p.k); if (q) { step = Math.max(step, far(p.at, q.at) - 1.0 * DT); size = Math.max(size, Math.abs(p.r - q.r)); } else born = Math.max(born, p.r); } for (const q of a.drops) if (!now.has(q.k) && b.s.runs && q.at[1] > b.level.y + q.r) born = Math.max(born, q.r);
    level = Math.max(level, Math.abs(a.level.y - b.level.y), Math.abs(a.level.dome - b.level.dome)); if (b.s.runs) { const p = b.points[4]; if (p.flow > 0.05) inside = Math.max(inside, Math.hypot(p.at[0] - SET.x, p.at[2] - SET.z) - (b.level.wide - 0.006)); } most = Math.max(most, b.drops.length); aloft = Math.max(aloft, b.beads.length); a = b; } }
}
const mm = v => (v * 1000).toFixed(4) + ' mm'; console.log(`in 0.05 ms: the water ${mm(step)} beyond its fall, sizes ${mm(size)}, level ${mm(level)}; a splash appears or goes with at most ${mm(born)}; from the edge of the paper ${mm(-inside)} beyond 6 mm; ${aloft} beads, ${most} splashes at once`);
assert.ok(step < 9e-5 && size < 6e-5 && level < 2e-6 && born < 1.2e-4 && inside < 0 && most <= MOST && aloft <= 26);
{ // the mouth of the spout, the seam of the round, the level's bounds
  for (let t = 0; t < PERIOD; t += 0.37) { const s = streamAt(U + t, seed); assert.ok(far(streamPoint(s, 0).at, s.now.tip) < 1e-6); const l = levelAt(t); assert.ok(l.y <= SET.rim - 0.008 && l.y >= SET.rim - FULL - 1e-6); } assert.ok(Math.abs(levelAt(0).y - levelAt(PERIOD - 1e-9).y) < 1e-6); assert.ok(BEAT > 100);
}
{ // meshes: no bad numbers, faces look where their normals say, and coffee looks up at whoever looks down on it
  for (const f of [setShape, jugShape, kettleShape]) for (const fine of [1, 0.3]) { const g = f(fine), up = new Map(); assert.ok(g.position.subarray(0, g.n * 3).every(Number.isFinite)); for (let i = 0; i < g.m; i += 3) { const [a, b, c] = [g.index[i], g.index[i + 1], g.index[i + 2]], v = (q, k) => g.position[q * 3 + k], u = [0, 1, 2].map(k => v(b, k) - v(a, k)), w = [0, 1, 2].map(k => v(c, k) - v(a, k)), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...x); assert.ok([0, 1, 2].reduce((s, k) => s + x[k] * (g.aN[a * 4 + k] + g.aN[b * 4 + k] + g.aN[c * 4 + k]), 0) >= 0); const k = g.aK[a * 4] * 10 + g.aK[a * 4 + 1], q = up.get(k) ?? [0, 0]; q[0] += x[1]; q[1] += l; up.set(k, q); } for (const k of [KIND.COFFEE * 10, KIND.COFFEE * 10 + 2, KIND.SLURRY * 10]) if (up.has(k)) assert.ok(up.get(k)[0] / up.get(k)[1] > 0.9, `kind ${k} looks ${(up.get(k)[0] / up.get(k)[1]).toFixed(2)}`); }
}
console.log(`check-coffee: in order (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
