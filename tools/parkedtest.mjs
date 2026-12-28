// Compare the parked cells drawn for a camera and its shadows to a full scan.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { aim, sees } from '../src/engine/batch.js';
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
