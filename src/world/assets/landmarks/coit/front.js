// The entrance: a block of concrete before the gallery with a deep porch between two fluted columns, over it the phoenix in its round field and a bundle of rods on either side, a plaque of bronze, the flagpole on the roof. Numbers: plan.js.
import { flag, mould, pole } from '../kit.js';
import { CON, DOOR, STEEL, S } from './look.js';
import { E, F, G as K, Y } from './plan.js';
import { at, fluted, gap, joint } from './forms.js';
const { PI, sin, cos, hypot, min, max } = Math;

export function front(q) {
  const { body: G, near } = q, P = F.portal, [w, z] = F.block, [fw, fz] = F.flank, y0 = Y.under, floor = Y.sill - 0.02, e = near ? 0.022 : 0, use = (sty, seed, k = CON, more) => G.use(k, { sty: S[sty], seed, rough: 0.92, ...more }), top = (y, o = 0) => near ? [[o, y - e], [o - e, y]] : [[o, y]];
  at(G); use('lintel', 5); const back = 8.2, [aw, az] = F.attic, rim = 0.2;
  // the block: its front is a wall with the porch in it, its sides run back over the roof of the gallery
  face(G, near, w, z, y0, Y.front - e, floor); mould(G, [[w, z], [w, back]], [[0, y0], [0, Y.front - e]]); mould(G, [[-w, back], [-w, z]], [[0, y0], [0, Y.front - e]]); G.quad(w, Y.roof, back, -w, Y.roof, back, -w, Y.front - e, back, w, Y.front - e, back, 0, Y.roof, 2 * w, Y.front); const ring = [[-w, z], [w, z], [w, back], [-w, back]]; if (near) mould(G, ring, [[0, Y.front - e], [-e, Y.front]], { closed: true }); G.quad(-w + e, Y.front, z - e, w - e, Y.front, z - e, w - e, Y.front, back + e, -w + e, Y.front, back + e, -w, 0, w, 3);
  // behind it the higher middle with a rim of its own, and the strips at both sides
  const A = [[-aw, az], [aw, az], [aw, 5.6], [-aw, 5.6]]; mould(G, A, [[0, Y.roof - 0.1], ...top(Y.attic + 0.2), [-rim + e, Y.attic + 0.2 - e / 2], [-rim, Y.attic + 0.2 - e], [-rim, Y.attic - 0.02]], { closed: true }); G.cap2(A.map(([x, y]) => [x * 0.95, y]), Y.attic);
  for (const s of [-1, 1]) { const x0 = s > 0 ? w - 0.05 : -fw, x1 = s > 0 ? fw : -w + 0.05, L = s > 0 ? [[x0, fz], [x1, fz], [x1, 8.6]] : [[x0, 8.6], [x0, fz], [x1, fz]]; mould(G, L, [[0, y0], ...top(Y.flank)]); G.quad(x0, Y.flank, fz - e, x1, Y.flank, fz - e, x1, Y.flank, 8.6, x0, Y.flank, 8.6, 0, 0, 0.4, 2.5); G.quad(x1, Y.roof, 8.6, x0, Y.roof, 8.6, x0, Y.flank, 8.6, x1, Y.flank, 8.6, 0, Y.roof, 0.4, Y.flank); }
  corners(q); porch(q, floor); if (near) { relief(q.fine, z); door(q, floor); plaque(q.fine, z); }
  at(G); pole(G, 0, F.pole.z, Y.front - 0.05, F.pole.top, 0.055); flag(G, 0.05, F.pole.top - 0.5, F.pole.z, 1.35, 0.82, 'us', { seed: 4, lines: true });
}
// The front of the block, 2 w wide: porch, and near by the round field and the two upright ones sunk into it.
function face(G, near, w, z, y0, y1, floor) {
  const P = F.portal, R = F.relief, r = F.rods; if (!near) return gap(G, -w, w, y0, y1, z, [-P.half, P.half, floor, P.head], 0.3, { sill: false });
  const yb = 95.55, yt = 97.25; gap(G, -w, w, y0, yb, z, [-P.half, P.half, floor, P.head], 0.3, { sill: false }); G.quad(-w, yt, z, w, yt, z, w, y1, z, -w, y1, z, -w, yt, w, y1);
  for (const s of [-1, 1]) { const a = s * r.x - r.half - 0.03, b = s * r.x + r.half + 0.03, x0 = s < 0 ? -w : 0.78, x1 = s < 0 ? -0.78 : w; gap(G, x0, x1, yb, yt, z, [a, b, r.y[0] - 0.03, r.y[1] + 0.03], 0.05); G.quad(a, r.y[0] - 0.03, z - 0.05, b, r.y[0] - 0.03, z - 0.05, b, r.y[1] + 0.03, z - 0.05, a, r.y[1] + 0.03, z - 0.05, a, 95.7, b, 97.1); }
  // the square round the field, then its slanting edge and its ground
  const n = 48, edge = a => { const c = cos(a), s = sin(a), k = min(0.78 / max(1e-6, Math.abs(c)), (s > 0 ? yt - R.y : R.y - yb) / max(1e-6, Math.abs(s))); return [c * k, R.y + s * k]; }, cut = [...new Set([...Array.from({ length: n }, (_, i) => i / n * 2 * PI), ...[[0.78, yt], [-0.78, yt], [-0.78, yb], [0.78, yb]].map(([x, y]) => (Math.atan2(y - R.y, x) + 2 * PI) % (2 * PI))].map(v => +v.toFixed(6)))].sort((a, b) => a - b);
  for (let i = 0; i < cut.length; i++) { const a = cut[i], b = cut[(i + 1) % cut.length], p = (t, k) => [cos(t) * k, R.y + sin(t) * k], A = p(a, R.r), B = p(b, R.r), C = edge(b), D = edge(a), E = p(a, R.r - 0.03), H = p(b, R.r - 0.03); G.quad8(...A, z, ...D, z, ...C, z, ...B, z, ...A, ...D, ...C, ...B); G.quad(...E, z - 0.07, ...A, z, ...B, z, ...H, z - 0.07, 0, 0, 0.1, 0.1); const o = G.v(0, R.y, z - 0.07, 0, 0, 1, 0, R.y); G.v(...E, z - 0.07, 0, 0, 1, ...E); G.v(...H, z - 0.07, 0, 0, 1, ...H); G.t(o, o + 1, o + 2); }
}
// At both outer corners of the terrace a hollow post, higher than a room and open above, where things grow; a wall with a square opening joins it to the front.
function corners(q) {
  const { body: G, near } = q, { post: P, wall: W } = E, e = near ? 0.018 : 0, y0 = 89.8, [h0, h1, s0, s1] = W.hole, use = (sty, seed, more) => G.use(CON, { sty: S[sty], seed, rough: 0.92, ...more }); at(G);
  for (const s of [-1, 1]) {
    at(G); use('wall', 31 + s); const box = ([a, b], [c, d]) => s > 0 ? [[a, d], [b, d], [b, c], [a, c]] : [[-b, d], [-a, d], [-a, c], [-b, c]], A = box(P.x, P.z), r = P.rim, t = P.top; mould(G, A, [[0, y0], [0, t - e], ...(near ? [[-e, t], [-r + e, t], [-r, t - e]] : [[-r, t]]), [-r, P.earth - 0.05]], { closed: true });
    G.use(0x3f382b, { sty: S.pane, rough: 0.98 }); G.cap2(box([P.x[0] + r, P.x[1] - r], [P.z[0] + r, P.z[1] - r]), P.earth);
    // the wall: one side looks to the door, the other to the shrubs
    use('wall', 35 + s, { ao: 0.92 }); const inside = -s * PI / 2, far = [W.z[0], W.z[1]]; at(G, inside); const flip = ([a, b]) => s > 0 ? [a, b] : [-b, -a], [u0, u1] = flip(far), [v0, v1] = flip([h0, h1]); gap(G, u0, u1, y0, W.top - e, -W.x[0], [v0, v1, s0, s1], W.x[1] - W.x[0]);
    at(G, -inside); const [p0, p1] = flip([-far[1], -far[0]]), [q0, q1] = flip([-h1, -h0]); gap(G, p0, p1, y0, W.top - e, W.x[1], [q0, q1, s0, s1], 0); at(G); const T = box(W.x, W.z); if (near) mould(G, T, [[0, W.top - e], [-e, W.top]], { closed: true }); G.cap2(box([W.x[0] + e, W.x[1] - e], [W.z[0] + e, W.z[1] - e]), W.top);
  }
}
// The porch: sides, ceiling, floor, back wall with the door; two columns in front.
function porch(q, floor) {
  const { body: G, near } = q, P = F.portal, z = F.block[1], D = F.door; at(G); G.use(CON, { sty: S.wall, seed: 6, rough: 0.92, ao: 0.75 }); const z1 = z - 0.3; for (const s of [-1, 1]) s < 0 ? G.wall(-P.half, z1, -P.half, P.back, floor, P.head) : G.wall(P.half, P.back, P.half, z1, floor, P.head);
  G.use(CON, { sty: S.wall, seed: 7, rough: 0.92, ao: 0.6 }); G.quad(-P.half, P.head, P.back, P.half, P.head, P.back, P.half, P.head, z1, -P.half, P.head, z1, -2, 0, 2, 3); G.use(0x9b958b, { sty: S.column, seed: 8, rough: 0.8, ao: 0.8 }); G.quad(-P.half, floor, z, P.half, floor, z, P.half, floor, P.back - 0.25, -P.half, floor, P.back - 0.25, -2, 0, 2, 3); G.use(CON, { sty: S.wall, seed: 9, rough: 0.92, ao: 0.6 });
  if (near) gap(G, -P.half, P.half, floor, P.head, P.back, [-D.half, D.half, floor, D.head], 0.16, { sill: false }); else { G.quad(-P.half, floor, P.back, P.half, floor, P.back, P.half, P.head, P.back, -P.half, P.head, P.back, -P.half, floor, P.half, P.head); G.use(0x26231f, { sty: S.pane, rough: 0.2 }); G.quad(-D.half, floor, P.back + 0.02, D.half, floor, P.back + 0.02, D.half, D.head, P.back + 0.02, -D.half, D.head, P.back + 0.02); }
  for (const s of [-1, 1]) { const [x, zc] = P.columns, r = K.columns.r; G.use(CON, { sty: S.column, seed: 10 + s, rough: 0.92 }); near ? fluted(G, s * x, zc, [[floor - 0.01, r], [P.head + 0.01, r]], K.columns.flutes, 0.017, 6) : G.lathe(s * x, zc, [[r - 0.01, floor], [r - 0.01, P.head]], 8); }
}
// Doors of dark metal, two leaves with three high panes each, over them a flat lamp.
function door(q, floor) {
  const { body: G, fine: H } = q, D = F.door, z = F.portal.back - 0.1; at(G); at(H); G.use(DOOR, { sty: S.metal, rough: 0.45, seed: 1, ao: 0.7 }); const w = D.half, f = 0.06; gap(G, -w, w, floor, D.head, z, [-w + f, w - f, floor, D.head - f], 0.05, { sill: false });
  for (const s of [-1, 1]) { const x0 = s < 0 ? -w + f : 0.004, x1 = s < 0 ? -0.004 : w - f, zd = z - 0.03, st = 0.1; G.use(DOOR, { sty: S.metal, rough: 0.45, seed: 2 + s, ao: 0.7 }); G.box(x0, floor + 0.01, zd - 0.04, x0 + st, D.head - f, zd, 'bk'); G.box(x1 - st, floor + 0.01, zd - 0.04, x1, D.head - f, zd, 'bk'); const rows = [floor + 0.01, floor + 0.34, 93.0, 93.75, D.head - f]; rows.forEach((y, i) => { const h = i ? 0.075 : 0.33; if (i === 1) return; G.box(x0 + st, i === 4 ? y - 0.1 : y, zd - 0.04, x1 - st, i === 4 ? y : y + h, zd, 'lrk'); });
    G.use(0x808080, { sty: S.glass, rough: 0.06, seed: 4 + s, ao: 0.7 }); G.quad(x0 + st, floor + 0.3, zd - 0.03, x1 - st, floor + 0.3, zd - 0.03, x1 - st, D.head - f, zd - 0.03, x0 + st, D.head - f, zd - 0.03, 0.1, 0.02, 0.9, 0.2); H.use(0x9a8f78, { sty: S.metal, rough: 0.3 }); const xh = s < 0 ? x1 - 0.05 : x0 + 0.05; H.lathe(xh, zd + 0.06, [[0.013, floor + 0.85], [0.013, floor + 1.35]], 8); for (const y of [floor + 0.9, floor + 1.3]) H.box(xh - 0.01, y - 0.01, zd, xh + 0.01, y + 0.01, zd + 0.06, 'k'); }
  H.use(0xd9d4c4, { sty: S.pane, rough: 0.3 }); H.box(-0.16, F.portal.head - 0.09, z + 0.5, 0.16, F.portal.head - 0.005, z + 0.72, 't'); H.use(STEEL, { sty: S.metal, rough: 0.5 }); H.box(-0.18, F.portal.head - 0.03, z + 0.48, 0.18, F.portal.head, z + 0.74, 't');
}
function plaque(G, z) { at(G); const [x0, x1] = F.plaque.x, [y0, y1] = F.plaque.y; G.use(0x5b4c36, { sty: S.metal, rough: 0.42, seed: 3 }); G.box(x0, y0, z, x1, y1, z + 0.025, 'k'); G.use(0x7d6a48, { sty: S.metal, rough: 0.35 }); for (const [a, b, c, d] of [[x0, y0, x1, y0 + 0.018], [x0, y1 - 0.018, x1, y1], [x0, y0 + 0.018, x0 + 0.018, y1 - 0.018], [x1 - 0.018, y0 + 0.018, x1, y1 - 0.018]]) G.box(a, b, z + 0.02, c, d, z + 0.032, 'k'); for (let i = 0; i < 17; i++) { const y = y1 - 0.12 - i * 0.062, w = (i % 5 === 4 ? 0.09 : 0.15) * (i ? 1 : 0.8); G.box((x0 + x1) / 2 - w, y, z + 0.024, (x0 + x1) / 2 + w, y + 0.018, z + 0.029, 'k'); } }

