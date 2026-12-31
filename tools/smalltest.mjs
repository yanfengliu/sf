// node tools/smalltest.mjs        the smallest things of the city, without a browser: src/world/assets/garden/small.js and the parrots' branch, src/world/assets/trees/perch.js
import * as THREE from 'three';
import { frame } from '../src/engine/materials.js';
import { grow } from '../src/world/assets/trees/species.js';
import { Perch } from '../src/world/assets/trees/perch.js';
import { LIMB, ORIGIN, SEATS, TREE, branch, main, seat, thick } from '../src/world/assets/trees/perch/grow.js';
import { gust, limbAt, leanAt, vnoise } from '../src/world/assets/garden/small/air.js';
import { skeleton } from '../src/world/assets/garden/hydrangea.js';
import { head as build } from '../src/world/assets/garden/small/flower.js';
import { Blooms } from '../src/world/assets/garden/small/blooms.js';
import { Act } from '../src/world/assets/garden/small/bee/act.js';
import { KINDS } from '../src/world/assets/garden/small/bee/shape.js';

let n = 0, bad = 0; const ok = (what, good, more = '') => { n++; if (!good) { bad++; console.log('FAIL', what, more); } }, near = (a, b, e) => Math.abs(a - b) <= e, dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), t0 = performance.now();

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
console.log(`${bad ? 'smalltest: ' + bad + ' of ' + n + ' checks failed' : 'smalltest: ' + n + ' checks passed'} in ${Math.round(performance.now() - t0)} ms`); process.exit(bad ? 1 : 0);
