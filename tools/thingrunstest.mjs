// node tools/thingrunstest.mjs
// Substitute the entire file for the shortlist. Compare the same draw paths,
// including ties, the sign limit and a shadow reach different from the eye's.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { aim } from '../src/engine/batch.js';
import { Things } from '../src/world/things/index.js';
import { Plates } from '../src/world/things/plates.js';
import { Wires } from '../src/world/things/wires.js';
import { NearRuns } from '../src/world/things/runs.js';

const rows = Array.from({ length: 4000 }, (_, i) => ({
  x: i < 300 ? 0 : (i * 1711) % 7103 - 3300, y: i < 300 ? 0 : i % 52, z: i < 300 ? -60 : 450 - (i * 331) % 4801,
  r: 1 + i % 106, far: 60 + (i * 53) % 1100, a: i * 3, n: 1 + i % 3, size: i % 3, part: i % 6
}));
const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 30000), eye = cam.position;
const all = { around: () => rows }, near = [new NearRuns(rows), new NearRuns(rows), new NearRuns(rows, 1)];
function draw([things, wires, plates], zoom) {
  const spans = [], g = { spans(on) { if (on) spans.push([]); }, span(...q) { spans.at(-1).push(q); } };
  Things.prototype.draw.call({ nearRuns: things }, [g], 2000, eye);
  Wires.prototype.draw.call({ nearRuns: wires, group: g }, eye, zoom);
  const signs = { nearRuns: plates };
  for (const reach of [160, 320 / zoom, 160]) Plates.prototype.fill.call(signs, g, eye, reach);
  return spans;
}
let pieces = 0;
for (let i = 0; i < 80; i++) {
  const d = [0, 32, 32.1, 64, 0][i % 5], x = [0, -1850, 3050, 0][Math.floor(i / 5) % 4];
  eye.set(x + d, d, -d); cam.fov = [50, 48, 42, 26, 5, 65, 5, 40][i % 8];
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); aim(cam);
  const zoom = Math.min(1, Math.tan(cam.fov * Math.PI / 360) / Math.tan(50 * Math.PI / 360));
  const expected = draw([all, all, all], zoom), got = draw(near, zoom);
  assert.deepEqual(got, expected, 'camera ' + i);
  if (!i) { assert.equal(got[3].length, 256); assert(near[0].around(eye).length < rows.length / 2); }
  for (const group of got) pieces += group.length;
}

// Turning back from a narrow lens must shrink the shortlist. A shadow camera
// has a shorter reach even while zoomed in, and must leave the lens list alone.
const close = new NearRuns(rows, 1), signs = { nearRuns: close }, g = { spans() {}, span() {} };
const fill = far => Plates.prototype.fill.call(signs, g, eye, far);
eye.set(0, 0, 0);
fill(3200); const wide = close.near.length;
fill(160); assert.equal(close.near.length, wide);
fill(320); assert(close.near.length < wide / 2);
console.log('Street runs match the full scan for', pieces, 'draw ranges');
