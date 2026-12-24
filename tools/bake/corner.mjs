// The crossing of Hyde and Lombard, where a visit starts: what stands there one by one. Positions of poles, lamps, crowns and hedges come from the 2023 laser scan,
// the plates from the city's sign list, their order and the planting from photographs.
import { fromGrid } from './lib.mjs';

const W = fromGrid(-1, 0), E = fromGrid(1, 0), N = fromGrid(0, -1), S = fromGrid(0, 1);
// [x, z, direction of the arm]
export const LAMPS = [[-12.54, -45.43, E], [-2.60, -66.49, W], [-19.21, -60.23, S]];
// Poles with their plates from the top down; `on` hangs them on the lamp with that number instead. `face` is the way the plates look.
export const POSTS = [
  { p: [-16.5, -47.6], face: W, k: ['NO_TRUCKS', 'STOP', 'CROSS_TRAFFIC'] }, { on: 0, face: N, k: ['NO_LEFT'] },
  { p: [2.19, -46.89], face: S, k: ['NO_RIGHT', 'STOP', 'CROSS_TRAFFIC'] }, { p: [2.6, -44.6], face: N, k: ['NO_LEFT'] }, { p: [4.4, -49.8], face: W, k: ['TOUR_BUS', 'NO_SKATE'] },
  { on: 1, face: S, k: ['NO_RIGHT', 'RESIDENTS_ONLY_TURN', 'MIRROR'] }, { on: 1, face: N, k: ['NO_LEFT'] },
  { on: 2, names: [['name:lombard', E, '1100']], up: 4.98 }, { on: 2, face: W, k: ['NO_BLOCK'], up: 5.67 }, { p: [-15.9, -66.4], face: N, k: ['NO_LEFT', 'PED', 'ARROW_DOWN'] }, { p: [-41.0, -58.5], face: fromGrid(0.94, 0.34), k: ['PERMIT_A', 'PARK_SMART'] },
];
// Rows of the city's list that the poles above already carry: everything it puts at this crossing's four corners.
export const covered = (x, z) => Math.abs(x + 8) < 16 && Math.abs(z + 55) < 18;

// Hedges: [x, z, height of the top above the sea]
const HEDGES = [
  { w: 0.96, leaf: 'box', round: 0.38, bloom: 'jasmine', p: [[-33.2, 88.35], [-32.5, 88.55], [-31.4, 88.6], [-30.2, 88.55], [-29.2, 88.35], [-28.1, 87.75], [-27.1, 87.20], [-26.3, 86.7], [-25.85, 86.4]].map(([u, y]) => [...fromGrid(u, -66.16), y]) }, // star jasmine clipped into a green wall beside the steps of 1100 Lombard, its top falling with them
];
// A hedge along the top of a retaining wall: how far behind its face, how wide, how high above the ground there.
const ON_WALL = [{ near: [-24.6, -98], from: -106, to: -86.5, back: 0.75, w: 1.05, h: z => 1.75 - 0.35 * Math.max(0, Math.min(1, (z + 100) / 8)) }];
export function cornerHedges(ground, setbacks) {
  const out = HEDGES.map(h => ({ bed: 'corner', w: h.w, leaf: h.leaf, ...(h.round ? { round: h.round } : {}), ...(h.bloom ? { bloom: h.bloom } : {}), p: h.p.map(([x, z, top]) => { const y = ground(x, z); return [x, y, z, top - y]; }) }));
  for (const o of ON_WALL) {
    let s = null, bd = 1e9; for (const q of setbacks) for (const p of q.line) { const d = Math.hypot(p[0] - o.near[0], p[1] - o.near[1]); if (d < bd) { bd = d; s = q; } } if (!s || bd > 3) continue; const n = s.line.length, l = [];
    s.line.forEach((p, i) => { if (p[1] < o.from || p[1] > o.to) return; const b = s.ring[2 * n - 1 - i], k = o.back / (Math.hypot(b[0] - p[0], b[1] - p[1]) || 1), x = p[0] + (b[0] - p[0]) * k, z = p[1] + (b[1] - p[1]) * k; l.push([x, ground(x, z), z, o.h(p[1])]); }); if (l.length > 4) out.push({ bed: 'corner', w: o.w, leaf: 'box', p: l.filter((_, i) => i % 2 === 0) });
  }
  return out;
}
