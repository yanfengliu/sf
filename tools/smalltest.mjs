// node tools/smalltest.mjs        the smallest things of the city, without a browser: src/world/assets/garden/small.js and the parrots' branch, src/world/assets/trees/perch.js
import * as THREE from 'three';
import { frame } from '../src/engine/materials.js';
import { grow } from '../src/world/assets/trees/species.js';
import { Perch } from '../src/world/assets/trees/perch.js';
import { LIMB, ORIGIN, SEATS, TREE, branch, main, seat, thick } from '../src/world/assets/trees/perch/grow.js';
import { gust, limbAt, leanAt, vnoise } from '../src/world/assets/garden/small/air.js';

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
console.log(`${bad ? 'smalltest: ' + bad + ' of ' + n + ' checks failed' : 'smalltest: ' + n + ' checks passed'} in ${Math.round(performance.now() - t0)} ms`); process.exit(bad ? 1 : 0);
