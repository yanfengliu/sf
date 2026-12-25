// Step van of a parcel carrier: aluminium body of 22 feet on a truck chassis, sliding doors, two flat panes, a short hood.
// Measured in one photograph from the front right, its camera solved together with the lengths; the wheel rims were the ruler, the licence plate came out right within 5 mm.
import { clamp, smooth } from '../../bus/mesh.js';
export const AXLE = 2.285, FA = -AXLE, HUB = 0.412, TYRE = { front: 1.0165, rear: 1.0235, twin: 0.280 };
export const X = 1.187, ZB = 4.578, LOW = 0.358, LOW2 = 0.534, TOP = 2.951, ROOF = 3.122, FLOOR = 0.885, FRAME = { x: 0.425, y0: 0.575, y1: 0.775 };
export const POSTS = [4.280, 3.750, 3.247, 2.735, 2.424, 1.809, 1.203, 0.587]; // pairs of rivets on the posts inside
// The front leans back by 25 degrees: chart (x, y).
export const maskZ = y => -2.079 - (2.958 - y) * 0.4675;
export const MASK = { at: (x, y) => [x, y, maskZ(y), 0, 0.4235, -0.9059] };
export const PANE = [[0.032, 1.838, 0.085], [1.150, 1.838, 0.088], [1.150, 2.605, 0.090], [0.030, 2.605, 0.092]];
// Side: chart (z, y).
export const DOOR = [[-0.965, 0.358], [-0.965, 2.520], [-2.010, 2.520], [-2.012, 1.130], [-1.904, 0.887], [-1.632, 0.358]];
export const ARCH = [[-1.742, 0.358], [-1.801, 0.491], [-1.852, 0.660], [-1.925, 0.800], [-2.022, 0.923], [-2.140, 1.011], [-2.270, 1.056], [-2.410, 1.058], [-2.545, 1.020], [-2.642, 0.968]], FENDER = [[-2.666, 0.952], [-2.740, 0.888], [-2.822, 0.838]];
export const REARARCH = [[1.637, 0.358], [1.700, 0.420], [1.722, 0.545], [1.785, 0.745], [1.890, 0.885], [2.050, 0.972], [2.255, 0.998], [2.450, 0.958], [2.600, 0.870], [2.707, 0.740], [2.790, 0.534]];
export const QUARTER = [[-2.440, 1.716, 0.070], [-2.046, 1.716, 0.070], [-2.046, 2.588, 0.080], [-2.218, 2.588, 0.080], [-2.494, 1.880, 0.10]];
// Hood and nose in one skin: t runs along its outline seen from above, from the middle of the front over the round corner to the gap at the body; v climbs, over the rounded edge onto the top.
export const NOSE = { z: -3.317, x: 0.9199, r: 0.131, turn: 1.32731, end: -2.654, y0: 0.838, y1: 1.418, up: 0.105, inn: 0.120, slope: 0.356 };
const N = NOSE, T1 = N.x, T2 = T1 + N.r * N.turn, SX = 0.2411, SZ = 0.9705, x2 = N.x + N.r * Math.sin(N.turn), z2 = N.z + N.r - N.r * Math.cos(N.turn);
export const T = [T1, T2, T2 + (N.end - z2) / SZ], ROUND = 0.176, rise = z => N.slope * (z - N.z);
export const HOOD = { at(t0, v) {
  const g = t0 < 0 ? -1 : 1, t = Math.abs(t0); let x, z, nx, nz; if (t <= T1) { x = t; z = N.z; nx = 0; nz = -1; } else if (t <= T2) { const w = (t - T1) / N.r; nx = Math.sin(w); nz = -Math.cos(w); x = N.x + N.r * nx; z = N.z + N.r + N.r * nz; } else { nx = SZ; nz = -SX; x = x2 + SX * (t - T2); z = z2 + SZ * (t - T2); }
  const k = clamp((v - N.y1) / ROUND) * Math.PI / 2, d = N.inn * (1 - Math.cos(k)); if (t > T2) { const e = SX * d / SZ * (t - T2) / (T[2] - T2); x -= SX * e; z -= SZ * e; } x -= nx * d; z -= nz * d;
  const c = Math.cos(k), s = Math.sin(k), a = nx * c, b = 0.942 * s, e = nz * c - 0.335 * s, l = Math.hypot(a, b, e); return [g * x, v <= N.y1 ? v + rise(z) * smooth(0.95, N.y1, v) : N.y1 + N.up * s + rise(z), z, g * a / l, b / l, e / l];
} };
// Length t of the hood's outline at a depth z on its side.
export const tz = z => T2 + (z - z2) / SZ;
export const hoodTop = (x, z) => N.y1 + N.up + rise(z) + 0.012 * Math.max(0, 1 - (x / 1.0) ** 2) * smooth(0, 0.25, z + 3.197);