// Low relief of our own drawing: a phoenix with raised wings over flames, and the bundles of rods with an axe.
function relief(G, z) {
  at(G); const { y: Y0, r: R } = F.relief, zf = z - 0.07, use = (seed, ao = 1) => G.use(CON, { sty: S.column, seed, rough: 0.9, ao });
  // a leaf shape from (x, y) to (u, v): swollen in the middle, w wide, h high over the ground
  const leaf = (x, y, u, v, w, h, bend = 0) => { const L = hypot(u - x, v - y), tx = (u - x) / L, ty = (v - y) / L, n = 6, P = []; for (let i = 0; i <= n; i++) { const t = i / n, b = bend * 4 * t * (1 - t), k = w * sin(PI * (0.12 + 0.83 * t)) / 2, c = [x + tx * L * t - ty * b, Y0 + y + ty * L * t + tx * b], d = h * (0.35 + 0.65 * sin(PI * (0.15 + 0.7 * t))); P.push([[c[0] + ty * k, c[1] - tx * k, zf + 0.002], [c[0], c[1], zf + d], [c[0] - ty * k, c[1] + tx * k, zf + 0.002]]); } for (let i = 0; i < n; i++) for (const [a, b] of [[1, 0], [2, 1]]) { const A = P[i][a], B = P[i][b], C = P[i + 1][b], D = P[i + 1][a]; G.quad(...A, ...B, ...C, ...D, 0, 0, 0.05, 0.1); } };
  use(1); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.155; leaf(x, -0.6 + 0.02 * (i % 2) + x * x * 0.42, x * 1.12 + 0.03 * (i % 2 ? 1 : -1), -0.24 + 0.05 * (i % 3) + x * x * 0.2, 0.13, 0.03, i % 2 ? 0.03 : -0.03); } // flames
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const t = i / 8, a = 0.25 + t * 1.32, l = 0.36 + 0.2 * sin(PI * t * 0.8); leaf(s * (0.06 + 0.07 * t), 0.02 + 0.06 * t, s * (0.06 + sin(a) * l), -0.02 + (1 - cos(a)) * 0.3 + 0.12 + 0.26 * t, 0.085, 0.026 + 0.012 * t, -s * 0.045); } for (let i = 0; i < 5; i++) leaf(s * 0.05, 0.1 + i * 0.02, s * (0.2 + 0.045 * i), 0.17 + i * 0.045, 0.06, 0.044, -s * 0.02); } // wings: long feathers, over them short ones
  for (let i = 0; i < 5; i++) leaf((i - 2) * 0.02, -0.1, (i - 2) * 0.075, -0.4 + Math.abs(i - 2) * 0.03, 0.06, 0.03); leaf(0, -0.2, 0, 0.22, 0.2, 0.07); leaf(0, 0.14, 0.045, 0.4, 0.085, 0.062, 0.025); leaf(0.03, 0.37, 0.15, 0.365, 0.07, 0.055, 0.01); leaf(0.12, 0.372, 0.2, 0.345, 0.025, 0.04); // tail, body, neck, head, beak
  for (const s of [-1, 1]) { const r = F.rods, x = s * r.x, [y0, y1] = r.y, zb = z - 0.05; use(3 + s); for (let i = 0; i < 6; i++) { const c = x + (i - 2.5) * 0.058, k = 4; let was = -1; for (let j = 0; j <= k; j++) { const a = PI * (1 - j / k), v = G.v(c + cos(a) * 0.029, y0 + 0.03, zb + sin(a) * 0.034, cos(a), 0, sin(a), j * 0.02, y0); G.v(c + cos(a) * 0.029, y1 - 0.03, zb + sin(a) * 0.034, cos(a), 0, sin(a), j * 0.02, y1); if (was >= 0) { G.t(was, v, v + 1); G.t(was, v + 1, was + 1); } was = v; } }
    for (const y of [y0 + 0.16, y0 + 0.62, y1 - 0.24]) G.box(x - 0.185, y, zb, x + 0.185, y + 0.075, zb + 0.047, 'k'); G.box(x - 0.18, y0 + 0.012, zb, x + 0.18, y0 + 0.05, zb + 0.03, 'k'); leaf(x - 0.02 * s, y1 - Y0 - 0.36, x + 0.15 * s, y1 - Y0 - 0.12, 0.16, 0.055, 0.02 * s); }
}
