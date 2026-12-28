// Replay a minute through each viewing area, on either side of the first
// streamed frame. Test the centre and entire length of each emitted step
// against the rail faces and kerb in src/world/assets/landmarks/bridges.js.
//   node tools/life/bridge-edge.mjs --dir public/world/life --days 179,190
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args } from './open.mjs';
import { Stream, PIECE } from '../../src/world/life/stream.js';
import { M } from '../../src/world/life/styles.js';
import { unpack } from '../bake/pack.mjs';

const dir = args.dir ?? 'public/world/life', days = String(args.days ?? '179,190');
const read = file => unpack(fs.readFileSync(path.join(dir, file + '.bin')));
const X = -5144.5, Z = -1358.2, L = Math.hypot(-5269.8 - X, -2632.2 - Z);
const u = (-5269.8 - X) / L, v = (-2632.2 - Z) / L;
const views = { fort: [-393, 12, 58], tower: [0, 20, 37], middle: [600, 12, 133], north: [1280.1, 19, 37] };
const net = await read('E2/net');

function edge(s, t) {
  // Free space is outside the shaft, inside the rail and clear of the
  // kerb. Across the corner the nearest part can be the very tip.
  const along = Math.min(Math.abs(s), Math.abs(s - 1280.1));
  const corner = (a, b) => a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
  return Math.min(21.24 - t, t - 10.2, corner(10.88 - along, 13.33 - t), corner(along - 5.95, t - 17.65));
}
function examine(row, view, a, i) {
  const [centre, , reach] = view;
  const x = a[i + 2] - X, z = a[i + 3] - Z, y = a[i + 4];
  const s = x * u + z * v, t = -x * v + z * u;
  if (Math.abs(s - centre) > reach || t < 7.5 || !(y > 61 && y < 79 || a[i + 8] > 61 && a[i + 8] < 79)) return;
  const dx = a[i + 6] - X - x, dz = a[i + 7] - Z - z;
  const length = Math.hypot(dx, dz), rise = dx * u + dz * v, side = -dx * v + dz * u;
  // Two centimetres at most between probes, hence at most one centimetre
  // to the nearest probe anywhere along the emitted line segment.
  const steps = Math.max(1, Math.ceil(length / .02));
  let low = Infinity;
  for (let j = 0; j <= steps; j++) low = Math.min(low, edge(s + j / steps * rise, t + j / steps * side));
  if (row.low > low) {
    row.low = low;
    row.where = [s, t, s + rise, t + side].map(x => +x.toFixed(3));
  }
  if (!Number.isFinite(y + a[i + 8]) || Math.abs(a[i + 8] - y) > length * .15 + .1) row.height++;
  if (low < .26) row.touch++;
  if (low < 0) row.outside++;
  if (a[i + 1] === M.walk) row.walk++;
  else row.rest++;
  row.fast += length / (a[i + 9] - a[i + 5]) > 3.5;
}

for (const day of days.split(',').map(Number)) {
  assert.ok(day === 179 || day === 190);
  const folk = await read('folk/' + day), report = {};
  for (const [name, view] of Object.entries(views)) {
    const [offset, width] = view, x = X + offset * u - width * v, z = Z + offset * v + width * u;
    const row = report[name] = { low: Infinity, walk: 0, rest: 0, outside: 0, touch: 0, height: 0, fast: 0 };
    for (let h = 3; h <= 15; h++) {
      const hours = await read('E2/' + day + '/' + h), T = (h + .5) * 3600;
      for (const shift of [0, 1.32, -1]) {
        const stream = new Stream({ reach: 165, most: 1200 });
        const add = () => {
          stream.addFolk(folk);
          stream.addNet('E2', net);
          stream.addHour('E2', h, hours);
        };
        const at = T - Math.max(shift, 0);
        stream.zero = at;
        if (shift < 0) add();
        stream.jump(at, x, z);
        if (shift >= 0) { stream.step(at, x, z); add(); }
        for (let now = at; now <= T + 60; now += .5) {
          const { n, pieces } = stream.step(now, x, z);
          for (let i = 0; i < n * PIECE; i += PIECE) examine(row, view, pieces, i);
        }
      }
    }
    if (row.walk + row.rest) console.log(day, name, row.walk, 'walking pieces,', row.rest, 'other pieces,', row.height, 'height errors,', row.outside, 'outside,', row.touch,
      'under 26 cm, closest', row.low.toFixed(3), 'm,', row.fast, 'fast pieces', row.where?.join(', '));
  }
  for (const [name, row] of Object.entries(report)) {
    if (name !== 'north') assert.ok(row.walk > 0 && row.rest > 0, 'empty viewing place ' + name);
    assert.equal(row.touch, 0, 'too close to a rail at ' + name);
    assert.equal(row.height, 0, 'missing or steep step at ' + name);
    assert.equal(row.fast, 0, 'unexpected step speed at ' + name);
  }
}
