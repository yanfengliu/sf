// Small things on house fronts that many of them share: neon and pictures on signs that stand out, flags, clocks, rows of bulbs, canopies, iron balconies with flower pots, the ladders over the edge of a roof.
// x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { MAT, bar, col, shade } from './hand.js';

export const DH = [{ w: 1, split: 0.5 }], NONE = { sign: 'none', blade: '', awning: '', shut: 0 }; // no signs from the rules, and never one of their boarded-up shops
export const mirror = P => [...P.map(([z, y]) => [z, y]), ...P.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; // half a line from its top middle to its bottom middle, and the same on the other side
// Neon on both faces of a sign that stands out at x: [[colour, radius, [[z, y], …]], …]; from the second level on only the first ones
export function tubes(f, x, t, lines, keep = 2) { const h = f.h; if (h.lod > 1) return; const { F, s0 } = f.at(x); for (const [c, r, P] of lines.slice(0, h.lod ? keep : 99)) { h.pen(MAT.NEON, c, 3); for (const k of [-t - 0.02, t + 0.02]) for (let i = 0; i + 1 < P.length; i++) bar(h.g, F.p(s0 + k, h.y(P[i][1]), P[i][0]), F.p(s0 + k, h.y(P[i + 1][1]), P[i + 1][0]), r, h.lod ? 3 : 4); } }
// The two faces of such a sign as fronts of their own, for painting and lettering
export const faces = (f, x, z0, z1, t) => { const { F, s0 } = f.at(x), P = (k, z) => { const q = F.p(s0 + k, 0, z); return [q[0], q[2]]; }; return [f.h.free([P(-t, z0), P(-t, z1)]), f.h.free([P(t, z1), P(t, z0)])]; };
// Round-headed openings: real arches near by, flat ones with a high rise from the second level on
export const arched = (lod, w, y1, o = {}) => lod === 1 ? { seg: w / 2, trans: w / 2, ...o } : { arch: true, spring: y1 - w / 2, rays: 0, ...o };

// A body that hangs on the wall: a canopy, a marquee, a box of letters. pts: its plan [[x, d], …] from the reader's left to the right, d metres before the wall. Gives back its sides as a front.
export function hung(f, pts, y0, y1, c, { mat = MAT.TRIM, top = '7E7B75', under = 'CFCBC0', lamps = 0 } = {}) {
  const h = f.h, P = pts.map(([x, d]) => { const { F, s0 } = f.at(x), q = F.p(s0, 0, d); return [q[0], q[2]]; }).reverse(), Q = h.free(P), flat = (y, up) => h.g.poly(P.map(p => [p[0], h.y(y), p[1]]), [0, up, 0], q => [q[0], q[2], 0, 0]);
  Q.box(0, Q.L, y0, y1, -0.02, 0, c, mat, 'F'); h.pen(MAT.MEMBRANE, top, 1); flat(y1, 1); h.pen(MAT.TRIM, under, 3); h.g.ao = 0.7; flat(y0, -1); h.g.ao = 1;
  if (lamps && !h.lod) { const m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, Math.max(a[1], p[1])], [0, 0]), { F, s0 } = f.at(m[0]); h.pen(MAT.LAMP, 'FFECC8', 3); for (let i = 0; i < lamps; i++) for (const e of [-0.5, 0.5]) { const b = F.p(s0 + e, h.y(y0) - 0.012, m[1] * (i + 0.7) / (lamps + 0.4)); h.g.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [b[0] + x * 0.07, b[1], b[2] + z * 0.07]), [0, -1, 0]); } }
  return Q;
}
// Bulbs along a line [[x, y], …] on a front: single lamps near by; farther off a ribbon as wide as the bulbs and as bright as they are together with the gaps between them.
export function bulbs(Q, line, { every = 0.17, r = 0.03, c = 'F3E3B4', out = 0.02 } = {}) {
  const h = Q.h, g = h.g; h.pen(MAT.NEON, h.lod ? shade(col(c), Math.min(1, (r * 2.4 / every) ** 0.45)) : c, 3);
  for (let i = 0; i + 1 < line.length; i++) for (const [p, q] of Q.spans()) {
    let [[x0, y0], [x1, y1]] = [line[i], line[i + 1]]; if (Math.abs(x1 - x0) > 1e-6) { if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0]; const a = Math.max(x0, p), b = Math.min(x1, q); if (b - a < 0.02) continue; const at = x => y0 + (y1 - y0) * (x - x0) / (x1 - x0); [x0, y0, x1, y1] = [a, at(a), b, at(b)]; } else if (x0 < p - 1e-6 || x0 >= q && q < Q.L - 1e-6) continue;
    const { F, s0: s } = Q.at((x0 + x1) / 2), S = x => s + (x0 + x1) / 2 - x, L = Math.hypot(x1 - x0, y1 - y0); if (h.lod) { const ex = (y1 - y0) / L * r, ey = (x1 - x0) / L * r; g.quad(F.p(S(x0 - ex), h.y(y0 + ey), out + 0.01), F.p(S(x0 + ex), h.y(y0 - ey), out + 0.01), F.p(S(x1 + ex), h.y(y1 - ey), out + 0.01), F.p(S(x1 - ex), h.y(y1 + ey), out + 0.01), F.out); continue; }
    const n = Math.max(1, Math.round(L / every)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, u = S(x0 + (x1 - x0) * t), v = h.y(y0 + (y1 - y0) * t), T = F.p(u, v, out + r * 1.5), O = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([e, w]) => F.p(u + e, v + w, out)); for (const [a, b, e, w] of [[0, 1, 0, -1], [1, 2, 1, 0], [2, 3, 0, 1], [3, 0, -1, 0]]) g.poly([O[a], O[b], T], [F.n[0] + F.t[0] * e, w, F.n[1] + F.t[1] * e]); }
  } return Q;
}

