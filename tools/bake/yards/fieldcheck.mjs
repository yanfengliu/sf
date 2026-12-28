// Exercise the same edge clipping, grass exclusion and goal meshes as the page.
//   node tools/heavy.mjs bake --as lead --gb 4 -- node tools/bake/yards/fieldcheck.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { OUT } from '../../build/geo.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { factsOf } from '../ground/read.mjs';
import { pitches } from './fields.mjs';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { CITY_SOUTH, PLACE } from '../../../src/world/ground/facts.js';
import { grow, Out } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { lots } from '../../../src/world/ground/lots.js';
import { fields } from '../../../src/world/ground/fields.js';
import { coats, gridirons, within } from '../../../src/world/ground/outlines.js';
import { PARTS } from '../../../src/world/play/kit.js';

const hand = await hands(), all = new Set();
let tested = 0, marks = 0, beyond = 0;
for (const sheet of new Set(pitches.flatMap(p => p[1]))) {
  const box = boxOf(sheet), ground = await factsOf(sheet);
  const { lay: T } = grow(ground, box, hand.of(sheet)), lay = new Lay(T.P, T.I, T.K, box);
  const [yard] = await unpack(fs.readFileSync(path.join(OUT, 'sheets', sheet, 'yard.bin')));
  const Y = Object.fromEntries(Object.entries(yard.data).map(([k, v]) => [k, v.array]));
  const C = coats(Y, box), turf = C.filter(c => c.field);
  for (const { x, z, dx, dz, scale } of gridirons(Y, C)) {
    all.add(x + ',' + z);
    for (let u = -54.5; u <= 54.5; u++) for (let v = -24; v <= 24; v++) {
      const X = x + scale * (u * dx - v * dz), Z = z + scale * (u * dz + v * dx);
      if (sheetAt(X, Z) !== sheet) continue;
      assert(turf.some(c => within(c, X, Z)), 'Grass through field in ' + sheet);
      tested++;
    }
  }
  const south = Y.bend && new Lay(Float32Array.from(Y.bend, (v, i) => i % 3 === 1 ? v / 20 : v),
    Y.bendI, new Uint8Array(Y.bendI.length / 3).fill(PLACE.LOT), box);
  fields(Y, C, (x, z) => {
    if (sheetAt(x, z) !== sheet) return;
    const g = z < CITY_SOUTH ? lay : south;
    assert(g && g.find(x, z, k => k === PLACE.GREEN || k === PLACE.LOT) >= 0, 'Missing line in ' + sheet);
    marks++;
  }, () => {});
  const O = new Out();
  lots(Y, { O, lay, box, PLACE });
  for (let i = 0; i < O.i; i++) {
    const j = O.I[i] * 3, x = O.P[j], y = O.P[j + 1], z = O.P[j + 2];
    assert(Number.isFinite(x + y + z));
    if (z <= CITY_SOUTH) continue;
    const h = south.at(x, z);
    assert(h !== null && y >= h && y - h < 0.0057, 'Paint detached from the south bend');
    beyond++;
  }
}
assert.equal(all.size, pitches.length);
assert.equal(tested, pitches.length * 110 * 49);
assert(marks > 0 && beyond > 0);
console.log(all.size, 'fields,', tested, 'surface samples,', marks, 'mark centres,', beyond, 'corners on the regional ground');

const { goals } = JSON.parse(fs.readFileSync(path.join(OUT, 'play.json')));
assert.equal(goals.length, 2 * all.size);
for (let i = 0; i < goals.length; i++) {
  const [x, , z, a] = goals[i], [u, , v] = goals[i ^ 1], span = Math.hypot(u - x, v - z);
  assert(span > 99 && span <= 110 && Math.abs(span - (u - x) * Math.sin(a) - (v - z) * Math.cos(a)) < 1e-5);
}
for (const name of ['upright', 'upright-far', 'compact', 'compact-far']) {
  const mesh = PARTS.find(([n]) => n === name)[1](), P = Float32Array.from(mesh.P);
  for (let i = 0; i < P.length; i += 3) assert(Math.hypot(P[i], P[i + 1] - 4.5, P[i + 2]) < 6.1);
  for (let j = 0; j < mesh.I.length; j += 3) {
    const [a, b, c] = mesh.I.slice(j, j + 3).map(k => k * 3);
    const u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]);
    const normal = [0, 1, 2].map(k => {
      const l = (k + 1) % 3, m = (k + 2) % 3;
      return u[l] * v[m] - u[m] * v[l];
    });
    assert(normal.reduce((t, x, k) => t + x * mesh.N[a + k], 0) > 1e-8, name + ' winding or area');
  }
}
console.log(goals.length, 'goals facing the field, both meshes within their drawing bounds');
