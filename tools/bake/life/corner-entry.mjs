// Fit a moved entrance on the original walk, retaining the encoded share.
// Run on both matching files after changing this corner house.
//   node tools/bake/life/corner-entry.mjs --out <new directory>
import assert from 'node:assert/strict';
import { entry, run } from './entry-fit.mjs';
import { frontColumns, STOP } from './doors.mjs';

const sheet = 'D8';
export function fit(stage, parts, openings) {
  const { n, raw, doors, i, j, end, point, leaf } =
    entry(sheet, [-6173.513, 6147.042], [-6173.819, 6146.169], stage, parts, openings);
  const { x, z, y, out: [u, v] } = leaf;
  assert.ok(Math.abs(y - 70.417) < .01 && Math.hypot(u - .9987, v - .051) < .002);
  const [a, b] = n.at(n.de[j], n.dt[j] / 255);
  assert.ok(Math.hypot(a + n.mid[0] - x, b + n.mid[1] - z) < 4.3);
  // The landing breaks at 1.24 m and the second tread at 1.52 m.
  // Finish the run beyond the lowest nose (1.795 m) before turning away.
  const line = [[2, 69.906], [1.65, y - .38], [1.40, y - .19], [1.08, y]].map(([d, h]) => [...point(d), h]);
  let F = parts.find(p => p.name === 'flights');
  if (!F) parts.push(F = { name: 'flights', data: {} });
  for (const [door, flight, k, mid] of [[raw, raw, i], [doors.data, F.data, j, n.mid]]) {
    const [ox, oz] = mid ?? [0, 0], pos = door.dxz.array;
    assert.equal(door.dy.array[k], Math.round(y * 50));
    pos[2 * k] = end[0] - ox;
    pos[2 * k + 1] = end[1] - oz;
    const clear = door.dclear ??= { array: new Uint8Array(door.de.array.length) };
    const length = Math.round((2 - STOP) * 50);
    assert.ok(!clear.array[k] || clear.array[k] === length);
    clear.array[k] = length;
    // This is the only D8 flight. Do not replace another one.
    const row = frontColumns([[k, line]], mid);
    if (!flight.fd) Object.assign(flight, row);
    else for (const [name, col] of Object.entries(row)) {
      const prior = flight[name].array;
      assert.equal(prior.length, col.array.length);
      assert.ok(prior.every((a, i) => Math.abs(a - col.array[i]) <= (mid && name === 'fxz' ? .0101 : 0)));
    }
  }
  return { stage: i, door: j, share: n.dt[j] };
}

await run(import.meta.url, sheet, fit);
