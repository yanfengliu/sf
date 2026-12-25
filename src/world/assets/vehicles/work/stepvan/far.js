// The step van from 90 metres on (level 2) and from 300 on (level 3): the same outlines with few triangles; doors shut and part of the walls, at the farthest level the wheels as well.
import { fill, lift, plain, face, sheet } from '../../bus/mesh.js';
import { L, W } from '../look.js';
import { fold, patch, wallX, wallZ, ccw, loop, flip } from '../tools.js';
import { disc, block } from '../far.js';
import { AXLE, FA, HUB, TYRE, X, ZB, LOW, LOW2, TOP, FRAME, HOOD, NOSE, T, ROUND, MASK, PANE, QUARTER, maskZ, hoodTop } from './plan.js';
import { roof } from './body.js';

const [T1, T2, T3] = T, V1 = NOSE.y1, V2 = V1 + ROUND, edge = y => maskZ(y) + 0.020;
function side(b, sg, far) {
  const S = wallX(sg, X), arch = far ? [[-1.742, LOW], [-1.880, 0.720], [-2.120, 1.000], [-2.450, 1.050], [-2.650, 0.965]] : [[-1.742, LOW], [-1.852, 0.660], [-2.022, 0.923], [-2.270, 1.056], [-2.545, 1.020], [-2.650, 0.965]], back = far ? [[1.637, LOW], [1.760, 0.690], [2.020, 0.960], [2.450, 0.958], [2.707, 0.740], [2.790, LOW2]] : [[1.637, LOW], [1.722, 0.545], [1.890, 0.885], [2.255, 0.998], [2.600, 0.870], [2.707, 0.740], [2.790, LOW2]];
  b.use(W.coat); fill(b, S, [ccw([...back, [ZB, LOW2], [ZB, TOP], [edge(TOP), TOP], [edge(1.775), 1.775], [-2.650, 1.768], ...arch.slice().reverse()].map(p => [...p, 0]))], plain(far ? [-2.7, -0.9, 4.6] : [-2.7, -0.965, 1.2, 4.6], [0.3, 3.0]));
  patch(b, S, -1.950, -1.080, 1.690, 2.410, W.glassFar, far ? 0.012 : 0.006); b.use(W.glassFar); fill(b, lift(S, far ? 0.012 : 0.006), [far ? QUARTER.map(p => [p[0], p[1], 0]) : loop(QUARTER, 0, 1)], plain([-2.7, -1.9], [1.6, 2.1, 2.7]));
  const rail = (z0, z1, y0, y1, h) => { const m = (y0 + y1) / 2; b.use(W.coat); fold(b, [[sg * X, y1, z0], [sg * X, y1, z1], [sg * (X + h), m, z1], [sg * (X + h), m, z0]], [sg, 0.5, 0]); fold(b, [[sg * (X + h), m, z0], [sg * (X + h), m, z1], [sg * X, y0, z1], [sg * X, y0, z0]], [sg, -0.5, 0]); }; rail(-0.906, 4.494, 1.350, 1.454, 0.028); if (!far) { rail(2.846, 4.476, 0.565, 0.660, 0.026); rail(-0.906, 1.576, 0.565, 0.658, 0.026); patch(b, S, 4.36, 4.45, 1.020, 1.095, L.brake, 0.004); patch(b, S, -1.976, -1.866, 1.486, 1.660, W.plastic, 0.003); patch(b, S, -2.600, -2.520, 1.268, 1.512, W.slot, 0.002, { s: 150 }); }
  b.use(W.dirt); for (const z of [FA, AXLE]) fold(b, [[sg * 0.62, 0.42, z - 0.55], [sg * 0.62, 0.42, z + 0.55], [sg * 0.62, 1.06, z + 0.55], [sg * 0.62, 1.06, z - 0.55]], [sg, 0, 0]);
}
function front(b, far) {
  const A = far ? [-T3, -(T1 + T2) / 2, (T1 + T2) / 2, T3] : [-T3, -T2, -(T1 + T2) / 2, -T1, T1, (T1 + T2) / 2, T2, T3], V = far ? [0, V1 + 0.03, V2] : [0, V1, V1 + ROUND / 2, V2]; b.use(W.coat); sheet(b, A.length, V.length, (i, j) => { const q = HOOD.at(A[i], j ? V[j] : i === 0 || i === A.length - 1 ? 0.962 : NOSE.y0); return [q[0], q[1], q[2]]; }, { flip: false });
  const O = A.map(t => HOOD.at(t, V2)), c = b.v(0, hoodTop(0, -2.96), -2.96, 0, 0.942, -0.335), id = O.map(q => b.v(q[0], q[1], q[2], 0, 0.942, -0.335)); for (let i = 0; i < id.length; i++) face(b, c, id[i], id[(i + 1) % id.length]);
  patch(b, HOOD, -0.460, 0.460, 0.905, 1.350, W.grF, far ? 0.012 : 0.005); for (const g of [1, -1]) { if (!far) patch(b, HOOD, g * 0.726 - 0.128, g * 0.726 + 0.128, 1.167, 1.373, L.chrome2, 0.004); patch(b, HOOD, g * 0.726 - 0.100, g * 0.726 + 0.100, 1.190, 1.350, W.beamF, far ? 0.012 : 0.008); if (!far) patch(b, HOOD, g * 0.728 - 0.085, g * 0.728 + 0.085, 0.962, 1.038, L.amberC2, 0.006); }
  patch(b, MASK, -X + 0.012, X - 0.012, 1.775, TOP, W.coat, 0); if (!far) for (const g of [1, -1]) { b.use(W.coat); fold(b, [[g * (X - 0.012), 1.775, maskZ(1.775)], [g * (X - 0.012), TOP, maskZ(TOP)], [g * X, TOP, edge(TOP)], [g * X, 1.775, edge(1.775)]], [g, 0, -1]); } fold(b, [[-X, 1.775, maskZ(1.775)], [X, 1.775, maskZ(1.775)], [X, 1.768, -2.655], [-X, 1.768, -2.655]], [0, 1, 0]);
  const P = far ? PANE.map(p => [p[0], p[1], 0]) : loop(PANE, 0, 1); b.use(W.glassFar); for (const g of [1, -1]) fill(b, lift(MASK, far ? 0.012 : 0.006), [flip(P, g)], plain([-1.2, 0, 1.2], [1.7, 2.2, 2.7])); if (!far) for (const q of [-1.068, -0.153, 0, 0.153, 1.068]) patch(b, MASK, q - 0.018, q + 0.018, 2.900, 2.936, L.amberC2, 0.012);
  block(b, -1.157, 1.157, 0.560, 0.783, -3.345, -3.12, W.bump, far ? 'fu' : 'fulrd'); patch(b, wallZ(-1, -3.345), -0.927, -0.617, 0.600, 0.754, W.tapeW, 0.010); b.use(W.dirt); fold(b, [[-0.95, 0.42, -3.18], [0.95, 0.42, -3.18], [0.95, 0.90, -3.18], [-0.95, 0.90, -3.18]], [0, 0, -1]);
  for (const g of [1, -1]) { block(b, g * 1.395 - 0.088, g * 1.395 + 0.088, 2.080, 2.490, -2.325, -2.275, L.chrome2, far ? 'fb' : 'lrfb'); if (!far) { block(b, g * 1.400 - 0.011, g * 1.400 + 0.011, 1.755, 2.640, -2.146, -2.124, L.chrome2, 'lrfb'); for (const [y, z] of [[2.640, -2.17], [1.700, -2.27]]) block(b, Math.min(g * X, g * 1.40), Math.max(g * X, g * 1.40), y - 0.011, y + 0.011, z - 0.011, z + 0.011, L.chrome2, 'fbu'); disc(b, g, 1.385, 1.880, -2.215, 0.10, 6, L.chrome2); } }
}
function rear(b, far) {
  const S = wallZ(1, ZB), h = 0.335; b.use(W.coat); fill(b, S, [[[-X, LOW2, 0], [X, LOW2, 0], [X, 3.030, 0], [1.108, 3.112, 0], [-1.108, 3.112, 0], [-X, 3.030, 0]]], plain([-1.2, 0, 1.2], [0.5, 3.12])); patch(b, S, -0.975, 0.975, 0.955, 2.630, W.coat, 0.003, { s: 118 }); patch(b, S, -0.975, 0.975, 0.600, 0.955, W.plastic, 0.004); patch(b, S, -0.152, 0.152, 0.690, 0.842, W.tapeW, 0.010);
  for (const g of [1, -1]) { patch(b, S, g * 1.066 - 0.066, g * 1.066 + 0.066, 1.325, 1.615, W.plastic, 0.004); patch(b, S, g * 1.066 - 0.048, g * 1.066 + 0.048, 1.500, 1.590, W.rubyL, 0.010); if (!far) { patch(b, S, g * 1.066 - 0.048, g * 1.066 + 0.048, 1.350, 1.440, L.amberC2, 0.010); patch(b, S, g * 0.88 - 0.042, g * 0.88 + 0.042, 0.745, 0.829, W.back, 0.010); } } if (!far) { patch(b, S, -0.975, 0.975, 2.590, 2.630, L.dark, 0.006); for (let i = 1; i < 5; i++) patch(b, S, -0.975, 0.975, 0.950 + h * i, 0.962 + h * i, W.slot, 0.006); for (const [x, y] of [[-0.17, 2.880], [0, 2.880], [0.17, 2.880], [-1.060, 3.000], [1.060, 3.000]]) patch(b, S, x - 0.018, x + 0.018, y - 0.018, y + 0.018, W.rubyL, 0.010); }
  block(b, -1.125, 1.125, 0.476, 0.545, ZB, ZB + 0.262, W.bump, far ? 'bu' : 'lrbu');
}
function below(b, far) {
  block(b, -FRAME.x, FRAME.x, 0.46, 0.80, FA - 0.7, ZB - 0.02, W.dirt, 'lr'); b.use(W.dirt); fold(b, [[-1.16, 0.56, -0.95], [1.16, 0.56, -0.95], [1.16, 0.56, ZB - 0.02], [-1.16, 0.56, ZB - 0.02]], [0, -1, 0]); if (!far) for (const z of [FA, AXLE]) block(b, -0.80, 0.80, 0.36, 0.47, z - 0.06, z + 0.06, W.frame, 'fbd');
  for (const g of [1, -1]) {
    const x = [g * 0.62, g * 1.18].sort((p, q) => p - q); block(b, x[0], x[1], 0.160, 0.60, AXLE + 0.539, AXLE + 0.551, W.plastic, far ? 'b' : 'fb'); const x0 = TYRE.rear - TYRE.twin;
    if (far) { for (const [z, x1, m] of [[FA, TYRE.front + 0.115, W.rimW], [AXLE, TYRE.rear + 0.115, W.rimD]]) { disc(b, g, x1, HUB, z, HUB + 0.003, 8, L.tyre); disc(b, g, x1 + 0.004, HUB, z, 0.245, 6, m); } b.use(L.tyre); for (const [z, f] of [[FA, -1], [AXLE, 1]]) fold(b, [[g * 0.72, 0.02, z + f * 0.13], [g * 1.13, 0.02, z + f * 0.13], [g * 1.13, 0.32, z + f * 0.405], [g * 0.72, 0.32, z + f * 0.405]], [0, -0.5, f]); }
    else { const n = 8, at = (i, s) => { const w = (i + 0.5) / n * Math.PI * 2; return [g * (x0 + s * 0.11), HUB + Math.sin(w) * HUB, AXLE + Math.cos(w) * HUB]; }; b.use(L.tyre); for (let i = 0; i < n; i++) { const w = (i + 1) / n * Math.PI * 2; fold(b, [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)], [0, Math.sin(w), Math.cos(w)]); } }
  }
}
export function vanFar(b, lod) { const far = lod > 2; for (const sg of [1, -1]) side(b, sg, far); front(b, far); roof(b, lod); rear(b, far); below(b, far); return b; }
