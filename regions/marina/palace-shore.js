import { STY } from '../../src/world/assets/landmarks/styles.js';
import { W } from './palace-plan.js';

// Helpers for what grows along the lagoon of the Palace of Fine Arts: walking along a shore, distances to a line, the mass of plants as an eye sees it from afar.
const { cos, sin, hypot, min, max } = Math;
// Along a line in steps: f(x, z, towards the land x, z, metres from its start).
export function walk(L, step, f) { let d = 0, next = 0; for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; while (next <= d + l) { const t = next - d; f(a[0] + tx * t, a[1] + tz * t, tz, -tx, next); next += typeof step === 'function' ? step() : step; } d += l; } }
export const length = L => L.reduce((s, p, i) => i ? s + hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0, 0);
export const away = (L, x, z) => { let d = 1e9; for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; };
export const wave = (a, b) => 0.5 + 0.5 * sin(a) * cos(b);
const unit = (x, y, z) => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// A skin over rows of [x, z, y, colour, light] in the palace's axes, broken where a row is missing.
export function skin(G, rows) {
  const at = rows.map(r => r && r.map(([x, z, y]) => { const [X, Z] = W(x, z); return [X, y, Z]; })); for (let i = 0; i + 1 < rows.length; i++) { const A = at[i], B = at[i + 1]; if (!A || !B) continue; for (let j = 0; j + 1 < A.length; j++) { const [a, b, c, d] = [A[j], A[j + 1], B[j + 1], B[j]], p = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; let n = unit(...cross(p, q)); const turn = n[1] < 0; if (turn) n = n.map(v => -v); const o = G.n; [[a, rows[i][j]], [b, rows[i][j + 1]], [c, rows[i + 1][j + 1]], [d, rows[i + 1][j]]].forEach(([v, r]) => { G.use(r[3], { sty: STY.pfaLeaf, rough: 0.95, ao: r[4] ?? 0.9 }); G.v(...v, ...n, v[0], v[2]); }); if (turn) { G.t(o, o + 2, o + 1); G.t(o, o + 3, o + 2); } else { G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3); } } }
}
// The same rows cut into k pieces of equal length; neighbours share a row, so that no gap opens between them.
export const pieces = (rows, k) => Array.from({ length: k }, (_, i) => rows.slice(Math.floor(i * (rows.length - 1) / k), Math.floor((i + 1) * (rows.length - 1) / k) + 1));
