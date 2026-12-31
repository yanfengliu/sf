// Powell-Hyde cable car: a single-ended combination car (open grip section in front, closed cabin behind), modelled from photographs of cars 9, 13, 19, 23 and 25.
//
//   await cableCarModel(number)          full model: { solid, glass, wheels, length, width, height, wheelbase, seats, standing, ... } and `light`, one simple mesh for beyond about 60 m
//   await cableCar(engine, { number })   both of them ready to draw, with turning wheels: car.set(matrix, dt, camera, travelled)
//   buildTrack(length)             straight track with rails, slot and hatch covers
//
// Front faces -z, rail tops are y = 0, origin midway along the car.
import * as THREE from 'three';
import { Mesher } from '../kit.js';
import { mover } from '../assets.js';
import { rects } from '../decals.js';
import { work } from '../load.js';
import { whole } from '../flat.js';
import { D, PI } from './cablecar/util.js';
import { decals } from './cablecar/decals.js';
import { buildTrack } from './cablecar/track.js';
export { buildTrack };

// The helpers build a car once; asking again is free. The page only draws the lettering.
const cars = new Map(); export const cableCarModel = number => { if (!cars.has(number)) { decals(number); cars.set(number, work('cable', { number, rects: rects(/^cc-/) }).then(({ near: a, far: b }) => ({ ...a, solid: whole(a.solid), glass: whole(a.glass), wheels: { ...a.wheels, geo: whole(a.wheels.geo) }, light: { ...b, solid: whole(b.solid), glass: whole(b.glass) } })).catch(e => { cars.delete(number); throw e; })); } return cars.get(number); }; // what failed is tried again by the next who asks

// Both models ready to draw. Call set() once per frame with the car's matrix (rail top at its origin), the time step, the camera and the distance run so far.
export async function cableCar(engine, { number = 23, near = 60 } = {}) {
  const { light, ...car } = await cableCarModel(number), A = mover(engine, car.solid, { glass: car.glass }), B = mover(engine, light.solid, { glass: light.glass }), W = car.wheels.at.map(() => mover(engine, car.wheels.geo)), M = new THREE.Matrix4(), R = new THREE.Matrix4(), c = new THREE.Vector3(); let close = true;
  return { ...car, far: light, lod: null, set(matrix, dt, camera = engine.camera, travelled = 0) { // lod: 'near' or 'far' holds one level
    const zoom = camera.fov ? Math.tan(camera.fov * PI / 360) / Math.tan(25 * PI / 180) : 1, d = c.setFromMatrixPosition(matrix).distanceTo(camera.position ?? camera) * zoom; close = this.lod ? this.lod === 'near' : d < near * (close ? 1.06 : 0.94); // zooming in brings the detail back
    A.setMatrix(matrix, dt); B.setMatrix(matrix, dt); A.visible = close; B.visible = !close; const a = -(travelled / D.wheelR) % (PI * 2); W.forEach((w, i) => { R.makeRotationX(a).setPosition(...car.wheels.at[i]); w.setMatrix(M.multiplyMatrices(matrix, R), dt); w.visible = close; }); return close;
  } };
}

export async function stage(sf, engine) {
  const q = new URLSearchParams(location.search), number = +(q.get('number') || 23), t0 = performance.now(), { light, ...car } = await cableCarModel(number); console.log('[sf] cable car', number, 'type', car.type, car.tris, 'triangles, far', light.tris, 'in', Math.round(performance.now() - t0), 'ms');
  const Y = 0.016, M = new THREE.Matrix4().makeTranslation(0, Y, 0), track = mover(engine, buildTrack(60), { still: true }); track.setMatrix(M, 0); const actor = await cableCar(engine, { number }); actor.lod = q.get('lod'); actor.set(M, 0, engine.camera, 0); Object.assign(sf, { car: actor, track, tick: (dt) => actor.set(M, dt, engine.camera, 0) });
  if (q.has('riders')) { // plain dummies at every place listed for passengers
    const d = new Mesher(), arm = (a, b) => d.rod(a, b, 0.032, 8); for (const r of [...car.seats, ...car.standing]) { const sit = r.pose === 'sit', c = Math.cos(r.heading), s = Math.sin(r.heading), P = (x, y, z) => [r.p[0] + x * c + z * s, r.p[1] + y, r.p[2] - x * s + z * c], hip = sit ? 0.1 : 0.92, sh = hip + 0.5; d.use({ color: sit ? '#5d7f9a' : '#8f6a4f', kind: 'FABRIC' }); d.rod(P(0, hip - 0.05, 0), P(0, sh, 0), 0.14, 12, { r2: 0.17 }); d.sphere(0.105, 14, { at: P(0, sh + 0.23, -0.02) }); d.use({ color: '#3b4048', kind: 'FABRIC' }); for (const k of [-1, 1]) if (sit) { d.rod(P(k * 0.09, 0.08, 0), P(k * 0.1, 0.09, -0.42), 0.07, 8); d.rod(P(k * 0.1, 0.09, -0.42), P(k * 0.1, r.floor - r.p[1] + 0.05, -0.44), 0.05, 8); } else d.rod(P(k * 0.09, hip, 0), P(k * 0.1, 0.03, 0), 0.07, 8, { r2: 0.05 }); d.use({ color: '#b98a6a' }); (r.hold ?? []).forEach((h, i) => arm(P(i ? -0.19 : 0.19, sh - 0.03, 0), h)); }
    mover(engine, d.build(), { still: true }).setMatrix(M, 0);
  }
  sf.views = {
    front34: { at: [4.6, -8.6], h: 1.65, look: [0.1, 1.5, -1.2], fov: 38 }, side: { at: [11.5, -0.3], h: 1.6, look: [0, 1.55, -0.1], fov: 42 }, left: { at: [-9.6, -5.6], h: 1.65, look: [0, 1.5, -0.5], fov: 42 }, rear: { at: [4.9, 8.4], h: 1.5, look: [0, 1.5, 0.6], fov: 42 },
    open: { at: [3.6, -4.4], h: 1.75, look: [0.4, 1.45, -2.2], fov: 45 }, windows: { at: [3.3, 1.9], h: 1.75, look: [0, 1.75, 0.9], fov: 45 }, roof: { at: [4.8, -7.0], h: 6.2, look: [0, 2.4, -0.6], fov: 42 }, far: { at: [22, -56], h: 1.7, look: [0, 1.6, 0], fov: 50 }, front: { at: [0.6, -12], h: 1.6, look: [0, 1.6, -4], fov: 20 },
  };
}
