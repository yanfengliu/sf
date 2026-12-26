// The water of both falls for src/world/jets.js: it runs over each ledge and drops to the next.
import { HUNTINGTON, RAINBOW } from './plan.js';
export const side = (l, k = 0) => { const q = Math.hypot(l[2] - l[0], l[3] - l[1]) || 1, t = [(l[2] - l[0]) / q, (l[3] - l[1]) / q]; return { t, n: [-t[1], t[0]], long: q }; };
// Rocks in the lip part the water: from, to (shares of the width, 0 in the middle), how much lower this strand leaves.
export const PARTS = [[[-0.5, -0.12, 0], [0.04, 0.46, 0.14]], [[-0.46, 0.16, 0.08], [0.31, 0.5, 0]], [[-0.44, 0.44, 0]], [[-0.5, -0.27, 0.12], [-0.13, 0.22, 0], [0.34, 0.5, 0.18]]];
const run = ({ ledges }) => ledges.flatMap((l, i) => {
  const [x0, z0, x1, z1, y, foot, w] = l, { t, n, long } = side(l), h = w / 2 - 0.15, e = (x, z, o) => [x + n[0] * o, z + n[1] * o], back = i ? 0.1 : 0; const o = [];
  if (long > 0.35) o.push({ a: e(x0 - t[0] * back, z0 - t[1] * back, -h), b: e(x0 - t[0] * back, z0 - t[1] * back, h), top: y + 0.05, foot: y, run: [t[0] * (long + back), t[1] * (long + back)], speed: 1.5, much: 0.8 });
  PARTS[i % PARTS.length].forEach(([p, q, low], k) => { const v = 0.75 + 0.3 * k; o.push({ a: e(x1 + t[0] * low, z1 + t[1] * low, p * w), b: e(x1 + t[0] * low * 1.6, z1 + t[1] * low * 1.6, q * w), top: y - low, foot, out: [t[0] * v, t[1] * v], much: 0.92 }); }); return o; });
// The pool at the foot of Huntington Falls, between the last ledge and the path along the lake.
export const LEVEL = 88.05, POOL = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = 1 + 0.10 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a + 2.2); return [+(-4763.5 + 4.4 * r * Math.cos(a)).toFixed(2), +(3648.4 + 3.6 * r * Math.sin(a)).toFixed(2)]; });
export const WATER = [
  { id: 'huntington', at: [-4783, 3651.5], water: 88.05, high: 27, r: 34, falls: run(HUNTINGTON) },
  { id: 'rainbow', at: [-5139, 3349.5], water: 77.15, high: 18, r: 17, falls: run(RAINBOW) },
];
