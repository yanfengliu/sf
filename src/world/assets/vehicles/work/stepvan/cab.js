// Cabin of the step van: sliding doors, wells with two steps, driver's seat, folding seat, dashboard, steering wheel, wall to the load.
import { Buf, E, ring, lift, fill, plain, sub, label, box, tube, sheet } from '../../bus/mesh.js';
import { bend } from '../../bus/gear.js';
import { L, W } from '../look.js';
import { dress, quad, wallX, wallZ, loop, patch, pad, rivets, turnedAt, shift } from '../tools.js';
import { X, FLOOR, maskZ, LOW } from './plan.js';
import { EDGES } from './front.js';

// The door runs inside the body, 4.7 cm behind its sheet; open, only its front edge with the handle shows.
export const DX = X - 0.047, DZ = -1.488, SLIDE = 0.875;
export const LEAVES = [1, -1].map((sg, leaf) => ({ leaf, shut: [sg * DX, 0, DZ, 0], open: [sg * DX, 0, DZ + SLIDE, 0] }));
export const WINDOW = [[-1.940, 1.700, 0.075], [-1.090, 1.700, 0.075], [-1.090, 2.400, 0.075], [-1.940, 2.400, 0.075]];
function right(lod) {
  const lo = lod > 0, b = new Buf(lo ? 512 : 2048, lo ? 1536 : 6144), S = wallX(1, DX, 0.003, 0.6), I = wallX(-1, -(DX - 0.040)), seg = lo ? 1 : 4, P = [[-0.945, LOW + 0.052, E.HOLE], [-0.945, 2.538, E.HOLE], [-2.030, 2.538, E.HOLE], [-2.032, 1.128, E.HOLE], [-1.922, 0.880, E.HOLE], [-1.670, LOW + 0.052, E.HOLE]], hole = loop(WINDOW, 0.003, seg), grid = plain([-2.1, -1.45, -0.9], [0.3, 0.9, 1.6, 2.6]);
  b.use(W.coat); const R = fill(b, S, sub([P], hole), grid); dress(b, R, { [E.HOLE]: lo ? [[0.001, -0.040, 1, 0.1, W.coat]] : EDGES[E.HOLE] }); b.use(W.trimG, 80); fill(b, I, sub([P], loop(WINDOW, 0.012, seg)), grid);
  ring(b, S, WINDOW, lo ? [[-0.004, 0.002, -0.4, 0.9, L.seal], [0.024, 0.003, 0.2, 1, L.seal], [0.028, -0.012, 0.9, 0.3, L.seal]] : [[-0.002, -0.002, -0.9, 0.4, L.seal], [0.0008, 0.0050, -0.5, 0.85, L.seal], [0.010, 0.0065, 0, 1, L.seal], [0.022, 0.0045, 0.3, 0.95, L.seal], [0.028, -0.003, 0.8, 0.5, L.rubber], [0.031, -0.011, 0.9, 0.4, L.rubber], [0.024, -0.042, 0.95, -0.2, L.seal]], seg); b.use(L.clear); fill(b, lift(S, -0.010), [loop(WINDOW, 0.027, seg)], plain([-2, -1.5, -1], [1.6, 2.5]));
  if (lo) patch(b, S, -1.976, -1.866, 1.486, 1.660, W.plastic, 0.004); else { pad(b, S, [[-1.978, 1.484, 0.020], [-1.862, 1.484, 0.020], [-1.862, 1.662, 0.020], [-1.978, 1.662, 0.020]], 0.0045, W.plastic, { r: 0.004, seg: 3 }); patch(b, S, -1.966, -1.874, 1.498, 1.648, L.dark, 0.0052); b.use(L.chrome2); tube(b, bend([[DX + 0.004, 1.640, -1.905], [DX + 0.034, 1.634, -1.905], [DX + 0.034, 1.512, -1.905], [DX + 0.004, 1.506, -1.905]], 0.012, 2), 0.0085, 6); turnedAt(b, [DX + 0.004, 1.520, -1.950], [1, 0, 0], [[0, 0.011], [0.003, 0.010], [0.0035, 0]], 8, L.steel);
    const D = []; for (let y = 1.20; y < 2.5; y += 0.17) D.push([-2.010, y], [-0.985, y]); for (let z = -1.90; z < -1.0; z += 0.15) D.push([z, 1.560], [z, 2.505], [z, 0.905]); rivets(b, S, D.filter(([z, y]) => !(z < -1.86 && y < 1.67 && y > 1.48)), 0.0058, W.rivetC, 5); }
  return shift(b, -DX, 0, -DZ);
}
export function leaves(lod) { const a = right(lod), c = new Buf(a.nv + 8, a.ni + 8).mirror(a); return [a, c]; }

