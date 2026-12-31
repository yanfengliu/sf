// A leaf of the bigleaf hydrangea for a lens at a hand's breadth: its outline with teeth of unequal size, its net of veins, and the meshes made of them. Pure numbers, no three.js.
// A leaf has its own lengths: 1 runs from the foot of its stalk to its tip, about 15 cm. x across, v along (0..1), z out of its upper side. Here it lies flat; ./foliage.js bends, folds and twists it leaf by leaf, as the garden does with the plain leaf it stands in for (../hydrangea.js, leafPiece).
import { profile, rng } from '../math.js';

const { sin, cos, min, max, abs, floor, hypot, round, PI } = Math, TAU = 2 * PI, sat = x => max(0, min(1, x)), mix = (a, b, t) => a + (b - a) * t;
export const SORTS = 4, FOOT = 0.085, HALF = 0.29, THICK = 0.0022, STALK = 0.0125; // four leaves; where the blade begins; half its width; how thick it is; radius of the stalk
export const PIC = { w: 512, h: 1024, wide: 0.72, near: 0.014, far: 0.060, thick: 0.006, rim: 0.030 }; // the picture of the veins covers wide x 1, see picture()
const FORM = profile([[0, 0.02], [0.05, 0.16], [0.12, 0.43], [0.22, 0.77], [0.34, 0.97], [0.42, 1], [0.54, 0.955], [0.66, 0.80], [0.78, 0.545], [0.87, 0.30], [0.93, 0.145], [0.97, 0.058], [1, 0]]);
const WIDE = [1.0, 1.05, 0.96, 0.90], LEAN = [0.012, -0.016, 0.020, -0.008]; // LEAN: how far the tip lies to one side
export { LEAN };
const alongOf = s => FOOT + (1 - FOOT) * s, lean = (c, s) => LEAN[c] * s * s * (1.6 - 0.6 * s) + 0.004 * sin(s * 7 + c * 2);
export const middle = (c, s) => [lean(c, s), alongOf(s)];
// The outline without its teeth. side 1 right, -1 left
export function outline(c, side, s) { const k = WIDE[c] * HALF * (1 + side * (c & 1 ? 0.035 : -0.03)); return [lean(c, s) + side * k * FORM(min(1, s ** (1 + 0.05 * side))), alongOf(s)]; }
const way = (c, side, s) => { const a = outline(c, side, max(0, s - 0.004)), b = outline(c, side, min(1, s + 0.004)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

// The teeth of both edges, from the foot to the tip: { a, b, h, tip } a, b where a tooth begins and ends, h how high it is. Both sides have the same number, so that rows of corners run from edge to edge.
const teethOf = new Map();
export function teeth(c) {
  if (teethOf.has(c)) return teethOf.get(c); const r = rng(c * 131 + 17), n = 23 + (c * 2) % 3, first = 0.055, last = 0.966, out = {}; for (const side of [1, -1]) {
    const d = Array.from({ length: n }, (_, i) => (0.60 + 0.80 * r()) * (0.50 + 0.70 * sin(PI * min(1, 0.14 + 0.84 * (i + 0.5) / n)) ** 0.8) * (r() < 0.14 ? 0.5 : 1)), sum = d.reduce((x, y) => x + y, 0); let s = first;
    out[side] = d.map(x => { const a = s, b = s += x / sum * (last - first), h = (b - a) * (0.22 + 0.20 * r()) * (1 - 0.35 * sat((a - 0.8) / 0.17)), e = a + (b - a) * 0.90, p = outline(c, side, e), t = way(c, side, e); return { a, b, h, tip: [p[0] + side * t[1] * h + t[0] * h * 0.18, p[1] - side * t[0] * h + t[1] * h * 0.18] }; }); }
  teethOf.set(c, out); return out;
}
// A row of corners for each spot of the edge that matters. fine: also the backs of the teeth. -> [{ s: [left, right], x: [[x, v], [x, v]] of the toothed edge }]
export function rows(c, fine) {
  const T = teeth(c), R = [], put = (l, r) => R.push({ s: [l.s, r.s], x: [l.p, r.p] }), bare = s => put(...[-1, 1].map(k => ({ s, p: outline(c, k, s) }))); bare(0); bare(0.02); bare(0.04);
  const at = (side, t, q) => { const s = t.a + (t.b - t.a) * q, h = q >= 0.9 ? t.h : t.h * (0.35 * q / 0.9 + 0.65 * (1 - (1 - q / 0.9) ** 2.2)), /* the back of a tooth is round, its tip points forward: with a straight or hollow back a leaf looks cut out with scissors */ p = outline(c, side, s), w = way(c, side, s); return q >= 0.9 ? { s, p: t.tip } : { s, p: [p[0] + side * w[1] * h, p[1] - side * w[0] * h] }; };
  T[1].forEach((_, i) => { for (const q of fine ? [0, 0.16, 0.38, 0.66, 0.90] : [0, 0.30, 0.90]) put(at(-1, T[-1][i], q), at(1, T[1][i], q)); }); bare(0.968); bare(0.985); bare(1); return R;
}
const LEVEL = [{ fine: true, across: [0, 0.10, 0.25, 0.40, 0.55, 0.70, 0.84, 0.95, 1], thick: true, rib: [26, 9] }, { fine: false, across: [0, 0.45, 0.92, 1], thick: false, rib: [9, 5] }, { fine: false, across: [0, 1], thick: false, rib: [4, 3] }];
export const LEVELS = LEVEL.length;
// The mesh of leaf c. A: x, v, z, and what it is (0 blade, 1 stalk and midrib). B: for the stalk its normal across and up, for the blade how near the edge is (127 = PIC.rim); then which side it faces: 127 up, -127 down
export function mesh(c, level) {
  const { fine, across, thick, rib } = LEVEL[level], R = rows(c, fine), A = [], B = [], I = [], M = across.length - 1, wide = 2 * M + 1, sheet = up => {
    const base = A.length / 4; for (const { s, x } of R) { const sm = (s[0] + s[1]) / 2, m = middle(c, sm - 0.11 * sin(PI * sm)); for (let i = -M; i <= M; i++) { const e = across[abs(i)], k = i < 0 ? 0 : 1, o = outline(c, k ? 1 : -1, s[k]), q = e === 1 ? x[k] : [mix(m[0], o[0], e), mix(m[1], o[1], e)], rim = e === 1 ? 0 : min(1, (1 - e) * abs(o[0] - m[0]) / PIC.rim); A.push(q[0], q[1], thick && e < 1 ? up * THICK / 2 : 0, 0); B.push(0, 0, round(rim * 127), up * 127); } }
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < 2 * M; i++) { const a = base + j * wide + i, b = a + 1, d = a + wide, e = d + 1; for (const [p, q, r] of [[a, b, e], [a, e, d]]) { const over = (A[q * 4] - A[p * 4]) * (A[r * 4 + 1] - A[p * 4 + 1]) - (A[q * 4 + 1] - A[p * 4 + 1]) * (A[r * 4] - A[p * 4]) < 0; /* a tooth that leans over the notch before the next one */ if (over !== up < 0) I.push(p, r, q); else I.push(p, q, r); } }
  };
  sheet(1); if (thick) sheet(-1);
  // Stalk and midrib in one: a round stalk that slides under the blade and goes on there as a ridge
  const [n, m] = rib, first = A.length / 4; for (let j = 0; j <= n; j++) { const t = j / n, v = t < 0.3 ? t / 0.3 * FOOT : FOOT + (0.94 - FOOT) * ((t - 0.3) / 0.7) ** 1.25, s = max(0, (v - FOOT) / (1 - FOOT)), rad = v < FOOT ? STALK * (1 + 0.80 * (1 - sat(v / 0.06)) ** 1.5) * (0.62 + 0.38 * sin(PI / 2 * sat(v / 0.022))) /* it takes hold of the stem with a broad foot that swells out of it, so that no cut end shows */ : STALK * (0.94 * (1 - s) ** 1.15 + 0.10), down = -rad * sat((v - FOOT * 0.8) / 0.10), x = v < FOOT ? lean(c, 0) : lean(c, s); for (let i = 0; i <= m; i++) { const a = TAU * i / m, ca = cos(a), sa = sin(a), dent = v < 0.2 && sa > 0.8 ? 0.72 : 1; A.push(x + ca * rad, v, down + sa * rad * dent, 1); B.push(round(ca * 127), round(sa * 127), 127, sa >= 0 ? 127 : -127); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = first + j * (m + 1) + i, b = a + 1, d = a + m + 1, e = d + 1; I.push(a, e, b, a, d, e); }
  return { A: Float32Array.from(A), B: Int8Array.from(B), I: Uint16Array.from(I) };
}

// ---- Veins. The midrib sends out eight strong ones on either side and two thin ones at the tip; each runs forward in a bow and bends along the edge into the next one. Between them lie rungs, between the rungs shorter ones, down to fields of three millimetres. Veins join, they never cross: rungs follow one another from the first corner of a field to the last. What is finer is drawn by the shader.
const curve = (P, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); });
const along = (L, t) => { const q = sat(t) * (L.length - 1), i = min(L.length - 2, floor(q)); return [0, 1].map(k => mix(L[i][k], L[i + 1][k], q - i)); };
const apart = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
// A line that knows its length: at(d) is the spot after d of it, way(d) where it is heading there
function chain(P) { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + apart(P[i - 1], P[i])); const of = d => { let i = 0, j = D.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (D[m] > d) j = m; else i = m; } return i; }; return { P, long: D.at(-1), at: d => { const i = of(d), t = sat((d - D[i]) / (D[i + 1] - D[i] || 1)); return [0, 1].map(k => mix(P[i][k], P[i + 1][k], t)); }, way: d => { const i = of(d), l = D[i + 1] - D[i] || 1; return [0, 1].map(k => (P[i + 1][k] - P[i][k]) / l); } }; }
export function veins(c) {
  const r = rng(c * 977 + 3), S = [], line = (L, w0, w1, big = 0) => { for (let i = 0; i + 1 < L.length; i++) { const t = i / (L.length - 1); S.push([L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], mix(w0, w1, t), big]); } }, n = 10, strong = 8, within = (side, s, k) => { const o = outline(c, side, s), m = middle(c, s); return [mix(m[0], o[0], k), mix(m[1], o[1], k)]; }, sOf = p => sat((p[1] - FOOT) / (1 - FOOT));
  line([[0, 0], [0, FOOT * 0.5], ...Array.from({ length: 41 }, (_, i) => middle(c, i / 40 * 0.985))], 0.0056, 0.0007, 1);
  // The rungs of the field between two chains that begin in one corner and end in one. step: how far apart they are
  const ladder = (lo, hi, step, w0) => {
    const m = max(2, round(lo.long / step)), gap = 0.42 * hi.long / m, G = []; let last = 0;
    for (let j = 0; j < m; j++) {
      const t = lo.long * (j + 0.5 + (r() - 0.5) * 0.40) / m, a = lo.at(t), d = lo.way(t), from = last + gap, to = max(from, hi.long - (m - 1 - j) * gap); let u = from, best = 1e9; for (let i = 0; i <= 48; i++) { const v = mix(from, to, i / 48), b = hi.at(v), e = hi.way(v), x = b[0] - a[0], y = b[1] - a[1], k = hypot(x, y) || 1e-6, f = k * (1 + 1.3 * abs(x * d[0] + y * d[1]) / k + 0.9 * abs(x * e[0] + y * e[1]) / k); if (f < best) { best = f; u = v; } } u = min(to, max(from, u + (r() - 0.5) * 0.5 * gap)); last = u;
      const b = hi.at(u), e = hi.way(u), w = apart(a, b), slant = q => abs((b[0] - a[0]) * q[0] + (b[1] - a[1]) * q[1]) / (w || 1); if (w < 0.006 || slant(d) > 0.88 || slant(e) > 0.93) continue; /* in the corner of a field it would only run beside the bow */ const k = max(1, round(w / 0.013)), nx = -(b[1] - a[1]) / w, ny = (b[0] - a[0]) / w, lean = (r() - 0.5) * 0.30 * step * min(1, w / 0.05), kink = min(1, w / 0.04) * 0.125 * step, zig = r() < 0.5 ? 1 : -1, Q = [a]; for (let i = 1; i < k; i++) { const q = i / k, o = lean * sin(PI * q) + (i & 1 ? zig : -zig) * kink * (0.25 + 0.75 * r()); Q.push([mix(a[0], b[0], q) + nx * o, mix(a[1], b[1], q) + ny * o]); } Q.push(b); line(Q, w0, w0 * 0.72);
      const turn = Math.sign(nx * e[0] + ny * e[1]) || 1; let R = Q; if (k > 2 && r() < 0.34 && u + 1.6 * gap < to) { /* some fork on their way */ const i = 1 + floor((k - 1) * (0.2 + 0.4 * r())), v = u + (1.1 + 0.4 * r()) * gap, z = hi.at(v), h = [mix(Q[i][0], z[0], 0.5) - nx * step * 0.10 * turn, mix(Q[i][1], z[1], 0.5) - ny * step * 0.10 * turn]; line([Q[i], h, z], w0 * 0.8, w0 * 0.66); R = [...Q.slice(0, i + 1), h, z]; last = v; }
      G.push({ Q, R, w });
    }
    for (let j = 0; j + 1 < G.length; j++) { const A = G[j], B = G[j + 1], k = round((A.w + B.w) / 2 / 0.021) - 1; for (let i = 0; i < k; i++) { const f = (i + 1 + (r() - 0.5) * 0.5) / (k + 1), a = along(A.R, f), b = along(B.Q, sat(f + (r() - 0.5) * 0.3 / (k + 1))), l = apart(a, b), o = (r() - 0.5) * 0.24 * l; if (l < 0.005) continue; line([a, [(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * o, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * o], b], w0 * 0.62, w0 * 0.55); } }
  };
  for (const side of [1, -1]) {
    // The bows. Where the blade is narrow they lie against its edge
    const L = []; for (let k = 0; k < n; k++) { const q = min(1, k / (strong - 1)), tip = k >= strong, a = 0.018 + (tip ? 0.80 + 0.055 * (k - strong + (side > 0 ? 0 : 0.36)) : 0.80 * (k + (side > 0 ? 0 : 0.36) + (r() - 0.5) * 0.30) / strong), e = min(0.965, a + (tip ? 0.085 : mix(0.31, 0.12, q)) * (0.92 + 0.16 * r())), P0 = middle(c, a), P3 = within(side, e, 0.84), ang = mix(1.02, 0.60, q) + (r() - 0.5) * 0.08, l = apart(P0, P3), w = way(c, side, e); L.push(curve([P0, [P0[0] + side * sin(ang) * l * 0.42, P0[1] + cos(ang) * l * 0.42], [P3[0] - w[0] * l * 0.30, P3[1] - w[1] * l * 0.30], P3], 20).map((p, i) => { if (!i) return p; const s = sOf(p), m = middle(c, s), h = abs(outline(c, side, s)[0] - m[0]), x = abs(p[0] - m[0]) / (0.84 * h); return [m[0] + side * 0.84 * h * (x < 0.8 ? x : 0.8 + 0.2 * Math.tanh((x - 0.8) / 0.2)), p[1]]; })); }
    const join = L.map((q, k) => { let best = 9, j = 1; if (k + 1 < n) for (let t = 0.60; t <= 0.97; t += 0.01) { const a = q.at(-1), b = along(L[k + 1], t), f = abs(b[1] - a[1] - 0.012 - 0.5 * abs(b[0] - a[0])); if (f < best) { best = f; j = t; } } return j; }); /* where the end of a bow meets the next one: a little further on */
    const loop = L.map((q, k) => { if (k + 1 === n) return [q.at(-1), within(side, 0.978, 0.6), middle(c, 0.985)]; const N = L[k + 1], a = q.at(-1), b = along(N, join[k]), d = [q.at(-1)[0] - q.at(-3)[0], q.at(-1)[1] - q.at(-3)[1]].map((x, _, D) => x / (hypot(...D) || 1)), l = apart(a, b), z = along(N, join[k] + 0.03), y = along(N, join[k] - 0.05), g = apart(y, z) || 1; return curve([a, [a[0] + d[0] * l * 0.4, a[1] + d[1] * l * 0.4], [b[0] - (z[0] - y[0]) / g * l * 0.35, b[1] - (z[1] - y[1]) / g * l * 0.35], b], 10); });
    L.forEach((q, k) => { line(q, k < strong ? mix(0.0023, 0.0014, k / strong) : 0.0009, 0.0007, 1); line(loop[k], 0.0008, 0.0006); });
    const part = (P, t0, t1, m = 14) => Array.from({ length: m + 1 }, (_, i) => along(P, mix(t0, t1, i / m))), mid = (a, b, m = 6) => Array.from({ length: m + 1 }, (_, i) => { const y = mix(a[1], b[1], i / m); return middle(c, sOf([0, y])); });
    // Each field lies between a bow with its bend and, on the other side, the midrib and the bow above
    for (let k = 0; k + 1 < n; k++) ladder(chain([...L[k], ...loop[k].slice(1)]), chain([...mid(L[k][0], L[k + 1][0]), ...part(L[k + 1], 0, join[k]).slice(1)]), k < strong - 1 ? 0.024 : 0.017, 0.00080); ladder(chain([...L[n - 1], ...loop[n - 1].slice(1)]), chain(mid(L[n - 1][0], middle(c, 0.985), 10)), 0.014, 0.00070);
    // Outside the bows, as far as the thin vein along the edge, and from there out into every tooth, where the leaf sweats at night
    const rim = Array.from({ length: 81 }, (_, i) => within(side, mix(0.004, 0.978, i / 80), 0.945 + 0.012 * sin(i * 1.3))), out = [middle(c, 0.004), ...L[0]]; L.forEach((q, k) => { out.push(...loop[k].slice(1)); if (k + 1 < n) out.push(...part(L[k + 1], join[k], 1).slice(1)); }); line(rim, 0.0005, 0.0005); ladder(chain(out), chain([middle(c, 0.004), ...rim, middle(c, 0.985)]), 0.021, 0.00070);
    for (const t of teeth(c)[side]) { const s = mix(t.a, t.b, 0.55), o = outline(c, side, s); line([within(side, s - 0.006, 0.945), within(side, s, 0.965), [mix(o[0], t.tip[0], 0.8), mix(o[1], t.tip[1], 0.8)]], 0.0006, 0.0009); }
  } return S;
}
// Four bytes a spot: distance to the middle of the nearest vein (255 = PIC.near), half its thickness (255 = PIC.thick), distance to the nearest of the big ones (255 = PIC.far), distance to the toothed edge (255 = PIC.rim)
export function picture(c) {
  const { w: W, h: H, wide, near, far, thick, rim } = PIC, D = new Float32Array(W * H).fill(near), N = new Float32Array(W * H).fill(near), T = new Uint8Array(W * H), F = new Float32Array(W * H).fill(far), E = new Float32Array(W * H).fill(rim), kx = W / wide, ky = H, draw = (ax, ay, bx, by, reach, fn) => {
    const x0 = floor((min(ax, bx) - reach + wide / 2) * kx), x1 = floor((max(ax, bx) + reach + wide / 2) * kx), y0 = floor((min(ay, by) - reach) * ky), y1 = floor((max(ay, by) + reach) * ky), ux = bx - ax, uy = by - ay, uu = ux * ux + uy * uy || 1e-12;
    for (let j = max(0, y0); j <= min(H - 1, y1); j++) for (let i = max(0, x0); i <= min(W - 1, x1); i++) { const px = (i + 0.5) / kx - wide / 2 - ax, py = (j + 0.5) / ky - ay, t = min(1, max(0, (px * ux + py * uy) / uu)); fn(j * W + i, hypot(px - ux * t, py - uy * t)); } };
  for (const [ax, ay, bx, by, w, big] of veins(c)) { draw(ax, ay, bx, by, near + w, (o, d) => { if (d - w < N[o]) { N[o] = d - w; D[o] = min(near, d); T[o] = min(255, round(w / thick * 255)); } }); if (big) draw(ax, ay, bx, by, far, (o, d) => { if (d < F[o]) F[o] = d; }); }
  const R = rows(c, true); for (const k of [0, 1]) for (let i = 0; i + 1 < R.length; i++) { const a = R[i].x[k], b = R[i + 1].x[k]; draw(a[0], a[1], b[0], b[1], rim, (o, d) => { if (d < E[o]) E[o] = d; }); }
  const out = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { out[i * 4] = round(D[i] / near * 255); out[i * 4 + 1] = T[i]; out[i * 4 + 2] = round(F[i] / far * 255); out[i * 4 + 3] = round(E[i] / rim * 255); } return out;
}
