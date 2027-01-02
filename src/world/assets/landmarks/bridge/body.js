import { STY, plain } from '../styles.js';
import { BACK, BOWL, CAGE, CELL, CORBEL, DECK, DEEP, DISHES, EDGE, FOLD, HIP, IO, MATT, LANDING, LANTERN, PLINTH, SADDLE, SHAFTS, STEPS, STRUTS, TL, TREADS, half, outline } from './plan.js';

// The steel of a tower of the Golden Gate Bridge: legs and struts. The bridge that stands from the start is made of it, and the same surfaces are what one sees close by, in a finer material (steel.js), so nothing moves when that comes in.
// Every body is closed and reaches at least ten centimetres into its neighbour, so the sun finds no seam to shine through.
// Where a point lies on its plate, for the finer material: u in metres from the left edge of the cells (not of the plate, that begins 4 cm further out), v the height above the sea. The seed of a face says how many cells it has, 0: none.
plain('ggLeg', 'metal', { joint: [0, 4.572, 0.045, 0.12], weather: [0.1, 0.16, 0.05, 0] });
plain('ggStrut', 'metal', { joint: [4.9, 0, 0.03, 0.1], weather: [0.08, 0.12, 0.05, 0] });
export const LEG = STY.ggLeg, STRUT = STY.ggStrut;

// Four walls between two rectangles round (0, t): [y, half length, half depth, cells along, cells across].
function sleeve(G, t, a, b, tone) {
  const [y0, a0, b0, ns, nt] = a, [y1, a1, b1] = b, flat = a0 === a1 && b0 === b1, wall = (p, q, r, s, n) => {
    const h = n * CELL / 2, w0 = Math.hypot(q[0] - p[0], q[2] - p[2]) / 2, w1 = Math.hypot(r[0] - s[0], r[2] - s[2]) / 2; G.seed = flat ? n | tone << 4 : tone << 4; G.tag(); G.quad8(...p, ...q, ...r, ...s, h - w0, y0, h + w0, y0, h + w1, y1, h - w1, y1); };
  wall([-a0, y0, t + b0], [a0, y0, t + b0], [a1, y1, t + b1], [-a1, y1, t + b1], ns); wall([a0, y0, t - b0], [-a0, y0, t - b0], [-a1, y1, t - b1], [a1, y1, t - b1], ns);
  wall([a0, y0, t + b0], [a0, y0, t - b0], [a1, y1, t - b1], [a1, y1, t + b1], nt); wall([-a0, y0, t - b0], [-a0, y0, t + b0], [-a1, y1, t + b1], [-a1, y1, t - b1], nt);
}
const lid = (G, t, y, a, b, up) => { up ? G.quad(-a, y, t + b, a, y, t + b, a, y, t - b, -a, y, t - b, -a, -b, a, b) : G.quad(-a, y, t - b, a, y, t - b, a, y, t + b, -a, y, t + b, -a, -b, a, b); };

// One leg, m: 1 the east one, -1 the west one.
export function leg(G, m) {
  const t = m * TL; G.use(IO, { rough: MATT, sty: LEG });
  SHAFTS.forEach((S, k) => {
    const R = S.map(([y, ns, nt]) => [y, half(ns), half(nt), ns, nt]), z = R[R.length - 1]; for (let i = 0; i + 1 < R.length; i++) sleeve(G, t, R[i], R[i + 1], k);
    G.seed = 0; G.tag(); lid(G, t, R[0][0], R[0][1], R[0][2], false); if (k < 2) lid(G, t, z[0], z[1], z[2], true); else { sleeve(G, t, z, [HIP[1], 0.002, half(5) - 0.05, 0, 0], 0); lid(G, t, HIP[1], 0.002, half(5) - 0.05, true); }
  });
}

