// Powell-Hyde cable car: a single-ended combination car (open grip section in front, closed cabin behind), modelled from photographs of cars 9, 13, 19, 23 and 25.
//
//   buildCableCar({ number })      full model: { solid, glass, wheels, length, width, height, wheelbase, seats, standing, ... }
//   buildCableCarFar({ number })   one light mesh for beyond about 60 m, same silhouette, colours and window pattern
//   cableCar(engine, { number })   both of them ready to draw, with turning wheels: car.set(matrix, dt, camera, travelled)
//   buildTrack(length)             straight track with rails, slot and hatch covers
//
// Front faces -z, rail tops are y = 0, origin midway along the car.
import * as THREE from 'three';
import { Mesher } from '../kit.js';
import { mover } from '../assets.js';
import { D, PI, glass } from './cablecar/util.js';
import { decals } from './cablecar/decals.js';
import { body } from './cablecar/body.js';
import { roof, roofType } from './cablecar/roof.js';
import { under, wheelset } from './cablecar/under.js';
import { buildTrack } from './cablecar/track.js';
import { lightField, applyLight } from './cablecar/bake.js';
import { far } from './cablecar/far.js';
export { buildTrack };

const cache = new Map(), fields = {}, memo = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
const roofTop = { A: 3.43, B: 3.31 }; // top of the bell or of the clerestory, whichever is higher

// Where people ride. p is the surface under them (the seat, or the floor they stand on), heading 0 faces the front and turns left when positive.
// floor is the height for the feet of seated people; hold lists points on poles, straps and levers for their hands, right hand first.
function riders() {
  const seats = [], standing = [], H = PI / 2; for (const s of [1, -1]) {
    for (const z of [-3.62, -3.11, -2.60, -2.09]) seats.push({ p: [s * 0.60, 1.152, z], heading: -s * H, pose: 'sit', floor: D.floor, place: 'bench' });
    for (let i = 0; i < 6; i++) seats.push({ p: [s * 0.86, 1.14, -0.40 + i * 0.56], heading: s * H, pose: 'sit', floor: D.floor, place: 'cabin' });
    D.posts.forEach((z, i) => { for (const k of [1, -1]) standing.push({ p: [s * 1.09, D.boardY, z + k * 0.212], heading: i === 2 && k < 0 ? -s * 0.5 : -s * H + s * k * 0.25, pose: 'hold', hold: [[s * D.poleX, k > 0 ? 1.82 : 1.62, z]], place: 'board' }); }); standing.push({ p: [s * 1.09, D.boardY, -1.06], heading: -s * H, pose: 'hold', hold: [[s * (D.poleX + 0.012), 1.72, D.cabF - 0.012]], place: 'board' });
  }
  for (const [x, z, h, sx] of [[0.12, 0.55, -0.4, 0.70], [-0.14, 1.5, 2.8, -0.70], [0.08, 2.25, 0.3, 0.70]]) standing.push({ p: [x, D.floor, z], heading: h, pose: 'hold', hold: [[sx, 2.05, z]], place: 'cabin' });
  standing.push({ p: [0.0, D.floor, D.truckF + 0.86], heading: 0, pose: 'grip', hold: [[0, 1.69, D.truckF + 0.35], [0, 1.52, D.truckF + 0.29]], place: 'gripman' }, { p: [0.42, D.plat, 3.42], heading: 2.6, pose: 'stand', hold: [], place: 'conductor' }, { p: [-0.62, D.plat, 3.55], heading: 2.9, pose: 'hold', hold: [[-0.62, 1.54, 4.0]], place: 'platform' }, { p: [0.80, D.plat, 3.62], heading: -2.2, pose: 'hold', hold: [[D.rearPoleX, 1.75, D.poleZ]], place: 'platform' });
  return { seats, standing };
}

export function buildCableCar({ number = 23 } = {}) {
  return memo('near' + number, () => {
    const L = decals(number), type = roofType(number), m = new Mesher(), g = glass.m = new Mesher(), w = new Mesher(); under(m, L); body(m, L); roof(m, L, type); wheelset(w); applyLight(m, fields[type] = lightField(m)); for (let i = 0; i < w.col.length; i++) if (i % 4 < 3) w.col[i] = Math.round(w.col[i] * 0.78); // the wheels turn, so they only get an average share of the shade
    return { solid: m.build(), glass: g.build(), wheels: { geo: w.build(), radius: D.wheelR, at: [D.truckF - D.axle, D.truckF + D.axle, D.truckR - D.axle, D.truckR + D.axle].map(z => [0, D.wheelR, z]) }, length: 8.4, width: 2.45, height: roofTop[type], wheelbase: D.truckR - D.truckF, ...riders(), number, type, tris: m.tris + g.tris + w.tris * 4 };
  });
}

export function buildCableCarFar({ number = 23 } = {}) {
  return memo('far' + number, () => { const L = decals(number), type = roofType(number), m = new Mesher(), g = glass.m = new Mesher(); far(m, L, type); applyLight(m, fields[type] ?? lightField(m)); return { solid: m.build(), glass: g.build(), number, type, tris: m.tris + g.tris }; });
}

