// A recessed door should have a flush light on its soffit, clear
// of a moving gate. Exercise slanted walls and a shallow recess too.
import assert from 'node:assert/strict';
import { Face, Geo, MAT } from '../../../src/world/buildings/geo.js';
import { entry } from '../../../src/world/buildings/parts.js';

const st = {
  type: 10, doorKind: 0, doorCol: [50, 70, 90], porchCol: [80, 86, 100],
  trimCol: [120, 100, 100], stepCol: [155, 157, 151],
};
let count = 0;
for (const angle of [0, 0.47, 1.75, -2.48]) for (const r of [0.3, 0.4, 0.95, 1.25]) {
  for (const high of [2.067, 2.15, 2.62]) for (const gate of [false, true]) {
    const g = new Geo().begin(), wall = new Face(g, [0, 0], [3 * Math.cos(angle), 3 * Math.sin(angle)]);
    const floor = 1.1, y1 = floor + high;
    const op = { s0: 0.35, s1: 1.65, y0: -0.35, y1, gnd: 0, floor, r, doors: 1, seed: 127, gate };
    entry(wall, op, st, 0, () => 0.5);
    const y = [];
    for (let i = 0; i < g.n; i++) {
      if (g.col[4 * i + 3] !== MAT.LAMP) continue;
      const x = g.pos[3 * i], z = g.pos[3 * i + 2], d = x * wall.n[0] + z * wall.n[1];
      const along = x * wall.t[0] + z * wall.t[1];
      assert(d > -r && d < (gate ? -0.115 : 0));
      assert(Math.abs(along - 1) < 0.076);
      y.push(g.pos[3 * i + 1]);
    }
    assert.equal(y.length, 20);
    assert(Math.abs(Math.max(...y) - y1) < 0.0001);
    const depth = y1 - Math.min(...y);
    assert(depth >= 0.011 && depth <= 0.151);
    assert(Math.min(...y) - floor > 2.05);
    count++;
  }
}
console.log(count, 'flush lamps, no grille or door collisions');
