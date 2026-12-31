// node tools/thingrunstest.mjs
// Substitute the entire file for the shortlist. Compare the same draw paths,
// including ties, the sign limit and a shadow reach different from the eye's.
import assert from 'node:assert/strict';
import { WallMask } from '../src/engine/occlusion.js';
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

// A window looking down onto a sloping street. Both box and stroke passes
// share the same visible runs. Widen the last stroke to touch the opening.
const wall = new WallMask(), panels = [-5, -2, -.5, -2, 10, 13, 0, 1, .5, -2, 5, -2, 10, 13, 0, 1];
const posts = [-280, 0, -260, -900].map((x, i) => ({
  x, y: i * 5 + 2, z: -900, r: 5, far: 2400, size: 0, a: i, n: 1
}));
const group = () => ({ spans(on) { if (on) this.ids = []; }, span(part, id) { this.ids.push(id); } });
const sun = new THREE.OrthographicCamera(-1500, 1500, 1500, -1500, .1, 3000);
const street = Object.assign(Object.create(Things.prototype), {
  wallPad: 14, nearRuns: new NearRuns(posts), boxes: group(), bars: group(),
  castBox: [group()], castBar: [group()], uTexel: {}, uZoom: {}, uPxW: {},
  engine: { h: 900, opaque: {}, shadows: { cams: [sun], size: 2048 } }
});
cam.position.set(0, 11.5, 0); cam.fov = 64; cam.aspect = 16 / 9;
cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
street.engine.opaque.roomMask = wall.set(cam, panels);
street.main(cam);
assert.deepEqual(street.boxes.ids, [1]);
assert.deepEqual(street.bars.ids, street.boxes.ids);
sun.updateMatrixWorld(); street.shadow(sun, cam.position);
assert.equal(street.castBox[0].ids.length, posts.length);
assert.deepEqual(street.castBar[0].ids, street.castBox[0].ids);
street.engine.h = 42;
street.main(cam);
assert.deepEqual(street.bars.ids, [2, 1]);
street.engine.opaque.roomMask = null;
street.main(cam);
assert.deepEqual(street.boxes.ids, [3, 0, 2, 1]);
assert.deepEqual(street.bars.ids, street.boxes.ids);
console.log('Room walls preserve long strokes near an opening and keep both shadow lists');
// A contact wire and its ropes fade where a lens flies past them, and nowhere else: from 4 m on they are drawn exactly as before, and no other wire ever changes.
{
  const { readFileSync } = await import('node:fs'), source = readFileSync(new URL('../src/world/things/wires.js', import.meta.url), 'utf8'), line = source.match(/if \(look == 12 \|\| look == 13\) vOn \*= smoothstep\(([\d.]+), ([\d.]+), distance\(p, uCam\)\);/);
  assert(line, 'the line that lets a near contact wire fade'); assert.equal(source.split('vOn *=').length, 2, 'nothing else touches how much of a wire shows'); const [a, b] = line.slice(1).map(Number), share = d => { const t = Math.min(1, Math.max(0, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let d = 3.95; d < 700; d += 0.05) assert.equal(share(d), 1, `a contact wire ${d.toFixed(2)} m away is drawn as before`); assert.equal(share(1.4), 0); assert(share(2.7) > 0.4 && share(2.7) < 0.6);
}
console.log('Contact wires fade only within 3.9 m of the lens');
