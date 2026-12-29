// Retain both the old walk and its share when the recessed entrance moves.
//   node tools/bake/life/recess-entry.mjs --out <new directory>
import assert from 'node:assert/strict';
import { entry, run } from './entry-fit.mjs';
import { fit as thresholds } from './thresholds.mjs';

const sheet = 'F8';
export function fit(stage, parts, openings) {
  const { n, raw, doors, i, j, leaf } =
    entry(sheet, [-4021.514, 6644.143], [-4022.154, 6645.555], stage, parts, openings);
  assert.ok(leaf.steps?.length === 4 && Math.abs(leaf.slide - 1.51) < .001);
  assert.ok(Math.abs(leaf.y - 116.466) < .005 && Math.hypot(leaf.out[0] - .98058, leaf.out[1] - .19612) < .001);
  // The corrected sill matches the measured interior floor. Restrict the
  // height update to this one surveyed stop before the usual threshold fit.
  const height = Math.round(leaf.y * 50);
  assert.equal(raw.dy.array[i], doors.data.dy.array[j]);
  assert.ok(raw.dy.array[i] === 5825 || raw.dy.array[i] === height);
  raw.dy.array[i] = doors.data.dy.array[j] = height;
  assert.deepEqual(thresholds(stage, parts, [leaf]), [j]);
  return { stage: i, door: j, share: n.dt[j] };
}

await run(import.meta.url, sheet, fit);
