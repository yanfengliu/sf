// node tools/bake/interiors/check-facings.mjs
// Both sides of a street door must follow the same hinge, including
// in a porch with a separate outward-opening grille. No world required.
import assert from 'node:assert/strict';
import { doorWait } from '../../../src/world/interiors/enter.js';
import { Face, Geo, MAT } from '../../../src/world/buildings/geo.js';
import { entry } from '../../../src/world/buildings/parts.js';
import { doorsOf, leavesOf } from '../../../src/world/buildings/doors.js';
import { Doors } from '../../../src/world/buildings/swing.js';
import { Hinges, hinges } from '../../../src/world/interiors/hinges.js';

let checked = 0;
for (const out of [0, 1]) for (const hinge of [0, 1]) for (const leaves of [1, 2]) for (const grille of [false, true]) {
  const street = new Doors(), b = leaves * 0.9;
  const gate = grille ? { a: [-0.1, 1.05], b: [b + 0.1, 1.05], y0: 13.05, y1: 15.5, leaves } : null;
  street.come('t1', { town: 1 }, [{ no: 12, kind: 'home', a: [0, 0], b: [b, 0], n: [0, 1], w: b, y0: 13, y1: 15.1, out, hinge, leaves, gate }]);
  const d = street.all[0];
  const hung = d.parts.slice(0, leaves).map(([x, z], k) => ({ door: 23, mark: 41 + k, x, z, y0: 13, y1: 15.1 }));
  const h = { doors: new Map([[12, 23]]), rooms: new Map([[0, { slot: 1, hung }]]) };
  const H = new Hinges({ stock: { of: () => 1 }, houses: new Map([[1, h]]) }, street);
  for (const target of [1, 0]) {
    assert(street.open(d, target));
    for (let i = 0; i < 29; i++) {
      const before = d.open;
      street.update(0.05);
      H.update(0.05);
      assert.equal(hinges.uHungs.value, street.open_.size * leaves);
      for (let k = 0; k < hinges.uHungs.value; k++) {
        const row = hinges.uHung.value.subarray(k * 12);
        const [x, z, turn, , dx, dz] = d.parts[k];
        assert.equal(row[8], 41 + k);
        for (const [j, value] of [x, z, turn * d.open, turn * (i || !target ? before : d.open), dx, dz, 13, 15.1].entries()) {
          assert(Math.abs(row[j] - value) < 1e-5, 'Door facings disagree');
        }
        checked++;
      }
    }
  }
}
console.log(checked, 'matching inner and outer leaf poses');

// Narrow shared hall. At the side is a 680 mm bathroom opening with
// four folding panels. Its entire motion, handles included, stays
// within one quarter-width plus 23 mm of its track. The street door
// must clear that envelope at every angle, as well as both jambs.
let pivots = 0;
for (const lod of [0, 1]) for (const span of [1.06, 1.11]) for (const depth of [.11, .22, .5]) {
  const g = new Geo(), F = new Face(g, [0, 0], [span, 0]), col = [105, 90, 75];
  g.open = [];
  entry(F, { s0: 0, s1: span, y0: -.4, y1: 2.7, floor: 0, gnd: -.05, r: .3, doors: 1, seed: 5 },
    { type: 1, baseMat: MAT.STONE, baseCol: col, trimCol: col, porchCol: col, doorCol: col, doorKind: 2 }, lod, () => .5);
  const d = doorsOf({ o: [0, 0], a: 0, y: 0 }, g.open)[0], { pos, nor } = g.finish([0, 0], 0, 0);
  const [x, z, angle] = leavesOf(d, 1.5)[0], [left, back] = d.a, w = d.w;
  const wait = doorWait({ toPlan: (x, z) => [x, z] }, { at: [span / 2, back + depth], n: [0, 1] },
    { ...d, x: span / 2, z: back });
  assert(Math.abs(wait.plane - depth) < 1e-6 && Math.abs(x - left - .018) < 1e-6 && Math.abs(z - back - .038) < 1e-6);
  const shape = [];
  for (let i = 0; i < pos.length / 3; i++) if (nor[i * 4 + 3] < 0) shape.push([pos[i * 3] - x, pos[i * 3 + 2] - z]);
  assert(shape.length && angle > 0);
  // Include the back face of the leaf and the inner knob.
  for (const [l, r, top, bottom] of [[.003, w - .003, .001, .037], [w - .095, w - .041, -.06, .098]])
    for (const u of [l, r]) for (const v of [top, bottom]) shape.push([left + u - x, back + v - z]);
  const steps = 500, pad = Math.max(...shape.map(p => Math.hypot(...p))) * angle / (2 * steps);
  const bath = -.26 + .68 / 4 + .023, body = .24;
  // pad bounds the motion between consecutive checks, including the
  // first and last samples. No dependence on the other door's timing.
  for (let k = 0; k <= steps; k++) {
    const c = Math.cos(angle * k / steps), s = Math.sin(angle * k / steps);
    for (const [u, v] of shape) {
      const a = x - left + u * c - v * s, b = z - back + u * s + v * c;
      assert(a > Math.max(-d.pin.gap, bath) + pad && a < w + d.pin.gap - pad);
      assert(b + wait.outside > body + pad && wait.inside - b > body + pad);
      if (k === steps) assert(w / 2 - a > body + 2 * pad * steps * (1 - wait.ready));
    }
  }
  pivots++;
}
console.log(pivots, 'swept entrance and bathroom clearances');
