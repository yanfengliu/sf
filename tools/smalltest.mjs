// node tools/smalltest.mjs        the smallest things of the city, without a browser: src/world/assets/garden/small.js and the two places where the parrots sleep, src/world/assets/trees/{perch,roost}.js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as THREE from 'three';
import { frame } from '../src/engine/materials.js';
import { grow } from '../src/world/assets/trees/species.js';
import { Perch } from '../src/world/assets/trees/perch.js';
import { LIMB, ORIGIN, SEATS, TREE, branch, main, seat, thick } from '../src/world/assets/trees/perch/grow.js';
import { Roost } from '../src/world/assets/trees/roost.js';
import * as Poplar from '../src/world/assets/trees/perch/poplar.js';
import { PER, crown, meshes } from '../src/world/assets/trees/perch/crown.js';
import { gust, limbAt, leanAt, vnoise } from '../src/world/assets/garden/small/air.js';
import { hydrangeaLods, skeleton } from '../src/world/assets/garden/hydrangea.js';
import { head as build } from '../src/world/assets/garden/small/flower.js';
import { Blooms } from '../src/world/assets/garden/small/blooms.js';
import { Foliage } from '../src/world/assets/garden/small/foliage.js';
import * as Leaf from '../src/world/assets/garden/small/leaf.js';
import { Act } from '../src/world/assets/garden/small/bee/act.js';
import { KINDS } from '../src/world/assets/garden/small/bee/shape.js';
import { GLOW, NUMBERS, beads, glow, sunOf } from '../src/world/assets/garden/small/drops.js';
import { Dew, lost } from '../src/world/assets/garden/small/dew.js';
import { Bees } from '../src/world/assets/garden/small/bee/draw.js';
import { Small } from '../src/world/assets/garden/small.js';
import { FOOT, HALF, LONG, flowers, outline, spot } from '../src/world/assets/garden/small/petal.js';

let n = 0, bad = 0; const ok = (what, good, more = '') => { n++; if (!good) { bad++; console.log('FAIL', what, more); } }, near = (a, b, e) => Math.abs(a - b) <= e, dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), t0 = performance.now();
// Three parts side by side, each in a thread of its own.
if (isMainThread) { const sums = await Promise.all(['wood', 'bee', 'dew'].map(part => new Promise((done, no) => { const w = new Worker(new URL(import.meta.url), { workerData: part }); w.once('message', done); w.once('error', no); }))); for (const q of sums) { n += q.n; bad += q.bad; } console.log(`${bad ? 'smalltest: ' + bad + ' of ' + n + ' checks failed' : 'smalltest: ' + n + ' checks passed'} in ${Math.round(performance.now() - t0)} ms`); process.exit(bad ? 1 : 0); }