// A closed outline [s, y] (or [t, y] with along = false) carried from one end to the other across it. Its walls carry metres along the edge and the height.
export function carry(G, P, c0, c1, along = true, caps = true) {
  let a = 0; const n = P.length; for (let i = 0, j = n - 1; i < n; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; if (a < 0) P = P.slice().reverse(); // counter-clockwise with y up
  const V = along ? (p, c) => [p[0], p[1], c] : (p, c) => [c, p[1], p[0]], [near, far] = along ? [c0, c1] : [c1, c0];
  for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], up = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]), v = r => up ? r[1] : r[0]; G.quad8(...V(p, near), ...V(q, near), ...V(q, far), ...V(p, far), near, v(p), near, v(q), far, v(q), far, v(p)); }
  if (caps) { cap(G, P, V, near, true); cap(G, P, V, far, false); }
}
// Ears are cut off one by one; an outline here has a dozen corners at most.
function cap(G, P, V, c, turn) {
  const I = P.map((_, i) => i), cut = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  while (I.length > 2) { let k = 0; for (; k < I.length; k++) { const a = P[I[(k + I.length - 1) % I.length]], b = P[I[k]], d = P[I[(k + 1) % I.length]]; if (cut(a, b, d) <= 1e-9) continue; if (!I.some(i => { const p = P[i]; return p !== a && p !== b && p !== d && cut(a, b, p) >= 0 && cut(b, d, p) >= 0 && cut(d, a, p) >= 0; })) break; }
    k %= I.length; const a = V(P[I[(k + I.length - 1) % I.length]], c), b = V(P[I[k]], c), d = V(P[I[(k + 1) % I.length]], c); turn ? G.tri(...a, ...d, ...b) : G.tri(...a, ...b, ...d); I.splice(k, 1); }
}
// A block with four walls between two rectangles, closed: [y, half length along s, t of its two sides].
function wedge(G, [y0, a0, p0, q0], [y1, a1, p1, q1]) {
  const [l0, r0] = [Math.min(p0, q0), Math.max(p0, q0)], [l1, r1] = [Math.min(p1, q1), Math.max(p1, q1)], w = (p, q, r, s) => G.quad8(...p, ...q, ...r, ...s, p[0] + p[2], y0, q[0] + q[2], y0, r[0] + r[2], y1, s[0] + s[2], y1);
  w([-a0, y0, r0], [a0, y0, r0], [a1, y1, r1], [-a1, y1, r1]); w([a0, y0, l0], [-a0, y0, l0], [-a1, y1, l1], [a1, y1, l1]); w([a0, y0, r0], [a0, y0, l0], [a1, y1, l1], [a1, y1, r1]); w([-a0, y0, l0], [-a0, y0, r0], [-a1, y1, r1], [-a1, y1, l1]);
  G.quad(-a1, y1, r1, a1, y1, r1, a1, y1, l1, -a1, y1, l1, -a1, l1, a1, r1); G.quad(-a0, y0, l0, a0, y0, l0, a0, y0, r0, -a0, y0, r0, -a0, l0, a0, r0);
}

// A strut between the legs with its folded ribs and the stepped brackets under its ends.
export function strut(G, S) {
  const h = outline(S), ends = S.end + 1.6, i0 = STRUTS.indexOf(S), no = i0 + 1; G.use(IO, { rough: MATT, sty: STRUT, seed: no }); /* the seed says which strut this is, and whether it is a rib (16) or a bracket (32) */ carry(G, [...h, ...h.map(([s, y]) => [-s, y]).reverse()], -ends, ends);
  const w = 2 * S.wide / S.folds, d = S.deep, r = d + FOLD, up = 0.26, dn = 0.5; G.seed = 16 + no; G.tag();
  for (let i = 0; i < S.folds; i++) for (const e of [1, -1]) {
    const F = (j, s, y) => [e * s, y, -e * (j * w - S.wide)]; // the ribs from left to right as seen from outside
    const A0 = F(i, d, S.from), A1 = F(i, d, S.to), M0 = F(i + 0.5, r, S.from + dn), M1 = F(i + 0.5, r, S.to - up), B0 = F(i + 1, d, S.from), B1 = F(i + 1, d, S.to), n = Math.hypot(w / 2, FOLD);
    G.quad8(...A0, ...M0, ...M1, ...A1, 0, S.from, n, S.from + dn, n, S.to - up, 0, S.to); G.quad8(...M0, ...B0, ...B1, ...M1, n, S.from + dn, 2 * n, S.from, 2 * n, S.to, n, S.to - up); G.tri(...A0, ...B0, ...M0); G.tri(...B1, ...A1, ...M1);
  }
  G.seed = 32 + no; G.tag(); const y = q => S.foot - q * S.k, o = q => S.end - q * S.k;
  for (const m of [1, -1]) {
    // On top, beside the leg: steps with sloping ends, or the landing and the block over the uppermost strut. back: the face of the leg they begin at.
    const back = m * (TL - half([3, 3, 5, 7][i0]) + 0.12), tread = (a, b, h) => carry(G, [[back, S.top - 0.1], [m * b, S.top - 0.1], [m * b, S.top], [m * a, h], [back, h]], 0.02 - DEEP, DEEP - 0.02, false);
    if (i0) TREADS.forEach(([a, b, h]) => tread(o(a), o(b), S.top + h * S.k)); else { tread(...LANDING.t, LANDING.y); const { up: [a, b], y: h, half: w } = LANDING; carry(G, [[back, h - 0.1], [m * b, h - 0.1], [m * b, h], [m * a, DECK - 0.012], [back, DECK - 0.012]], -w, w, false); }
    // Below, the brackets.
    const leg = m * (S.end + 1.2); for (const { half: g, reach: [r0, r1], y: [a, b], down, under } of STEPS) {
      const P = [[leg, y(a) + 0.12], [m * o(r0), y(a) + 0.12], [m * o(r0), y(a)], [m * o(r1), y(b)]]; if (down) P.push([m * o(down[0]), y(b)], [m * o(down[0]), y(down[1])], [leg, y(down[1])]); else P.push([leg, y(b)]); carry(G, P, -g, g, false);
      if (under) wedge(G, [y(under[2]), under[1], m * o(under[0]), leg], [y(down[1]) + 0.01, g, m * o(down[0]), leg]);
    }
    const { half: g, reach: [f0, f1], y: [c0, c1] } = CORBEL; carry(G, [[leg, y(c0) + 0.1], [m * o(f0), y(c0) + 0.1], [m * o(f0), y(c0)], [m * o(f1), y(c1)], [leg, y(c1)]], -g, g, false);
  }
}
export const steel = G => { for (const m of [1, -1]) leg(G, m); for (const S of STRUTS) strut(G, S); };

