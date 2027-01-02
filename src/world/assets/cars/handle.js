// The handle of a door for a lens at arm's length: a bowl for the fingers let into the skin of the door, and before it a bow on two feet, with the lock's cap behind a fine joint.
//   rim(sh, h)                        -> the edge of the bowl in the chart of the body, to be cut out of the door
//   handle(buf, sh, h, { bow, seam }) puts bowl and bow into the buffer; h is an entry of `handles` in specs.js
//   few: a quarter of the triangles, for the near level of the ordinary cars
import { mat, E, sheet } from './mesh.js';

const { sin, cos, abs, max, min, PI } = Math, sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const OPEN = [0.0635, 0.0345], DEEP = 0.0185, LIP = 0.0034, HIGH = 0.0345, CLEAR = 0.0195, JOINT = 0.575; // half the bowl's width and height, how deep it is and where its wall begins under the skin; how far the bow stands off outside and inside; where the cap of the lock begins, in halves of the bow
// The paint of the car in the shade of a hollow: the colour's own weight says how much of the sky gets there (shell.js).
const SHADE = [0, 1, 2, 3, 4, 5].map(i => mat({ color: i ? '#000000' : '#ffffff', rough: 0.4, metal: 0.22, kind: 'PAINT', tint: 1 - i * 0.08 }));
const middle = (sh, h) => { const [a, b] = sh.W(h.at); return [a - 0.004, b + 0.001]; }, round = (q, p) => { const c = cos(q), s = sin(q), l = (abs(c) ** p + abs(s) ** p) ** (-1 / p); return [c * l, s * l]; };

export const rim = (sh, h, few = false) => { const [a, b] = middle(sh, h), n = few ? 20 : 44; return Array.from({ length: n }, (_, i) => { const [x, y] = round(i / n * 2 * PI, 2.5); return [a + x * OPEN[0], b + y * OPEN[1], E.BOWL]; }); };

export function handle(buf, sh, h, { bow, seam, few = false }) {
  // Doors have a fold where the handle is. The bowl begins with it and loses it on the way down; the bow stands straight over it.
  const wr = sh.wrap, L2 = sh.o.L / 2, [a0, b0] = middle(sh, h), skin = (a, b) => { const H = wr.at(a, b); return [H[0], H[1], H[2] - L2, H[3], H[4], H[5]]; }, even = (a, b) => { const p = skin(a, b0 - OPEN[1]), q = skin(a, b0 + OPEN[1]), t = (b - b0) / OPEN[1] / 2 + 0.5, m = p.map((v, i) => v + (q[i] - v) * (i < 3 ? t : 0.5)), l = Math.hypot(m[3], m[4], m[5]); return [m[0], m[1], m[2], m[3] / l, m[4] / l, m[5] / l]; }, put = (a, b, up, k = 0) => { const H = skin(a, b), E = k ? even(a, b) : H, m = H.map((v, i) => v + (E[i] - v) * k); return [m[0] + m[3] * up, m[1] + m[4] * up, m[2] + m[5] * up]; }, laid = (nu, nv, fn, m, o) => { const n = buf.nv; sheet(buf, nu, nv, fn, o); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) buf.M[n + i * nv + j] = m(i, j); };
  // Bowl: steep at its edge, flat at the bottom, deepest a little above the middle where the finger tips go.
  const R = few ? [1.05, 0.965, 0.89, 0.74, 0.45, 0.0005] : [1, 0.985, 0.962, 0.93, 0.885, 0.82, 0.74, 0.64, 0.52, 0.38, 0.22, 0.0005], sides = few ? 20 : 52, deep = r => LIP + DEEP * max(0, 1 - r ** 2.8) ** 0.7; laid(sides, R.length, (i, j) => { const [x, y] = round(i / sides * 2 * PI, 2.5), r = R[j]; return put(a0 + x * OPEN[0] * r, b0 + y * OPEN[1] * r + 0.003 * (1 - r) * (1 - r), -deep(r), sm(1, 0.55, r)); }, (i, j) => SHADE[min(5, Math.round(5.4 * (1 - R[j] ** 3)))], { wrapU: true, flip: true });
  // Bow: at every place along it a rounded bar from its inner side to its outer one. Towards the ends the inner side goes down into the skin, those are the feet.
  const [a, b] = sh.W(h.at), half = (h.l ?? 0.19) / 2, tall = (h.h ?? 0.026) / 2 + 0.0006, T = [], m2 = few ? 8 : 22; for (let i = 0; i <= 2 * m2; i++) T.push(sin((i / m2 - 1) * PI / 2)); for (const d of few ? [-0.008, 0, 0.008] : [-0.012, -0.006, 0, 0.006, 0.012]) T.push(JOINT + d); T.sort((p, q) => p - q);
  const n = few ? 10 : 22, ring = (t, i, more = 0) => { const k = max(0, 1 - abs(t) ** 5), out = HIGH * k ** 0.45, dent = 0.0011 * max(0, 1 - abs(t - JOINT) / 0.0045), v = tall * max(0, 1 - abs(t) ** 7) ** 0.42, low = CLEAR + (-0.012 - CLEAR) * sm(0.62, 0.84, abs(t)); return { out: out - dent + more, low, v: v - dent + more, x: a + t * half, y: b + 0.002 * (1 - t * t) }; };
  laid(n, T.length, (j, i) => { const g = ring(T[i]), [x, y] = round(j / n * 2 * PI, 2.9), m = (g.out + g.low) / 2, d = max(0.0004, (g.out - g.low) / 2); return put(g.x, g.y + y * max(0.0003, g.v), m + x * d * (1 - 0.16 * y * y), 1); }, (j, i) => abs(T[i] - JOINT) < 0.004 ? seam : bow ?? SHADE[max(0, min(4, Math.round(-cos(j / n * 2 * PI) * 4 * sm(0.95, 0.6, abs(T[i])))))], { wrapU: true });
  // Where the feet stand: a thin dark packing that shows as a line round them.
  for (const e of [-1, 1]) { const S = (few ? [0.66, 0.78, 0.90, 0.97, 1] : [0.66, 0.70, 0.75, 0.80, 0.85, 0.90, 0.94, 0.97, 0.99, 1]).map(t => e * t), q = few ? 6 : 14; laid(S.length, q, (i, j) => { const t = S[i], g = ring(t), y = 1 - 2 * j / (q - 1); return put(a + t * (half + 0.0013), g.y + y * (max(0.0003, g.v) + 0.0013), 0.0009 * (1 - (abs(y)) ** 8)); }, () => seam, { flip: e < 0 }); }
}
