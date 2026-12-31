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
import { GAME, paintCourts } from '../../../src/world/ground/tennis.js';
import { COURT, FINE, TURN } from '../../../src/world/ground/yards.js';

function shape(r, more = []) {
  const x = r.map(p => p[0]), z = r.map(p => p[1]);
  return { rings: [r, ...more], x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z) };
}
let sheets = 0, courts = 0, samples = 0, tennis = 0, games = 0, onTop = 0, marks = 0;
function verify(name, C, Y, box) {
  const mesh = []; let inked;
  const draw = (p, source, court) => {
    let area = 0;
    for (let i = 1; i + 1 < p.length; i++) {
      const [x, z] = p[0], a = p[i], b = p[i + 1];
      area += (a[0] - x) * (b[1] - z) - (a[1] - z) * (b[0] - x);
    }
    assert(Number.isFinite(area) && area >= -1e-7);
    if (area > 1e-7) mesh.push({ ...shape(p), source, court });
  };
  if (Y) inked = paintCourts(Y, box, C, draw);
  else visibleCoats(C, draw);
  sample.inked = inked;
  function sample(x, z) {
    let expected;
    for (const q of C) if ((!expected?.field || q.field) && within(q, x, z)) expected = q;
    let actual;
    for (const q of mesh) if (within(q, x, z)) {
      assert(!actual, name + ' double paint at ' + [x, z]);
      actual = q;
    }
    assert((actual?.source.tennis ? undefined : actual?.source) === expected, name + ' wrong colour at ' + [x, z]);
    samples++;
    return actual?.court;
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

// One baseline crosses two colours, the other is beyond the paint.
// A hole in the coloured coat must still show the same court lines.
for (const code of [COURT.SINGLES, COURT.TENNIS]) {
  const court = verify('baseline', [shape(box(-15, -8, 6, 8), [box(-4, -2, 4, 2)]), shape(box(-16, -7, -9, 1))],
    { ck: [code], ca: [0, 0, 0, 24 * FINE, 10 * FINE] }, [0, 0]);
  for (const [x, z] of [[-12, -2], [-12, 3], [12, .4], [-2, 0], [6.02, 5.01]]) {
    assert.equal(court(x, z)?.w, code === COURT.SINGLES ? -5 : 5);
  }
  assert.equal(court(-13, 3), undefined);
}

for (const name of fs.readdirSync(path.join(OUT, 'sheets'))) {
  const file = path.join(OUT, 'sheets', name, 'yard.bin');
  if (!fs.existsSync(file)) continue;
  const [row] = await unpack(fs.readFileSync(file)), box = boxOf(name);
  const Y = Object.fromEntries(Object.entries(row.data).map(([k, v]) => [k, v.array]));
  const sample = verify(name, coats(Y, box), Y, box);
  sheets++;
  for (let j = 0; j < Y.ck.length; j++) {
    const k = j * 5, x = box[0] + Y.ca[k] / FINE, z = box[1] + Y.ca[k + 1] / FINE;
    const angle = Y.ca[k + 2] / TURN, u = Math.cos(angle), v = Math.sin(angle);
    // Cross both baselines and sidelines into the surrounding paint.
    for (let i = -7; i <= 7; i++) for (let t = -6; t <= 6; t++) {
      const a = (i + .31) / 10 * Y.ca[k + 3] / FINE, b = (t + .051) / 9 * Y.ca[k + 4] / FINE;
      sample(x + u * a - v * b, z + v * a + u * b);
    }
    if (Y.ck[j] === COURT.SINGLES || Y.ck[j] === COURT.TENNIS) {
      const half = Y.ca[k + 3] / (2 * FINE), width = Y.ca[k + 4] / (2 * FINE);
      const one = Y.ck[j] === COURT.SINGLES, service = 6.4 * half / 11.885;
      const inner = one ? width : width - 1.37 * half / 11.885;
      function mark(a, b) {
        const q = sample(x + u * a - v * b, z + v * a + u * b);
        assert.ok(q && q.x === x && q.z === z, name + ' line at ' + [a, b] + ' lost its court');
        assert.equal(q.h, half); assert.equal(q.w, one ? -width : width);
        assert.equal(q.dx, u); assert.equal(q.dz, v);
        marks++;
      }
      for (const end of [-1, 1]) {
        for (let n = -10; n <= 10; n++) {
          const t = n / 10;
          mark(end * half, t * width); mark(t * half, end * width);
          mark(end * service, t * inner); mark(t * service, 0);
          if (!one) mark(t * half, end * inner);
        }
        mark(end * (half - .06), 0);
      }
      tennis++;
    } else if (sample.inked.has(j)) {
      // The other games: outline and both middle lines carry their own
      // frame and their own game, right to the outer edge of the line.
      const half = Y.ca[k + 3] / (2 * FINE), width = Y.ca[k + 4] / (2 * FINE), game = GAME[Y.ck[j]];
      for (let n = -10; n <= 10; n++) for (const [a, b] of [[half + .02, 0], [-half - .02, 0], [0, 0]].flatMap(([e]) => [[e, n / 10 * width], [n / 10 * half, e && Math.sign(e) * (width + .02)]])) {
        const q = sample(x + u * a - v * b, z + v * a + u * b);
        assert.ok(q && q.x === x && q.z === z && q.game === game, name + ' line of game ' + game + ' at ' + [a, b] + ' lost its court');
        assert.ok(q.h === half && q.w === width && q.dx === u && q.dz === v);
        marks++;
      }
      games++;
    } else if (GAME[Y.ck[j]]) onTop++;
    courts++;
  }
}
assert(courts > 0);
assert(tennis > 0);
assert(games > 9 * onTop, 'most courts get their lines from the surface');
console.log({ sheets, courts, samples, tennis, games, onTop, marks });
