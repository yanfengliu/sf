// The lamps of everything that drives, after dark: dipped headlamps that light the road, rear lamps, brake lights, and the lit cabin of the cable cars.
// Drivers switch on one by one around sunset, a few minutes apart. Headlamps are halogen or LED, by the car's own number.
import * as THREE from 'three';
import { aim, outside } from '../../engine/batch.js';
import { BACK, DIPPED, HEAD, ROUND, TAIL } from '../../engine/beams.js';
import { carLamps } from '../assets/cars.js';
import { work } from '../load.js';

const LED = [1.07, 0.99, 0.92], HALOGEN = [1.62, 0.88, 0.36], RED = [4.35, 0.10, 0.015], WARM = [1.82, 0.83, 0.25], sat = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const LOW = 19000, NEAR = [105, 140], PAIR = [38, 52], ONE = 120, POOL = [420, 640], AHEAD = 28; // candelas of a headlamp; metres at which its beam fades out, at which two beams become one, from which on each lamp is one point and only the end that faces the camera has any, and at which the pool on the road before a car fades out; how far that pool reaches
// The cars that really drive are all within 1,100 m of the camera, or nearer where there are too many of them. Over the last stretch they hand over to the far ones (night/streams.js). -> [from, to] in metres
export const HAND = [950, 1070], handAt = edge => [Math.max(edge - 150, edge * 0.7), edge - 30];

// A source for the engine's beams (engine/beams.js). each(f): calls f(name, M, seed: 0..1, brake: 0..1) for whatever drives now; M: the first three rows of its matrix.
export function carLights(engine, each, lampsOf = carLamps) {
  const p = new THREE.Vector3(), f = new THREE.Vector3(), at = (M, x, y, z) => p.set(M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]); let B, dusk, eye, zoom, wide, wider, hand = HAND;
  const car = (name, M, seed, brake) => {
    const X = M[3], Y = M[7] + 0.7, Z = M[11], dx = eye.x - X, dy = eye.y - Y, dz = eye.z - Z, flat = dx * dx + dz * dz, square = flat + dy * dy, late = 1.8 - 3.6 * seed - dusk; if (late <= 0 || flat >= hand[1] * hand[1] || square > 8100 && outside(X, Y, Z, square < wide ? 66 : square < wider ? 32 : 3)) return; // not lit yet, too far, or out of the picture, and so is all it lights
    const L = lampsOf(name); if (!L) return; const far = Math.sqrt(square), d = far * zoom, on = smooth(0, 0.35, late), seen = on * (1 - smooth(hand[0], hand[1], Math.sqrt(flat))), tone = seed * 7.31 % 1 < 0.58 ? LED : HALOGEN, front = L.front, rear = L.rear; f.set(-M[2], -M[6], -M[10]);
    if (far > ONE) { // what the lamps of one side give together. Most cars are here, so nothing new is made in memory
      const ahead = f.x * dx + f.y * dy + f.z * dz > 0, l = (ahead ? front : rear)[0], y = l[1], z = l[2], q = l[3], cx = M[1] * y + M[2] * z + X, cy = M[5] * y + M[6] * z + M[7], cz = M[9] * y + M[10] * z + Z, back = seen * (7 + 70 * brake); let x = l[0];
      for (let i = 0; i < 2; i++, x = -x) if (ahead) B.disc(cx + M[0] * x, cy + M[4] * x, cz + M[8] * x, f.x, f.y, f.z, HEAD, q, LOW * seen, tone); else B.disc(cx + M[0] * x, cy + M[4] * x, cz + M[8] * x, -f.x, -f.y, -f.z, TAIL, q * 0.8, back, RED);
    } else for (const s of [1, -1]) {
      front.forEach(([x, y, z, q], i) => { if (i > 1) return; at(M, x * s, y, z); B.disc(p.x, p.y, p.z, f.x, f.y, f.z, HEAD, q, LOW * seen * (i ? 0.25 : 0.75), tone); });
      rear.forEach(([x, y, z, q], i) => { if (i > 1) return; at(M, x * s, y, z); B.disc(p.x, p.y, p.z, -f.x, -f.y, -f.z, TAIL, q * 0.8, seen * (5 + 60 * brake * (i ? 1 : 0.6)), RED); });
    }
    if (d > NEAR[0] && d < POOL[1]) { const l = front[0], y = l[1], z = l[2]; B.beam(M[1] * y + M[2] * z + X, M[5] * y + M[6] * z + M[7], M[9] * y + M[10] * z + Z, f.x, f.y, f.z, DIPPED, AHEAD, LOW * 2 * seen * smooth(NEAR[0], NEAR[1], d) * (1 - smooth(POOL[0], POOL[1], d)), tone, 0); } // from above a street shows more of the pools that cars push before them than of their lamps
    if (d >= NEAR[1]) return; const near = on * (1 - smooth(...NEAR, d)), two = 1 - smooth(...PAIR, d), [x, y, z] = front[0];
    if (two > 0) for (const s of [1, -1]) { at(M, x * s, y, z); B.beam(p.x, p.y, p.z, f.x, f.y, f.z, DIPPED, 62, LOW * near * two, tone); } if (two < 1) { at(M, 0, y, z); B.beam(p.x, p.y, p.z, f.x, f.y, f.z, DIPPED, 62, LOW * 2 * near * (1 - two), tone); }
    const glow = near * (1 - smooth(40, 70, d)); if (glow > 0) { const [, y, z] = rear[0]; at(M, 0, y, z + 0.25); B.beam(p.x, p.y, p.z, -f.x, -f.y, -f.z, BACK, 5.5, glow * (6 + 55 * brake), RED); }
  };
  return (to, height, ends) => { B = to; dusk = height; hand = ends ?? HAND; if (dusk > 1.8) return; eye = engine.camera.position; zoom = Math.tan(engine.camera.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180); wide = (NEAR[1] / zoom) ** 2; wider = (POOL[1] / zoom) ** 2; aim(engine.camera); each(car); };
}

