// What hangs under a truck: ladder frame, axles with their springs, shaft, silencer, tanks, battery, mud flaps. Seen from the pavement mostly as shadow, so it is simple but complete.
import { box, tube, spin, drawn, face, label } from '../bus/mesh.js';
import { AXLE, FA, BOX, FRAME, TYRE } from './plan.js';
import { L, W } from './look.js';
import { turnedAt, wallX } from './tools.js';

// Tank or silencer lying along z.
export const lying = (b, x, y, z0, z1, rx, ry, n, m) => { b.use(m); const id = [z0, z1].map(z => Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); return b.v(x + c * rx, y + s * ry, z, c, s, 0); })); for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(b, id[0][i], id[0][j], id[1][j]); face(b, id[0][i], id[1][j], id[1][i]); } for (const [z, g] of [[z0, -1], [z1, 1]]) { const c = b.v(x, y, z + g * 0.012, 0, 0, g), e = Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2; return b.v(x + Math.cos(w) * rx, y + Math.sin(w) * ry, z, Math.cos(w) * 0.4, Math.sin(w) * 0.4, g); }); for (let i = 0; i < n; i++) face(b, c, e[i], e[(i + 1) % n]); } };
// A beam in front, a tube with its differential behind, leaf springs. K: { FA, RA (list of rear axles), hub, front, wide (half of the rear tube), x0, x1 (springs in front, behind) }
export function axles(b, lo, { FA, RA, hub = 0.402, front, wide = 0.80, x0 = 0.43, x1 = 0.52, k = 1 }) {
  b.use(W.frame, 118); tube(b, [[-front + 0.08, hub, FA], [-0.52, hub - 0.072 * k, FA], [0.52, hub - 0.072 * k, FA], [front - 0.08, hub, FA]], 0.055 * k, lo ? 4 : 6);
  for (const z of RA) { b.use(W.frame, 118); tube(b, [[-wide, hub, z], [wide, hub, z]], 0.078 * k, lo ? 5 : 9, null, { caps: false }); if (lo) box(b, 0, hub + 0.008, z - 0.02, 0.36 * k, 0.38 * k, 0.36 * k); else { spin(b, [[-0.185, 0.080], [-0.150, 0.165], [-0.060, 0.205], [0.060, 0.205], [0.150, 0.165], [0.185, 0.080]].map(p => p.map(v => v * k)), 12, { y: hub + 0.003, z: z - 0.01 }); lying(b, 0, hub + 0.038, z - 0.34 * k, z - 0.05, 0.10 * k, 0.10 * k, 8, W.frame); } }
  for (const g of [1, -1]) for (const [z, h, x] of [[FA, 0.58, x0], ...RA.map(z => [z, 0.66, x1])]) { b.use(W.frame, 110); const y = hub - 0.402; if (lo) { box(b, g * x, 0.52 + y, z, 0.065, 0.06, h * 2); continue; } for (let i = 0; i < 3; i++) tube(b, [[g * x, 0.600 + y - i * 0.004, z - h * (1 - i * 0.22)], [g * x, 0.525 + y - i * 0.022, z - h * 0.35], [g * x, 0.505 + y - i * 0.022, z], [g * x, 0.525 + y - i * 0.022, z + h * 0.35], [g * x, 0.600 + y - i * 0.004, z + h * (1 - i * 0.22)]], 0.011, 4, [1, 0, 0], {}); box(b, g * x, 0.47 + y, z, 0.10, 0.145, 0.14); tube(b, [[g * (x + 0.10), 0.45 + y, z + 0.06], [g * (x + 0.06), 0.86 + y, z + 0.16]], 0.030, 7); }
}
export function chassis(b, lod) {
  const lo = lod > 0, { x: fx, y0, y1 } = FRAME, z0 = FA - 0.98, z1 = BOX.z1 - 0.03; b.use(W.frame, 118);
  for (const g of [1, -1]) { if (lo) box(b, g * fx, (y0 + y1) / 2, (z0 + z1) / 2, 0.06, y1 - y0, z1 - z0); else drawn(b, [[fx - 0.062, y0], [fx, y0], [fx, y1], [fx - 0.062, y1], [fx - 0.062, y1 - 0.007], [fx - 0.007, y1 - 0.007], [fx - 0.007, y0 + 0.007], [fx - 0.062, y0 + 0.007]], [z0, z1], { sg: g, m: W.frame, loop: true, crease: 0.9 }); b.use(W.frameL, 90); box(b, g * (fx - 0.02), 0.862, (BOX.z0 + z1) / 2, 0.055, 0.118, z1 - BOX.z0); b.use(W.frame, 118); }
  for (const z of lo ? [0.3, 3.2] : [FA + 0.62, -0.55, 0.45, 1.35, 3.10, 3.85]) box(b, 0, 0.700, z, 0.82, 0.150, 0.060);
  // engine and gearbox low between the rails, the shaft to the rear axle
  b.use(W.dirt, 120); box(b, 0, 0.66, FA + 0.05, 0.62, 0.52, 1.15, lo ? 0 : 0.06); b.use(W.frameL, 84); if (!lo) { lying(b, 0.02, 0.60, FA + 0.65, FA + 1.42, 0.17, 0.18, 10, W.extD); box(b, 0, 0.435, FA - 0.72, 0.80, 0.060, 0.32); box(b, 0, 0.72, FA - 0.93, 0.86, 0.26, 0.05); } b.use(W.frame, 130); tube(b, [[0.02, 0.60, FA + 1.40], [0, 0.50, AXLE - 0.24]], 0.042, lo ? 4 : 8, null, { caps: false });
  axles(b, lo, { FA, RA: [AXLE], front: TYRE.front });
  // left: silencer with its pipes; right: fuel tank, battery
  if (lo) { b.use(W.rust, 110); box(b, -0.66, 0.42, FA + 1.30, 0.26, 0.20, 0.70); } else { lying(b, -0.66, 0.425, FA + 0.72, FA + 1.00, 0.085, 0.080, 9, W.rustL); lying(b, -0.66, 0.425, FA + 1.12, FA + 1.66, 0.125, 0.092, 12, W.rustL); b.use(W.rust); tube(b, [[-0.66, 0.425, FA + 0.99], [-0.66, 0.425, FA + 1.13]], 0.040, 7); for (const z of [FA + 1.22, FA + 1.55]) box(b, -0.66, 0.525, z, 0.27, 0.035, 0.035); tube(b, [[-0.40, 0.47, FA + 0.42], [-0.60, 0.43, FA + 0.60], [-0.66, 0.425, FA + 0.73]], 0.038, 7); tube(b, [[-0.66, 0.425, FA + 1.65], [-0.67, 0.430, FA + 2.3], [-0.76, 0.435, FA + 2.9], [-1.18, 0.430, FA + 3.20]], 0.036, 7); }
  b.use(W.tank); box(b, 0.80, 0.545, FA + 1.75, 0.52, 0.42, 1.05, lo ? 0 : 0.070, 2); if (!lo) { b.use(L.steel); for (const z of [FA + 1.42, FA + 2.08]) box(b, 0.80, 0.545, z, 0.532, 0.432, 0.030, 0.074, 2); turnedAt(b, [1.055, 0.63, FA + 1.36], [1, 0.35, 0], [[0, 0.042], [0.030, 0.041], [0.036, 0.034], [0.037, 0]], 10, L.dark); }
  b.use(W.tank, 118); box(b, 0.83, 0.62, FA + 0.86, 0.42, 0.28, 0.38, lo ? 0 : 0.015); if (!lo) { b.use(L.dark); for (const y of [0.55, 0.62, 0.69]) label(b, wallX(1, 1.0425), FA + 0.70, FA + 1.02, y, y + 0.012, null); }
  // guards before and behind the twins
  b.use(W.plastic, 105); for (const g of [1, -1]) for (const [z, y] of [[AXLE + 0.555, 0.175], [AXLE - 0.545, 0.42]]) if (z > AXLE || !lo) box(b, g * 0.955, (y + 0.93) / 2, z, 0.60, 0.93 - y, 0.012);
}
