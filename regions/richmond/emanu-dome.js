import { arched, annulus, head, mould, ribbon } from '../../src/world/assets/landmarks/kit.js';
import { net, tint, rnd } from './kit.js';
import { C, CAP, QUARTER, RISE, ROW, STY, TAU, buttress, eaves, glass, openings, rakes, ridge, scales, stone, tiles, wall } from './emanu-parts.js';

// Dome, drum with its sixteen piers, the stepped block below, the four gabled arms and the apse. Everything on the building's own axes.
const STEP = TAU / 16;

export function dome(T) {
  const { G, near } = T, R = 12.84, yc = 99.64, N = near ? 13 : 6, m = near ? 4 : 2, A = [[13.08, 102.45, 0.66, 0.75], [12.5, 102.98, 0.86, 0.51]]; for (let j = 0; j <= N; j++) { const a = 0.32 + (Math.PI / 2 - 0.32) * j / N; A.push([Math.max(0.02, R * Math.cos(a)), yc + R * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const V = [0]; for (let j = 1; j < A.length; j++) V.push(V[j - 1] + Math.hypot(A[j][0] - A[j - 1][0], A[j][1] - A[j - 1][1]));
  for (let k = 0; k < 16; k++) { G.at(0, 0, 0, k * STEP); G.use(C.dome, { sty: STY.tile, rough: 0.9, seed: 1 }); const c = G.C, b = G.n; G.C = tint(c, (near ? 0.95 : 0.86) + 0.1 * rnd(k, 3)); A.forEach(([r, y, nr, ny], j) => { for (let i = 0; i <= m; i++) { const t = (i / m - 0.5) * STEP, s = Math.sin(t), q = Math.cos(t); G.v(r * s, y, r * q, nr * s, ny, nr * q, (r * s / ROW + 6) * 0.3, V[j]); if (i < m && j) { const a = b + (j - 1) * (m + 1) + i, d = a + m + 1; G.t(a, a + 1, d + 1); G.t(a, d + 1, d); } } }); // the rows run up beside the middle of every field and end at its ribs
    if (near) { G.at(0, 0, 0, (k + 0.5) * STEP); G.use(C.rib, { sty: STY.tePlaster, rough: 0.9, seed: 4 }); net(G, 4, A.length - 1, (i, j) => { const a = Math.PI * i / 4, [r, y, nr, ny] = A[j], o = 0.15 * Math.sin(a) - 0.02; return [-0.16 * Math.cos(a) * Math.min(1, r / 1.2), y + ny * o, r + nr * o]; }); } }
  if (near) for (let k = 0; k < 16; k++) for (let i = -6; i < 6; i++) { // twelve rows of half-round tiles to a field, cut off by its ribs
    const Q = T.R, x = (i + 0.5) * ROW, W = Math.sin(STEP / 2), end = Math.max(0.05, (Math.abs(x) - 0.02) / W), n = Math.max(2, Math.round(16 * (1 - Math.asin(Math.min(1, end / R)) / 1.4))); Q.at(0, 0, 0, k * STEP); Q.use(C.dome, { sty: STY.tile, rough: 0.9, seed: k * 12 + i + 6 }); Q.C = tint(Q.C, 0.92 + 0.18 * rnd(i, k, 7)); const b = Q.n, a0 = 0.32, a1 = Math.acos(Math.min(0.999, end / R)); let v = 0, last = null;
    for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n, r = j ? R * Math.cos(a) : 13.13, y = j ? yc + R * Math.sin(a) : 102.43, ny = Math.sin(a), nr = Math.cos(a); if (last) v += Math.hypot(r - last[0], y - last[1]); last = [r, y]; for (const [p, h] of CAP) { const X = x + p * 0.135, z = Math.sqrt(Math.max(0, r * r - X * X)), o = 0.015 + h * 0.1; Q.v(X, y + ny * o, z + nr * o, p * 0.8, ny * (0.35 + 0.65 * h), nr * (0.35 + 0.65 * h), (p * 0.135 / ROW + 0.5) * 0.3, v); } if (j) for (let q = 0; q < 4; q++) { const o = b + (j - 1) * 5 + q; Q.t(o, o + 1, o + 6); Q.t(o, o + 6, o + 5); } } }
  G.at(0, 0, 0); G.use(C.rib, { sty: STY.tePlaster, rough: 0.9 }); G.lathe(0, 0, [[0.85, 112.38], [0.8, 112.62], [0.35, 112.78], [0, 112.8]], near ? 16 : 8, { smooth: true });
}

export function drum(T) {
  const { G, D, near } = T, all = near ? [G, D] : [G], z = 12.72;
  for (let k = 0; k < 16; k++) {
    for (const W of all) W.at(0, 0, 0, k * STEP); wall(G); const pane = glass(5, 5, { ex: 21 });
    if (near) { arched(G, -1.45, 1.45, 96.65, () => 102.46, 0, 1.1, 97.4, 100.3, z, { depth: 1.1, seg: 10, back: () => {} }); pane(G, { x: 0, w: 2.2, sill: 97.4, spring: 100.3, rise: 1.1, point: 0, seg: 10 }, z - 1.08); stone(D); for (let i = 0; i < 5; i++) D.box(-1.2 + i * 0.6 - 0.09, 102.2, z, -1.2 + i * 0.6 + 0.09, 102.42, z + 0.2, 'kt'); }
    else { G.quad(-1.45, 96.65, z, 1.45, 96.65, z, 1.45, 102.46, z, -1.45, 102.46, z); G.use(0x4d4941, { sty: STY.tePlaster, rough: 0.8, ex: 16 }); const s = 4; for (let i = 0; i < s; i++) { const a = Math.PI * (1 - i / s), b = Math.PI * (1 - (i + 1) / s); G.quad8(1.1 * Math.cos(a), 98, z + 0.05, 1.1 * Math.cos(b), 98, z + 0.05, 1.1 * Math.cos(b), 100.3 + 1.1 * Math.sin(b), z + 0.05, 1.1 * Math.cos(a), 100.3 + 1.1 * Math.sin(a), z + 0.05, 0, 0, 1, 0, 1, 1, 0, 1); } }
    stone(G); G.quad(-1.5, 102.44, z - 0.3, 1.5, 102.44, z - 0.3, 1.56, 102.44, 13.06, -1.56, 102.44, 13.06); // under the edge of the tiles
    // parapet between the piers: plaster with two fields of terracotta lattice
    wall(G); const f = 14.27, w = 1.72; if (near) { G.box(-w, 96.6, 13.7, w, 97.12, f, 'blr'); G.box(-w, 97.86, 13.66, w, 98.06, f + 0.04, 'lr'); G.quad(w, 97.1, 13.72, -w, 97.1, 13.72, -w, 97.9, 13.72, w, 97.9, 13.72); for (const x of [-w, -0.16, w - 0.3]) G.box(x, 97.1, 13.72, x + 0.32, 97.88, f, 'bt'); } else G.box(-w, 96.6, 13.7, w, 98.06, f, 'blr');
    G.use(C.terra, { sty: STY.teLattice, rough: 0.9, seed: 5 }); for (const x of near ? [-w + 0.3, 0.14] : [-w + 0.3, 0.14]) { const q = near ? f - 0.07 : f + 0.03; G.quad(x, 97.12, q, x + 1.28, 97.12, q, x + 1.28, 97.86, q, x, 97.86, q, 0, 0, 7, 4); }
    // battered pier, its head sloping back under the tiles
    for (const W of all) W.at(0, 0, 0, (k + 0.5) * STEP); wall(G, C.wall, 7 + k % 3); const a = 1.1, r0 = 14.33, r1 = 13.93, i0 = 12.3; G.quad(-a, 96.6, r0, a, 96.6, r0, a, 102.33, r1, -a, 102.33, r1, -a, 96.6, a, 102.33); G.quad(a, 96.6, r0, a, 96.6, i0, a, 102.33, i0, a, 102.33, r1, 0, 96.6, 2, 102.33); G.quad(-a, 96.6, i0, -a, 96.6, r0, -a, 102.33, r1, -a, 102.33, i0, 0, 96.6, 2, 102.33);
    if (near) { G.tri(a, 102.33, r1, a, 102.33, i0, a, 103.2, i0); G.tri(-a, 102.33, i0, -a, 102.33, r1, -a, 103.2, i0); } G.quad(-a, 102.33, r1, a, 102.33, r1, a, 103.2, i0, -a, 103.2, i0);
  }
  for (const W of all) W.at(0, 0, 0);
}

// The block under the drum steps in twice at its corners: a square, a square with cut corners under small tiled roofs, an octagon.
export function block(T) {
  const { G, near } = T, a = 14.8, o = 6.13; wall(G); mould(G, [[-o, a], [o, a], [a, o], [a, -o], [o, -a], [-o, -a], [-a, -o], [-a, o]], [[0, 90], [0, 96.68]], { closed: true }); G.use(C.flat, { sty: STY.tePlaster, rough: 0.95 }); G.cap2([[-o, a], [o, a], [a, o], [a, -o], [o, -a], [-o, -a], [-a, -o], [-a, o]], 96.68);
  for (let k = 0; k < 4; k++) {
    G.at(0, 0, 0, k * QUARTER); wall(G); mould(G, [[-a, a], [a, a]], [[0, 78], [0, 91.9]]);
    mould(G, [[o - 0.4, 14.7], [12.36, 14.7], [14.7, 12.36], [14.7, o - 0.4]], [[0, 90], [0, 93.98]]); stone(G, C.wall); mould(G, [[o - 0.4, 14.7], [12.36, 14.7], [14.7, 12.36], [14.7, o - 0.4]], [[0, 93.86], [0.2, 93.9], [0.2, 94.02]]);
    const E = [[o - 0.4, 94.02, 15], [12.5, 94.02, 15], [15, 94.02, 12.5], [15, 94.02, o - 0.4]], t = [10.5, 96.26, 10.5]; tiles(G, [E[0], E[1], t], C.tile, 2); tiles(G, [E[1], E[2], t], C.tile, 3); tiles(G, [E[2], E[3], t], C.tile, 4); if (near) { ridge(G, E[1], t, 0.11); ridge(G, E[2], t, 0.11); }
    wall(G, 0xc0ad8b); G.tri(12.2, 91.9, 14.92, 14.92, 91.9, 14.92, 13.6, 92.75, 13.6); G.tri(14.92, 91.9, 14.92, 14.92, 91.9, 12.2, 13.6, 92.75, 13.6);
    // the low roofs in the corners between two arms
    const e = 80.02, h = 81.55, u = 18.3; tiles(G, [[11.8, e, u], [u, e, u], [a, h, a], [11.8, h, a]], C.tile, 5); tiles(G, [[u, e, u], [u, e, 11.8], [a, h, 11.8], [a, h, a]], C.tile, 6); if (near) ridge(G, [u, e, u], [a, h, a], 0.11);
  }
  G.at(0, 0, 0);
}

// One arm towards +z. window: its great arch is open to light (east and west); otherwise porch or apse stand before it.
export function arm(T, rot, window) {
  const { G, D, M, near } = T, all = [...new Set([G, D, M])], z = 17.82, w = 11.53, e = 12.12, top = 92.23, y = x => top - 0.14 - Math.abs(x) * RISE, low = 63; for (const W of all) W.at(0, 0, 0, rot); wall(G);
  if (window) arched(G, -w, w, low, y, 0, 7, 74.6, 80, z, { depth: 1.1, seg: near ? 24 : 10 }); else { G.quad(-w, low, z, w, low, z, w, y(w), z, -w, y(w), z, -w, low, w, y(w)); G.tri(-w, y(w), z, w, y(w), z, 0, y(0), z); }
  G.wall(w, z, w, 14.8, 79, y(w)); G.wall(-w, 14.8, -w, z, 79, y(w)); const ye = top - e * RISE;
  tiles(G, [[e, ye, z + 0.58], [e, ye, 14.8], [0, top, 14.8], [0, top, z + 0.58]], C.tile, 1); tiles(G, [[-e, ye, 14.8], [-e, ye, z + 0.58], [0, top, z + 0.58], [0, top, 14.8]], C.tile, 2); if (near) ridge(G, [0, top, 14.8], [0, top, z + 0.56]);
  rakes(T, e, top, z, 0.58); eaves(T, [[w, z], [w, 14.9]], ye, { out: e - w }); eaves(T, [[-w, 14.9], [-w, z]], ye, { out: e - w });
  // the lower walls beside it, with the slits that were read off a photograph on the east side
  const slits = window ? [[-13.4, 0.8, 69.7, 71.6], [13.4, 0.8, 69.7, 71.6]] : []; for (const [a, b] of [[-17.83, -w], [w, 17.83]]) openings(T, a, b, low, 80, z, slits.filter(s => s[0] > a && s[0] < b).map(([x, q, s, t]) => ({ x, w: q, sill: s, spring: t, back: glass(2, 4) })), 0.35);
  eaves(T, [[w, z], [17.83, z]], 80.02, { out: 0.24, k: 0.72 }); eaves(T, [[-17.83, z], [-w, z]], 80.02, { out: 0.24, k: 0.72 });
  if (window) { for (const s of [-1, 1]) { buttress(G, Math.min(s * 7.5, s * 11.3), Math.max(s * 7.5, s * 11.3), low, 82.95, 83.9, z, 0.46); eaves(T, s < 0 ? [[-11.3, z + 0.46], [-7.5, z + 0.46]] : [[7.5, z + 0.46], [11.3, z + 0.46]], 80.2, { out: 0.2, k: 0.72, ends: false }); } wall(G); G.box(-7.5, low, z, 7.5, 74.62, z + 0.22, 'bklr'); stone(G); annulus(G, 0, 74.7, 80, [14.3, 7.15], [14, 7], z + 0.1, 0.1, { point: 0, seg: near ? 24 : 10 }); if (near) ribbon(G, [[-7.12, 74.7], ...head(0, 80, 14.24, 7.12, { point: 0, seg: 24 }), [7.12, 74.7]], 0.2, z + 0.12, 0.12); light(T); }
  for (const W of all) W.at(0, 0, 0);
}
// Filling of the great arch: a broad middle light with tracery like fish scales between two piers, stone with square windows beside them.
function light(T) {
  const { G, D, M, near } = T, z = 16.72, r = 7, top = x => 80 + Math.sqrt(Math.max(0, r * r - x * x)), seg = near ? 24 : 10; stone(G, C.lintel);
  for (let i = 0; i < seg; i++) { const a = r * Math.cos(Math.PI * (1 - i / seg)), b = r * Math.cos(Math.PI * (1 - (i + 1) / seg)); G.quad8(a, 74.6, z, b, 74.6, z, b, top(b), z, a, top(a), z, a, 74.6, b, 74.6, b, top(b), a, top(a)); }
  const n = near ? 8 : 4; for (let i = 0; i < n; i++) { const a = -3 + 6 * i / n, b = -3 + 6 * (i + 1) / n, q = z + 0.05; G.use(0x2c2d2d, { sty: STY.teGlass, rough: 0.7, seed: 3, ex: 24 }); if (near) G.quad8(a, 77.6, q, b, 77.6, q, b, top(b) - 0.05, q, a, top(a) - 0.05, q, a / 0.5, 0, b / 0.5, 0, b / 0.5, (top(b) - 77.6) / 0.57, a / 0.5, (top(a) - 77.6) / 0.57); M.use(C.warm, { sty: STY.teScale, rough: 0.7, seed: 3, ex: 24 }); M.quad8(a, 77.6, q + 0.1, b, 77.6, q + 0.1, b, top(b) - 0.05, q + 0.1, a, top(a) - 0.05, q + 0.1, a / 1.5, 0, b / 1.5, 0, b / 1.5, (top(b) - 77.6) / 1.15, a / 1.5, (top(a) - 77.6) / 1.15); }
  if (near) scales(D, -3, 4, 0.75, 78.4, 1.15, x => top(x) - 0.1, z + 0.3);
  wall(G, C.lintel); for (const s of [-1, 1]) { const a = Math.min(s * 3, s * 4.35), b = a + 1.35; for (const [y0, y1, f] of [[74.6, 80.75, 1.0], [80.7, 82.85, 0.7], [82.8, 85.3, 0.48]]) { G.box(a, y0, z, b, y1 - 0.25, z + f, 'bkt'); G.quad(a, y1 - 0.25, z + f, b, y1 - 0.25, z + f, b, y1 + 0.1, z + f - 0.32, a, y1 + 0.1, z + f - 0.32); G.tri(b, y1 - 0.25, z + f, b, y1 - 0.25, z + f - 0.32, b, y1 + 0.1, z + f - 0.32); G.tri(a, y1 - 0.25, z + f - 0.32, a, y1 - 0.25, z + f, a, y1 + 0.1, z + f - 0.32); } const g = glass(4, 6, { ex: 20, sty: 'teWeave', c: 0xa88d6d }); for (const [u, w, y0, y1] of [[5.5, 1.75, 77.9, 79.95], [5.15, 1.35, 80.5, 82.75]]) { g(G, { x: s * u, w, sill: y0, spring: y1 }, z + 0.05); if (near) { stone(D); for (const [p, q, y, t] of [[-w / 2 - 0.12, -w / 2, y0, y1], [w / 2, w / 2 + 0.12, y0, y1], [-w / 2 - 0.12, w / 2 + 0.12, y1, y1 + 0.12], [-w / 2 - 0.16, w / 2 + 0.16, y0 - 0.14, y0]]) D.box(s * u + p, y, z, s * u + q, t, z + 0.14, 'k'); } } wall(G, C.lintel); }
  G.box(-6.95, 74.6, z, 6.95, 77.3, z + 0.36, 'bkt'); G.box(-6.95, 77.3, z, 6.95, 77.55, z + 0.5, 'klr');
}

// Behind the sanctuary: a polygonal apse with a ring of lower roofs, seen only from the lane of Presidio Terrace. Sizes from the scan, walls plain.
export function apse(T) {
  const { G, D, M, near } = T, all = [...new Set([G, D, M])], z0 = 17.8; for (const W of all) W.at(0, 0, 0, Math.PI); const half = r => { const t = r * Math.tan(Math.PI / 8); return [[-r, z0], [-r, z0 + t], [-t, z0 + r], [t, z0 + r], [r, z0 + t], [r, z0]]; };
  const A = half(7.3), B = half(9.9), up = (P, y) => P.map(([x, z]) => [x, y, z]); wall(G); mould(G, A, [[0, 82], [0, 85.95]]); mould(G, B, [[0, 79], [0, 82.8]]); eaves(T, A, 86, { out: 0.3 }); eaves(T, B, 82.86, { out: 0.2, corbels: false });
  const a = up(half(7.6), 86), b = up(half(10.1), 82.86), c = up(half(7.25), 84.1), tip = [0, 89.62, z0]; for (let i = 0; i < 5; i++) { tiles(G, [a[i], a[i + 1], tip], C.tile, 7 + i); tiles(G, [b[i], b[i + 1], c[i + 1], c[i]], C.tile, 12 + i); if (near && i) ridge(G, a[i], tip, 0.11); }
  wall(G); mould(G, [[-10.1, z0], [-10.1, 28.2], [10.1, 28.2], [10.1, z0]], [[0, 63], [0, 80]]); const h = 82; tiles(G, [[-10.3, 80, 28.4], [10.3, 80, 28.4], [5.7, h, 23.8], [-5.7, h, 23.8]], C.tile, 3); tiles(G, [[10.3, 80, 28.4], [10.3, 80, z0], [5.7, h, z0], [5.7, h, 23.8]], C.tile, 4); tiles(G, [[-10.3, 80, z0], [-10.3, 80, 28.4], [-5.7, h, 23.8], [-5.7, h, z0]], C.tile, 5); eaves(T, [[-10.1, z0], [-10.1, 28.2], [10.1, 28.2], [10.1, z0]], 80, { out: 0.2, corbels: false });
  for (const s of [-1, 1]) { const x = v => s * v, L = s > 0 ? [[10.1, 25.7], [17.9, 25.7], [17.9, z0]] : [[-17.9, z0], [-17.9, 25.7], [-10.1, 25.7]]; wall(G); mould(G, L, [[0, 63], [0, 77.5]]); eaves(T, L, 77.52, { out: 0.2, corbels: false }); const f = [[x(10.1), 77.52, 25.9], [x(18.1), 77.52, 25.9], [x(13.9), 79.3, 21.6], [x(10.1), 79.3, 21.6]], g = [[x(18.1), 77.52, 25.9], [x(18.1), 77.52, z0], [x(13.9), 79.3, z0], [x(13.9), 79.3, 21.6]]; tiles(G, s > 0 ? f : [f[1], f[0], f[3], f[2]], C.tile, 6); tiles(G, s > 0 ? g : [g[1], g[0], g[3], g[2]], C.tile, 7); G.use(C.flat, { sty: STY.tePlaster, rough: 0.95 }); G.quad(Math.min(x(10.1), x(13.9)), 79.3, 21.6, Math.max(x(10.1), x(13.9)), 79.3, 21.6, Math.max(x(10.1), x(13.9)), 79.3, z0, Math.min(x(10.1), x(13.9)), 79.3, z0); }
  for (const W of all) W.at(0, 0, 0);
}