// The cable cars: one headlamp in the middle of the front, the lamps under the ceiling and over the rear platform. list(): [{ matrix, brake }].
export function cableLights(engine, list) {
  const p = new THREE.Vector3(), f = new THREE.Vector3(), at = (M, x, y, z) => p.set(x, y, z).applyMatrix4(M);
  return (B, dusk) => { const on = smooth(0, 0.4, 2.5 - dusk); if (on <= 0) return; const eye = engine.camera.position; for (const { matrix: M } of list()) {
    const e = M.elements; f.set(-e[8], -e[9], -e[10]).normalize(); at(M, 0, 1.09, -4.215); const d = eye.distanceTo(p), near = on * (1 - smooth(110, 150, d)), seen = on * (1 - smooth(...HAND, d)); if (seen <= 0) continue; B.disc(p.x, p.y, p.z, f.x, f.y, f.z, HEAD, 0.068, 9000 * seen, WARM); if (near > 0) B.beam(p.x, p.y, p.z, f.x, f.y, f.z, DIPPED, 48, 9000 * near, WARM);
    for (const s of [1, -1]) { at(M, 0.63 * s, 0.458, 4.14); B.disc(p.x, p.y, p.z, -f.x, -f.y, -f.z, TAIL, 0.026, 6 * seen, RED); } if (near > 0) for (const [x, y, z, cd] of [[0, 2.62, 0.35, 85], [0, 2.62, 2.2, 85], [0, 2.5, -1.9, 70], [0.6, 2.72, 3.29, 45]]) { at(M, x, y, z); B.beam(p.x, p.y, p.z, 0, -1, 0, ROUND, 5.2, cd * near, WARM); }
  } };
}

// What drives in the page now: the cars around the camera, beyond them the lamps of all the others (night/streams.js), and the ships in the bay (night/boats.js). The last two are fetched as soon as the sun is low.
export function drive(sf, beams) {
  const e = sf.engine, traffic = () => sf.dress?.traffic?.T; let edge = 1100, far = null;
  const shine = carLights(e, car => { const T = traffic(); if (T) for (const c of T.all) if (c.M && c.on && c.was?.on) car(c.name, c.M, c.seed, c.v < 0.25 ? 1 : sat((-c.a - 0.35) / 0.5)); });
  beams.sources.push((B, dusk, dt) => {
    if (dusk > 1.8) return; const T = traffic(), { x, z } = e.camera.position; let most = 1100; if (T?.all.length > 600) { most = 0; for (const c of T.all) { const d = (c.M[3] - x) ** 2 + (c.M[11] - z) ** 2; if (d > most) most = d; } most = Math.min(1100, Math.max(280, Math.sqrt(most))); } edge += (most - edge) * (1 - Math.exp(-dt * 1.5)); shine(B, dusk, handAt(edge));
  });
  beams.sources.push(cableLights(e, () => (sf.dress?.traffic?.cars ?? []).filter(o => o.c.on)));
  // The moment of the day in seconds: that of the people, once they are there.
  const moment = () => { const b = sf.dress?.people?.residents?.base; return b ? b.T + 14400 + sf.clock - b.clock : sf.time * 3600 + sf.clock; };
  const come = async () => { const [{ Streams }, { shipLights }, data] = await Promise.all([import('./night/streams.js'), import('./night/boats.js'), work('lamps', { name: 'cars from afar', task: 'streams' })]); beams.sources.push(shipLights(e, () => sf.dress?.boats?.boats ?? [])); e.glows.push(await new Streams(e, data, { moment, from: () => (handAt(edge)[0] + handAt(edge)[1]) / 2 }).build()); };
  const look = () => { if (!far && e.sky.sun.y < 0.06) (e.baking ??= []).push(far = come().catch(err => console.error('[sf] far traffic', err))); }, was = sf.onTime; sf.onTime = h => { was?.(h); look(); }; look();
}
