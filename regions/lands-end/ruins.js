// What is left of the walls of the Sutro Baths: concrete of 1896 that has burned and then stood in the spray for sixty years. Lines, heights and thicknesses are those of the laser survey (plan.js); broken edges, hollows, missing pieces and openings are laid on by rule. The clean walls in ground.js stay below these and hold what walks and swims there.
import { noise, STY } from '../../src/world/assets/landmarks/kit.js';
import { plain } from '../../src/world/assets/landmarks/styles.js';
import { LOW, broken } from './broken.js'; import { WALLS } from './plan.js';

// Poured in lifts of two and a half feet; rain and rust run down from the edges, weed and damp come up from the water, pebbles show where the skin has gone
const wet = { joint: [0, 0.76, 0.013, 0.14], weather: [0.24, 0.36, 0.30, 0] }, fine = y => ({ of: 'stone', pit: 0.75, sand: 0.8, mortar: 0.1, chip: 0.6, soot: 0.85, grow: 0.85, lichen: 0.35, foot: y });
plain('ruin', 'stone', { ...wet, more: [0, 0.14, 0, 0.95, 5.9, 2.6, 6.3, 1.6], fine: fine([4.3, 1.1]) });
plain('ruinHigh', 'stone', { ...wet, more: [0, 0.14, 0, 0.95, 8.7, 2.8, 7.9, 1.7, 18.6, 3.2], fine: fine([6.9, 0.7]) });

