// node tools/heavy.mjs bake --gb 2 --as streets -- node tools/bake/yards/check-cage.mjs
// Replay actual court and gate runs with a level base to isolate the
// horizontal collision calculation from step and landing heights.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PerspectiveCamera } from 'three';
import { unpack } from '../pack.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { panels } from '../../../src/world/ground/fences.js';
import { barriers, guard } from '../../../src/world/ground/courtwalls.js';
import { Controls } from '../../../src/app/controls.js';

let sheets = 0, pieces = 0, nets = 0, total = 0, alice;
const level = { at: () => 99 };
for (const name of fs.readdirSync('public/world/sheets')) {
  const file = 'public/world/sheets/' + name + '/yard.bin';
  if (!fs.existsSync(file)) continue;
  const [r] = await unpack(fs.readFileSync(file)), box = boxOf(name);
  const y = Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, v.array]));
  const F = panels(y, level, box), data = barriers(F, box, 32768);
  if (!data) continue;
  sheets++; total += data.byteLength;
  if (name === 'J3') alice = data;
  for (let i = 0; i < data.length; i += 8) {
    const panel = data.subarray(i, i + 8), [x, z, tx, tz, L, , , h] = panel;
    pieces++; if (h < 1.2) nets++;
    const at = (u, v) => ({ x: x + tx * u - tz * v, z: z + tz * u + tx * v });
    for (const sign of [-1, 1]) {
      const q = at(L / 2, -2 * sign);
      assert(guard(panel, at(L / 2, 2 * sign), q, 99));
      const gap = (q.z - z) * tx - (q.x - x) * tz;
      assert(Math.abs(gap * sign - .39) < .0001);
      assert(!guard(panel, at(0, sign), at(L, sign), 99));
      assert(!guard(panel, at(L / 2, sign), at(L / 2, -sign), 99 + h + .2));
      assert(guard(panel, at(-.3, sign), at(-.3, -sign), 99));
      const end = at(L + .1, sign * .3);
      assert(guard(panel, at(L - .1, sign * .5), end, 99));
      assert(Math.hypot(end.x - x - tx * L, end.z - z - tz * L) >= .3899);
    }
  }
}
assert(alice && nets > 250 && pieces > nets);
console.log(sheets, 'sheets,', pieces, 'panels including', nets, 'net sections,', total, 'bytes across the city');

globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
class Replay extends Controls { listen() {} }
function run(x, z, dx, dz, sign, hz, fast, open) {
  const a = Math.hypot(dx, dz), nx = dx / a * sign, nz = dz / a * sign;
  const camera = new PerspectiveCamera(58, 1.6);
  camera.position.set(x - nx * 1.25, 100.68, z - nz * 1.25);
  camera.rotation.set(0, Math.atan2(-nx, -nz), 0, 'YXZ');
  const fences = { block: (p, q, y) => guard(alice, p, q, y) };
  const c = new Replay({ engine: { camera }, groundAt: level.at, sheets: { fences } });
  c.mode = 'walk';
  c.keys.add('KeyW');
  if (fast) c.keys.add('ShiftLeft');
  for (let j = 0; j < hz; j++) c.update(1 / hz);
  const end = camera.position, d = (end.x - x) * nx + (end.z - z) * nz;
  if (open) assert(d > .45, 'gate blocked at ' + d);
  else assert(d < -.34 && d > -.46, 'wrong separation ' + d);
  return d;
}
for (const [x, z, dx, dz, open] of [
  [-57, 15.8 - 17.4 * 8.2 / 54.4, 8.2, 54.4, false],
  [-34, 9.7, 8.2, 54.4, true],
  [-20.4, 5.3, -54.7, 8.9, true],
  [-57.4, -3.9, .15, 1, false]
]) for (const sign of [-1, 1]) for (const fast of [false, true]) {
  const distances = [60, 120, 240].map(hz => run(x, z, dx, dz, sign, hz, fast, open));
  assert(Math.max(...distances) - Math.min(...distances) < .005, 'inconsistent rates ' + distances);
}
console.log('Alice Marble divider, net and both gates passed walking and running in both directions at 60, 120 and 240 Hz.');
