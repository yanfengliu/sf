// Lettering of the Milan car: its number figure by figure, the shield of the city, small plates beside the doors, stickers and cards behind the glass. Places measured on cars 1807 and 1814.
import { Y, SIDE, FACET, BOW, PANES } from './milan.shape.js';
import { NOSEWIN } from './milan.body.js';
// `a` … `b`: from where the text begins to where it ends as it is read; back: read from inside
const put = (m, w, [a, b], [y0, y1], d, use, back) => { m.use(use); m.quad(w.P(a, y0, d), w.P(b, y0, d), w.P(b, y1, d), w.P(a, y1, d), back ? w.n.map(v => -v) : w.n); };
// The picture holds 0 to 9 in a row; the third part of a figure's place tells the material which one it is, so that every car shows its own number (../bus/letters.js)
const figures = (m, w, [a, b], y, d, use, R, text) => [...text].forEach((c, i) => { const n = +c, du = (R.u1 - R.u0) / 10, s = (b - a) / text.length; put(m, w, [a + s * i, a + s * (i + 1)], y, d, { ...use, decal: { ...R, u0: R.u0 + du * n, u1: R.u0 + du * (n + 1), layer: -(10 * (text.length - 1 - i) + n + 1) / 100 } }); });
export function marks(m, q, F, D, number = '1807') {
  const R = SIDE(1), L = SIDE(-1), f = BOW(0), r = BOW(1), on = d => ({ ...F.low, decal: d }), e = 0.0022, mid = w => w.L / 2, way = (w, k) => (w.t[0] * k > 0 ? 1 : -1), hf = way(f, -1), hr = way(r, 1);
  figures(m, f, [mid(f) - hf * 0.200, mid(f) + hf * 0.200], [0.806, 0.938], e, F.low, D.mfig, number); figures(m, r, [mid(r) - hr * 0.200, mid(r) + hr * 0.200], [0.860, 0.984], e, F.low, D.mfig, number);
  figures(m, R, [1.64, 1.225], [0.858, 0.988], e, F.low, D.mfig, number); put(m, R, [-1.022, -1.278], [0.742, 1.055], e, on(D.mcrest)); for (const z of [-1.055, 1.42]) put(m, R, [z, z - 0.215], [1.300, 1.376], e, on(D.muscita)); put(m, R, [-4.31, -4.63], [1.330, 1.424], e, on(D.mentrata)); put(m, R, [-0.782, -0.928], [1.378, 1.548], e, on(D.access));
  for (const z of [-2.86, 2.845]) { figures(m, L, [z - 0.2, z + 0.2], [0.908, 1.032], e, F.low, D.mfig, number); put(m, L, [z - 0.135, z + 0.135], [1.180, 1.510], e, on(D.mcrest)); }
  { const w = FACET(1, 0), s = way(w, -1), a = s > 0 ? 0.145 : 0.302; put(m, w, [a, a + s * 0.157], [1.330, 1.500], e, on(D.access)); const k = NOSEWIN[0].side[0], c = s > 0 ? k[0] + 0.03 : k[1] - 0.03; put(m, w, [c, c + s * 0.29], [1.664, 1.762], -0.058, { ...F.white2, decal: D.mitaly }); put(m, w, [c + s * 0.30, c + s * 0.385], [1.664, 1.745], -0.062, F.white2); }
  if (q) return;
  // cards in the upper panes, stickers on the doors; both seen from inside and outside
  for (const [w, list] of [[L, [PANES.left[0][1], PANES.left[1][0], PANES.left[2][3], PANES.left[2][4]]], [R, [PANES.right[0][0], PANES.right[1][2]]]]) for (const [i, [a, b]] of list.entries()) { const c = a + 0.12 + 0.09 * (i % 3), y = [Y.tr1 + 0.020, Y.tr1 + 0.205 - 0.03 * (i % 2)]; void b; const s = w === R ? -1 : 1; put(m, w, s > 0 ? [c, c + 0.2] : [c + 0.2, c], y, -0.0425, F.white2); put(m, w, s > 0 ? [c + 0.2, c] : [c, c + 0.2], y, -0.0435, { ...F.white2, decal: D.msafe }, true); }
}
// Stickers on the panes of a door leaf, by its number (see KINDS in milan.doors.js); in the frame of the leaf
export const stickers = (m, k, F, D) => { const mid = k > 3, s = k % 4 < 2 ? -1 : 1, [a, b] = k % 2 ? [0.085, 0.235] : [0.115, 0.285], y = mid ? [0.885, 0.985] : [0.935, 1.035], P = (z, yy, x) => [x, yy, s * z]; m.use({ ...F.white2, decal: D.msticker }); const [u, v] = s > 0 ? [b, a] : [a, b]; m.quad(P(u, y[0], -0.0172), P(v, y[0], -0.0172), P(v, y[1], -0.0172), P(u, y[1], -0.0172), [1, 0, 0]); m.quad(P(v, y[0], -0.0188), P(u, y[0], -0.0188), P(u, y[1], -0.0188), P(v, y[1], -0.0188), [-1, 0, 0]); };