// A flag on a pole that leans out of the wall at x, y. bands: colours of its stripes from the pole downwards; along: the stripes hang down instead; corner: colour of the field at the outer end of the pole.
export function flag(f, x, y, bands, { len = 1.75, up = 40, w = 0.9, hang = 1.35, along = false, corner = null, pole = 'CFC8B6' } = {}) {
  const h = f.h, g = h.g, { F, s0 } = f.at(x), a = up * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), Y = h.y(y), P = (q, v, e) => F.p(s0 + e, Y + q * s - v, 0.05 + q * c); h.pen(MAT.METAL, pole, 3); bar(g, P(-0.05, 0, 0), P(len, 0, 0), 0.017, h.lod ? 3 : 5); if (!h.lod) bar(g, P(len, 0, 0), P(len + 0.07, 0, 0), 0.032, 6);
  const m = bands.length, nu = along ? (h.lod > 1 ? m : m * (h.lod ? 1 : 2)) : h.lod ? (h.lod > 1 ? 1 : 3) : 9, nv = along ? (h.lod ? (h.lod > 1 ? 1 : 2) : 5) : h.lod > 1 ? m : m * (h.lod ? 1 : 2), k = 1.7 + (x * 7.3 % 1), at = (i, j) => { const p = i / nu, v = j / nv, q = len - 0.05 - w * p * (1 - 0.16 * v), e = Math.sin(p * 9 * (0.75 + k * 0.15) + k * 5) * 0.075 * (0.2 + v) * (h.lod > 1 ? 0 : 1); return P(q, v * hang * (1 - 0.05 * Math.sin(p * 3)), e); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, b = corner && (i + 0.5) / nu < 0.52 && (j + 0.5) / nv < 0.42 ? corner : bands[Math.floor((along ? (i + 0.5) / nu : (j + 0.5) / nv) * m)]; for (const e of [1, -1]) { h.pen(MAT.CLOTH, b, 7, 0, 0xff, 0); g.quad(A, B, C, D, n.map(q => q / l * e)); } }
  return f;
}
export const FLAG = { italy: [['4B7F58', 'E6E2D6', 'AE3C3C']], usa: [['A83E44', 'E4E0D8', 'A83E44', 'E4E0D8', 'A83E44', 'E4E0D8', 'A83E44'], { along: true, corner: '3C4870' }], europe: [['34528E']] };

