// The body of the PCC car as one measured surface. Positions along the car come from a line scan of car 1058, heights and the plan of both ends from
// photographs of 1053, 1056, 1058 and 1062 whose cameras were solved against the windows of that scan. Car length over bumpers 14.17 m, truck centres 6.934 m.
// s runs along the right-hand side: 0 amidships, SF at the middle of the front, SR at the middle of the back. Between ZF and ZR it is simply z.
import { table, track, lerp, clamp, smooth, abs, min, hypot, floor } from './shape.js';
export const ZF = -5, ZR = 5;
export const Y = { skirt: 0.256, strip0: 0.611, strip1: 0.728, belt0: 1.442, belt1: 1.472, belt2: 1.560, belt3: 1.590, sill: 1.602, head: 2.108, curl: 2.212, lip0: 2.364, lip1: 2.394, gutter: 2.664, paint: 2.741, top: 3.115, floor: 0.850 };
// Half the width at each height
const half = table([[0.2, 1.205], [0.3, 1.221], [0.45, 1.236], [0.65, 1.248], [0.9, 1.255], [1.46, 1.255], [1.6, 1.25], [2, 1.236], [2.394, 1.222], [2.54, 1.214], [2.7, 1.2]]);
// Plan of the ends at three heights, from the straight side to the middle: [x / half width, z]
const front = [ // belt, bumper, letterboard
  [0.8, [[1, -5], [0.992, -5.3], [0.975, -5.6], [0.95, -5.86], [0.92, -6.08], [0.888, -6.29], [0.852, -6.5], [0.812, -6.7], [0.76, -6.86], [0.685, -6.98], [0.58, -7.075], [0.45, -7.15], [0.3, -7.205], [0.15, -7.238], [0, -7.247]]],
  [1.46, [[1, -5], [0.993, -5.3], [0.977, -5.6], [0.953, -5.86], [0.926, -6.06], [0.896, -6.25], [0.868, -6.42], [0.84, -6.59], [0.814, -6.73], [0.783, -6.85], [0.73, -6.93], [0.66, -6.982], [0.53, -7.04], [0.36, -7.09], [0.18, -7.116], [0, -7.124]]],
  [2.394, [[1, -5], [0.993, -5.3], [0.977, -5.58], [0.952, -5.83], [0.922, -6.04], [0.89, -6.24], [0.858, -6.42], [0.83, -6.58], [0.803, -6.7], [0.768, -6.79], [0.71, -6.85], [0.62, -6.89], [0.48, -6.915], [0.3, -6.93], [0.15, -6.935], [0, -6.937]]]];
const rear = [
  [0.8, [[1, 5], [0.99, 5.35], [0.97, 5.72], [0.945, 6.0], [0.908, 6.25], [0.856, 6.45], [0.79, 6.59], [0.7, 6.68], [0.58, 6.74], [0.43, 6.778], [0.25, 6.798], [0, 6.806]]],
  [1.46, [[1, 5], [0.99, 5.35], [0.97, 5.72], [0.948, 6.0], [0.913, 6.25], [0.863, 6.455], [0.798, 6.6], [0.706, 6.692], [0.585, 6.752], [0.43, 6.792], [0.24, 6.815], [0, 6.823]]],
  [2.394, [[1, 5], [0.99, 5.3], [0.969, 5.72], [0.95, 5.93], [0.913, 6.165], [0.86, 6.36], [0.8, 6.47], [0.72, 6.54], [0.62, 6.592], [0.46, 6.635], [0.31, 6.653], [0, 6.665]]]];
