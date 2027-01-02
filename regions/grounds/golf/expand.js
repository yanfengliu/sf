// From plan.js to rings, things, and the ground of the courses. Used by ground.js, the page and the test.
import { plan } from './plan.js';
import { unpackRing, dec, U } from './pack.js';
export const rings = kind => plan[kind] ? plan[kind].split(',').map(unpackRing) : [];
export function things(kind) { const d = dec(plan[kind + 's']), out = []; let x = 0, z = 0; for (let i = 0; i < d.length; i += 5) { x += d[i]; z += d[i + 1]; out.push({ x: Math.round(x * 2) / 10, z: Math.round(z * 2) / 10, yaw: d[i + 2] / 64 * Math.PI, col: d[i + 3], ring: d[i + 4] }); } return out; }
// a ring w metres farther out all round
export function grow(ring, w) {
  let a = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }); const s = Math.sign(a) || 1;
  const n = ring.map((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l * s, -(q[0] - p[0]) / l * s]; });
  return ring.map((p, i) => { const u = n[(i + ring.length - 1) % ring.length], v = n[i], k = w / Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]); return [Math.round((p[0] + (u[0] + v[0]) * k) * 100) / 100, Math.round((p[1] + (u[1] + v[1]) * k) * 100) / 100]; });
}
const smooth = (stone, colour, vary = 0.07) => ({ stone, colour, size: 0, vary });
const striped = (colour, other, every, turn) => ({ stone: 'rubber', colour, size: 0, vary: 0.05, turn, bands: { every, wide: every / 2, colour: other } });
export function golfGround() {
  const gt = dec(plan.greenTurn), tt = dec(plan.teeTurn), areas = [], yards = [];
  for (const ring of rings('rough')) yards.push({ name: 'golf rough', ring, pave: { stone: 'wild', colour: '#77754a' } });
  for (const ring of rings('fairway')) yards.push({ name: 'golf fairway', ring, pave: { stone: 'lawn', colour: '#68843a' } });
  rings('green').forEach((ring, i) => areas.push({ name: 'golf collar', ring: grow(ring, 1.1), pave: smooth('rubber', '#4b7034') }, { name: 'golf green', ring, pave: striped('#5f873f', '#577d39', 3, gt[i]) }));
  rings('tee').forEach((ring, i) => areas.push({ name: 'golf tee', ring, up: 0.1, edge: 'soil', pave: striped('#527636', '#4b6d31', 1.6, tt[i]) }));
  // the lip: a rim of turf 30 cm wide stands 5 cm up round each bunker, and inside it the ground is cut away (heights of areas on one another add up: 28 cm below the turf)
  rings('bunker').forEach((ring, i) => areas.push({ name: 'golf lip', ring: grow(ring, 0.3), up: 0.05, edge: 'soil', pave: { stone: 'lawn', colour: '#557238' } }, { name: 'golf bunker', ring, up: -0.33, edge: 'soil', pave: { stone: 'sand', colour: '#cdb891', turn: (i * 47) % 180, bands: { every: 0.36, wide: 0.12, colour: '#c0aa83' } } }));
  return { areas, yards };
}