// The top of a leg as it looks from afar: platform, saddle, pedestal, and the lamp on it if this is the leg that has one. Close by, head.js takes its place.
export function head(G, m, lit = m > 0) {
  const t = m * TL, ring = (a, b) => [[-a, t + b], [a, t + b], [a, t - b], [-a, t - b]], solid = L => { for (let i = 0; i + 1 < L.length; i++) G.loft(ring(L[i][1], L[i][2]), L[i][0], ring(L[i + 1][1], L[i + 1][2]), L[i + 1][0]); const z = L[L.length - 1]; G.cap2(ring(L[0][1], L[0][2]), L[0][0], false); G.cap2(ring(z[1], z[2]), z[0]); };
  G.use(IO, { rough: MATT, sty: STY.metal, seed: 83 }); const a = half(7) + EDGE[0], b = half(3) + EDGE[1], [c, d, f] = CAGE; solid([[DECK - 0.3, a, b], [DECK, a, b]]); solid(SADDLE);
  const y = SADDLE[3][0] - 0.25; carry(G, [[-3.2, y], [3.2, y], ...BACK.slice().reverse()], t - 0.72, t + 0.72); solid(PLINTH); solid([[f - 0.1, c, d], [f, c, d]]); G.lathe(0, t, [[0, f - 0.05], [0.16, f - 0.05], [0.16, LANTERN[lit ? 1 : 0]], [0, LANTERN[lit ? 1 : 0]]], 8);
}
// The two dishes between the legs of the south tower, as they look from afar.
export function dishes(G) {
  const [R, deep, drum] = BOWL; G.use(IO, { rough: MATT, sty: STY.metal, seed: 83 });
  { const y = STRUTS[0].top - 0.05, Y = 225.7, w = 0.07, bar = (q, z) => carry(G, q, z - w, z + w); for (const z of [-0.33, -1.3]) { bar([[-0.7, Y - 0.16], [0.9, Y - 0.16], [0.9, Y], [-0.7, Y]], z); for (const m of [0.55, -0.55]) bar([[m - w, y], [m + w, y], [m + w, Y - 0.16], [m - w, Y - 0.16]], z); bar([[1.22, y], [1.38, y], [0.14, Y - 0.16], [-0.02, Y - 0.16]], z); bar([[-1.38, y], [-1.22, y], [0.02, Y - 0.16], [-0.14, Y - 0.16]], z); } } // the frame they stand on
  for (const { at: o, look: [a, b, c] } of DISHES) { const l = Math.hypot(a, c); turn(G, [[-c / l, 0, a / l], [-a, -b, -c], [a * b / l, -l, c * b / l], o], () => G.lathe(0, 0, [[0, deep], [R, 0], [R, 0.13], [0.52, drum], [0, drum]], 12)); }
}
// Whatever f writes is moved by M: three columns and a place, [x, y, z, o], each of them [x, y, z].
export function turn(G, [X, Y, Z, O], f) {
  const { ox, oy, oz, c, s } = G, W = ([x, y, z]) => [x * c + z * s, y, z * c - x * s], n0 = G.n, o = G.place(...O); G.at(); f(G); G.ox = ox; G.oy = oy; G.oz = oz; G.c = c; G.s = s; X = W(X); Y = W(Y); Z = W(Z); const { P, N } = G;
  for (let i = n0; i < G.n; i++) { const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2]; for (let k = 0; k < 3; k++) P[j + k] = X[k] * x + Y[k] * y + Z[k] * z + o[k];
    const w = N[i], a = w << 24 >> 24, b = w << 16 >> 24, d = w << 8 >> 24, v = [0, 1, 2].map(k => X[k] * a + Y[k] * b + Z[k] * d), l = Math.hypot(...v) || 1; N[i] = (w & 0xff000000 | (Math.round(v[0] / l * 127) & 255) | (Math.round(v[1] / l * 127) & 255) << 8 | (Math.round(v[2] / l * 127) & 255) << 16) >>> 0; }
}