// A round clock with two faces on an arm that stands out of the wall; d: distance of its middle from the wall, r: radius of its faces.
export function clock(f, x, y, d, r, { c = '2F4438', face = 'E6E1D2', ink = '26241F', time = [10, 9], t = 0.12 } = {}) {
  const h = f.h, g = h.g, { F, s0 } = f.at(x), Y = h.y(y), P = (k, u, v) => F.p(s0 + k, Y + v, d + u), n = h.lod ? (h.lod > 1 ? 8 : 14) : 28, R = r * 1.16, ring = (q, k) => Array.from({ length: n }, (_, i) => P(k, Math.cos(i / n * 6.28319) * q, Math.sin(i / n * 6.28319) * q)); h.pen(MAT.METAL, c, 3);
  for (const b of [1.5, -0.2]) bar(g, F.p(s0, Y + r * b * 0.8, 0), F.p(s0, Y + r * b * 0.7, d - r * 0.8), 0.022, 4); const A = ring(R, -t), B = ring(R, t); for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = (i + 0.5) / n * 6.28319, u = Math.cos(m), v = Math.sin(m); g.quad(A[i], A[j], B[j], B[i], [F.n[0] * u, v, F.n[1] * u]); }
  for (const k of [-1, 1]) {
    const N = [F.t[0] * k, 0, F.t[1] * k], o = ring(R, t * k), q = ring(r, t * k); h.pen(MAT.METAL, c, 3); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(o[i], o[j], q[j], q[i], N); } h.pen(MAT.SIGN, face, 3, 60); g.poly(ring(r, (t - 0.015) * k), N); if (h.lod > 1) continue; h.pen(MAT.TRIM, ink, 3); const e = (t - 0.007) * k, line = (a, q0, q1, w) => { const X = Math.sin(a) * -k, V = Math.cos(a); g.quad(...[[q0, -w], [q0, w], [q1, w * 0.7], [q1, -w * 0.7]].map(([q, z]) => P(e, X * q + V * z, V * q - X * z)), N); }; // the clock runs to the right for whoever looks at it
    if (!h.lod) for (let i = 0; i < 12; i++) line(i / 12 * 6.28319, r * 0.78, r * 0.93, i % 3 ? 0.008 : 0.018); line((time[0] % 12 + time[1] / 60) / 12 * 6.28319, -r * 0.12, r * 0.52, 0.026); line(time[1] / 60 * 6.28319, -r * 0.16, r * 0.8, 0.017);
  }
  if (h.lod < 2) { h.pen(MAT.METAL, c, 3); bar(g, P(0, 0, R * 0.98), P(0, 0, R * 1.22), 0.05, h.lod ? 4 : 8); bar(g, P(0, 0, R * 1.22), P(0, 0, R * 1.5), 0.02, 4); if (!h.lod) for (const u of [-1, 1]) for (let i = 0; i < 6; i++) { const p = q => [u * (0.06 + Math.sin(q) * r * 0.42), R * 1.02 + r * 0.12 * (1 - Math.cos(q * 2))]; bar(g, P(0, ...p(i / 6 * 1.9)), P(0, ...p((i + 1) / 6 * 1.9)), 0.016, 4); } bar(g, P(0, 0, -R * 0.98), P(0, 0, -R * 1.2), 0.03, h.lod ? 4 : 8); }
  return f;
}

// The ladder from a top balcony over the edge of the roof, its rails bent inwards like two canes. y0..y1: from its foot to the top of the bows.
export function ladder(f, x, y0, y1, { c = 'DAD5C8', w = 0.44, d = 0.17, back = 0.75, edge = y1 - 1 } = {}) {
  const h = f.h; if (h.lod > 1) return f; const { F, s0 } = f.at(x), R = (d + back) / 2, n = h.lod ? 4 : 8, L = [[d, y0], [d, y1 - R], ...Array.from({ length: n }, (_, i) => { const t = (i + 1) / n * Math.PI; return [(d - back) / 2 + Math.cos(t) * R, y1 - R + Math.sin(t) * R]; }), [-back, edge - 0.35]], P = (k, [z, y]) => F.p(s0 + k, h.y(y), z); h.pen(MAT.METAL, c, 3);
  for (const k of [-w / 2, w / 2]) for (let i = 0; i + 1 < L.length; i++) bar(h.g, P(k, L[i]), P(k, L[i + 1]), 0.02, h.lod ? 3 : 5); if (!h.lod) for (let y = y0 + 0.2; y < edge + 0.1; y += 0.31) bar(h.g, P(-w / 2, [d, y]), P(w / 2, [d, y]), 0.011, 4); return f;
}

