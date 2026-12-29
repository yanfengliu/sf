// node tools/bake/interiors/check-facings.mjs
// Both sides of a street door must follow the same hinge, including
// in a porch with a separate outward-opening grille. No world required.
import assert from 'node:assert/strict';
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