export const SEAT = { x: -0.520, y: 1.335, z: -1.500 };
export function inside(b, lod) {
  const lo = lod > 0, ZW = -0.700, zf = -2.60, xw = 0.880; // wall to the load, front, edge of the floor at the wells
  b.use(W.mat, 74); quad(b, [[-xw, FLOOR, zf], [xw, FLOOR, zf], [xw, FLOOR, ZW], [-xw, FLOOR, ZW]], [0, 1, 0]);
  for (const g of [1, -1]) {
    b.use(W.mat, 74); quad(b, [[g * xw, FLOOR, zf], [g * (X - 0.03), FLOOR, zf], [g * (X - 0.03), FLOOR, -1.90], [g * xw, FLOOR, -1.90]], [0, 1, 0]); quad(b, [[g * xw, FLOOR, -0.97], [g * (X - 0.03), FLOOR, -0.97], [g * (X - 0.03), FLOOR, ZW], [g * xw, FLOOR, ZW]], [0, 1, 0]);
    // well: riser of bright aluminium, the lower step, a second step in its front half, yellow edges
    b.use(W.alu, 104); quad(b, [[g * xw, 0.400, -1.90], [g * xw, 0.400, -0.97], [g * xw, FLOOR - 0.004, -0.97], [g * xw, FLOOR - 0.004, -1.90]], [g, 0, 0]); quad(b, [[g * xw, 0.400, -0.97], [g * (X - 0.012), 0.400, -0.97], [g * (X - 0.012), FLOOR, -0.97], [g * xw, FLOOR, -0.97]], [0, 0, -1]); quad(b, [[g * xw, 0.400, -1.655], [g * (X - 0.03), 0.400, -1.655], [g * (X - 0.03), FLOOR, -1.90], [g * xw, FLOOR, -1.90]], [0, 0.4, 1]); quad(b, [[g * xw, 0.398, -1.66], [g * (X - 0.004), 0.398, -1.66], [g * (X - 0.004), 0.398, -0.97], [g * xw, 0.398, -0.97]], [0, 1, 0]);
    b.use(W.alu, 112); box(b, g * (xw + 0.070), 0.532, -1.460, 0.140, 0.265, 0.360, lo ? 0 : 0.004); b.use(W.coat, 122); box(b, g * (X - 0.0235), 0.3795, -1.308, 0.045, 0.043, 0.686, lo ? 0 : 0.004); if (lo) continue;
    b.use(L.yellow, 100); box(b, g * (xw + 0.128), 0.6665, -1.460, 0.026, 0.004, 0.350); box(b, g * (X - 0.115), 0.4005, -1.310, 0.030, 0.004, 0.650); b.use(W.alu, 96); box(b, g * (xw + 0.006), FLOOR + 0.002, -1.435, 0.040, 0.010, 0.920); rivets(b, wallX(g, xw), [[-1.80, 0.83], [-1.60, 0.83], [-1.40, 0.83], [-1.20, 0.83], [-1.02, 0.83], [-1.20, 0.55], [-1.05, 0.55], [-1.05, 0.70]], 0.008, W.extD, 5);
    b.use(L.yellow, 90); tube(b, bend([[g * (X - 0.055), 1.20, -2.055], [g * (X - 0.115), 1.21, -2.075], [g * (X - 0.115), 1.98, -2.075], [g * (X - 0.055), 1.99, -2.055]], 0.04, 3), 0.014, 6);
  }
  // wall to the load with its door, ceiling as light as the roof lets it be
  const B = wallZ(-1, ZW); b.use(W.trimL, 76); quad(b, [[-1.17, 0.40, ZW], [1.17, 0.40, ZW], [1.17, 3.09, ZW], [-1.17, 3.09, ZW]], [0, 0, -1]); patch(b, B, -0.36, 0.42, FLOOR, 2.72, W.trimG, 0.012, { s: 70 }); if (!lo) { patch(b, B, -0.30, 0.36, 1.72, 2.40, W.dialG, 0.016); b.use(L.chrome2); box(b, -0.28, 1.50, ZW - 0.030, 0.030, 0.140, 0.030, 0.006); for (const x of [-0.38, 0.44]) { b.use(W.extD, 80); box(b, x, 1.80, ZW - 0.012, 0.035, 1.84, 0.024); } }
  // engine cover, dashboard along the mask, instruments
  b.use(W.trimG, 74); box(b, 0.05, 1.085, -2.36, 0.62, 0.40, 0.56, lo ? 0 : 0.045, 2); const xs = lo ? [-1.14, 1.14] : [-1.14, -0.4, 0.4, 1.14], sec = [[1.750, 0.045], [1.745, 0.250], [1.715, 0.290], [1.560, 0.300], [1.400, 0.250], [1.340, 0.100]]; b.use(W.dash, 88); sheet(b, xs.length, sec.length, (i, j) => [xs[i], sec[j][0], maskZ(1.75) + sec[j][1]]);
  const [sx, sy, sz] = [SEAT.x, SEAT.y, SEAT.z], c = [sx, 1.640, sz - 0.500], t = 0.62, u = [0, Math.sin(t), -Math.cos(t)], on = (w, r, h = 0) => [c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r * u[1] + h * Math.cos(t), c[2] + Math.sin(w) * r * u[2] + h * Math.sin(t)], n = lo ? 10 : 22;
  if (!lo) { b.use(W.dash, 84); box(b, sx, 1.790, -2.385, 0.46, 0.120, 0.150, 0.030, 2); const F = { at: (x, y) => [x, y, -2.3085, 0, 0, 1] }; patch(b, F, sx - 0.195, sx + 0.195, 1.745, 1.838, W.dialG, 0); for (const x of [-0.10, 0.10]) turnedAt(b, [sx + x, 1.790, -2.3075], [0, 0, 1], [[0, 0.038], [0.001, 0.034], [0, 0.032]], 12, W.trimL); b.use(W.slot); for (const x of [0.30, 0.52, 0.74]) label(b, { at: (a, y) => [a, y, maskZ(1.75) + 0.3010, 0, 0, 1] }, x, x + 0.17, 1.60, 1.69, null); }
  b.use(L.trim, 100); tube(b, Array.from({ length: n }, (_, i) => on(i / n * 6.28319, 0.225)), 0.0150, lo ? 3 : 6, [0, 1, 0.5], { loop: true }); for (const w of [0.12, 3.02, 4.71]) tube(b, [on(w, 0.220), on(w, 0.10, -0.020), on(w, 0.03, -0.028)], 0.013, lo ? 3 : 4); if (!lo) turnedAt(b, on(0, 0, -0.050), [0, Math.cos(t), Math.sin(t)], [[0, 0.060], [0.030, 0.062], [0.036, 0.050], [0.038, 0]], 12, L.trim); tube(b, [on(0, 0, -0.045), [sx, 1.38, -2.30], [sx, FLOOR, -2.46]], 0.034, lo ? 4 : 8);
  // seats: the driver's on its pedestal, a folded one for the helper at the wall
  const back = (x, y0, z0, w, h, d, lean, m, s) => { const k = b.nv; b.use(m, s); box(b, 0, 0, 0, w, h, d, lo ? 0 : 0.045, 2); const cs = Math.cos(lean), sn = Math.sin(lean); for (let i = k; i < b.nv; i++) { const j = i * 3, y = b.P[j + 1], z = b.P[j + 2], ny = b.N[j + 1], nz = b.N[j + 2]; b.P[j] += x; b.P[j + 1] = y0 + y * cs - z * sn; b.P[j + 2] = z0 + z * cs + y * sn; b.N[j + 1] = ny * cs - nz * sn; b.N[j + 2] = nz * cs + ny * sn; } };
  b.use(W.seat, 90); box(b, sx, sy - 0.065, sz - 0.020, 0.500, 0.130, 0.490, lo ? 0 : 0.045, 2); back(sx, 1.640, sz + 0.270, 0.470, 0.580, 0.110, 0.18, W.seat, 84); back(sx, 2.030, sz + 0.345, 0.270, 0.170, 0.085, 0.18, W.seat, 84); b.use(W.seatS, 74); box(b, sx, 1.200, sz, 0.42, 0.10, 0.40); box(b, sx, 1.020, sz + 0.02, 0.28, 0.27, 0.30); b.use(W.seat, 86); box(b, 0.780, 1.500, ZW - 0.070, 0.430, 0.440, 0.080, lo ? 0 : 0.035, 2); if (!lo) { b.use(W.seatS, 74); box(b, 0.780, 1.23, ZW - 0.05, 0.36, 0.06, 0.05); b.use(L.dark); tube(b, [[sx - 0.17, 1.93, sz + 0.36], [sx + 0.20, 1.42, sz + 0.20], [sx + 0.26, 1.36, sz + 0.10]], 0.012, 4); }
  // floor of the front between the wheels: closed towards the road
  b.use(W.dirt, 90); quad(b, [[-1.0, FLOOR - 0.06, zf], [1.0, FLOOR - 0.06, zf], [1.0, FLOOR - 0.06, -1.70], [-1.0, FLOOR - 0.06, -1.70]], [0, -1, 0]); quad(b, [[-1.15, FLOOR, zf], [1.15, FLOOR, zf], [1.15, 1.76, zf - 0.02], [-1.15, 1.76, zf - 0.02]], [0, 0, 1]);
}
