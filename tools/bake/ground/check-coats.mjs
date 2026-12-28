// node tools/heavy.mjs bake --as lead --gb 2 -- node tools/bake/ground/check-coats.mjs
// Check the visible colour against the order of the source polygons.
// Work before clipping to streets so a missing yard cannot mask a tie.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { coats, within } from '../../../src/world/ground/outlines.js';
import { visibleCoats } from '../../../src/world/ground/coats.js';
import { FINE, TURN } from '../../../src/world/ground/yards.js';

function shape(r, more = []) {
  const x = r.map(p => p[0]), z = r.map(p => p[1]);
  return { rings: [r, ...more], x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z) };
}
let sheets = 0, courts = 0, samples = 0;
function verify(name, C) {
  const mesh = [];
  visibleCoats(C, (p, source) => {
    let area = 0;
    for (let i = 1; i + 1 < p.length; i++) {
      const [x, z] = p[0], a = p[i], b = p[i + 1];
      area += (a[0] - x) * (b[1] - z) - (a[1] - z) * (b[0] - x);
    }
    assert(Number.isFinite(area) && area >= -1e-7);
    if (area > 1e-7) mesh.push({ ...shape(p), source });
  });
  function sample(x, z) {
    let expected;
    for (const q of C) if ((!expected?.field || q.field) && within(q, x, z)) expected = q;
    let actual;
    for (const q of mesh) if (within(q, x, z)) {
      assert(!actual, name + ' double paint at ' + [x, z]);
      actual = q.source;
    }
    assert(actual === expected, name + ' wrong colour at ' + [x, z]);
    samples++;
  }
  for (const { rings: [p] } of mesh) {
    let x = 0, z = 0;
    for (const q of p) { x += q[0]; z += q[1]; }
    sample(x / p.length, z / p.length);
  }
  return sample;
}

// Two crossing strips with no corner in the other, a hole revealing
// both colours, four paint layers and a late path over a raised field.
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const test = verify('crossing', [
  shape(box(0, 3, 10, 7)), shape([...box(2, 0, 6, 10).reverse(), [2, 10]]),
  shape(box(1, 1, 9, 9), [box(3, 2, 7, 6)]), shape(box(1, 5, 4, 9)),
  { ...shape(box(5, 7, 8, 10)), field: true }, shape(box(1, 7.8, 9, 8.2)),
]);
for (let i = 0; i < 111; i++) for (let j = 0; j < 111; j++) test((i - .74) / 10, (j - .29) / 10);

for (const name of fs.readdirSync(path.join(OUT, 'sheets'))) {
  const file = path.join(OUT, 'sheets', name, 'yard.bin');
  if (!fs.existsSync(file)) continue;
  const [row] = await unpack(fs.readFileSync(file)), box = boxOf(name);
  const Y = Object.fromEntries(Object.entries(row.data).map(([k, v]) => [k, v.array]));
  const sample = verify(name, coats(Y, box));
  sheets++;
  for (let j = 0; j < Y.ck.length; j++) {
    const k = j * 5, x = box[0] + Y.ca[k] / FINE, z = box[1] + Y.ca[k + 1] / FINE;
    const angle = Y.ca[k + 2] / TURN, u = Math.cos(angle), v = Math.sin(angle);
    // Cross both baselines and sidelines into the surrounding paint.
    for (let i = -7; i <= 7; i++) for (let t = -6; t <= 6; t++) {
      const a = (i + .31) / 10 * Y.ca[k + 3] / FINE, b = (t + .051) / 9 * Y.ca[k + 4] / FINE;
      sample(x + u * a - v * b, z + v * a + u * b);
    }
    courts++;
  }
}
assert(courts > 0);
console.log({ sheets, courts, samples });