// A pot with flowers at x, d metres before the wall, its foot at y.
export function flowers(f, x, y, d, { r = 0.11, tone = 0, tall = 0.3 } = {}) {
  const h = f.h, g = h.g, { F, s0 } = f.at(x), Q = h.Q, Y = h.y(y), t = r * 1.7; if (h.lod > 1) return f; h.pen(MAT.TRIM, 'A9623F', 3); F.box(s0 - r * 0.85, s0 + r * 0.85, Y, Y + t, d - r * 0.85, d + r * 0.85, h.lod ? 'FLR' : 'FLRT'); if (!h.lod) F.box(s0 - r, s0 + r, Y + t * 0.72, Y + t, d - r, d + r, 'FLRB');
  if (h.lod) { h.pen(MAT.LEAF, '566A38', 3); for (const n of [F.out, F.out.map(v => -v)]) g.poly([F.p(s0 - r * 1.5, Y + t * 0.9, d), F.p(s0 + r * 1.5, Y + t * 0.9, d), F.p(s0 + r * 1.2, Y + t + tall * 0.8, d), F.p(s0 - r * 1.2, Y + t + tall * 0.8, d)], n); return f; }
  for (let i = 0; i < 15; i++) { const a = Q() * 6.28319, l = tall * (0.35 + 0.75 * Q()), o = r * (0.6 + 1.5 * Q()), b = i % 3 === 0, e = [Math.cos(a) * o, Math.sin(a) * o], w = b ? 0.035 : 0.045, c = F.p(s0 + e[0], Y + t + l, d + e[1]), m = F.p(s0 + e[0] * 0.25, Y + t * 0.9, d + e[1] * 0.25), v = [Math.sin(a) * w, -Math.cos(a) * w]; h.pen(b ? MAT.TRIM : MAT.LEAF, b ? [['C24A54', 'D98C9C', 'B8343A'], ['D9D2C8', 'C9A0C4', 'B8506A'], ['D8A03C', 'C2543A', 'DAB04C']][tone % 3][i % 9 / 3] : ['4A6434', '5E7A40', '3E5630'][i % 3], 3); const V = (p, k, y0) => [p[0] + F.t[0] * v[0] * k + F.n[0] * v[1] * k, p[1] + y0, p[2] + F.t[1] * v[0] * k + F.n[1] * v[1] * k]; for (const n of [1, -1]) if (b) g.poly([V(c, -1, -w), V(c, 1, -w), V(c, 1, w), V(c, -1, w)], [F.n[0] * n, 0.5 * n, F.n[1] * n]); else g.poly([m, V(c, 1, -l * 0.35), c, V(c, -1, -l * 0.35)], [F.n[0] * 0.6 * n, 0.7 * n, F.n[1] * 0.6 * n]); }
  return f;
}

