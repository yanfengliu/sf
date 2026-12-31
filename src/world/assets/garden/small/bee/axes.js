// Axes of a body: nine numbers, the directions of its x (right), y (up) and z (behind). How they are set up, turned and led from one into another, and how a bee holds itself in the air. Pure numbers, no three.js.
import { add, cross, dot, len, norm } from '../../math.js';

const { sin, cos, asin, atan2, exp, abs, min, max, hypot } = Math, sat = x => max(0, min(1, x)), mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const HIGH = { honey: 2.75, bumble: 3.7 }, SIZE = { honey: 1, bumble: 1.28 }; // millimetres from the ground to the middle of the chest of a bee that stands; how much wider everything is
export const flat = (d, n) => norm(add(d, n, -dot(d, n))), frameOn = (n, ahead) => { const Y = norm(n), Z = flat(ahead, Y).map(x => -x), X = cross(Y, Z); return [...X, ...Y, ...Z]; };
export const out = (A, v) => [0, 1, 2].map(i => A[i] * v[0] + A[3 + i] * v[1] + A[6 + i] * v[2]), into = (A, v) => [dot([A[0], A[1], A[2]], v), dot([A[3], A[4], A[5]], v), dot([A[6], A[7], A[8]], v)];
export function quat(m) { const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; } return q; }
export const axes = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
export const slerp = (A, B, t) => { if (t <= 0) return A; if (t >= 1) return B; const p = quat(A), q = quat(B); let k = p.reduce((s, x, i) => s + x * q[i], 0); const g = k < 0 ? -1 : 1; k = abs(k); let u = 1 - t, v = t; if (k < 0.9995) { const o = Math.acos(min(1, k)), z = sin(o); u = sin(u * o) / z; v = sin(v * o) / z; } const m = p.map((x, i) => x * u + g * q[i] * v), l = hypot(...m); return axes(m.map(x => x / l)); };
// The axes of a body, tipped nose down by a and rolled by r about itself
export function turned(A, a, r) { const c = cos(a), s = sin(a), X = [A[0], A[1], A[2]], Y = [A[3], A[4], A[5]], Z = [A[6], A[7], A[8]], Y1 = add(Y.map(x => x * c), Z, -s), Z1 = add(Z.map(x => x * c), Y, s), k = cos(r), q = sin(r); return [...add(X.map(x => x * k), Y1, q), ...add(Y1.map(x => x * k), X, -q), ...Z1]; }

// In the air: nose up while it hovers, level when it is fast, leaning into bends. way: where it looks, level; v: its speed, acc: how it is pushed
export function hold(way, v, acc) {
  const fast = len(v), climb = asin(max(-1, min(1, v[1] / max(fast, 0.3)))), right = [-way[2], 0, way[0]], lean = max(-1.05, min(1.05, atan2(dot(acc, right), 9.81 + max(-6, acc[1])) * 0.85)), push = max(-1, min(1, dot(acc, way) / 14)), nose = mix(0.80, 0.16, ramp(0.2, 4.5, fast)) + climb * 0.55 - push * 0.16;
  const fw = norm([way[0] * cos(nose), sin(nose), way[2] * cos(nose)]), X0 = right, Y0 = cross(X0, fw), c = cos(lean), s = sin(lean), X = add(X0.map(x => x * c), Y0, -s), Y = add(Y0.map(x => x * c), X0, s); return { A: [...X, ...Y, ...fw.map(x => -x)], nose, lean, fast, push };
}
// The same for whoever looks where it flies. old: where it looks as long as it stands in one place
export const poise = (v, acc, old) => { const slow = exp(-((len(v) / 0.5) ** 2)); return hold(norm([v[0] + old[0] * (0.35 * slow + 1e-4), 0, v[2] + old[2] * (0.35 * slow + 1e-4)]), v, acc); };
