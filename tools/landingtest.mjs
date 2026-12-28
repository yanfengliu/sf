// Walk the space between the wall and a raised flight at every detail level.
// node tools/landingtest.mjs
import assert from 'node:assert/strict';
import { Face, Geo, MAT } from '../src/world/buildings/geo.js';
import { landing, portico, stairs } from '../src/world/buildings/fronts.js';

let checks = 0;
for (const p of [0.55, 0.93, 1.15]) for (const kind of ['edwardian', 'mid', 'portico']) {
  for (const lod of [0, 1, 2]) for (const iron of [false, true]) {
    const g = new Geo(), F = new Face(g, [0, 0], [4, 0]);
    const grey = [165, 150, 155];
    const st = {
      kind, stepCol: grey, trimCol: grey, baseCol: grey, baseMat: MAT.STUCCO,
      wallCol: grey, wallMat: MAT.SIDING, railCol: grey, railIron: iron,
    };
    const h = {
      s0: 1.15, s1: 2.85, floor: 3, y0: 2.98, y1: 5.62, foot: -0.6, gnd: 3,
      steps: { d0: p, d1: p + 4.59, y0: 0, y1: 3 }, stair: { d0: 0 },
    };
    const K = { g, st, sd: 22, lod };
    stairs(K, F, h.s0 - 0.12, h.s1 + 0.12, p, p + 4.59, 0, 3, { solid: kind !== 'edwardian' });
    if (kind === 'portico') portico(K, F, h, p, { foot: h.foot });
    else landing(K, F, h, p, h.foot);
    const { pos: P, idx: I, nor: N } = g.finish([0, 0], 0, 0);
    assert(P.every(Number.isFinite));
    assert(I.every(i => i * 3 < P.length));
    // Probe just to each side of the joint, below the porch roof.
    for (const u of [1.2, 2, 2.8]) for (const d of [0.002, p / 2, p - 0.002, p + 0.002]) {
      const heights = [];
      for (let i = 0; i < I.length; i += 3) {
        if (N[I[i] * 4 + 1] <= 60) continue;
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
        const x = u - P[a], z = -d - P[a + 2];
        const l = P[b] - P[a], m = P[b + 2] - P[a + 2];
        const r = P[c] - P[a], s = P[c + 2] - P[a + 2];
        const det = l * s - m * r;
        assert(Math.abs(det) > 1e-8);
        const f = (x * s - z * r) / det, j = (z * l - x * m) / det;
        if (f < -1e-6 || j < -1e-6 || f + j > 1.000001) continue;
        heights.push(P[a + 1] * (1 - f - j) + f * P[b + 1] + j * P[c + 1]);
      }
      const top = Math.max(...heights.filter(y => y < h.floor + 0.5));
      assert(Math.abs(top - h.floor) < 0.003, [kind, lod, p, u, d, top]);
      checks++;
    }
  }
}
console.log(checks, 'points across landings and stair heads passed.');
