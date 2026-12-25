// Flights of steps and roadway. People draw the city's stairways a metre or two beside the truth, the city's curb lines know nothing of them, and so a flight may lie in the lane beside its sidewalk, run on across a street,
// or climb a hillside that counts as roadway. Nobody drives over steps:
//   a flight that runs along a curb, on its wrong side, moves over onto the sidewalk
//   a flight on ground too steep for cars keeps its strip of that ground, which is no roadway then (changes v)
//   a scrap of roadway in the middle of a stairway becomes part of it
//   a flight that climbs to a footbridge while the ground stays level is not on the ground at all
//   everything else ends at the curb
import { PLACE } from '../../../src/world/ground/facts.js';
import { dist } from '../lib.mjs';

const { ROAD, WALK, LOT } = PLACE, SCRAP = 160 /* m² */, STEP = 0.25, BESIDE = 4.2 /* metres to the sidewalk */, STEEP = 0.34;
const sample = p => { const S = []; let left = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = dist(a, b); if (l < 1e-6) continue; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; let s = left; for (; s < l; s += STEP) S.push({ x: a[0] + dx * s, z: a[1] + dz * s, dx, dz }); left = s - l; if (i === p.length - 1) S.push({ x: b[0], z: b[1], dx, dz }); } return S; };
const runsOf = (S, on) => { const R = []; let a = -1; for (let i = 0; i <= S.length; i++) if (i < S.length && on(S[i])) { if (a < 0) a = i; } else if (a >= 0) { if (R.length && a - R.at(-1)[1] < 3) R.at(-1)[1] = i; else R.push([a, i]); a = -1; } return R; }; // [from, to)

// steps: [{ p, t }], T: the terrain, v: classes on its grid (settled), left: cells to leave alone -> { list: [{ ...way, p, n }], say, carved: the cells that were taken from the roadway }
export function flights(steps, { T, v, left }) {
  const { W, H, x0, z0 } = T, cell = (x, z) => { const i = Math.floor(x - x0), k = Math.floor(z - z0); return i < 0 || k < 0 || i >= W || k >= H ? -1 : k * W + i; }, road = (x, z) => { const o = cell(x, z); return o >= 0 && v[o] === ROAD && !left?.[o]; }, list = [], carved = new Set(), say = { flightsMoved: 0, flightsCut: 0, flightsCarved: 0, flightsUp: 0, scraps: 0 };
  const scrap = o => { const part = [o], seen = new Set(part); for (let h = 0; h < part.length; h++) { const q = part[h], i = q % W; for (const t of [i ? q - 1 : -1, i < W - 1 ? q + 1 : -1, q - W, q + W < W * H ? q + W : -1]) if (t >= 0 && v[t] === ROAD && !seen.has(t)) { seen.add(t); part.push(t); if (part.length > SCRAP) return null; } } return part; };
  for (const w of steps) {
    if (w.deck) { const a = w.p[0], b = w.p.at(-1); let l = 0; for (let i = 1; i < w.p.length; i++) l += dist(w.p[i - 1], w.p[i]); if (Math.abs(T.at(...b) - T.at(...a)) < l * 0.2) { say.flightsUp++; continue; } }
    const half = Math.min(2.5, (parseFloat(w.t.width) || 1.8) / 2), known = parseInt(w.t.step_count, 10) || 0; let p = w.p, S = sample(p), R = runsOf(S, q => road(q.x, q.z)); { let n = 0; for (const r of R) if ((r[1] - r[0]) * STEP > 1.5) { const m = S[(r[0] + r[1]) >> 1], part = road(m.x, m.z) ? scrap(cell(m.x, m.z)) : null; if (part) { for (const o of part) v[o] = WALK; n++; } } if (n) { say.scraps += n; R = runsOf(S, q => road(q.x, q.z)); } } if (!R.length) { list.push({ ...w, n: known }); continue; }
    const long = R.reduce((s, r) => Math.max(s, r[1] - r[0]), 0) * STEP;
    if (long > 1.4) { // is there a sidewalk or a lot all along one side?
      const all = R.flatMap(r => S.slice(...r)); let best = null; for (const s of [1, -1]) { const D = all.map(q => { for (let r = 0; r <= BESIDE; r += 0.25) if (!road(q.x - q.dz * s * r, q.z + q.dx * s * r)) return r; return 9; }).sort((a, b) => a - b), f = t => D[Math.min(D.length - 1, Math.floor(D.length * t))]; if (f(0.85) > BESIDE || f(0.85) - f(0.15) > 2) continue; if (!best || f(0.5) < best.d) best = { s, d: f(0.5), far: f(0.85) }; }
      if (best) { const by = (best.far + half + 0.15) * best.s, L = S.map(q => [q.x - q.dz * by, q.z + q.dx * by]), M = sample(L); if (M.filter(q => road(q.x, q.z)).length * STEP < long * 0.25) { p = L.filter((_, i) => i % 4 === 0 || i === L.length - 1); S = sample(p); R = runsOf(S, q => road(q.x, q.z)); say.flightsMoved++; } }
      // Too steep for a street: the ground under the steps belongs to them.
      for (const r of R) { const a = S[r[0]], b = S[Math.min(S.length - 1, r[1])], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 1.4 || Math.abs(T.at(b.x, b.z) - T.at(a.x, a.z)) < l * STEEP) continue; for (const q of S.slice(...r)) for (let c = -half - 0.6; c <= half + 0.6; c += 0.4) { const o = cell(q.x - q.dz * c, q.z + q.dx * c); if (o >= 0 && v[o] === ROAD) { v[o] = LOT; carved.add(o); } } say.flightsCarved++; }
      R = runsOf(S, q => road(q.x, q.z));
    }
    if (!R.length) { list.push({ ...w, p, n: known }); continue; }
    const parts = []; let from = 0; for (const r of [...R, [S.length, S.length]]) { if (r[0] - from > 0.9 / STEP) parts.push(S.slice(from, r[0])); from = r[1]; } say.flightsCut++; const rise = parts.map(l => Math.abs(T.at(l.at(-1).x, l.at(-1).z) - T.at(l[0].x, l[0].z))), sum = rise.reduce((a, b) => a + b, 0) || 1, whole = Math.max(sum, Math.abs(T.at(S.at(-1).x, S.at(-1).z) - T.at(S[0].x, S[0].z)));
    parts.forEach((l, i) => { const q = l.filter((_, k) => k % 4 === 0 || k === l.length - 1).map(c => [c.x, c.z]); if (q.length > 1) list.push({ ...w, p: q, n: known ? Math.round(known * rise[i] / whole) : 0 }); });
  }
  return { list, say, carved };
}