// Both models ready to draw. Call set() once per frame with the car's matrix (rail top at its origin), the time step, the camera and the distance run so far.
export function cableCar(engine, { number = 23, near = 60 } = {}) {
  const car = buildCableCar({ number }), light = buildCableCarFar({ number }), A = mover(engine, car.solid, { glass: car.glass }), B = mover(engine, light.solid, { glass: light.glass }), W = car.wheels.at.map(() => mover(engine, car.wheels.geo)), M = new THREE.Matrix4(), R = new THREE.Matrix4(), c = new THREE.Vector3(); let close = true;
  return { ...car, far: light, lod: null, set(matrix, dt, camera = engine.camera, travelled = 0) { // lod: 'near' or 'far' holds one level
    const zoom = camera.fov ? Math.tan(camera.fov * PI / 360) / Math.tan(25 * PI / 180) : 1, d = c.setFromMatrixPosition(matrix).distanceTo(camera.position ?? camera) * zoom; close = this.lod ? this.lod === 'near' : d < near * (close ? 1.06 : 0.94); // zooming in brings the detail back
    A.setMatrix(matrix, dt); B.setMatrix(matrix, dt); A.visible = close; B.visible = !close; const a = -(travelled / D.wheelR) % (PI * 2); W.forEach((w, i) => { R.makeRotationX(a).setPosition(...car.wheels.at[i]); w.setMatrix(M.multiplyMatrices(matrix, R), dt); w.visible = close; }); return close;
  } };
}

export async function stage(sf, engine) {
  const q = new URLSearchParams(location.search), number = +(q.get('number') || 23), t0 = performance.now(), car = buildCableCar({ number }), t1 = performance.now(), light = buildCableCarFar({ number }), t2 = performance.now(); console.log('[sf] cable car', number, 'type', car.type, car.tris, 'triangles in', Math.round(t1 - t0), 'ms; far', light.tris, 'in', Math.round(t2 - t1), 'ms');
  const Y = 0.016, M = new THREE.Matrix4().makeTranslation(0, Y, 0), track = mover(engine, buildTrack(60), {}); track.setMatrix(M, 0); const actor = cableCar(engine, { number }); actor.lod = q.get('lod'); actor.set(M, 0, engine.camera, 0); Object.assign(sf, { car: actor, track, tick: (dt) => actor.set(M, dt, engine.camera, 0) });
  if (q.has('riders')) { // plain dummies at every place listed for passengers
    const d = new Mesher(), arm = (a, b) => d.rod(a, b, 0.032, 8); for (const r of [...car.seats, ...car.standing]) { const sit = r.pose === 'sit', c = Math.cos(r.heading), s = Math.sin(r.heading), P = (x, y, z) => [r.p[0] + x * c + z * s, r.p[1] + y, r.p[2] - x * s + z * c], hip = sit ? 0.1 : 0.92, sh = hip + 0.5; d.use({ color: sit ? '#5d7f9a' : '#8f6a4f', kind: 'FABRIC' }); d.rod(P(0, hip - 0.05, 0), P(0, sh, 0), 0.14, 12, { r2: 0.17 }); d.sphere(0.105, 14, { at: P(0, sh + 0.23, -0.02) }); d.use({ color: '#3b4048', kind: 'FABRIC' }); for (const k of [-1, 1]) if (sit) { d.rod(P(k * 0.09, 0.08, 0), P(k * 0.1, 0.09, -0.42), 0.07, 8); d.rod(P(k * 0.1, 0.09, -0.42), P(k * 0.1, r.floor - r.p[1] + 0.05, -0.44), 0.05, 8); } else d.rod(P(k * 0.09, hip, 0), P(k * 0.1, 0.03, 0), 0.07, 8, { r2: 0.05 }); d.use({ color: '#b98a6a' }); (r.hold ?? []).forEach((h, i) => arm(P(i ? -0.19 : 0.19, sh - 0.03, 0), h)); }
    mover(engine, d.build()).setMatrix(M, 0);
  }
  sf.views = {
    front34: { at: [4.6, -8.6], h: 1.65, look: [0.1, 1.5, -1.2], fov: 38 }, side: { at: [11.5, -0.3], h: 1.6, look: [0, 1.55, -0.1], fov: 42 }, left: { at: [-9.6, -5.6], h: 1.65, look: [0, 1.5, -0.5], fov: 42 }, rear: { at: [4.9, 8.4], h: 1.5, look: [0, 1.5, 0.6], fov: 42 },
    open: { at: [3.6, -4.4], h: 1.75, look: [0.4, 1.45, -2.2], fov: 45 }, windows: { at: [3.3, 1.9], h: 1.75, look: [0, 1.75, 0.9], fov: 45 }, roof: { at: [4.8, -7.0], h: 6.2, look: [0, 2.4, -0.6], fov: 42 }, far: { at: [22, -56], h: 1.7, look: [0, 1.6, 0], fov: 50 }, front: { at: [0.6, -12], h: 1.6, look: [0, 1.6, -4], fov: 20 },
  };
}
