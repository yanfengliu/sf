// The way up to the street doors of a house: how high its own steps, landings and stoops stand in front of each door, read from the drawn house itself, so that whoever walks up to a door steps on what they see. Pure, without three.js: runs in the helper that planned the house.
import { build } from '../buildings/house.js';

export const CELL = 0.1, WIDE = 2.6, FAR = 5.2, BACK = 0.3; // metres: size of a cell, how far to both sides of the door, out from the leaf and in from it
// g: a gate of ways.js (its place in metres of the plan, n pointing in), y: height of its sill; frame: plan to world (ways.js). base: height of the record's foot above the sea.
// -> for each gate { x0, z0, w, h, y: heights above the foot of the house, NaN where nothing of the house can be stood on }, in cells of the plan
export function porches(r, gates, frame, base) {
  if (!gates.length) return []; const access = r.o2?.approach, far = access?.flight ? 8 : access ? 6 : FAR;
  const f = frame, turn = f[2] * f[2] + f[3] * f[3] || 1, G = build(r, 0), P = G.pos, N = G.nor, I = G.idx, maps = gates.map(g => { const s = [-g.n[1], g.n[0]], c = [[-WIDE, -far], [WIDE, -far], [WIDE, BACK], [-WIDE, BACK]].map(([u, v]) => [g.at[0] + s[0] * u + g.n[0] * v, g.at[1] + s[1] * u + g.n[1] * v]), x0 = Math.min(...c.map(p => p[0])), z0 = Math.min(...c.map(p => p[1])), w = Math.ceil((Math.max(...c.map(p => p[0])) - x0) / CELL), h = Math.ceil((Math.max(...c.map(p => p[1])) - z0) / CELL); return { x0, z0, w, h, top: g.y + 0.3, low: g.y - 4.2, x: Math.abs(s[0]) > 0.5, y: new Float32Array(w * h).fill(NaN) }; });
  // A return flight can pass below the landing at its own door.
  // Map it independently so the higher slab does not hide the way up.
  const below = access?.turn ? maps.map(m => ({ ...m, y: new Float32Array(m.w * m.h).fill(NaN), top: m.top - 1.2 })) : null;
  if (access) for (const gate of gates) {
    if (access.alley && gate.shop) continue;
    gate.rise = null; // all treads are present
    if (access.flight) gate.range = far;
  }
  const X = new Float64Array(3), Z = new Float64Array(3), Y = new Float64Array(3); for (let t = 0; t < I.length; t += 3) {
    if (N[I[t] * 4 + 1] < 90 || N[I[t] * 4 + 3] < 0) continue; /* leaves and gates move */ for (let k = 0; k < 3; k++) { const q = I[t + k] * 3, a = P[q] - f[0], b = P[q + 2] - f[1]; X[k] = (a * f[2] + b * f[3]) / turn; Z[k] = (a * f[4] + b * f[5]) / turn; Y[k] = P[q + 1] - base; }
    for (const m of maps) lay(m, X, Y, Z); if (below) for (const m of below) lay(m, X, Y, Z); }
  // A straightened room wall can stand farther back than the outer
  // door. Carry the sill through this reveal to the interior floor.
  // The exterior mesh alone ends at the leaf.
  if (access?.hall) for (const [k, gate] of gates.entries()) {
    const length = gate.reach - access.hall;
    if (length < 0.25) continue;
    const m = maps[k], [u, v] = gate.n;
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
      const x = m.x0 + (i + 0.5) * CELL - gate.at[0], z = m.z0 + (j + 0.5) * CELL - gate.at[1];
      const d = -x * u - z * v;
      if (d >= 0 && d <= length + CELL && Math.abs(z * u - x * v) < gate.w / 2) m.y[j * m.w + i] = gate.y;
    }
  }
  const finish = m => { close(m); broad(m); const { x0, z0, w, h, y } = m; return { x0, z0, w, h, y }; };
  return maps.map((m, k) => below ? { ...finish(m), lower: finish(below[k]) } : finish(m));
}
// Writes one triangle that faces up into a map: the highest surface counts.
function lay(m, X, Y, Z) {
  const hi = Math.max(Y[0], Y[1], Y[2]), lo = Math.min(Y[0], Y[1], Y[2]); if (hi > m.top || lo < m.low) return; const i0 = Math.max(0, Math.ceil((Math.min(X[0], X[1], X[2]) - m.x0) / CELL - 0.5)), i1 = Math.min(m.w - 1, Math.floor((Math.max(X[0], X[1], X[2]) - m.x0) / CELL - 0.5)), j0 = Math.max(0, Math.ceil((Math.min(Z[0], Z[1], Z[2]) - m.z0) / CELL - 0.5)), j1 = Math.min(m.h - 1, Math.floor((Math.max(Z[0], Z[1], Z[2]) - m.z0) / CELL - 0.5)); if (i1 < i0 || j1 < j0) return;
  const D = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]); if (Math.abs(D) < 1e-9) return;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = m.x0 + (i + 0.5) * CELL - X[0], z = m.z0 + (j + 0.5) * CELL - Z[0], a = (x * (Z[2] - Z[0]) - (X[2] - X[0]) * z) / D, b = ((X[1] - X[0]) * z - x * (Z[1] - Z[0])) / D; if (a < -1e-3 || b < -1e-3 || a + b > 1.001) continue; const y = Y[0] + a * (Y[1] - Y[0]) + b * (Y[2] - Y[0]), k = j * m.w + i; if (!(m.y[k] > y)) m.y[k] = y; }
}
// Hair-thin gaps between two treads are closed with the lower one.
function close(m) { const was = m.y.slice(), { w, h } = m; for (let j = 1; j + 1 < h; j++) for (let i = 1; i + 1 < w; i++) { const k = j * w + i; if (was[k] === was[k]) continue; const a = was[k - 1], b = was[k + 1], c = was[k - w], d = was[k + w]; if (a === a && b === b) m.y[k] = Math.min(a, b); else if (c === c && d === d) m.y[k] = Math.min(c, d); } }
// Handrails, the cheeks of a stair and the foot of an iron gate are no steps: what is narrower than half a metre across the way to the door goes down to what lies beside it.
function broad(m) { const N = 5, { w, h } = m, was = Float32Array.from(m.y, v => (v === v ? v : -1e3)), low = was.slice(), at = (a, i, j, q) => { const u = m.x ? i + q : i, v = m.x ? j : j + q; return u < 0 || v < 0 || u >= w || v >= h ? -1e3 : a[v * w + u]; }; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = 1e9; for (let q = 0; q < N; q++) v = Math.min(v, at(was, i, j, q)); low[j * w + i] = v; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = -1e3; for (let q = 0; q < N; q++) v = Math.max(v, at(low, i, j, -q)); m.y[j * w + i] = v < -999 ? NaN : v; } }
