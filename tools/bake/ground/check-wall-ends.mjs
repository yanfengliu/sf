// node tools/heavy.mjs bake --as lead --gb 2 -- node tools/bake/ground/check-wall-ends.mjs
// Look between a raised bank, its retaining wall and the curb on Majestic Avenue.
// Check the emitted, rounded triangles with back-face culling, including the
// narrow seam where an ordinary lot face meets the end of a surveyed wall.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { hands } from '../../lib/hand.mjs';
import { factsOf } from './read.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';

const name = 'G10', D = await factsOf(name), hand = await hands();
const { position: P, index: I } = grow(D, boxOf(name), hand.of(name));
const cam = new PerspectiveCamera(52, 16 / 9, 0.12, 600000);
cam.position.set(-2881, 132.6884819554, 9533);
cam.lookAt(-2896, 131.9847383748, 9553);
cam.updateMatrixWorld();
const left = 1300, right = 1490, top = 630, bottom = 785;
const width = right - left, covered = new Uint8Array(width * (bottom - top));
const a = new Vector3(), b = new Vector3(), c = new Vector3();

function project(p, i) {
  p.fromArray(P, i * 3).project(cam);
  p.x = 800 * (1 + p.x);
  p.y = 450 * (1 - p.y);
}

function edge(u, v, x, y) {
  return (v.x - u.x) * (y - u.y) - (v.y - u.y) * (x - u.x);
}

for (let i = 0; i < I.length; i += 3) {
  const q = I[i] * 3;
  if (Math.abs(P[q] + 2891) > 56 || Math.abs(P[q + 2] - 9544) > 56) continue;
  project(a, I[i]); project(b, I[i + 1]); project(c, I[i + 2]);
  if (Math.max(a.z, b.z, c.z) >= 1 || Math.min(a.z, b.z, c.z) <= -1 || edge(a, b, c.x, c.y) >= 0) continue;
  const x0 = Math.max(left, Math.floor(Math.min(a.x, b.x, c.x))), x1 = Math.min(right, Math.ceil(Math.max(a.x, b.x, c.x)));
  const y0 = Math.max(top, Math.floor(Math.min(a.y, b.y, c.y))), y1 = Math.min(bottom, Math.ceil(Math.max(a.y, b.y, c.y)));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const u = x + 0.5, v = y + 0.5;
    if (edge(a, b, u, v) <= 0 && edge(b, c, u, v) <= 0 && edge(c, a, u, v) <= 0) covered[(y - top) * width + x - left] = 1;
  }
}
const holes = covered.reduce((n, p) => n + 1 - p, 0), first = covered.indexOf(0);
assert.equal(holes, 0, `${holes} holes starting at ${left + first % width}, ${top + Math.floor(first / width)}`);
console.log(covered.length, 'rays hit the wall, bank or street at Majestic Avenue');
