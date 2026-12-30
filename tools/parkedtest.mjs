// Compare the parked cells drawn for a camera and its shadows to a full scan.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { aim, sees } from '../src/engine/batch.js';
import { WallMask } from '../src/engine/occlusion.js';
import { Parked, parkingRows } from '../src/world/town/parked.js';

const list = [];
for (let i = 0; i < 3600; i++) {
  if (i % 13 === 0) continue; // gaps
  list.push({
    a: i * 80, b: i * 80 + i % 81, x: (i % 60 - 30) * 160 + Math.sin(i) * 70,
    y: 230 * Math.sin(i / 24), z: (Math.floor(i / 60) - 30) * 160 + Math.cos(i) * 70, r: 6 + i % 104
  });
}
assert.deepEqual(parkingRows([]), []);
const rows = parkingRows(list);
assert(rows.length < list.length / 3);
const eye = new THREE.Vector3(), camera = new THREE.PerspectiveCamera(40, 16 / 9, .02, 30000);
const shadow = new THREE.OrthographicCamera(-360, 360, 360, -360, .2, 1800);
const drawn = [], group = { spans(start) { if (start) drawn.length = 0; }, span(...a) { drawn.push(...a); } };
let n = 0;
function check(cam, reach) {
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); aim(cam);
  const expected = [];
  for (const r of list) {
    if (Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z) - r.r > reach || sees(r.x, r.y, r.z, r.r) < 0) continue;
    expected.push(0, r.a, r.b - r.a);
  }
  Parked.prototype.draw.call({ list, rows }, group, reach, eye);
  assert.deepEqual(drawn, expected);
  n += drawn.length / 3;
}
for (let i = 0; i < 90; i++) {
  eye.set(5200 * Math.cos(i * .3), 60 + 1800 * Math.sin(i * .16) ** 2, 5400 * Math.sin(i * .2));
  camera.position.copy(eye); camera.rotation.set(.7 * Math.cos(i), i * .15, 0);
  camera.fov = [4, 18, 40, 60, 78][i % 5]; camera._reversedDepth = !!(i % 2);
  check(camera, 4500 * Math.tan(25 * Math.PI / 180) / Math.tan(camera.fov * Math.PI / 360));
  shadow.position.copy(eye).add(new THREE.Vector3(250, 750, -360)); shadow.lookAt(eye);
  check(shadow, 1e9);
}
// An inclusive distance boundary must not be dropped.
const r = list[0];
eye.set(r.x, r.y, r.z + r.r + 200); camera.position.copy(eye); camera.rotation.set(0, 0, 0);
check(camera, 200); assert.equal(drawn[1], r.a);
assert(n > 1000);
console.log('Parked car draws match for ' + n + ' visible cells');

// A doorway on an upper floor. The row shortcut must agree with testing
// each cell separately, including extra room for pitched and tilted cars.
const mask = new WallMask(), pad = 4, cells = new Map(list.map(r => [r.a, r]));
const street = Object.assign(Object.create(Parked.prototype), {
  list, rows, wallPad: pad, view: group, casts: [group],
  mat: { main: { uniforms: { uSpan: { value: new THREE.Vector3() } } } },
  engine: { opaque: {}, shadows: { cams: [shadow] } }
});
const walls = [-5, -2, -.6, -2, 50, 53, 0, 1, .6, -2, 5, -2, 50, 53, 0, 1];
camera.rotation.set(0, 0, 0); camera.fov = 64; camera.updateProjectionMatrix();
let blocked = 0, clear = 0;
for (const z of [0, -1.98, -2.1, 0]) {
  camera.position.set(0, 51.5, z); camera.updateMatrixWorld();
  street.engine.opaque.roomMask = mask.set(camera, walls);
  street.main(camera);
  const got = drawn.slice();
  street.draw(group, street.mat.main.uniforms.uSpan.value.y, camera.position);
  const keep = [];
  for (let i = 0; i < drawn.length; i += 3) {
    const r = cells.get(drawn[i + 1]);
    if (street.engine.opaque.roomMask?.hides(r.x, r.y, r.z, r.r + pad)) blocked++;
    else { keep.push(0, r.a, r.b - r.a); clear++; }
  }
  assert.deepEqual(got, keep);
  shadow.position.set(0, 180, 250); shadow.lookAt(camera.position); shadow.updateMatrixWorld();
  street.shadow(shadow, camera.position);
  const cast = drawn.slice();
  street.draw(group, 1e9, camera.position);
  assert.deepEqual(cast, drawn);
}
assert(blocked && clear);
console.log('Room walls hide', blocked, 'parked ranges and preserve', clear);