const curve = P => { const n = P.length, a = P[n - 2]; return track([...P, [-a[0], a[1]]].slice(0, n + 1), { steps: 20 }); };
// The last point of a curve is mirrored to keep the tangent straight across the middle, so the middle lies at a share of the length a little below 1
const ends = [front, rear].map(E => E.map(([y, P]) => { const c = curve(P); let a = 0.5, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (c.at(m)[0] > 0) a = m; else b = m; } return { y, c, k: a, len: c.len * a, z: P[P.length - 1][1] }; }));
export const SF = ZF - ends[0][1].len, SR = ZR + ends[1][1].len;
// How far the middle of each end stands forward at each height; between the measured plans the whole curve is moved to follow it
const nose = [table([[0.2, -7.15], [0.3, -7.185], [0.42, -7.215], [0.56, -7.24], [0.8, -7.247], [1.1, -7.19], [1.46, -7.124], [1.6, -7.098], [2.0, -7.02], [2.394, -6.937]]), table([[0.2, 6.75], [0.45, 6.79], [0.8, 6.806], [1.46, 6.823], [1.6, 6.8], [2, 6.735], [2.394, 6.665]])];
// On the sides equal s means equal z at every height, so that jambs and window edges stand upright; from there to the middle the three curves share the rest of their lengths
const UP = [-6.8, 6.2], find = (c, k, z, up) => { let a = 0, b = 1; for (let i = 0; i < 34; i++) { const m = (a + b) / 2; if (up ? c.at(m * k)[1] < z : c.at(m * k)[1] > z) a = m; else b = m; } return (a + b) / 2; };
const share = ends.map((E, e) => { const q = E[1], t0 = find(q.c, q.k, UP[e], e); return E.map((c, i) => { if (i === 1) return null; const w0 = find(c.c, c.k, UP[e], e); return Float64Array.from({ length: 201 }, (_, j) => { const t = j / 200; return t < t0 ? find(c.c, c.k, q.c.at(t * q.k)[1], e) : w0 + (1 - w0) * (t - t0) / (1 - t0); }); }); });
const memo = new Map(); // rows share their heights, columns their place on the curves
const place = (e, i, t) => { const k = e * 3 + i + (t + 1) * 1e4; let v = memo.get(k); if (!v) { if (memo.size > 6e4) memo.clear(); const E = ends[e][i], T = share[e][i]; let w = t; if (T) { const j = min(199, floor(t * 200)), f = t * 200 - j; w = T[j] + (T[j + 1] - T[j]) * f; } memo.set(k, v = E.c.at(w * E.k)); } return v; };
export function body(s, y) {
  const W = half(y); if (s >= ZF && s <= ZR) return [W, y, s]; const e = s < 0 ? 0 : 1, t = e ? (s - ZR) / (SR - ZR) : (ZF - s) / (ZF - SF), u = min(t, 2 - t), side = t > 1 ? -1 : 1, E = ends[e]; // past the middle the surface runs on to the other side
  const j = y < E[1].y ? 0 : 1, w = clamp((y - E[j].y) / (E[j + 1].y - E[j].y)), a = place(e, j, u), b = place(e, j + 1, u), x = lerp(a[0], b[0], w), z = lerp(a[1], b[1], w), zm = lerp(E[j].z, E[j + 1].z, w), g = smooth(clamp((z - UP[e]) / (zm - UP[e]))); return [x * W * side, y, z + (nose[e](y) - zm) * g];
}
// s of the place on the side at a given z and height
export function sAt(z, y = 1.8) { if (z >= ZF && z <= ZR) return z; let a = z < 0 ? ZF : ZR, b = z < 0 ? SF + 0.7 : SR - 0.6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (z < 0 ? body(m, y)[2] > z : body(m, y)[2] < z) a = m; else b = m; } return (a + b) / 2; }