// An iron balcony: x0..x1, its floor at y, out metres deep, high: height of its rail. belly: how far its bars swing out, stays: how many brackets carry it, foot: colour of its floor, pots: distance of flower pots along its rail
export function balc(f, x0, x1, y, out, high = 1, c = '1E2024', { belly = 0, slab = 0.07, foot = c, stays = 2, pots = 0, tone = 0 } = {}) {
  const h = f.h, g = h.g, { F, s0, s1 } = f.at(x0, x1), P = (s, d) => { const q = F.p(s, 0, d); return [q[0], q[2]]; }, a = h.y(y), D = out - 0.03, line = [P(s0 + 0.03, 0.02), P(s0 + 0.03, D), P(s1 - 0.03, D), P(s1 - 0.03, 0.02)]; h.pen(MAT.METAL, foot, 3); F.box(s0, s1, a - slab, a, 0, out, 'FLRTB');
  if (!belly || h.lod) h.rail(line, y, high, 'iron', c); else { const B = [[0, 0], [0.12, 0.75], [0.3, 1], [0.55, 0.45], [0.8, -0.1], [1, 0]]; for (let i = 0; i < 3; i++) { const E = h.face(line[i], line[i + 1]), n = Math.max(2, Math.round(E.L / 0.115)); h.pen(MAT.METAL, c, 9); bar(g, E.p(0, a + high, 0), E.p(E.L, a + high, 0), 0.02, 4); bar(g, E.p(0, a + 0.05, 0), E.p(E.L, a + 0.05, 0), 0.013, 4); for (let j = i ? 1 : 0; j <= n - (i > 1 ? 1 : 0); j++) for (let k = 0; k + 1 < B.length; k++) { const s = E.L * j / n; bar(g, E.p(s, a + 0.05 + B[k][0] * (high - 0.05), B[k][1] * belly), E.p(s, a + 0.05 + B[k + 1][0] * (high - 0.05), B[k + 1][1] * belly), 0.0085, 3); } } }
  if (stays && h.lod < 2) { h.pen(MAT.METAL, c, 3); for (let i = 0; i < stays; i++) { const s = s0 + (s1 - s0) * (stays > 1 ? 0.08 + 0.84 * i / (stays - 1) : 0.5), T = h.lod ? [[0.02, 0.62], [out * 0.8, 0.05]] : Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [0.02 + (out * 0.82 - 0.02) * (t + 0.16 * Math.sin(t * 6.28319)), 0.66 - 0.6 * t]; }); for (let k = 0; k + 1 < T.length; k++) bar(g, F.p(s, a - slab - T[k][1], T[k][0]), F.p(s, a - slab - T[k + 1][1], T[k + 1][0]), 0.017, h.lod ? 3 : 4); bar(g, F.p(s, a - slab - 0.66, 0.02), F.p(s, a - slab, 0.02), 0.014, 3); } }
  if (pots) { const n = Math.max(1, Math.round((x1 - x0 - 0.3) / pots)); for (let i = 0; i <= n; i++) flowers(f, x0 + 0.18 + (x1 - x0 - 0.36) * i / n, y + (i % 2 ? high * 0.78 : high * 0.34), out + 0.1, { tone: tone + i }); }
  return f;
}
// A low wall that stands d metres behind the front, seen from both sides: the parapet above a cornice.
export function attic(f, x0, x1, y0, y1, d, t, c, mat = MAT.STUCCO) { const h = f.h, { F, s0, s1 } = f.at(x0, x1), z = -d - t; f.box(x0, x1, y0, y1, z, -d, c, mat, 'FLRT'); h.pen(mat, shade(col(c), 0.96), 3); h.g.quad(F.p(s0, h.y(y0), z), F.p(s1, h.y(y0), z), F.p(s1, h.y(y1), z), F.p(s0, h.y(y1), z), [-F.n[0], 0, -F.n[1]]); return f; }
// A cook with a bowl, drawn for this place: shapes for Front.paint, x, y: the middle of his feet, s, t: his size across and upwards.
export const cook = (x, y, s, t = s) => { const p = L => L.map(([a, b]) => [x + a * s, y + b * t]), arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; }); return [['F1EDE2', p([[-0.3, 0], [0.34, 0], [0.36, 0.34], [0.2, 0.52], [-0.18, 0.52], [-0.34, 0.36]])], ['D9A584', p(arc(0, 0.62, 0.13, 0, 360, 12))], ['F1EDE2', p([[-0.13, 0.7], [0.13, 0.7], ...arc(0.14, 0.86, 0.1, -40, 110, 5), ...arc(0, 0.94, 0.11, 30, 150, 5), ...arc(-0.14, 0.86, 0.1, 70, 220, 5)])], ['3A2C26', p([[-0.09, 0.575], [0, 0.6], [0.09, 0.575], [0.05, 0.555], [-0.05, 0.555]])], ['B8342E', p([[-0.1, 0.5], [0.1, 0.5], [0.03, 0.42], [-0.05, 0.4]])], ['F1EDE2', p([[0.26, 0.3], [0.44, 0.43], [0.39, 0.5], [0.2, 0.42]])], ['8E5A34', p(arc(0.42, 0.53, 0.12, 180, 360, 8))]]; };
