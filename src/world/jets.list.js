// Where water runs (drawn by jets.js). By hand: the falls and jets somebody measured. By rule: every other fountain whose basin the open map outlines; how high its jets rise follows from the size of the basin.
import { CHANNEL, FALLS, POOL, SPILL } from '../../regions/squares/yerba.plan.js';
import { WATER } from '../../regions/falls/water.js';
import { POND } from './ponds/list.js';

const spill = SPILL.slice(1).map((b, i) => ({ a: SPILL[i], b, top: POOL, foot: CHANNEL + 0.02, out: [0, 0] })).map(l => { const dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], q = Math.hypot(dx, dz); return { ...l, a: [l.a[0] + dz / q * 0.17, l.a[1] - dx / q * 0.17], b: [l.b[0] + dz / q * 0.17, l.b[1] - dx / q * 0.17], out: [dz / q * 0.35, -dx / q * 0.35], much: 0.75, loose: 0.3 }; });
export const FOUNTAINS = [
  { id: 'legion', at: [-7040.2, 1835.9], water: 112.985, high: 9, r: 14, jets: [{ at: [-7040.2, 1835.9], up: 7.6, much: 1700, thick: 0.019, spread: 0.024 }] },
  { id: 'lagoon', at: [-2458.6, -59.7], water: 1.64, high: 8, r: 9, jets: [{ at: [-2458.6, -59.7], up: 4.95, much: 1700, thick: 0.02, spread: 0.045 }], jet: { up: 5.0 }, near: () => import('../../regions/marina/fountain/place.js') }, // in the lagoon of the Palace of Fine Arts: its place from the air, its height (jet.up: metres above the water) from photographs
  { id: 'yerba', at: [1541, 1866], water: 11.04, high: 7, r: 34, falls: [...FALLS, ...spill] },
  ...WATER,
];
const SKIP = new Set(['yerba', 'w1167668187']); // they have their falls
export function fountains(ponds) {
  const out = [...FOUNTAINS]; for (const o of ponds) { if (o.kind !== POND.FOUNTAIN || SKIP.has(o.id)) continue; const r = o.rings[0]; let x = 0, z = 0, a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], k = p[0] * q[1] - q[0] * p[1]; a += k; x += (p[0] + q[0]) * k; z += (p[1] + q[1]) * k; } x /= 3 * a; z /= 3 * a; if (Math.abs(a / 2) < 6) continue;
    // the longest side gives the direction; how long and how wide the basin is along it
    let best = 0, u = [1, 0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; } }); let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9; for (const p of r) { const s = (p[0] - x) * u[0] + (p[1] - z) * u[1], t = (p[1] - z) * u[0] - (p[0] - x) * u[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    let L = s1 - s0, W = t1 - t0; if (W > L) { u = [-u[1], u[0]]; [L, W] = [W, L]; [s0, s1] = [t0, t1]; } const jets = [];
    if (L < 1.7 * W) { const R = W / 2, up = Math.min(4.2, 0.45 + 0.42 * R); jets.push({ at: [x, z], up, thick: 0.013 }); if (R > 1.9) for (let i = 0, n = Math.min(16, Math.round(R * 3.2)); i < n; i++) { const b = i / n * 6.2832, c = Math.cos(b), s = Math.sin(b); jets.push({ at: [x + c * R * 0.72, z + s * R * 0.72], to: [x + c * R * 0.22, z + s * R * 0.22], up: 0.38 + 0.18 * R, much: 60, thick: 0.007 }); } }
    else for (let i = 0, n = Math.max(2, Math.min(24, Math.round(L / Math.max(1.4, W * 0.5)))); i < n; i++) { const s = s0 + (s1 - s0) * (i + 0.5) / n; jets.push({ at: [x + u[0] * s, z + u[1] * s], up: Math.min(2.2, 0.55 + 0.22 * W) * (i % 2 ? 0.8 : 1), thick: 0.009 }); }
    out.push({ id: o.id, at: [x, z], water: o.level, high: 4, r: L / 2 + 3, jets }); }
  return out;
}
