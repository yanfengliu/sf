// Geometry checks for conservative wall occlusion. Project points on
// the sphere by ray intersection, independently of the rejection test.
import assert from 'node:assert/strict';
import { BoxGeometry, Matrix4, OrthographicCamera, PerspectiveCamera, Scene, Vector3 } from 'three';
import { LodSet, assetMaterial } from '../src/world/assets.js';
import { WallMask } from '../src/engine/occlusion.js';

const m = new WallMask(), cam = new PerspectiveCamera(64, 16 / 9, .12, 20000);
const solid = [-4, -2, 4, -2, -2, 2, 0, 1];
const left = [-4, -2, -.55, -2, -2, 2, 0, 1];
const right = [.55, -2, 4, -2, -2, 2, 0, 1];
const opening = new Float32Array(left.concat(right));
const check = walls => {
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return m.set(cam, walls);
};
assert.equal(check(null), null);
assert.equal(check(new Float32Array()), null);
assert.equal(check(solid), m);
assert.ok(Number.isFinite(m.cover));
assert.ok(m.hides(0, 0, -5, 1));
assert.ok(!m.hides(0, 0, -2.25, .25));
assert.ok(!m.hides(0, 0, -1, .25));
assert.equal(check(opening), m);
assert.equal(m.cover, Infinity);
assert.ok(!m.hides(0, 0, -20, .1));
assert.ok(m.hides(-14, 0, -20, .5));
assert.ok(!m.hides(-6, 0, -20, .6));
assert.ok(!m.hides(0, 0, -400, 220));

cam.position.z = -2.1;
assert.equal(check(solid), null);
cam.position.z = -1.9;
assert.equal(check(solid), null);
cam.position.z = 0;
cam.setViewOffset(1600, 900, 0, 0, 800, 900);
assert.equal(check(solid), null);
cam.clearViewOffset();

let seed = 29;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const a = new Vector3(), d = new Vector3(), pt = new Vector3(), image = new Vector3();
let spheres = 0, hidden = 0, seen = 0;
for (let i = 0; i < 150; i++) {
  const x = rand() * 16000 - 8000, y = rand() * 300, z = rand() * 16000 - 8000;
  const yaw = rand() * Math.PI * 2, u = Math.cos(yaw), v = Math.sin(yaw);
  const to = (s, h, t, out) => out.set(x + u * s + v * t, y + h, z - v * s + u * t);
  const wall = [];
  const rows = i % 2 ? [left, right] : [solid];
  for (const line of rows) {
    to(line[0], 0, line[1], a);
    to(line[2], 0, line[3], d);
    wall.push(a.x, a.z, d.x, d.z, y + line[4], y + line[5], v, u);
  }
  const ex = rand() * 4 - 2, ey = rand() * 2 - 1, ez = rand() * 4 - 1.5;
  to(ex, ey, ez, cam.position);
  cam.lookAt(to(rand() * 3 - 1.5, rand() * 1.6 - .8, -2, d));
  cam.rotateZ(rand() * .5 - .25);
  cam.fov = 30 + rand() * 72;
  cam.aspect = .55 + rand() * 2;
  if (!check(new Float32Array(wall))) continue;
  for (let k = 0; k < 400; k++) {
    const t = -rand() * 100, radius = rand() * 8;
    to(rand() * -t * 3 + t * 1.5, rand() * -t + t * .5, t, a);
    spheres++;
    if (!m.hides(a.x, a.y, a.z, radius)) continue;
    hidden++;
    for (let j = 0; j < 20; j++) {
      pt.set(rand() - .5, rand() - .5, rand() - .5).setLength(radius).add(a);
      image.copy(pt).project(cam);
      if (Math.abs(image.x) > 1 || Math.abs(image.y) > 1 || image.z < -1 || image.z > 1) continue;
      const depth = (pt.x - x) * v + (pt.z - z) * u;
      assert.ok(depth < -2);
      const q = (ez + 2) / (ez - depth);
      const s = ex + ((pt.x - x) * u - (pt.z - z) * v - ex) * q;
      const h = ey + (pt.y - y - ey) * q;
      assert.ok(rows.some(w => s >= w[0] && s <= w[2] && h >= w[4] && h <= w[5]));
      seen++;
    }
  }
}
assert.ok(spheres > 50000 && hidden > 10000 && seen > 30000);
console.log(spheres, 'spheres,', hidden, 'rejected,', seen, 'on-screen points covered');

