// The California Street car for life's cable cars: the same calls and the same data as the Powell car has in assets/cablecar.js.
//
//   await calCarModel(number)              { number, line, length, width, height, front, back, wheels, seats, standing, … }     number: 49 to 60, painted on by the tint
//   await calCar(engine, { number })       the same with everything to draw: car.set(matrix, dt, camera, travelled)     car.lod: 0 to 3 holds one level
//
// The front faces -z, rail tops are y = 0, the origin is midway along the car. Both ends are alike: turn the matrix when it goes back. Places: p is the top of the seat or the floor, heading 0 faces the front and grows to the left, the right hand comes first in `hold`.
import * as THREE from 'three';
import { mover } from '../../../assets.js';
import { FACTS, LEVELS, prepareVehicles, vehicleParts } from '../../vehicles.js';

const F = FACTS.calcar, S = F.sections[0], H = Math.PI / 2, FLOOR = 0.765, BOARD = 0.406, BENCH = 1.173, HALF = new THREE.Matrix4().makeRotationY(Math.PI);
function places() {
  const seats = F.seats.map(([, x, , z, heading]) => ({ p: [x, BENCH, z], heading, pose: 'sit', floor: FLOOR, place: Math.abs(z) > 2 ? 'bench' : 'cabin' })), standing = [];
  // on the boards two at each white pole; in the aisle with a hand in a strap or on a pole
  for (const s of [1, -1]) for (const z of [-3.565, -2.40, 2.40, 3.565]) for (const k of [1, -1]) standing.push({ p: [s * 1.17, BOARD, z + k * 0.212], heading: -s * H + s * k * 0.25, pose: 'hold', hold: [[s * 1.136, k > 0 ? 1.82 : 1.62, z]], place: 'board' });
  for (const [x, z, heading, hold] of [[0.10, -1.22, -0.3, [0.535, 2.37, -1.17]], [-0.12, -0.62, 0.4, [-0.535, 2.37, -0.66]], [0.12, 0.05, -0.2, [0.578, 1.95, 0]], [-0.10, 0.66, 2.8, [-0.535, 2.37, 0.60]], [0.12, 1.24, 0.3, [0.535, 2.37, 1.20]]]) standing.push({ p: [x, FLOOR, z], heading, pose: 'hold', hold: [hold], place: 'cabin' });
  const [, x, y, z] = F.driver; standing.push({ p: [x, y - 0.45, z], heading: 0, pose: 'grip', hold: [[0.03, 1.86, -3.13], [0.064, 1.86, -3.23]], place: 'gripman' }, { p: [0.04, FLOOR, 2.72], heading: 0.25, pose: 'stand', hold: [], place: 'conductor' });
  return { seats, standing };
}
export const calCarModel = async number => {
  await prepareVehicles(['calcar']); const near = vehicleParts('calcar', { lod: 0 }), wheels = { radius: F.radius, at: S.wheels.map(w => [w.x, w.y, w.z]), geo: near.wheel.body };
  return { number, type: 'california', line: 'California Street line', length: F.length, width: F.width, height: F.height, wheelbase: S.guides[1] - S.guides[0], front: -S.guides[0], back: S.guides[1], wheels, ...places(), tris: near.sections[0].tris + near.wheel.tris * S.wheels.length };
};
// Call set() once per frame with the car's matrix (rail top at its origin), the time step, the camera and the distance run so far.
export async function calCar(engine, { number = 59 } = {}) {
  const car = await calCarModel(number), tint = [0, number, 0], M = new THREE.Matrix4(), R = new THREE.Matrix4(), c = new THREE.Vector3(); let at = 3;
  const L = LEVELS.map((_, lod) => { const p = vehicleParts('calcar', { lod }), q = p.sections[0]; return [mover(engine, q.body, { glass: q.glass ?? null, tint }), p.wheel ? S.wheels.map(() => mover(engine, p.wheel.body)) : []]; });
  return { ...car, lod: null, set(matrix, dt, camera = engine.camera, travelled = 0) {
    const zoom = camera.fov ? Math.tan(camera.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180) : 1, d = c.setFromMatrixPosition(matrix).distanceTo(camera.position ?? camera) * zoom, a = -(travelled / F.radius) % (Math.PI * 2);
    if (this.lod === null) { while (at < 3 && d > LEVELS[at] * 1.03) at++; while (at && d < LEVELS[at - 1] * 0.97) at--; } else at = this.lod;
    L.forEach(([body, wheels], l) => { body.setMatrix(matrix, dt); body.visible = l === at; wheels.forEach((w, i) => { const { x, y, z, side } = S.wheels[i]; R.makeRotationX(a); if (side < 0) R.multiply(HALF); w.setMatrix(M.multiplyMatrices(matrix, R.setPosition(x, y, z)), dt); w.visible = l === at; }); });
    return at < 2;
  } };
}
