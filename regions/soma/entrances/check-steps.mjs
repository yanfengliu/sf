// node regions/soma/entrances/check-steps.mjs
// Check the instanced geometry and clock without starting a renderer.
// Every existing entrance has a positive drop. Also run a pair of the
// same flight in opposite directions, including the phase wrap.
import assert from 'node:assert/strict';
import { ALL, SLOPE } from './plan.js';
import { PLAZAS } from './plazas.plan.js';
import { flight, PITCH, PERIOD, treadY } from './rise.js';
import { movingSteps } from './steps.js';

const ascending = [...ALL.filter(e => e.moving), ...Object.values(PLAZAS).flat()].map(flight);
const down = { ...ascending[0], down: true }, flights = [...ascending, down];
const e = { sets: [] }, put = (name, g, { mat }) => ({ g, mat });
const { g, mat } = movingSteps({ put, e }, 'opposite flights', flights);
const { iPlace, iAxis, iStep } = g.attributes;
let checked = 0, next = 0, largest = 0;
const match = (a, b) => { largest = Math.max(largest, Math.abs(a - b)); assert.ok(Math.abs(a - b) < 0.00001); };
for (const f of flights) {
  const first = next, past = first + f.count + 2, turn = f.turn * Math.PI / 180;
  for (; next < past; next++) {
    const j = next;
    assert.equal(iPlace.getX(j), Math.fround(f.x));
    assert.equal(iPlace.getY(j), Math.fround(f.z));
    assert.equal(iPlace.getZ(j), Math.fround(f.y));
    assert.equal(iPlace.getW(j), Math.fround(f.left));
    assert.equal(iAxis.getX(j), Math.fround(Math.cos(turn)));
    assert.equal(iAxis.getY(j), Math.fround(Math.sin(turn)));
    assert.equal(iAxis.getZ(j), Math.fround(f.right - f.left));
    assert.equal(iAxis.getW(j), Math.fround(f === down ? -f.drop : f.drop));
    assert.equal(iStep.getX(j), Math.fround(f.top + (j - first) * PITCH));
    assert.equal(iStep.getY(j), Math.fround(f.top));
    assert.equal(iStep.getZ(j), Math.fround(f.foot));
    assert.equal(iStep.getW(j), Math.fround(f.start));
  }
  // Reconstruct positions from the packed attributes. The riser of each
  // tread must meet the next one, including at each level landing.
  const centre = (j, t) => iStep.getX(j) - (iAxis.getW(j) < 0 ? 1 - t : t) * PITCH;
  const floor = (j, x) => iPlace.getZ(j) - Math.min(Math.abs(iAxis.getW(j)), Math.max(0, x - iStep.getW(j)) * SLOPE);
  for (const t of [0, 0.001, 0.05, 0.25, 0.5, 0.82, 0.999, 1]) {
    let start = f.top;
    for (let j = first; j < past; j++) {
      const x = centre(j, t), at = k => Math.max(f.top, Math.min(f.foot, x + k * PITCH));
      match(at(-0.5), start);
      start = at(0.5);
      match(floor(j, x), treadY(f, f.top + (j - first + (f === down ? t - 1 : -t)) * PITCH));
      if (j + 1 < past) match(floor(j, x + PITCH), floor(j + 1, centre(j + 1, t)));
      checked++;
    }
    match(start, f.foot);
  }
  for (let j = first + 1; j < past - 1; j++) match(centre(j, 1), centre(j + (f === down ? 1 : -1), 0));
}
assert.equal(next, g.instanceCount);
const before = globalThis.sf;
try {
  const phases = mat.main.uniforms.uSteps.value;
  for (const [now, curr, last] of [[0.98, 0.98, 0.98], [1.02, 0.02, -0.02], [8.5, 0.5, 0.5]]) {
    globalThis.sf = { clock: now * PERIOD };
    e.sets[0].flush();
    match(phases.x, curr);
    match(phases.y, last);
  }
} finally {
  if (before === undefined) delete globalThis.sf;
  else globalThis.sf = before;
  g.dispose();
  mat.main.dispose();
  mat.shadow.dispose();
}
console.log(ascending.length, 'ascending flights plus one reversed,', checked, 'treads checked, largest error', largest.toExponential(2), 'm');
