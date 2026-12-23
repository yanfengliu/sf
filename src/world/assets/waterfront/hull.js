// Hulls and the pieces that boats share. A boat points along -z, starboard is +x and the water is y = 0.
import { K } from './geo.js';
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, k) => a + (b - a) * k;
// Plan curve: n0 at the stem, full width between a and b, s at the stern. p and q say how full the ends are.
const plan = (o, t) => t < o.a ? mix(o.n0 ?? 0, 1, 1 - Math.pow(1 - t / o.a, o.p)) : t > o.b ? 1 - (1 - o.s) * Math.pow((t - o.b) / (1 - o.b), o.q) : 1;
// H: height of the deck edge at stem, lowest point and stern. stem, stern: how far the waterline is drawn in at the ends.
export function hull({ L, B, H, low = 0.6, dip = 1.8, stem = 1, stemPow = 1.1, stern = 0.3, sternPow = 1.2, deck, water, flare = 1 }) {
  const D = { a: 0.42, p: 2.4, b: 0.6, q: 2, s: 0.8, ...deck }, W = { a: 0.5, p: 1.7, b: 0.58, q: 1.8, s: 0.7, ...water };
  const sheer = t => t < low ? H[1] + (H[0] - H[1]) * Math.pow(1 - t / low, dip) : H[1] + (H[2] - H[1]) * Math.pow((t - low) / (1 - low), dip);
  const z = (t, y) => mix(-L / 2 + stem * Math.pow(sat(1 - y / H[0]), stemPow), L / 2 - stern * Math.pow(sat(1 - y / H[2]), sternPow), t);
  const x = (t, y) => B / 2 * mix(plan(W, t), plan(D, t), Math.pow(sat((y + 0.3) / (sheer(t) + 0.3)), flare));
  return { L, B, H, sheer, z, x, t: Z => sat((Z + L / 2) / L) };
}
export const STATIONS = [[0, 0.015, 0.045, 0.09, 0.15, 0.22, 0.31, 0.42, 0.55, 0.68, 0.8, 0.9, 0.96, 1], [0, 0.05, 0.13, 0.25, 0.42, 0.65, 0.86, 1], [0, 0.1, 0.32, 0.72, 1]];
const F = (v, t) => typeof v === 'function' ? v(t) : v;
// Painted sides as horizontal bands: [y0, y1, color, {kind, rough, aux, tint, n}], heights in metres or functions of t.
export function skin(g, h, ts, bands) {
  g.both(() => { for (const [y0, y1, color, o = {}] of bands) { const n = o.n ?? 1; g.use(color, o.kind ?? K.HULL, o.rough ?? 0.45, { aux: o.aux ?? 0.35, tint: o.tint ?? 0, thin: o.thin ?? 0 }); g.grid(ts.map(t => { const a = F(y0, t), b = F(y1, t), r = []; for (let j = 0; j <= n; j++) { const y = mix(a, b, j / n); r.push(h.x(t, y) + (o.out ?? 0), y, h.z(t, y)); } return r; }), { vy: true }); } });
  for (const e of [0, 1]) if (h.x(e, F(bands.at(-1)[1], e)) > 0.04) for (const [y0, y1, color, o = {}] of bands) { const n = o.n ?? 1, a = F(y0, e), b = F(y1, e); g.use(color, o.kind ?? K.HULL, o.rough ?? 0.45, { aux: o.aux ?? 0.35, tint: o.tint ?? 0, thin: o.thin ?? 0 }); for (let j = 0; j < n; j++) { const p = mix(a, b, j / n), q = mix(a, b, (j + 1) / n), s = e ? 1 : -1, X = h.x(e, p) + (o.out ?? 0), Y = h.x(e, q) + (o.out ?? 0); g.q(-s * X, p, h.z(e, p), s * X, p, h.z(e, p), s * Y, q, h.z(e, q), -s * Y, q, h.z(e, q), 0, p); } }
}
// Raised strake along both sides, [y0, y1] as in skin: solid close up, a line beyond.
export function strake(g, h, ts, y0, y1, color, { out = 0.04, tint = 0, thin = 0.12, line = color } = {}) {
  g.both(() => { g.use(color, K.HULL, 0.45, { aux: 0.08, tint, thin }); g.grid(ts.map(t => { const a = F(y0, t), b = F(y1, t); return [h.x(t, a) + out, a, h.z(t, a), h.x(t, b) + out, b, h.z(t, b)]; }), { vy: true }); }); for (const s of [1, -1]) { let p = null; ts.forEach((t, i) => { if (ts.length > 9 && i % 2 && i < ts.length - 1) return; const Y = (F(y0, t) + F(y1, t)) / 2, q = [s * (h.x(t, Y) + out), Y, h.z(t, Y)]; if (p) g.edge(...p, ...q, (F(y1, t) - F(y0, t)) / 2, line); p = q; }); }
}
// Deck between stations t0 and t1 at height y(t), drawn in from the side by w; planks run fore and aft.
export function deck(g, h, ts, y, { color = '#8f8573', kind = K.DECK, aux = 0.2, w = 0.08, camber = 0.03, rough = 0.85, tint = 0 } = {}) {
  g.use(color, kind, rough, { aux, tint }); g.grid(ts.map(t => { const Y = F(y, t), X = Math.max(0.01, h.x(t, Y) - w), Z = h.z(t, Y); return [X, Y, Z, 0, Y + camber * X, Z, -X, Y, Z]; }), { uz: true });
}
// Cap on the bulwark: a strip of width w on top of the side, with an outer lip, and the inner face down to the deck.
export function bulwark(g, h, ts, y1, { cap = '#e0ddd4', w = 0.16, lip = 0.04, th = 0.07, inner = '#d5d2c8', y0 = null, tint = 0, kind = K.PLAIN, rough = 0.6, itint = 0, line = cap } = {}) {
  g.both(() => { const P = ts.map(t => { const Y = F(y1, t); return [h.x(t, Y), Y, h.z(t, Y)]; }), in_ = x => Math.max(0, x - w); g.use(cap, kind, rough, { tint, aux: 0.2, thin: 0.12 }); g.grid(P.map(([x, y, z]) => [x + lip, y + th, z, in_(x), y + th, z])); g.grid(P.map(([x, y, z]) => [x + lip, y, z, x + lip, y + th, z]), { vy: true }); if (y0) { g.use(inner, K.PLAIN, 0.7, { tint: itint }); g.grid(ts.map((t, i) => { const [x, y, z] = P[i]; return [in_(x), y + th, z, in_(x), F(y0, t), z]; })); } });
  if (line) for (const s of [1, -1]) { let p = null; const m = ts.length - 1; ts.forEach((t, i) => { if (ts.length > 9 && i % 2 && i < m) return; const Y = F(y1, t), q = [s * h.x(t, Y), Y + th * 0.5, h.z(t, Y)]; if (p) g.edge(...p, ...q, 0.06, tint > 0.9 ? line : cap); p = q; }); }
  for (const e of [0, 1]) { const t = ts[e ? ts.length - 1 : 0]; if (t !== e) continue; const Y = F(y1, t), X = h.x(t, Y), Z = h.z(t, Y), s = e ? 1 : -1; if (X < 0.1) continue; g.use(cap, kind, rough, { tint, aux: 0.2, thin: 0.12 }).box(-X - lip, Y, e ? Z - w : Z - lip, X + lip, Y + th, e ? Z + lip : Z + w, 63); if (y0) { g.use(inner, K.PLAIN, 0.7, { tint: itint }); const d = Z - s * w, b = F(y0, t); g.q(s * X, b, d, -s * X, b, d, -s * X, Y, d, s * X, Y, d); } }
}
// Glass panes on any flat four-cornered wall, corners counter-clockwise from the lower left seen from outside; fractions of the wall.
export function panes(g, c, n, { u0 = 0.06, u1 = 0.94, v0 = 0.45, v1 = 0.88, gap = 0.06, out = 0.015, color = '#1c2529', frame = null, fw = 0.05 } = {}) {
  const P = (u, v) => { const r = [0, 0, 0]; for (let k = 0; k < 3; k++) r[k] = mix(mix(c[k], c[3 + k], u), mix(c[9 + k], c[6 + k], u), v); return r; }; const ex = c[3] - c[0], ey = c[4] - c[1], ez = c[5] - c[2], fx = c[9] - c[0], fy = c[10] - c[1], fz = c[11] - c[2]; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const quad = (a, b, d, e, o) => { const q = [P(a, d), P(b, d), P(b, e), P(a, e)]; g.q(...q.flatMap(p => [p[0] + nx * o, p[1] + ny * o, p[2] + nz * o])); }; const W = Math.hypot(ex, ey, ez), H = Math.hypot(fx, fy, fz), s = (u1 - u0) / n;
  if (frame) { g.use(frame, K.PLAIN, 0.5); quad(u0 - fw / W, u1 + fw / W, v0 - fw / H, v1 + fw / H, out * 0.5); } g.use(color, K.GLASS, 0.05, { aux: Math.max(0.02, Math.min(1, H * (v1 - v0) / 4)) }); for (let i = 0; i < n; i++) quad(u0 + s * i + gap / 2 / W, u0 + s * (i + 1) - gap / 2 / W, v0, v1, out);
}
// Deckhouse on a plan that may narrow towards the front, over its whole length or over the first `nose` metres. Each wall leans in by its own
// amount (rf front, rb back, rs sides) and stays flat, so windows sit true. win: panes on [front, side, back, nose].
export function house(g, { z0, z1, w, y0, h, rf = 0, rb = 0, rs = 0.04, color = '#e2e0d8', tint = 0, win = null, v0 = 0.48, v1 = 0.88, roof = null, rc = '#dcdad2', rtint = 0, over = 0.12, th = 0.07, visor = 0, frame = null, glass = '#1c2529', kind = K.PLAIN, rough = 0.5, x = 0, crown = 0.03, taper = 1, nose = 0, gap = 0.07, u = 0.07 }) {
  const W = w / 2, F = W * taper, split = taper < 1 && nose > 0 && nose < z1 - z0 - 0.05, zn = z0 + nose, P = split ? [[-F, z0], [F, z0], [W, zn], [W, z1], [-W, z1], [-W, zn]] : [[-F, z0], [F, z0], [W, z1], [-W, z1]], lean = split ? [rf, rs, rs, rb, rs, rs] : [rf, rs, rb, rs], wn = win && (split ? [win[0], win[3] ?? 0, win[1], win[2], win[1], win[3] ?? 0] : [win[0], win[1], win[2], win[1]]), n = P.length;
  // Plan with every edge moved by its own distance (inwards positive): corners are where neighbouring edges meet.
  const move = d => P.map((p, i) => { const l = k => { const a = P[(k + n) % n], b = P[(k + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz), nx = -dz / m, nz = dx / m, o = d[(k + n) % n]; return [a[0] + nx * o, a[1] + nz * o, dx / m, dz / m]; }, A = l(i - 1), B = l(i), c = A[2] * B[3] - A[3] * B[2]; if (Math.abs(c) < 1e-4) return [B[0], B[1]]; const t = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / c; return [A[0] + A[2] * t, A[1] + A[3] * t]; });
  const T = move(lean), y1 = y0 + h; for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = [x + P[j][0], y0, P[j][1], x + P[i][0], y0, P[i][1], x + T[i][0], y1, T[i][1], x + T[j][0], y1, T[j][1]]; g.use(color, kind, rough, { tint, aux: 0.1 }).q(...c); if (wn?.[i]) panes(g, c, wn[i], { v0, v1, frame, color: glass, gap, u0: u, u1: 1 - u }); }
  if (roof === false) return y1; const R = move(lean.map((v, i) => v - over - (i === 0 ? visor : 0))), Y = y1 + th, c = Y + crown * w; g.use(rc, K.PLAIN, 0.55, { tint: rtint, aux: 0.1 }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.q(x + R[j][0], y1, R[j][1], x + R[i][0], y1, R[i][1], x + R[i][0], Y, R[i][1], x + R[j][0], Y, R[j][1]); }
  const m = n / 2; for (let k = 1; k < m; k++) { const A = R[k], B = R[k + 1]; g.q(x + B[0], Y, B[1], x + A[0], Y, A[1], x, c, A[1], x, c, B[1]); g.q(x - A[0], Y, A[1], x - B[0], Y, B[1], x, c, B[1], x, c, A[1]); g.q(x - A[0], y1, A[1], x + A[0], y1, A[1], x + B[0], y1, B[1], x - B[0], y1, B[1]); } if (crown > 0.001) { g.t(x + R[1][0], Y, R[1][1], x + R[0][0], Y, R[0][1], x, c, R[0][1]); g.t(x + R[m + 1][0], Y, R[m][1], x + R[m][0], Y, R[m][1], x, c, R[m][1]); } return c;
}
// Small open boat, upright or keel up (sy -1), for davits and deck tops.
export function dinghy(g, x, y, z, l, w, { color = '#e0ddd4', cover = null, yaw = 0, keel = false, ts = STATIONS[2] } = {}) {
  const d = w * 0.42, h = hull({ L: l, B: w, H: [d * 1.25, d, d * 1.1], stem: l * 0.08, stern: l * 0.05, deck: { a: 0.45, p: 2.1, b: 0.55, q: 2.2, s: 0.25 }, water: { a: 0.5, p: 1.5, b: 0.5, q: 1.6, s: 0.05 } }); g.push(x, y, z, yaw, 0, keel ? Math.PI : 0); g.both(() => { g.use(color, K.PLAIN, 0.5); g.grid(ts.map(t => { const s = h.sheer(t), Z = h.z(t, s); return [0, -0.12, h.z(t, 0), h.x(t, 0) * 0.72, 0.05, h.z(t, 0), h.x(t, s), s, Z]; })); }); deck(g, h, ts, t => h.sheer(t) - (cover ? 0 : 0.18), { color: cover ?? '#a3917a', kind: cover ? K.CLOTH : K.PLAIN, w: 0.02, camber: cover ? 0.3 : 0 }); g.pop();
}
// Cowl ventilator facing forward.
export function cowl(g, x, y, z, h, r, { color = '#d9d5c8', inner = '#8e3a2a', yaw = 0 } = {}) { g.push(x, y, z, yaw); g.use(color, K.PLAIN, 0.5).cyl(0, 0, 0, 0, h, 0, r * 0.62, r * 0.62, 8, 0); g.cyl(0, h - r * 0.2, r * 0.55, 0, h + r * 0.35, -r * 0.8, r * 0.62, r * 1.05, 8, 1); g.use(inner, K.PLAIN, 0.7).cyl(0, h + r * 0.3, -r * 0.66, 0, h + r * 0.36, -r * 0.82, r * 0.9, r * 0.98, 8, 2); g.pop(); }
export { sat, mix };