// The same wall must hide a complete copy at every level, including glass.
// Put a narrow doorway opposite a parked car and another car behind the wall.
const eye = new PerspectiveCamera(64, 16 / 9, .12, 2000);
const sun = new OrthographicCamera(-50, 50, 50, -50, .02, 500);
const engine = {
  r: { extensions: { get: () => null, has: () => false }, getContext: () => ({}) },
  opaque: new Scene(), casters: new Scene(), forward: new Scene(),
  sky: { env: {} }, shadows: { cams: [sun], size: 2048 }
};
const mat = assetMaterial({ instanced: true });
const box = (x = 0, w = .5) => {
  const g = new BoxGeometry(w, .5, .5).translate(x, 0, 0);
  g.computeBoundingSphere();
  return g;
};
const place = (x, z) => new Matrix4().makeTranslation(x, 0, z);
const make = (matrices, far = box(), glass = box(), material = mat) => new LodSet(engine, [
  { geo: box(), mat: material, glass, far: 22 }, { geo: far, mat: material, glass, far: 200 }
], matrices.map(m => ({ m })), { loose: true });
const stretch = new Matrix4().makeRotationY(Math.PI / 2).scale(new Vector3(1, .8, 16)).setPosition(-8, 0, -20);
const slope = new Matrix4().makeRotationX(-.35).multiply(new Matrix4().makeShear(.4, .3, .1, .1, 14, 2)).setPosition(-8, 0, -20);
const cars = make([place(0, -20), place(-14, -20), place(0, 20), stretch, slope]);
const wide = make([place(-8, -20)], box(0, 9));
const offset = make([place(-8, -20)], box(), box(5));
const unknown = make([place(-8, -20)], new BoxGeometry(9, .5, .5));
const sway = make([place(-14, -20)], box(), box(), { main: mat.main.clone(), shadow: mat.shadow });
const shelves = engine.sets[0];
function view(walls, yaw = 0, z = 0) {
  eye.rotation.y = yaw; eye.position.z = z; eye.updateMatrixWorld();
  engine.opaque.roomMask = m.set(eye, walls);
  shelves.main(eye);
}
function draws(set, i, pass = 'view') {
  const g = pass === 'shadow' ? set.shelf.casts[0] : set.shelf[pass];
  let count = 0;
  for (let k = 0; k < g.k; k++) if ((g.V[k] & 0xfffff) === set.base + i) count++;
  return count;
}
view(opening);
for (const pass of ['view', 'panes']) {
  assert(draws(cars, 0, pass));
  assert.equal(draws(cars, 1, pass), 0);
  assert.equal(draws(cars, 2, pass), 0);
  assert.equal(draws(cars, 3, pass), 2);
  assert.equal(draws(cars, 4, pass), 2);
  for (const set of [wide, offset, unknown, sway]) assert(draws(set, 0, pass));
}
sun.updateMatrixWorld(); shelves.shadow(sun, eye.position);
assert(draws(cars, 1, 'shadow'));
view(solid); assert.equal(draws(cars, 0), 0);
view(solid, Math.PI); assert(draws(cars, 2));
view(solid, 0, -1.95); assert(draws(cars, 1));
view(null); assert(draws(cars, 0)); assert(draws(cars, 1, 'panes'));
// Turn on the spot, pass the threshold and leave the room between frames.
function turn(hz) {
  const samples = [];
  for (let k = 0; k <= hz; k++) {
    const t = k / hz;
    view(t < .8 ? opening : null, Math.PI * 2 * t, t < .6 ? 0 : -6 * (t - .6));
    if (k % (hz / 60) === 0) samples.push([0, 1, 2, 3, 4].map(i => draws(cars, i)));
  }
  return samples;
}
const frames = turn(60);
assert.deepEqual(turn(120), frames);
assert.deepEqual(turn(240), frames);
console.log('Room walls preserve detail, glass, sloping copies, turns, exits and shadows');
