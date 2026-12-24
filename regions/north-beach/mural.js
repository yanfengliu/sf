// Pictures painted on a wall, round the openings in it. All of them are compositions of their own: they share theme, places of the big shapes and colours with what hangs in North Beach, no figure is copied.
import earcut from 'earcut';
import { MAT } from './hand.js';

const cut = (P, a, b, c) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 1e-7) o.push(p); if (u < -1e-7 && v > 1e-7 || u > 1e-7 && v < -1e-7) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// Shapes: a disc, a line with a width, a little house front, an open book in flight.
export const disc = (x, y, r, n = 10, k = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.28319) * r, y + Math.sin(i / n * 6.28319) * r * k]);
export const stroke = (P, w) => { const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, q = (Array.isArray(w) ? w[0] + (w[1] - w[0]) * i / (P.length - 1) : w) / 2; L.push([p[0] - y / l * q, p[1] + x / l * q]); R.unshift([p[0] + y / l * q, p[1] - x / l * q]); }); return [...L, ...R]; };
export const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const book = (x, y, s = 0.2, t = 0.3) => [['DDD3A8', [[x, y], [x + s, y + s * t], [x + s * 1.1, y + s * (t + 0.55)], [x + 0.02, y + s * 0.5]]], ['C4B888', [[x, y], [x - s, y + s * (t + 0.25)], [x - s * 1.05, y + s * (t + 0.8)], [x + 0.02, y + s * 0.5]]]];
// A standing person seen from afar: coat, legs, head; h: height
export const person = (x, y, h, coat, legs = '3A3D46', skin = 'BE9678', w = 0.27) => [[legs, box(x - h * w * 0.3, x + h * w * 0.3, y, y + h * 0.45)], [coat, [[x - h * w * 0.42, y + h * 0.4], [x + h * w * 0.42, y + h * 0.4], [x + h * w * 0.5, y + h * 0.78], [x + h * w * 0.2, y + h * 0.86], [x - h * w * 0.2, y + h * 0.86], [x - h * w * 0.5, y + h * 0.78]]], [skin, disc(x, y + h * 0.93, h * 0.07, 8)]];

// list: [[colour, points, layer], …], points [x, y] on the front f, layer: 0 lies on the wall, higher ones on it. Call it before f.wall(): the openings are still known then.
// big: from far away only shapes of at least so many square metres are drawn
export function mural(f, list, { big = 0.9, d = 0.005 } = {}) {
  const h = f.h, holes = f.holes.map(w => [f.L - w.g.s0 - w.s1, f.L - w.g.s0 - w.s0, w.y0 ?? -1e9, w.y1 ?? w.top]).filter(w => Number.isFinite(w[3]));
  for (const [c, P, z = 0] of list) {
    if (h.lod > 1 && area(P) < big) continue; const ix = earcut(P.flat()), at = d + z * 0.003;
    for (const g of f.segs) {
      const a = f.L - g.s0 - g.L, b = f.L - g.s0; h.pen(MAT.SIGN, c, 3, 0, 1);
      for (let k = 0; k < ix.length; k += 3) {
        let S = [cut(cut([P[ix[k]], P[ix[k + 1]], P[ix[k + 2]]], -1, 0, -a), 1, 0, b)];
        for (const [x0, x1, y0, y1] of holes) S = S.flatMap(q => { if (q.length < 3 || q.every(p => p[0] <= x0) || q.every(p => p[0] >= x1) || q.every(p => p[1] <= y0) || q.every(p => p[1] >= y1)) return [q]; const m = cut(cut(q, -1, 0, -x0), 1, 0, x1); return [cut(q, 1, 0, x0), cut(q, -1, 0, -x1), cut(m, 0, 1, y0), cut(m, 0, -1, -y1)]; });
        for (const q of S) if (q.length > 2 && area(q) > 1e-5) h.g.poly(q.map(p => g.f.p(b - p[0], h.y(p[1]), at)), g.f.out);
      }
    }
  }
}
