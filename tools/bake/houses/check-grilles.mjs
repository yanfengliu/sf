// node tools/bake/houses/check-grilles.mjs
// The grille is measured on the real, marked vertices of both meshes.
// The hinges stay on the sill survey even when the panel is set behind them.
import assert from 'node:assert/strict';
import { Face, Geo, MAT } from '../../../src/world/buildings/geo.js';
import { entry, riseOf } from '../../../src/world/buildings/parts.js';
import { archway } from '../../../src/world/buildings/fronts.js';
import { doorsOf } from '../../../src/world/buildings/doors.js';

function opening(w, height, porch, lod) {
  const g = new Geo(), F = new Face(g, [0, 0], [w, 0]), col = [100, 90, 70];
  const op = { doors: 1, seed: 1, gate: true, porch, s0: 0, s1: w, y0: -0.4, y1: height, gnd: -0.05, floor: 0, r: 1.38 };
  const st = { type: 1, baseCol: col, baseMat: MAT.STONE, trimCol: col, doorCol: col, porchCol: col };
  const arch = porch !== 'recess', shape = w > 1.7 ? 'seg' : 'round';
  g.open = [];
  entry(F, op, st, lod, () => 0.5);
  if (arch) archway({ st, sd: 1, lod, g }, F, op, shape, true);
  const { gate } = doorsOf({ o: [0, 0], a: 0, y: 0 }, g.open)[0];
  const { pos: P, nor: N, col: C, idx: I } = g.finish([0, 0], 0, 0);
  const spring = height - (arch ? riseOf(shape, w, height - op.gnd) : 0);
  assert(Math.abs(gate.a[1] - 0.1) < 1e-6 && Math.abs(gate.b[0] - w) < 1e-6);
  assert(gate.y1 <= spring - 0.039);
  const half = w / gate.leaves;
  const leaves = Array.from({ length: gate.leaves }, () => ({ r: 0, side: 0, top: 0 }));
  let fan = false;
  for (let i = 0; i < P.length / 3; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], mark = N[4 * i + 3];
    if (mark >= 0) {
      if (y > 0.4 && z < 0.35 && C[4 * i + 3] === MAT.METAL) {
        assert(z > 0.15 && y > 2.10 && y > gate.y1);
        fan = true;
      }
      continue;
    }
    if (z > 0.24) continue; // the house door behind the grille
    const j = (-mark) & 1, q = leaves[j];
    const u = j ? w - x : x, v = z - gate.a[1];
    // Distance along the opening is u cos(a) + v sin(a). It is
    // bounded below by min(u,v) and above by the radius at every angle.
    assert(u > 0.004 && v > 0.004 && y >= gate.y0 - 1e-5);
    q.r = Math.max(q.r, Math.hypot(u, v));
    q.side = Math.max(q.side, u * Math.cos(1.5) + v * Math.sin(1.5));
    q.top = Math.max(q.top, y);
  }
  for (const q of leaves) {
    assert(q.r < half - 0.004 && w / 2 - q.side > 0.4);
    assert(Math.abs(q.top - gate.y1) < 1e-5);
  }
  assert.equal(fan, arch && height > 2.5);
  // Check the low points of the actual arch in a half-metre corridor,
  // including the edges that cut across it with both vertices outside.
  for (let i = 0; i < I.length; i += 3) {
    if (N[4 * I[i] + 3] < 0) continue;
    const p = [I[i], I[i + 1], I[i + 2]].map(k => [P[3 * k], P[3 * k + 1], P[3 * k + 2]]);
    if (p.every(o => o[2] > 0.35) || p.every(o => o[1] < 0.4)) continue;
    for (let j = 0; j < 3; j++) {
      const a = p[j], b = p[(j + 1) % 3];
      if (Math.abs(a[0] - w / 2) <= 0.25) assert(a[1] > 2);
      for (const x of [w / 2 - 0.25, w / 2 + 0.25]) {
        const t = (x - a[0]) / (b[0] - a[0]);
        if (t > 0 && t < 1) assert(a[1] + (b[1] - a[1]) * t > 2);
      }
    }
  }
  return leaves.length;
}

let count = 0, panels = 0;
for (const lod of [0, 1]) for (const width of [1.05, 1.22, 1.32, 1.35, 1.351, 1.69, 1.7, 1.701, 1.95, 2.3])
  for (const height of [2.1, 2.24, 2.6]) for (const porch of ['recess', width === 1.22 ? 'tunnel' : 'arch']) {
    panels += opening(width, height, porch, lod);
    count++;
  }
console.log(count, 'openings,', panels, 'panels clear through the swing');