const { max, min, floor, ceil, hypot } = Math, ease = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function wall(G, [name, L, tops, thick], seed, near) {
  const [deep, gone, tones, gaps = []] = LOW[name], n = L.length, top = i => Array.isArray(tops) ? tops[i] : tops, step = near ? 0.34 : 1.3, rise = near ? 0.40 : 1.2, S = []; let run = 0;
  for (let i = 0; i + 1 < n; i++) { const a = L[i], b = L[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, c = max(1, ceil(l / step)), turn = (p, q) => { const e = L[p], f = L[q], m = hypot(f[0] - e[0], f[1] - e[1]) || 1; return [(f[0] - e[0]) / m, (f[1] - e[1]) / m]; };
    for (let k = i ? 1 : 0; k <= c; k++) { const t = k / c; let u = dx, v = dz, f = 1; if (k === c && i + 2 < n) { const q = turn(i + 1, i + 2), m = hypot(dx + q[0], dz + q[1]) || 1; u = (dx + q[0]) / m; v = (dz + q[1]) / m; f = 1 / max(0.45, u * dx + v * dz); } S.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: -v * f, nz: u * f, s: run + l * t, y: top(i) + (top(i + 1) - top(i)) * t }); } run += l; }
  for (const e of gaps.flatMap(g => [g[0] - 0.03, g[0] + 0.03, g[1] - 0.03, g[1] + 0.03])) { const i = S.findIndex(q => q.s > e); if (i < 1) continue; const p = S[i - 1], q = S[i], t = (e - p.s) / (q.s - p.s); S.splice(i, 0, Object.fromEntries(Object.keys(p).map(k => [k, p[k] + (q[k] - p[k]) * t]))); } // openings have upright sides
  // the edge: worn everywhere, in places a piece as long as a man has come off, in steps
  const loose = s => { const a = noise(s * 0.42 + seed * 3.7, 1.5, seed), b = noise(s * 1.35, 7.5, seed + 2), c = ease(0.60 - 0.22 * gone, 0.72 - 0.16 * gone, a) * gone; return 0.05 * (noise(s * 3.1, 3.3, seed) - 0.5) + 0.07 - 0.13 * gone * b - c * (0.16 + 0.55 * floor(b * 3.6) / 3); };
  for (const q of S) { q.top = q.y + loose(q.s); for (const [s0, s1, sill] of gaps) if (q.s > s0 && q.s < s1) q.top = min(q.top, sill + 0.10 * noise(q.s * 2.3, 5, seed)); }
  const half = thick / 2 + 0.11, low = min(...S.map(q => q.y)) - deep, rows = max(2, ceil(deep / rise)), dent = (q, y, e) => 0.075 * (noise(q.s * 0.9 + seed, y * 1.1, e * 3) - 0.5) + 0.05 * (noise(q.s * 2.7, y * 2.9 + seed, e * 5) - 0.5) - (near ? 0.07 * ease(0.66, 0.74, noise(q.s * 1.6 + 9, y * 1.8, seed + e)) : 0);
  // a section: up one side, over the broken top, down the other
  const ring = q => { const P = [], h = q.top - low; for (let j = 0; j <= rows; j++) { const y = low + h * j / rows, o = half + dent(q, y, 1) - (j === rows ? 0.03 + 0.10 * gone * noise(q.s * 2.1, 2, seed) : 0); P.push([q.x + q.nx * o, j === rows ? y - 0.05 : y, q.z + q.nz * o]); } for (const e of [0.36, -0.36]) P.push([q.x + q.nx * half * e * 1.3, q.top + 0.07 * (noise(q.s * 2.4, e * 9, seed) - 0.4), q.z + q.nz * half * e * 1.3]); for (let j = rows; j >= 0; j--) { const y = low + h * j / rows, o = half + dent(q, y, -1) - (j === rows ? 0.03 + 0.10 * gone * noise(q.s * 2.1, 8, seed) : 0); P.push([q.x - q.nx * o, j === rows ? y - 0.05 : y, q.z - q.nz * o]); } return P; };
  const sty = /boiler|lookout/.test(name) ? STY.ruinHigh : STY.ruin, R = S.map(ring), m = R[0].length, strips = [[0, rows], [rows, rows + 3], [rows + 3, m - 1]];
  // light follows the swelling of the whole face, not each small piece of it; only the edge between face and top stays sharp
  const normal = (i, j, [lo, hi]) => { const p = R[max(0, i - 1)][j], q = R[min(S.length - 1, i + 1)][j], u = R[i][max(lo, j - 1)], v = R[i][min(hi, j + 1)], a = q.map((c, k) => c - p[k]), b = v.map((c, k) => c - u[k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = hypot(...n) || 1; return n.map(c => c / l); };
  for (const strip of strips) { const flat = strip[0] === rows, N = S.map((_, i) => Array.from({ length: strip[1] - strip[0] + 1 }, (_, k) => normal(i, strip[0] + k, strip))); for (let i = 0; i + 1 < S.length; i++) for (let j = strip[0]; j < strip[1]; j++) { const k = j - strip[0], y = (R[i][j][1] + R[i + 1][j + 1][1]) / 2; G.use(tones[flat ? 2 : floor(4 * noise(floor(S[i].s / 3.66 + 0.3) * 3.7 + 0.5, floor(y / 1.52) * 2.3 + 0.5, seed + 0.5)) & 3], { sty, rough: 0.92, seed: seed & 255 }); const at = (i, j, k) => G.v(...R[i][j], ...N[i][k], S[i].s, flat ? j * 0.3 : R[i][j][1]), o = at(i, j, k); at(i + 1, j, k); at(i + 1, j + 1, k + 1); at(i, j + 1, k + 1); G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3); } }
  for (const [q, back] of [[R[0], true], [R[R.length - 1], false]]) for (let j = 0; j < rows; j++) { const a = q[j], b = q[j + 1], c = q[m - 2 - j], d = q[m - 1 - j]; back ? G.quad(...d, ...a, ...b, ...c, 0, a[1], thick, b[1]) : G.quad(...a, ...d, ...c, ...b, 0, a[1], thick, b[1]); }
}
export function ruins(G, near) { WALLS.forEach((w, i) => { if (broken(w[0])) wall(G, w, i * 5 + 3, near); }); }
