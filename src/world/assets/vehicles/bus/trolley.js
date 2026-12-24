// What tells the trolley buses XT40 and XT60 from the hybrids: a cap with two horns, batteries on the roof, the bases of the two poles, their stops and the poles themselves.
// Measured on 5703, 5809 and 5849 seen from above and on 5713 and 5759 from the street, whose cameras were solved together with those of the body.
import { box, sheet, tube, label, face, range, curve, mixd, clamp, smooth } from './mesh.js';
import { bare, ofZ } from './mask.js';
import { capBase } from './front.js';
import { bez } from './roof.js';
import { Y } from './plan.js';

// ---------------------------------------------------------------- cap: brow over the sign, a horn on either side of the opening, a hollow between their crest and the opening
export const CAP = -3.553; // where it meets the shrouds
// Over z: the shoulder of the horns, which falls to the brow, and the edge of the opening, which stands higher further in.
const ridge = [[-4.820, 0.862, 2.990], [-4.730, 0.893, 2.993], [-4.650, 0.915, 3.010], [-4.550, 0.934, 3.052], [-4.450, 0.948, 3.100], [-4.350, 0.959, 3.150], [-4.200, 0.970, 3.216], [-4.050, 0.973, 3.265], [-3.900, 0.968, 3.302], [-3.750, 0.958, 3.332], [-3.650, 0.952, 3.350], [CAP, 0.950, 3.365]], rX = curve(ridge.map(p => [p[0], p[1]])), rY = curve(ridge.map(p => [p[0], p[2]]));
const hole = [[-5.045, 0.392, 3.003], [-5.000, 0.443, 3.040], [-4.950, 0.487, 3.072], [-4.900, 0.525, 3.103], [-4.840, 0.566, 3.138], [-4.750, 0.620, 3.185], [-4.630, 0.672, 3.232], [-4.500, 0.714, 3.272], [-4.380, 0.752, 3.303], [-4.250, 0.790, 3.328], [-4.100, 0.818, 3.350], [-3.900, 0.848, 3.367], [-3.750, 0.868, 3.373], [CAP, 0.890, 3.373]], hX = curve(hole.map(p => [p[0], p[1]])), hY = curve(hole.map(p => [p[0], p[2]]));
export const lipT = x => [x, 3.004 - 0.026 * x * x, -5.045 - 0.03 * x * x]; // front edge of the opening
const S0 = 0.40, S2 = 1.22, brow = [[S0, 0.392, 3.003, -5.050], [0.56, 0.535, 2.998, -5.062], [0.72, 0.655, 2.994, -5.058], [0.88, 0.752, 2.991, -5.020], [1.04, 0.822, 2.990, -4.935], [S2, 0.862, 2.990, -4.820]], bX = curve(brow.map(p => [p[0], p[1]])), bY = curve(brow.map(p => [p[0], p[2]])), bZ = curve(brow.map(p => [p[0], p[3]]));
const S1 = ofZ(CAP, Y.top);
// Upper edge of the outer surface for a place s on the chart of the mask: the opening in the middle, then the soft front end of the hollow, then the crest.
export function crest(s) { const a = Math.abs(s), g = s < 0 ? -1 : 1; if (a <= S0) return lipT(g * a * 0.390 / S0); if (a <= S2) return [g * bX(a), bY(a), bZ(a)]; const z = mixd(-4.820, CAP, (a - S2) / (S1 - S2)); return [g * rX(z), rY(z), z]; }
const p = [0, 0, 0], q = [0, 0, 0];
export function capT(s, v) {
  const y0 = capBase(s); bare(s, y0, p); bare(s, y0 + 0.02, q); const T = crest(s), a = Math.abs(s), side = smooth(0.95, 1.50, a), d = Math.hypot(T[0] - p[0], T[1] - p[1], T[2] - p[2]), u = [0, 1, 2].map(i => (q[i] - p[i]) / 0.02), h = T[1] - y0;
  // in front it rolls back over the brow, at the sides it stands up like the shrouds and turns in over a radius of some 17 cm
  const k0 = mixd(d * 0.30, h * 0.62, side), k1 = mixd(d * 0.50, Math.min(0.17, h * 0.62) * 0.95, side), lean = mixd(0, 0.31 * h * 0.62, side), o = [p[0] - T[0], 0, p[2] - T[2]], l = Math.hypot(o[0], o[2]) || 1, A = [p[0] + u[0] * k0 - (s < 0 ? -1 : 1) * lean * 0.7, p[1] + u[1] * k0, p[2] + u[2] * k0], B = [T[0] + o[0] / l * k1, T[1] - mixd(0.02, 0, side) * k1, T[2] + o[2] / l * k1]; return bez(p, A, B, T, v);
}
// Hollow between shoulder and opening; t runs from its front corner to the shroud, w from the shoulder inwards: first level or a little down, then up to the edge.
export function scoop(g, t, w) { const s = mixd(S0, S1, t), A = crest(g * s), z = mixd(-5.045, CAP, t ** 0.92), E = [g * hX(z), hY(z), z], k = w * w * (3 - 2 * w), dip = 0.022 * Math.sin(Math.PI * clamp(t * 1.1)) * w * (1 - w) ** 2 * 6.75; return [mixd(A[0], E[0], w), mixd(A[1], E[1], k) - dip, mixd(A[2], E[2], w)]; }
// Section of the shrouds: high beside the batteries, low behind the poles.
const CY = curve([[-3.6, 3.365], [0.50, 3.365], [0.62, 3.348], [0.76, 3.303], [0.895, 3.247], [1.033, 3.168], [1.17, 3.093], [1.31, 3.042], [1.46, 3.030], [6.3, 3.030]]), RX = 0.95, IN = 0.055;
export function sectionT(z, n) { const fx = 1.2495, fy = 2.853, cy = CY(z), h = cy - fy, r = Math.min(0.17, h * 0.62), o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, b1 = [fx - 0.31 * h * 0.62, fy + h * 0.62], b2 = [RX + r * 0.85, cy]; o.push([u * u * u * fx + 3 * u * u * t * b1[0] + 3 * u * t * t * b2[0] + t * t * t * RX, u * u * u * fy + 3 * u * u * t * b1[1] + 3 * u * t * t * b2[1] + t * t * t * cy]); } o.push([RX - IN * 0.5, cy - 0.008], [RX - IN * 0.85, cy - 0.026], [RX - IN, cy - 0.05]); return o; }
export const EDGE = { S0, S1, S2 };
void box; void sheet; void tube; void label; void face; void range;
