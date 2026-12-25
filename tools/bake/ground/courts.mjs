// Sunken courts: their edges as walls with a parapet, open where stairs come down.
//   courts(T, on, steps)   -> WALL lines for grow.js, higher ground on the right. on: cells of the courts on T's grid (terrainOf(...).court), steps: stairs, { p, t }
import { LINE, PLACE } from '../../../src/world/ground/facts.js'; import { segDist } from '../lib.mjs'; import { bands, wallLines } from './levels.mjs';

export const COURTS = [[1527, 1389, 16]]; // the plaza at Market and Montgomery Street, with an entrance to the station
export const inCourt = (x, z) => COURTS.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]);
const RAIL = 1.02, GAP = 0.45;

export function courts(T, on, steps) {
  if (!on) return []; const out = [], B = bands(T, o => on[o]);
  for (const l of wallLines(T, B, o => on[o] === 1)) {
    const near = steps.filter(w => w.p.some(q => l.p.some(p => Math.abs(p[0] - q[0]) < 30 && Math.abs(p[1] - q[1]) < 30))), shut = p => !near.some(w => { const half = Math.min(4, (parseFloat(w.t?.width) || 1.8) / 2) + GAP; for (let i = 1; i < w.p.length; i++) if (segDist(...p, w.p[i - 1], w.p[i]) < half) return true; return false; });
    // every 0.4 m: a gap as wide as the stairs is not lost between two corners
    const q = []; for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n; q.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], lo: l.lo[i - 1] + (l.lo[i] - l.lo[i - 1]) * t, hi: l.hi[i - 1] + (l.hi[i] - l.hi[i - 1]) * t }); } }
    for (let a = 0; a < q.length;) { if (!shut(q[a].p)) { a++; continue; } let b = a; while (b < q.length && shut(q[b].p)) b++; const r = q.slice(a, b).filter((_, i, all) => i % 3 === 0 || i === all.length - 1); a = b; if (r.length < 3) continue; const y = r.map(c => [c.lo, Math.max(c.hi, c.lo + 0.05), Math.max(c.hi, c.lo + 0.05) + RAIL]); out.push({ k: LINE.WALL, p: r.map(c => c.p), y, sides: r.slice(1).map(() => [PLACE.LOT, PLACE.LOT]), court: true }); }
  }
  return out;
}
