// How far the rooms of a house reach where the ground around it lies higher than their floors: a small picture of the plan, half a metre a spot, 128 at the edge of the rooms, 255 a metre inside. Pure; made by the helper that planned the house, used by under.js.
import { groundOf } from '../buildings/levels.js';

export const SPOT = 0.5;
const REACH = 1, OVER = 0.08, SKIN = 0.02, THICK = 0.4; // metres from the edge the picture knows about; so much the hole reaches into a wall, and right up to its outer face where the wall is no thicker than that, for low walls of the ground stand behind it; never farther: a bay hangs over the sidewalk
// P: the plan (plan.js). place(P, x, z): from the plan into the world. -> { x, z: number of the first spot, w, h, a }, or null: nothing of the house lies below the ground
export function footOf(P, place) {
  const top = (P.r.g ? Math.max(...P.r.ring.map((_, i) => groundOf(P.r, i).high)) : 0) + 0.05, floors = P.levels.filter(l => l.loops.length && l.y < top).map(l => l.loops.map(p => p.map(q => place(P, q[0], q[1]))));
  // Part of a low entrance can sit under soil even when its upstairs
  // hall lies well above the street. Only lower the ground under its steps.
  if (P.r.o2?.approach?.setback) for (const { step: t } of P.zones) if (t?.soffit && t.sill < top) {
    const [x0, z0, x1, z1] = t.rect;
    floors.push([[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => place(P, x, z))]);
  }
  if (!floors.length) return null;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const f of floors) for (const p of f) for (const [x, z] of p) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const x = Math.floor(x0 / SPOT) - 2, z = Math.floor(z0 / SPOT) - 2, w = Math.ceil(x1 / SPOT) + 2 - x, h = Math.ceil(z1 / SPOT) + 2 - z, a = new Uint8Array(w * h), skin = field(w, h, x, z, edges([P.r.ring, ...(P.r.holes ?? [])].map(p => p.map(q => place(P, ...P.S.plan(q))))));
  for (const f of floors) { const d = field(w, h, x, z, edges(f)); for (let i = 0; i < a.length; i++) { const t = skin[i] - d[i], v = Math.max(0, Math.min(255, Math.round(128 + (t > SKIN && t < THICK ? skin[i] - SKIN : Math.min(d[i] + OVER, skin[i] - SKIN)) / REACH * 127))); if (v > a[i]) a[i] = v; } }
  return { x, z, w, h, a };
}
function edges(loops) { const E = new Float64Array(loops.reduce((n, p) => n + p.length * 4, 0)); let n = 0; for (const p of loops) for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; E[n++] = p[i][0]; E[n++] = p[i][1]; E[n++] = q[0]; E[n++] = q[1]; } return E; }
// For every spot the distance to an outline, positive inside, no more than a metre and a half.
function field(w, h, x, z, E) {
  const o = new Float32Array(w * h), far = (REACH + THICK + 0.1) ** 2; for (let j = 0; j < h; j++) { const pz = (z + j) * SPOT; for (let i = 0; i < w; i++) { const px = (x + i) * SPOT; let d = far, inside = false; for (let k = 0; k < E.length; k += 4) { const ax = E[k], az = E[k + 1], bx = E[k + 2], bz = E[k + 3]; if ((az > pz) !== (bz > pz) && px < (bx - ax) * (pz - az) / (bz - az) + ax) inside = !inside; const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez || 1))), vx = px - ax - ex * t, vz = pz - az - ez * t, l = vx * vx + vz * vz; if (l < d) d = l; }
    o[j * w + i] = (inside ? 1 : -1) * Math.sqrt(d); } } return o;
}
