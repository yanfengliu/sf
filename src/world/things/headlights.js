// The lamps of everything that drives, after dark: dipped headlamps that light the road, rear lamps, brake lights, and the lit cabin of the cable cars.
// Drivers switch on one by one around sunset, a few minutes apart. Headlamps are halogen or LED, by the car's own number.
import * as THREE from 'three';
import { BACK, DIPPED, HEAD, ROUND, TAIL } from '../../engine/beams.js';
import { carLamps } from '../assets/cars.js';
import { pose } from '../objects.js';

const LED = [1.07, 0.99, 0.92], HALOGEN = [1.62, 0.88, 0.36], RED = [4.35, 0.10, 0.015], WARM = [1.82, 0.83, 0.25], sat = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const LOW = 19000, NEAR = [105, 140], PAIR = [38, 52], SIGHT = [820, 990]; // candelas of a headlamp; metres at which its beam fades out, two beams become one, and the lamps themselves disappear with the car

// A source for the engine's beams (engine/beams.js). cars(): whatever drives now, as [{ name, matrix, seed: 0..1, brake: 0..1 }].
export function carLights(engine, cars) {
  const p = new THREE.Vector3(), f = new THREE.Vector3(), r = new THREE.Vector3(), at = (M, x, y, z) => p.set(x, y, z).applyMatrix4(M);
  return (B, dusk) => {
    const eye = engine.camera.position, zoom = Math.tan(engine.camera.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180);
    for (const { name, matrix: M, seed, brake } of cars()) {
      const on = smooth(0, 0.35, 1.8 - 3.6 * seed - dusk); if (on <= 0) continue; const L = carLamps(name); if (!L) continue; const d = eye.distanceTo(at(M, 0, 0.7, 0)) * zoom, seen = on * (1 - smooth(...SIGHT, d)); if (seen <= 0) continue;
      const tone = seed * 7.31 % 1 < 0.58 ? LED : HALOGEN, e = M.elements; f.set(-e[8], -e[9], -e[10]).normalize(); const near = on * (1 - smooth(...NEAR, d)), two = 1 - smooth(...PAIR, d), front = L.front, rear = L.rear;
      for (const s of [1, -1]) {
        front.forEach(([x, y, z, q], i) => { if (i > 1) return; at(M, x * s, y, z); B.disc(p.x, p.y, p.z, f.x, f.y, f.z, HEAD, q, LOW * seen * (i ? 0.25 : 0.75), tone); }); const [x, y, z] = front[0]; if (near * two > 0) { at(M, x * s, y, z); B.beam(p.x, p.y, p.z, f.x, f.y, f.z, DIPPED, 62, LOW * near * two, tone); }
        rear.forEach(([x, y, z, q], i) => { if (i > 1) return; at(M, x * s, y, z); B.disc(p.x, p.y, p.z, -f.x, -f.y, -f.z, TAIL, q * 0.8, seen * (5 + 60 * brake * (i ? 1 : 0.6)), RED); });
      }
      if (near * (1 - two) > 0) { at(M, 0, front[0][1], front[0][2]); B.beam(p.x, p.y, p.z, f.x, f.y, f.z, DIPPED, 62, LOW * 2 * near * (1 - two), tone); }
      const glow = near * (1 - smooth(40, 70, d)); if (glow > 0) { const [, y, z] = rear[0]; at(M, 0, y, z + 0.25); B.beam(p.x, p.y, p.z, -f.x, -f.y, -f.z, BACK, 5.5, glow * (6 + 55 * brake), RED); }
    }
  };
}

// The cable cars: one headlamp in the middle of the front, the lamps under the ceiling and over the rear platform. list(): [{ matrix, brake }].
export function cableLights(engine, list) {
  const p = new THREE.Vector3(), f = new THREE.Vector3(), at = (M, x, y, z) => p.set(x, y, z).applyMatrix4(M);
  return (B, dusk) => { const on = smooth(0, 0.4, 2.5 - dusk); if (on <= 0) return; const eye = engine.camera.position; for (const { matrix: M } of list()) {
    const e = M.elements; f.set(-e[8], -e[9], -e[10]).normalize(); at(M, 0, 1.09, -4.215); const d = eye.distanceTo(p), near = on * (1 - smooth(110, 150, d)), seen = on * (1 - smooth(...SIGHT, d)); if (seen <= 0) continue; B.disc(p.x, p.y, p.z, f.x, f.y, f.z, HEAD, 0.068, 9000 * seen, WARM); if (near > 0) B.beam(p.x, p.y, p.z, f.x, f.y, f.z, DIPPED, 48, 9000 * near, WARM);
    for (const s of [1, -1]) { at(M, 0.63 * s, 0.458, 4.14); B.disc(p.x, p.y, p.z, -f.x, -f.y, -f.z, TAIL, 0.026, 6 * seen, RED); } if (near > 0) for (const [x, y, z, cd] of [[0, 2.62, 0.35, 85], [0, 2.62, 2.2, 85], [0, 2.5, -1.9, 70], [0.6, 2.72, 3.29, 45]]) { at(M, x, y, z); B.beam(p.x, p.y, p.z, 0, -1, 0, ROUND, 5.2, cd * near, WARM); }
  } };
}

// What drives in the page now: the traffic of the home streets and its cable cars.
export function drive(sf, beams) {
  const V = {}, e = sf.engine; beams.sources.push(carLights(e, () => { const T = sf.dress?.traffic?.T; if (!T) return []; const l = []; for (const c of T.all) { if (c.cable || !c.on || !c.was?.on) continue; const v = T.view(c, T.a ?? 1, V); l.push({ name: c.name, matrix: pose(v.x, v.y, v.z, v.yaw, v.pitch, v.roll), seed: c.seed, brake: c.v < 0.25 ? 1 : sat((-c.a - 0.35) / 0.5) }); } return l; }));
  beams.sources.push(cableLights(e, () => (sf.dress?.traffic?.cars ?? []).filter(o => o.c.on)));
}
