// The rented bicycle from 90 metres on, in one piece.
import { Buf, box, face, guard, pipe, tube } from './tools.js';
import { C } from './look.js';
import { blade, hoop } from './far.js';
const { PI, cos, sin, hypot } = Math;

export function rentFar(lod) {
  const b = new Buf(512, 2048), two = lod === 2, F = [0.335, -0.56], R = [0.335, 0.56], A = [0.280, 0.093]; for (const c of [F, R]) hoop(b, c, 0.335, 0.256, 0.022, two ? 18 : 9, { rim: C.pink, rb: 0.288, spoke: two ? C.wireB : null }); const T = (m, P, r, n = m === C.coat ? 4 : 3) => { b.use(m); tube(b, P, r, n, null, { caps: false }); };
  // the shell with its closed sides, the skirt in front
  const n = two ? 8 : 4, x = 0.041, a0 = -1.62, a1 = 0.855; b.use(C.shell); for (const g of [-1, 1]) { const id = [b.v(g * x, 0.3400, 0.5450, g, 0, 0)]; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; id.push(b.v(g * x, 0.335 + 0.385 * cos(a), 0.56 + 0.385 * sin(a), g, 0, 0)); } for (let i = 1; i <= n; i++) face(b, id[0], id[i], id[i + 1]); }
  guard(b, ...R, 0.385, [[-x, 0], [0, 0.018], [x, 0]], a0, a1, n); guard(b, ...F, 0.345, two ? [[-0.033, -0.035], [0, 0.018], [0.033, -0.035]] : [[-0.033, 0], [0.033, 0]], -0.62, 1.80, two ? 6 : 4);
  const beam = [[0, 0.7720, -0.3570], [0, 0.4550, -0.1350], [0, 0.3270, -0.0070], [0, ...A]], disc = (X, c, r, k) => { const id = []; for (let i = 0; i < k; i++) { const a = i / k * 2 * PI; id.push(b.v(X, c[0] + r * cos(a), c[1] + r * sin(a), Math.sign(X), 0, 0)); } for (let i = 1; i < k - 1; i++) face(b, id[0], id[i], id[i + 1]); };
  if (two) {
    b.use(C.coat); pipe(b, beam.map(p => [...p, 0.030, 0.040, 5]), 6); T(C.coat, [[0, 0.7000, -0.3790], [0, 0.8460, -0.3260]], 0.030, 4); T(C.coat, [[0, ...A], [0, 0.6010, 0.1910]], 0.0200);
    for (const g of [-1, 1]) {
      T(C.coat, [[g * 0.036, 0.2790, 0.1050], [g * 0.0665, 0.3300, 0.5450]], 0.0140); T(C.coat, [[g * 0.045, 0.5600, 0.2150], [g * 0.0665, 0.3500, 0.5400]], 0.0115); T(C.coat, [[g * 0.050, 0.6900, -0.3850], [g * 0.0620, 0.3300, -0.5620]], 0.0165); T(C.grip, [[g * 0.1690, 1.0200, -0.2550], [g * 0.3230, 1.0200, -0.2075]], 0.0185); T(C.black, [[g * 0.0650, ...A], [g * 0.0720, 0.2800, 0.0930 - g * 0.1700]], 0.0110); b.use(C.matt); box(b, g * 0.1350, 0.2800, 0.0930 - g * 0.1700, 0.0920, 0.0240, 0.0780); T(C.black, [[g * 0.0600, 0.9080, -0.3270], [g * 0.0860, 1.0240, -0.3520], [g * 0.1690, 1.0200, -0.2550]], 0.0130); b.use(C.matt); disc(g * 0.0440, F, 0.0600, 7);
    }
    b.use(C.pack); pipe(b, [[0, 0.7867, -0.2575, 0.0450, 0.0480, 5], [0, 0.4960, -0.0538, 0.0450, 0.0480, 5]], 6); b.use(C.matt); box(b, 0, 0.9250, -0.3030, 0.1200, 0.0900, 0.0800); T(C.matt, [[0, 0.8400, -0.3280], [0, 0.9000, -0.3080]], 0.0360, 4); T(C.black, [[0, 0.5900, 0.1880], [0, 0.8300, 0.2610]], 0.0155); T(C.matt, [[-0.044, ...F], [0.044, ...F]], 0.0600, 7); b.use(C.shell); disc(0.0510, A, 0.1030, 10);
  } else {
    b.use(C.coat); for (const g of [-1, 1]) { const id = beam.map(([, y, z], i) => { const q = beam[Math.min(3, i + 1)], p = beam[Math.max(0, i - 1)], d = [q[1] - p[1], q[2] - p[2]], l = hypot(...d); return [1, -1].map(u => b.v(g * 0.028, y + d[1] / l * 0.037 * u, z - d[0] / l * 0.037 * u, g, 0, 0)); }); for (let i = 0; i < 3; i++) { face(b, id[i][0], id[i][1], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i + 1][0]); } }
    blade(b, [0, ...A], [0, 0.8300, 0.2610], 0.018); blade(b, [0, 0.9000, -0.3080], [0, ...F], 0.021); b.use(C.pack); pipe(b, [[0, 0.7867, -0.2575, 0.045, 0.048, 4], [0, 0.4960, -0.0538, 0.045, 0.048, 4]], 4, { caps: false }); T(C.black, [[-0.3230, 1.0200, -0.2075], [0, 0.9700, -0.3300], [0.3230, 1.0200, -0.2075]], 0.0160);
  }
  b.use(C.hide); if (two) { box(b, 0, 0.8520, 0.3260, 0.1860, 0.0560, 0.1500); box(b, 0, 0.8560, 0.2050, 0.0580, 0.0440, 0.1100); } else box(b, 0, 0.8520, 0.2900, 0.1500, 0.0540, 0.2400);
  // tray: floor and three walls, the light under its lip and the one in the tail
  const f = [[-0.110, 0.8060, -0.4120], [-0.148, 0.8460, -0.6740], [0.148, 0.8460, -0.6740], [0.110, 0.8060, -0.4120]], t = [[-0.142, 0.8510, -0.3900], [-0.190, 1.0060, -0.7100], [0.190, 1.0060, -0.7100], [0.142, 0.8510, -0.3900]], four = (P, N) => { const id = P.map(p => b.v(...p, ...N)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }; b.use(C.shell); four(f, [0, 0.99, 0.15]); for (const [i, N] of [[0, [-0.97, -0.2, 0]], [1, [0, -0.2, -0.97]], [2, [0.97, -0.2, 0]]]) four([f[i], f[i + 1], t[i + 1], t[i]], N); if (two) { b.use(C.beamF); box(b, 0, 0.8310, -0.6750, 0.0880, 0.0260, 0.0240); }
  b.use(C.tailF); const g = [0.44, 0.78].map(a => [0.335 + 0.408 * cos(a), 0.56 + 0.408 * sin(a), cos(a), sin(a)]), id = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([s, k]) => b.v(s * 0.018, g[k][0], g[k][1], 0, g[k][2], g[k][3])); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); return b;
}