// Roof: from the moulding (t = 0) to the middle line (t = 1). On the straight part a measured section, over the ends a fan towards a point on the middle line whose
// profile turns from the section of the sides into the measured profile of the front or the back.
const side = track([[1, 2.394], [0.9925, 2.52], [0.981, 2.62], [0.95, 2.7], [0.889, 2.787], [0.783, 2.87], [0.655, 2.943], [0.495, 3.015], [0.33, 3.067], [0.165, 3.1], [0, 3.112], [-0.165, 3.1]], { steps: 16 });
const bow = track([[1, 2.394], [1, 2.52], [1, 2.655], [0.975, 2.71], [0.94, 2.767], [0.885, 2.852], [0.76, 2.965], [0.63, 3.033], [0.49, 3.076], [0.32, 3.102], [0, 3.112], [-0.32, 3.102]], { steps: 16 });
const stern = track([[1, 2.394], [0.993, 2.445], [0.973, 2.51], [0.915, 2.635], [0.8, 2.79], [0.63, 2.94], [0.4, 3.06], [0.2, 3.1], [0, 3.112], [-0.2, 3.1]], { steps: 16 });
const stop = c => { let a = 0.5, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (c.at(m)[0] > 0) a = m; else b = m; } return a; }, kS = stop(side), kB = stop(bow), kR = stop(stern), prof = [side, bow, stern].map((c, i) => { const k = [kS, kB, kR][i], T = Array.from({ length: 257 }, (_, j) => c.at(j / 256 * k)); T[256] = [0, 3.112]; return t => { const q = clamp(t) * 256, j = min(255, q | 0), f = q - j, a = T[j], b = T[j + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }; });
export function roof(s, t) {
  const m = body(s, 2.394), p = prof[0](t); if (s >= ZF && s <= ZR) return [m[0] * p[0], p[1], s]; const e = s < 0 ? 1 : 2, F = e === 1 ? ZF : ZR, w = smooth(clamp(abs(m[2] - F) / hypot(m[0], m[2] - F)) ** 1.6), q = prof[e](t), r = lerp(p[0], q[0], w); return [m[0] * r, lerp(p[1], q[1], w), F + (m[2] - F) * r];
}
// t of a height on the side of the roof
export const tAt = y => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (prof[0](m)[1] < y) a = m; else b = m; } return (a + b) / 2; };
// The band of the small windows as a skin over (s, y)
const tY = Array.from({ length: 129 }, (_, i) => tAt(2.394 + (2.95 - 2.394) * i / 128)); tY[0] = 0;
export const band = (s, y) => { const q = clamp((y - 2.394) / (2.95 - 2.394)) * 128, j = min(127, q | 0); return roof(s, lerp(tY[j], tY[j + 1], q - j)); };
// Where the paint of the band ends below the roof: height by z, coming down to the moulding at both corners
export const paintLine = table([[-6.8, 2.394], [-6.747, 2.45], [-6.674, 2.512], [-6.566, 2.56], [-6.257, 2.625], [-6.022, 2.671], [-5.749, 2.717], [-5.476, 2.738], [-5.1, 2.741], [5.3, 2.747], [5.538, 2.746], [5.74, 2.736], [5.926, 2.708], [6.078, 2.66], [6.23, 2.588], [6.382, 2.498], [6.55, 2.394]]);
export const curl = table([[-5.857, 2.112], [-5.794, 2.114], [-5.659, 2.165], [-5.477, 2.206], [-5.296, 2.212], [5.975, 2.22], [6.146, 2.215], [6.279, 2.194], [6.416, 2.131], [6.534, 2.016], [6.618, 1.897]]);
// Lower edge of the skirt with the openings of the trucks
export const hem = table([[-6.9, 0.256], [-4.797, 0.256], [-4.61, 0.405], [-4.463, 0.489], [-4.253, 0.536], [-4.2, 0.5365], [-2.56, 0.5365], [-2.528, 0.536], [-2.307, 0.508], [-2.111, 0.405], [-1.915, 0.302], [-1.768, 0.256], [2.064, 0.256], [2.202, 0.311], [2.324, 0.405], [2.447, 0.489], [2.628, 0.55], [2.7, 0.551], [4.24, 0.551], [4.289, 0.55], [4.456, 0.531], [4.701, 0.428], [4.848, 0.335], [5.044, 0.279], [5.485, 0.279], [5.73, 0.325], [6.024, 0.428], [6.269, 0.536], [6.563, 0.592]]);
export const WIN = [[-5.723, -5.125], [-4.988, -4.395], [-4.282, -3.684], [-3.572, -2.964], [-2.851, -2.243], [-2.131, -1.518], [-1.41, -0.793], [-0.685, -0.097], [0.06, 0.653], [0.766, 1.378], [1.491, 2.084], [2.236, 2.834], [2.942, 3.559], [3.667, 4.289], [4.397, 5.02], [5.127, 5.745]];
export const TOP = Array.from({ length: 16 }, (_, k) => -5.429 + k * 0.7243);
export const DOORS = { front: [-6.72, -5.15], mid: [0.41, 1.95] };