if (workerData === 'wood') {
// ---- The branch
{ // it grows out of the limb where the limb is: the corners in perch/grow.js are those of the tree itself
  const { pos, uv, dat } = grow(TREE.kind, TREE.k).bark[0], c = Math.cos(TREE.yaw), s = Math.sin(TREE.yaw), at = i => { const x = pos[i * 3] * TREE.wide, y = pos[i * 3 + 1] * TREE.tall, z = pos[i * 3 + 2] * TREE.wide; return [x * c + z * s + TREE.foot[0] - ORIGIN[0], y + TREE.foot[1] - ORIGIN[1], -x * s + z * c + TREE.foot[2] - ORIGIN[2]]; };
  const all = Array.from({ length: pos.length / 3 }, (_, i) => at(i)); for (const r of LIMB) r.ring.forEach((p, k) => { let d = 1e9, i = 0; all.forEach((q, j) => { const x = dist(p, q); if (x < d) { d = x; i = j; } }); ok('a corner of the limb', d < 3e-4, `${d}`); ok('its place in the picture of the bark', near(uv[i * 2] % 1, k / 8, 1e-3) && near(uv[i * 2 + 1], r.v, 1e-3), `${uv[i * 2]} ${uv[i * 2 + 1]}`); ok('its swing', near(dat[i * 4 + 1] / 255, r.w, 1e-6) && near(dat[i * 4 + 2] / 255, TREE.phase, 1e-6), `${dat[i * 4 + 1]} ${dat[i * 4 + 2]}`); });
}
for (const fine of [0, 1, 2]) {
  const b = branch(fine); for (const k of ['wood', 'green']) for (const q of [...b[k].keys, 'I']) ok(`no holes in the numbers: ${k}.${q}`, b[k][q].every(Number.isFinite));
  for (const k of ['wood', 'green']) { const { P, N, I } = b[k]; let wrong = 0; for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(j => P[c + j] - P[a + j]), v = [0, 1, 2].map(j => P[d + j] - P[a + j]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (x.reduce((s, y, j) => s + y * (N[a + j] + N[c + j] + N[d + j]), 0) < -1e-14) wrong++; } ok(`${k} faces outwards at ${fine}`, wrong < I.length / 3 * 0.02, `${wrong} of ${I.length / 3}`); }
  if (fine === 2) ok('thirty leaves', b.leaves.length >= 30);
}
for (let s = SEATS.from; s <= SEATS.to; s += 0.02) { const q = seat(s); ok('level where birds sit', Math.abs(Math.asin(q.along[1])) < 10 * Math.PI / 180, `${s}`); ok('thin enough for their feet', q.radius > 0.006 && q.radius < 0.0125, `${q.radius}`); }
{
  const p = new Perch({}), a = p.seat(1.5, 123.456), b = p.seat(1.5, 99); p.seat(1.5, 500); ok('same second, same place', dist(a.at, p.seat(1.5, 123.456).at) === 0); ok('it sways', dist(a.at, b.at) > 1e-5 && dist(a.at, b.at) < 0.1, `${dist(a.at, b.at)}`);
  p.birds([{ s: 1.5, kg: 0.18, leave: 200 }]); const q = new Perch({}), low = q.seat(1.5, 190).at[1] - p.seat(1.5, 190).at[1]; ok('a bird weighs it down', low > 0.003 && low < 0.02, `${low}`); ok('long after the leap it is as before', dist(p.seat(1.5, 206).at, q.seat(1.5, 206).at) < 2e-4, `${dist(p.seat(1.5, 206).at, q.seat(1.5, 206).at)}`);
  let up = 0; for (let t = 200; t < 201; t += 0.01) up = Math.max(up, p.seat(1.5, t).at[1] - q.seat(1.5, t).at[1]); ok('it swings back after the leap', up > 0.003, `${up}`); let jump = 0, was = p.seat(1.5, 199).at; for (let t = 199.001; t < 202; t += 0.001) { const x = p.seat(1.5, t).at; jump = Math.max(jump, dist(x, was)); was = x; } ok('without a jerk', jump < 0.0012, `${jump}`);
}
// ---- The roost: the bare top of the poplar with its sixteen seats
for (const fine of [0, 1, 2]) {
  const { wood } = Poplar.top(fine), { P, N, I } = wood; for (const q of [...wood.keys, 'I']) ok(`roost: no holes in the numbers: ${q}`, wood[q].every(Number.isFinite)); let wrong = 0, most = 0;
  for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(j => P[c + j] - P[a + j]), v = [0, 1, 2].map(j => P[d + j] - P[a + j]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; most = Math.max(most, a, c, d); if (x.reduce((s, y, j) => s + y * (N[a + j] + N[c + j] + N[d + j]), 0) < -1e-12) wrong++; } ok('roost: outsides out', wrong < I.length / 3 * 0.01, `${wrong} of ${I.length / 3}`); ok('roost: every corner is there', most < P.length);
  if (fine === 2) { const { W } = wood, F = Poplar.free(); let close = 9, many = 0; for (let i = 0; i < P.length / 3; i++) { if (W[i * 4 + 1] < 0.004) continue; many++; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; for (const [a, b, r] of F) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l)); close = Math.min(close, Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - r); } } ok('roost: no twig where birds sit, where the lens comes or where a bird flies in', many > 5e4 && close > 0, `${many} corners, ${close}`); }
}
{
  const S = Poplar.SEATS, A = S.map(s => Poplar.at(s.s)), O = Poplar.ORIGIN; S.forEach((s, i) => { const a = A[i]; ok('roost: level where birds sit', Math.abs(Math.asin(a.along[1])) < 12.5 * Math.PI / 180, `${i}: ${Math.asin(a.along[1]) * 57.3}`); ok('roost: thin enough for their feet', a.radius > 0.0065 && a.radius < 0.0115, `${i}: ${a.radius}`); for (const d of [-0.03, 0.03]) ok('roost: no knot under their feet', Math.abs(Poplar.at(s.s + d).radius - a.radius) < 0.0012, `${i}`); for (let j = 0; j < i; j++) ok('roost: room for two birds', dist(a.at, A[j].at) > 0.17, `${j} ${i}: ${dist(a.at, A[j].at)}`); });
  ok('roost: one free seat for the hero and one for its mate beside it', near(dist(A[0].at, A[1].at), 0.27, 0.02), `${dist(A[0].at, A[1].at)}`); let free = 9; for (let x = 2014; x < 2021.05; x += 0.05) for (const b of Poplar.BOUGHS) for (let s = 0; s < b.c.L; s += 0.03) free = Math.min(free, dist(b.c.at(s).p, [x - O[0], 24.55 - O[1], 622 - O[2]]) + (b.i === 1 && x > 2020.7 ? 1 : 0)); ok('roost: nothing stands in the way of a lens from the west', free > 0.2, `${free}`);
  const s = S[0].s, r = new Roost({}), q = new Roost({}); r.birds([{ s, kg: 0.18, come: 100, leave: 120 }]); const sink = t => q.seat(s, t).at[1] - r.seat(s, t).at[1]; ok('roost: same second, same place', dist(r.seat(s, 101.3).at, r.seat(s, 101.3).at) === 0 && sink(99.9) === 0); let deep = 0, jump = 0, was = r.seat(s, 99.9).at; for (let t = 99.9; t < 104; t += 0.001) { deep = Math.max(deep, sink(t)); const a = r.seat(s, t).at; jump = Math.max(jump, dist(a, was)); was = a; }
  ok('roost: the branch gives way as the hero lands', deep > 0.025 && deep < 0.06, `${deep}`); ok('roost: and carries it', near(sink(108), 0.015, 0.002), `${sink(108)}`); ok('roost: without a jerk', jump < 0.0012, `${jump}`); ok('roost: at rest again after it has left', Math.abs(sink(126)) < 2e-4, `${sink(126)}`); ok('roost: its neighbours on other branches feel nothing', dist(r.seat(S[2].s, 100.2).at, q.seat(S[2].s, 100.2).at) === 0);
}
// ---- The leaves of the roost: every one hangs on its twig, out of the way of the birds, of the lens and of what the lens wants to see
{
  const { rows, n: many, ball } = crown(), O = Poplar.ORIGIN, unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, plus = (a, b, k) => a.map((x, i) => x + b[i] * k), to = (p, [a, b, r]) => { const d = b.map((x, i) => x - a[i]), l = d.reduce((s, x) => s + x * x, 0), t = Math.min(1, Math.max(0, p.reduce((s, x, i) => s + (x - a[i]) * d[i], 0) / (l || 1))); return dist(p, plus(a, d, t)) - r; };
  const birds = [...Poplar.SEATS, ...Poplar.MORE].map(s => { const a = Poplar.at(s.s).axis; return [plus(a, [0, 1, 0], 0.05), plus(a, [0, 1, 0], 0.16), 0.03]; }), lens = [[2013.5, 24.56, 622], [2021.05, 24.56, 622], 0].map((q, i) => i < 2 ? q.map((x, k) => x - O[k]) : q), eye = [2020.95, 24.57, 621.98].map((x, i) => x - O[i]); let inBird = 0, inLens = 9, before = 0, inView = 0, size = [9, 0];
  for (let i = 0; i < many; i++) { const q = rows.subarray(i * PER, (i + 1) * PER), P = [...q.slice(0, 3)], out = [...q.slice(4, 7)], way = unit(plus(out.map(x => x * (1 - q[11])), [0, -1, 0], q[11])), end = plus(plus(P, out, 0.55 * q[7]), way, 0.45 * q[7]), mid = plus(end, way, q[12] * 0.45), tip = plus(end, way, q[12]); size = [Math.min(size[0], q[12]), Math.max(size[1], q[12])]; for (const p of [end, mid, tip]) { if (birds.some(b => to(p, b) < 0)) inBird++; const d = to(p, lens); inLens = Math.min(inLens, d); if (p === mid && d < 0.55) before++; } const v = mid.map((x, k) => x - eye[k]), h = Math.atan2(v[0], -v[2]) * 57.3, up = Math.atan2(v[1], Math.hypot(v[0], v[2])) * 57.3; if (v[0] > 0.02 && h > 63 && h < 103 && up > -7 && up < 19) inView++; }
  ok('leaves: whole numbers', rows.every(Number.isFinite) && many > 3000 && many < 7000, `${many}`); ok('leaves: none where a bird sits', inBird === 0, `${inBird}`); ok('leaves: the way of the lens is free, some stand beside it', inLens > 0.22 && before > 8, `${inLens.toFixed(2)} ${before}`); ok('leaves: the lights behind the hero are free', inView === 0, `${inView}`); ok('leaves: as large as in life', size[0] > 0.025 && size[1] < 0.075, size.join()); ok('leaves: all in one ball', ball[1] < 4.2, `${ball[1]}`);
  const M = meshes(); ok('leaves: three meshes, each plainer', M.length === 3 && M.every((m, i) => !i || m.I.length < M[i - 1].I.length / 3) && M.every(m => m.I.every(x => x < m.G.length / 3))); ok('room for the flock', Poplar.MORE.length > 20 && Poplar.MORE.every(m => { const a = Poplar.at(m.s); return Math.abs(a.along[1]) < 0.51 && a.radius > 0.004 && a.radius < 0.02; }), `${Poplar.MORE.length}`);
}
}
if (workerData === 'bee') {
// ---- The flower heads: whole numbers, outsides out
for (const c of [0, 1, 2]) { const g = build(c, false); for (const k of ['P', 'N', 'U', 'K', 'B', 'I']) ok(`no holes in the numbers of head ${c}: ${k}`, g[k].every(Number.isFinite)); let top = 0; for (const i of g.I) if (i > top) top = i; ok('every corner is there', top < g.P.length / 3, `${top}`); }
// ---- A bee on the flower the film goes to: its bush as it stands in the city, the seat as the film asks for it
class Bed extends Blooms { constructor() { super({}, { flowers: [{ variant: 0, tint: [0.41, 0.31, 0.44], m: [-0.010904642367088525, -0.06686038908418983, -1.2977357679793589, 0, 0.11642130102265581, 1.2336463835811406, -0.06453671996766147, 0, 1.2937240303218402, -0.12232992056777847, -0.004568396689720161, 0, 93.30710411718465, 61.73819285541491, -78.89061662146077, 1] }] }); } shoots() { return this.sk ??= skeleton(22, { shoots: 44, heads: 3, R: 0.46, H: 0.72, cap: 0.9, upright: 0.85, spring: 7 }).S; } }
{
  const until = 1010, at = [93.692, 62.683, -78.687], way = u => 7 * (u - 0.25 * (1 - Math.exp(-u / 0.25))), path = t => { const u = Math.max(0, t - until); return [at[0] + 0.55 * way(u), at[1] + 0.012 + 0.10 * (1 - Math.exp(-u / 0.08)), at[2] + 0.83 * way(u) - 0.0025]; }, bee = (bed = new Bed(), kind = 'honey') => new Act(bed, { kind, seed: 7, load: 1, path, sit: { at, normal: [0.05, 0.57, -0.82], ahead: [0.126, 0.812, 0.569], until } });
  for (const kind of ['honey', 'bumble']) {
    const bed = new Bed(), b = bee(bed, kind), L = KINDS[kind].leg; ok('the seat lies where it was asked for', b.seat && b.seat.d < 0.001, `${b.seat?.d}`); let holes = 0, legs = 0, slips = 0, walks = 0, step = 0, was = null;
    for (let t = until - 7; t < until + 1.2; t += 0.004) { const q = b.at(t); if (!q || ![...q.C, ...q.A, ...q.M.flat()].every(Number.isFinite)) { holes++; continue; } if (t < until - 0.72) { walks++; if (q.M.miss > 0.2) slips++; } for (let i = 0; i < 6; i++) { const J = [0, 1, 2, 3, 4].map(k => q.M[20 + i * 6 + k].slice(9)); for (let k = 0; k < 4; k++) legs = Math.max(legs, Math.abs(dist(J[k], J[k + 1]) - L[i >> 1][k])); } if (was) step = Math.max(step, dist(was.C, q.C) / 0.004); was = q; }
    ok(`${kind}: no holes in the numbers`, holes === 0, `${holes}`); ok(`${kind}: its legs keep their length`, legs < 1e-9, `${legs}`); ok(`${kind}: its feet stay on the petal while it walks`, slips <= (kind === 'honey' ? 0 : walks * 0.01), `${slips} of ${walks} moments`); ok(`${kind}: it never jumps`, step < 8, `${step} m/s`);
    let off = 0; for (let t = until + 0.081; t < until + 1; t += 0.013) off = Math.max(off, dist(b.at(t).C, path(t))); ok(`${kind}: in the air it is on its way`, off < 1e-9, `${off}`); ok(`${kind}: it sits until its second`, dist(b.at(until - 0.001).C, b.at(until).C) < 0.0008 && b.at(until - 0.001).on && b.at(until + 0.2).air === 1, `${dist(b.at(until - 0.001).C, b.at(until).C)}`);
    const T = Array.from({ length: 60 }, (_, i) => until - 6 + i * 0.113), p = bee(new Bed(), kind), a = T.map(t => p.at(t)); b.leave(); let other = 0; const again = bee(new Bed(), kind); for (const i of [...T.keys()].reverse()) { const q = again.at(T[i]); other = Math.max(other, dist(q.C, a[i].C), ...q.M.map((m, k) => dist(m, a[i].M[k]))); } ok(`${kind}: same second, same bee`, other === 0, `${other}`);
    const e = new Bed(), free = bee(e, kind); free.leave(); const give = t => p.blooms.live(p.seat, t).p.map((x, i) => x - e.live(free.seat, t).p[i]), low = give(until - 1), size = Math.hypot(...low); ok(`${kind}: the petal gives way under it`, size > 0.0004 && size < 0.02 && low[1] < 0, `${size}`); ok(`${kind}: and swings back`, Math.hypot(...give(until + 2)) < 2e-5 && Array.from({ length: 60 }, (_, i) => give(until + i * 0.004)).some(d => d.reduce((s, x, i) => s + x * low[i], 0) < -0.2 * size * size), `${Math.hypot(...give(until + 2))}`);
  }
  const b = bee(); ok('its wings beat 230 times a second', near(b.wings(until + 1).beat - b.wings(until).beat, 230, 1e-6));
}
// ---- Leaves near the lens: each lies where the garden draws its plain one, and its mesh is sound
{
  const sheet = { uv: () => [0, 0], rect: () => [0, 0, 1, 1], by: {} }, { sk, g0 } = hydrangeaLods(sheet, { shoots: 44, heads: 3, R: 0.46, H: 0.72, cap: 0.9, upright: 0.85, spring: 7 }, 22), m = [0.9, 0.1, 0.8, 0, -0.1, 1.2, 0, 0, -0.8, 0, 0.9, 0, 93.3, 61.7, -78.9, 1], f = new Foliage({}, { flowers: [{ variant: 0, tint: [1, 1, 1], m }] }), b = f.bush(0), at = i => [0, 1, 2].map(k => m[k] * g0.P[i * 3] + m[4 + k] * g0.P[i * 3 + 1] + m[8 + k] * g0.P[i * 3 + 2] + m[12 + k]); let off = 0; b.L.forEach((_, k) => { off = Math.max(off, dist(at(k * 11), f.spot(b, k, 0, 0)), dist(at(k * 11 + 10), f.spot(b, k, 0, 1))); });
  ok('leaves near the lens lie where the plain ones do', b.L.length > 400 && off < 0.002, `${b.L.length} leaves, ${off} m`); ok('every shoot has its stem', b.S.length === sk.S.length && b.T.every(P => P.flat().every(Number.isFinite)));
  const way = [f.spot(b, 40, 0, 0.5), f.spot(b, 40, 0, 1)], out = f.clear(way, 0.05); ok('a leaf in the way of a camera is left out', out.leaves > 0 && f.left.get(0).rows[40] === 1 && f.gone.length >= out.leaves, JSON.stringify(out)); f.clear(null); ok('and comes back', f.left.size === 0 && f.gone.length === 0);
  for (let c = 0; c < Leaf.SORTS; c++) for (let l = 0; l < Leaf.LEVELS; l++) { const { A, B, I } = Leaf.mesh(c, l), n = A.length / 4; let wrong = 0, small = 0; for (let t = 0; t < I.length; t += 3) { const [p, q, s] = [I[t], I[t + 1], I[t + 2]], x = (A[q * 4] - A[p * 4]) * (A[s * 4 + 1] - A[p * 4 + 1]) - (A[q * 4 + 1] - A[p * 4 + 1]) * (A[s * 4] - A[p * 4]); if (A[p * 4 + 3] || A[q * 4 + 3] || A[s * 4 + 3]) continue; small++; if (x * B[p * 4 + 3] < -1e-7) wrong++; } ok(`leaf ${c}, level ${l}: whole numbers, corners there`, A.every(Number.isFinite) && I.every(i => i < n)); ok(`leaf ${c}, level ${l}: faces outwards`, wrong <= small * 0.01, `${wrong} of ${small}`); }
}
// ---- What a film takes out of the garden comes back when it is over
{
  const bed = new Bed(), S = Object.assign(new Small({ engine: {} }), { blooms: bed, foliage: new Foliage({}, { flowers: bed.plants }), bees: new Bees({}, bed), dew: new Dew({}, bed, {}) }), at = [93.692, 62.683, -78.687], sit = { at, normal: [0.05, 0.57, -0.82], ahead: [0.126, 0.812, 0.569], until: 1010 }, all = () => [S.foliage.gone.length, S.blooms.gone.length, S.dew.bare.length, S.blooms.sitting.size, S.bees.all.size];
  const ways = [[[93.6, 62.3, -78.6], [93.5, 62.1, -78.5]], [[93.2, 62.3, -79.2], [93.3, 62.1, -78.9]]].map(clear => S.flower({ at, clear })), one = S.foliage.gone.length, plain = S.flower({ at }), bee = S.bee({ kind: 'honey', seed: 7, load: 1, path: t => [at[0], at[1] + t - 1010, at[2]], sit }); ok('leaves and dew make room for a film', one > 0 && S.blooms.gone.length === one && S.dew.bare.length === 3 && S.blooms.sitting.size === 1, all().join());
  ways[1].remove(); const two = S.foliage.gone.length; ok('each way gives back its own leaves', two < one && two > 0, `${one} ${two}`); plain.remove(); ways[0].remove(); ways[0].remove(); bee.remove(); ok('nothing of it stays when the film is over', all().every(n => n === 0), all().join());
}
}
if (workerData === 'dew') {
// ---- Dew: every drop lies on its petal, none in another, and no more light comes out of one than falls on it
{
  const D = beads(2), k = D.length / NUMBERS, at = i => D.subarray(i * NUMBERS, (i + 1) * NUMBERS), by = new Map(); let off = 0, small = 1, big = 0, order = true, into = 0; for (const f of flowers(2).flowers) for (const p of f.petals) by.set(f.i * 4 + p.k, p);
  const rows = new Map(); for (let i = 0; i < k; i++) { const q = at(i), p = by.get(q[17] * 4 + q[16]), v = (q[13] - FOOT) / LONG, w = HALF * outline(v, p.c); if (!q[11]) off = Math.max(off, dist([q[0], q[1], q[2]], spot(p, w > 1e-4 ? q[12] / w : 0, v).p) * 100); small = Math.min(small, q[3]); big = Math.max(big, q[3]); if (i && q[3] > at(i - 1)[3] + 1e-9) order = false; const id = q[17] * 4 + q[16]; if (!rows.has(id)) rows.set(id, []); rows.get(id).push(i); }
  for (const L of rows.values()) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = at(L[a]), q = at(L[b]); if (p[3] < 0.0002 && q[3] < 0.0002) continue; if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 0.1 < 0.75 * (p[3] + q[3])) into++; }
  ok('dew: whole numbers', D.every(Number.isFinite) && k > 10000, `${k} drops`); ok('dew: every drop lies on its petal', off < 0.02, `${off} mm`); ok('dew: drops from under a tenth of a millimetre to three across, the large ones first', order && small > 3e-5 && big > 0.0012 && big < 0.0016, `${small} ${big}`); ok('dew: no drop stands in another', into <= k * 0.001, `${into}`);
  const G = glow(), cell = (GLOW.x1 - GLOW.x0) / GLOW.w * (2 * GLOW.y / GLOW.h); for (const j of [0, 5, 10]) { let sum = 0; for (let i = 0; i < GLOW.w * GLOW.h; i++) sum += (G[j * GLOW.w * GLOW.h + i] / 255) ** 2 * GLOW.most * cell; const falls = Math.PI * Math.hypot(sunOf(j)[2], 0.9 * sunOf(j)[0]); ok(`dew: light through a drop, sun ${j}`, sum < falls * 1.03 && sum > falls * 0.45, `${sum.toFixed(2)} of ${falls.toFixed(2)}`); }
  ok('dew: whole at half past seven, gone at ten, back before dawn', lost(7.42) === 0 && lost(10) > 2.1 && lost(12) > 2.1 && lost(4.99) < 0.05 && lost(23) > lost(2) && lost(21.95) > 2.1 && lost(8.6) > 0.1 && lost(8.6) < 1, [7.42, 8.6, 10, 21.95, 23, 2, 4.99].map(lost).join());
}
}
parentPort.postMessage({ n, bad });
