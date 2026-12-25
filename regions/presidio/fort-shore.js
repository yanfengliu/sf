import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, noise, shift } from '../../src/world/assets/landmarks/kit.js';
import { boulder, dice } from '../../src/world/assets/landmarks/rocks.js';
import { BACK, EDGE, FOOT, HEADS, KERB, NORTH, ground } from './fort-shore-lines.js';

// What lies round Fort Point: the field for cars before its gate, the walk with its chain along the water, the granite sea wall of 1869 and the boulders before it. The streets of the city end south of here, so this piece is its own ground. Lines and heights: fort-shore-lines.js; sources: notes.md.
plain('fsTar', 'concrete', { weather: [0.2, 0, 0.3, 0] });
plain('fsWalk', 'concrete', { joint: [1.5, 1.5, 0.012, 0.3], weather: [0.14, 0, 0.2, 0] });
plain('fsDirt', 'rock', { weather: [0.2, 0, 0.2, 0] });
plain('fsBrick', 'brick', { joint: [0.22, 0.075, 0.01, 0.6], weather: [0.16, 0.1, 0.24, 0] });
plain('fsCope', 'stone', { joint: [1.9, 0, 0.012, 0.42], weather: [0.14, 0.24, 0.2, 0] });
plain('fsWall', 'brick', { joint: [1.45, 0.46, 0.014, -0.3], weather: [0.16, 0.34, 0.22, 0] });
const Q = frame(-5000, -940, 0), { hypot, max, min, round, floor, PI } = Math, C = { tar: 0x504f4d, walk: 0x6e6a62, dirt: 0x6b614f, white: 0xc9c7bf, stone: 0xa08a68, iron: 0x46322a, chain: 0x38281f, brick: 0x8a4a35 };
const mix = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) o |= round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; };
const area = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; };
// Places along a line in even steps: [east, south, direction east, direction south].
const steps = (P, step) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const n = max(1, round(D.at(-1) / step)); return Array.from({ length: n + 1 }, (_, k) => { const s = D.at(-1) * k / n; let i = 1; while (i < P.length - 1 && D[i] < s - 1e-6) i++; const a = P[i - 1], b = P[i], l = D[i] - D[i - 1], t = (s - D[i - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }); };

// A piece of ground inside an outline, cut into squares that follow the surveyed heights; up: so much above them.
function lay(G, R, step, up) {
  if (area(R) > 0) R = R.slice().reverse(); const cut = (P, k, c, s) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (p[k] - c) * s, b = (q[k] - c) * s; if (a >= 0) o.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; }, lo = k => floor(min(...R.map(p => p[k])) / step), hi = k => max(...R.map(p => p[k])) / step;
  for (let j = lo(1); j < hi(1); j++) { const row = cut(cut(R, 1, j * step, 1), 1, (j + 1) * step, -1); if (row.length < 3) continue; for (let i = lo(0); i < hi(0); i++) { const P = cut(cut(row, 0, i * step, 1), 0, (i + 1) * step, -1).filter((p, k, L) => { const q = L[(k + 1) % L.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; }); if (P.length < 3 || area(P) > -0.004) continue; const n = G.n; G.cap2(P, 0); for (let k = n; k < G.n; k++) { const u = G.P[k * 3] + 5000, v = G.P[k * 3 + 2] + 940; G.P[k * 3 + 1] = min(ground(u, v), 6.6) + (typeof up === 'function' ? up(u, v) : up); } } }
}
// A line of paint; the upright face of a kerb, seen from the right when one walks along it.
const stripe = (G, a, b, w, up) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.5)), s = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], y = (p, k) => [p[0] + s[0] * k, ground(p[0] + s[0] * k, p[1] + s[1] * k) + up, p[1] + s[1] * k]; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); G.quad(...y(p, 1), ...y(q, 1), ...y(q, -1), ...y(p, -1), 0, 0, l / n, w); } };
const face = (G, P, y0, y1) => { let s = 0; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), g = ground(...a), h = ground(...b); G.quad(a[0], g + y0, a[1], b[0], h + y0, b[1], b[0], h + y1, b[1], a[0], g + y1, a[1], s, y0, s + l, y1); s += l; } };

// ---- the field for cars, the walks, the bare earth under the bridge ----
const LOT = [...KERB, ...FOOT, [-54, -1.6], [-60, -0.4], [-66, 3.4], [-70, 6.2], [-74, 8.8], [-74, -6.2], [-38.2, -30.7], [-39.6, -48.9]];
const WALK = [...KERB.slice().reverse(), [-39.6, -48.9], [-39.6, -51.6], [-31, -57.4], [-30.4, -61], [-32, -65.6], [-26, -66.1], ...EDGE.slice(4, 14).reverse(), [1.9, 40.6]].reverse();
const EARTH = [[-26, -66.1], ...EDGE.slice(14), [-116, -20], [-113, 0], [-112, 27], [-99, 26], [-93, 21], [-87, 14], [-80, 10.6], [-74, 8.8], [-74, -6.2], [-95.8, 8.6], [-100, 6.4], [-103, -32], [-112.6, -37], [-113.8, -40.8], [-110.6, -47.4], [-107.2, -48.7], [-97.6, -44.1], [-62.7, -67.9], [-58.7, -68.2], [-46.8, -62.5], [-38, -68.5], [-34.4, -67.9], [-32, -65.6]];
function field(G, near) {
  const s = near ? 2.5 : 10, end = v => -0.05 * max(0, min(1, (v - 39.6) / 0.6)); G.use(C.tar, { sty: STY.fsTar, rough: 0.92 }); lay(G, LOT, s, (u, v) => end(v)); G.use(C.dirt, { sty: STY.fsDirt, rough: 0.97 }); lay(G, EARTH, s, 0.02);
  G.use(C.walk, { sty: STY.fsWalk, rough: 0.92 }); const up = (u, v) => 0.12 + end(v); lay(G, WALK, s, up); lay(G, [...FOOT, ...BACK], s, up); if (near) { G.use(0x7c776d, { sty: STY.concrete, rough: 0.9 }); face(G, KERB, -0.1, 0.12); face(G, FOOT, -0.1, 0.12); }
}
function paint(G) {
  G.use(C.white, { sty: STY.paint, rough: 0.8 }); const line = (P, w = 0.1) => { for (let i = 0; i + 1 < P.length; i++) stripe(G, P[i], P[i + 1], w, 0.02); }, stall = (p, d, l) => stripe(G, p, [p[0] + d[0] * l, p[1] + d[1] * l], 0.1, 0.021);
  const stops = [], stop = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]); stops.push([m[0], m[1], Math.atan2(a[1] - b[1], b[0] - a[0]), l]); };
  line(HEADS); const E = steps(HEADS.slice(1), 2.66); E.forEach((p, i) => { stall(p, [-p[3], p[2]], 4.6); if (i) { const q = E[i - 1], d = [-p[3] * 0.55, p[2] * 0.55]; stop([q[0] + d[0], q[1] + d[1]], [p[0] + d[0], p[1] + d[1]]); } }); line([[-20.6, -48.6], [-23, -45.2], [-19.4, -43.6]]); for (const t of [0.3, 0.6]) line([[-20.6 + 1.2 * t, -48.6 + 5 * t], [-20.6 - 2.4 * t, -48.6 + 3.4 * t]]);
  // the island in the middle: two rows back to back, hatched ends
  const W = steps([[-30, -19.3], [-25, -4.3]], 2.63), I = steps([[-28.2, -20], [-21.1, 3]], 2.67), d = [-0.93, 0.36], e = [0.94, -0.34]; W.forEach((p, i) => { stall(p, d, 4.4); if (i) stop(W[i - 1], p); }); I.forEach((p, i) => { stall(p, e, 4.3); if (i) stop(I[i - 1], p); }); stripe(G, [-29.1, -19.7], [-20.6, 5.6], 0.1, 0.02);
  line([[-35.2, -20.7], [-30, -25], [-27.6, -25], [-26.3, -23.6], [-28.2, -22.2], [-35.2, -20.7]]); for (let i = 1; i < 6; i++) { const t = i / 6; line([[-35.2 + 5.2 * t, -20.7 - 4.3 * t], [-35.2 + 7 * t + 0.6, -20.7 - 1.5 * t]]); }
  line([[-28.4, -0.1], [-24, -1.6], [-20.9, 6.2], [-22.4, 5.4], [-28.4, -0.1]]); for (let i = 1; i < 6; i++) { const t = i / 6; line([[-28.4 + 6 * t, -0.1 + 5.5 * t], [-24 + 3.1 * t, -1.6 + 7.8 * t]]); } line([[-20.9, 6.2], [-18.6, 6.2], [-16.6, 4.2], [-20.6, 5]]);
  // lane for buses, the hatched strip along the foot of the hill, an arrow
  line([[-45, -6.8], [-30.1, 5.4]]); const B = [[-50, -10.7], [-49.2, -7.6], [-48, -5.2], [-45.4, -2.9], [-36.4, 4.3], [-28.6, 10.6], [-24.4, 14.6]]; line(B); for (const p of steps(B.slice(2), 1.35)) { const q = FOOT.slice(4).reduce((o, a, i, L) => { if (!i) return o; const b = L[i - 1], t = max(0, min(1, ((p[0] + 0.9 - a[0]) * (b[0] - a[0]) + (p[1] + 1.4 - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))), x = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], k = hypot(x[0] - p[0] - 0.9, x[1] - p[1] - 1.4); return k < o[2] ? [...x, k] : o; }, [0, 0, 99]); line([p, [p[0] + (q[0] - p[0]) * 0.93, p[1] + (q[1] - p[1]) * 0.93]]); }
  stripe(G, [-40.3, -9.7], [-39.3, -8.2], 0.18, 0.02); for (let k = 0; k < 4; k++) stripe(G, [-39.45 + 0.16 * k, -8.5 + 0.24 * k], [-39.3 + 0.16 * k, -8.27 + 0.24 * k], 0.85 - 0.22 * k, 0.02);
  return stops;
}

// ---- sea wall, boulders ----
const depth = d => d < 9.5 ? 3.9 - 0.42 * d : -0.1 - 0.3 * (d - 9.5); // the slope of boulders: height at a distance from the wall
function wall(G, near) {
  let s = 0; EDGE.forEach((b, i) => { if (!i) return; const a = EDGE[i - 1], l = hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], sea = i > NORTH, rows = sea ? [[4.32, 0], [3.1, 0.06], [1.7, 0.13], [0.6, 0.18], [-1.4, 0.28]] : [[4.32, 0], [2.6, 0.08]], P = (p, y, d) => [p[0] + o[0] * d, y, p[1] + o[1] * d], col = [0x57534b, 0x4a4740, 0x3d3b34, 0x2e302a, 0x24261f];
    G.use(0x6b665b, { sty: STY.fsCope, rough: 0.9 }); G.quad(...P(a, 4.32, 0.07), ...P(b, 4.32, 0.07), ...P(b, 4.86, 0.07), ...P(a, 4.86, 0.07), s, 0, s + l, 0.46); const W = [a, b].map(p => min(ground(...p) + 0.14, 4.93)); G.quad(...P(a, 4.86, 0.07), ...P(b, 4.86, 0.07), ...P(b, W[1], -0.6), ...P(a, W[0], -0.6), s, 0, s + l, 0.6);
    const n = near ? max(1, round(l / 4)) : 1; for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < n; j++) { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = at(j / n), q = at((j + 1) / n), [y1, d1] = rows[k], [y0, d0] = rows[k + 1]; G.use(near ? mix(col[k], col[k + 1], noise(p[0] * 0.3, k * 3, p[1] * 0.3)) : mix(col[k], col[k + 1], 0.5), { sty: STY.fsWall, rough: 0.85 }); G.quad(...P(p, y0, d0), ...P(q, y0, d0), ...P(q, y1, d1), ...P(p, y1, d1), s + l * j / n, y0, s + l * (j + 1) / n, y1); }
    s += l; });
}
function bed(G, near) { // under the boulders; far away it stands for them
  const R = dice(5), S = steps(EDGE.slice(0, NORTH + 2), near ? 6 : 3.4), D = near ? [0, 4, 9.5, 13] : [0, 2.2, 4.6, 7, 9.5, 12.5], drop = near ? 0.75 : 0.05, L = S.map(p => D.map((d, j) => { const w = near || !j ? 0 : 1.1 * (R() - 0.5); return [p[0] - p[3] * (d + w), j === D.length - 1 ? -1.9 : depth(d + w) - drop + (near ? 0 : 0.8 * (R() - 0.5)), p[1] + p[2] * (d + w)]; }));
  for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j + 1 < D.length; j++) { G.use(mix(0x252421, 0x34312c, near ? 0 : R()), { sty: STY.boulder, rough: 0.95 }); const [a, b, c, d] = [L[i][j + 1], L[i + 1][j + 1], L[i + 1][j], L[i][j]]; if (near) G.quad(...a, ...b, ...c, ...d, 0, 0, 3, 3); else { G.tri(...a, ...b, ...c); G.tri(...a, ...c, ...d); } }
}
function rocks(G) {
  const R = dice(17), COL = [0x2f2d29, 0x272623, 0x38352f, 0x2c2b28, 0x413d35]; let k = 0;
  for (const p of steps(EDGE.slice(0, NORTH + 2), 1.28)) for (let d = 0.75; d < 12; d += 1.06) { const t = (R() - 0.5) * 0.8, q = d + (R() - 0.5) * 0.7, y = depth(q), wet = max(0, min(1, (1.9 - y) / 1.6)), big = R() ** 2, r = 0.62 + 0.4 * big, x = p[0] - p[3] * q + p[2] * t, z = p[1] + p[2] * q + p[3] * t; boulder(G, x, y - 0.2 + 0.25 * R(), z, r * (0.9 + 0.35 * R()), r * (0.62 + 0.25 * R()), r, { rot: R() * 6.3, seed: ++k, level: 1, cuts: 7, col: mix(COL[floor(R() * 5)], 0x24261f, wet * 0.75), dent: 0.2 }); }
  for (const p of steps(EDGE.slice(NORTH + 2, 23), 2.1)) if (R() < 0.42) { const q = 0.6 + 2.2 * R(), r = 0.5 + 0.5 * R(); boulder(G, p[0] - p[3] * q, -0.35 + 0.5 * R(), p[1] + p[2] * q, r * 1.2, r * 0.7, r, { rot: R() * 6.3, seed: ++k, level: 1, cuts: 7, col: 0x2d2e28, dent: 0.2 }); }
}

// ---- posts and chain ----
function chain(G, H) {
  const inner = shift(EDGE, -2.55), A = steps(inner.slice(0, 13).reverse(), 4.15), B = steps(shift(EDGE.slice(12, 22), -1.1), 5.4);
  const hang = (P, light) => { let last = null; P.forEach((p, i) => { const [x, z] = p, y = ground(x, z) + 0.1, st = light && i % 3 === 1, turn = Math.atan2(-p[3], p[2]); if (z > 74.5) return;
    if (st) { G.use(C.stone, { sty: STY.concrete, rough: 0.9, seed: i * 7 }); Q(G, x, z, turn); G.lathe(0, 0, [[0.27, y - 0.3], [0.25, y + 0.05], [0.2, y + 0.72], [0.19, y + 0.78], [0.001, y + 0.9]], 4, { a0: PI / 4, a1: PI * 2.25 }); } else { G.use(C.iron, { sty: STY.smooth, rough: 0.85 }); Q(G, x, z, turn); G.box(-0.05, y - 0.3, -0.05, 0.05, y + 0.82, 0.05); G.box(-0.07, y + 0.82, -0.07, 0.07, y + 0.88, 0.07, ''); }
    const top = [x, y + (st ? 0.6 : 0.74), z]; if (last && hypot(x - last[0], z - last[2]) < 7) { H.use(C.chain, { sty: STY.smooth, rough: 0.8 }); Q(H); const n = 7; let a = last; for (let k = 1; k <= n; k++) { const t = k / n, b = [last[0] + (top[0] - last[0]) * t, last[1] + (top[1] - last[1]) * t - 1.24 * t * (1 - t), last[2] + (top[2] - last[2]) * t]; H.tube(...a, ...b, 0.034, 0.034, 4); a = b; } } last = top; }); };
  hang(A, true); hang(B, false);
}
function pillar(G, x, z, y, near) { // of bricks, where the walk begins at the road
  Q(G, x, z, 0.35); G.use(C.brick, { sty: STY.fsBrick, rough: 0.92 }); for (const [w, a, b] of near ? [[0.52, y - 0.5, y + 0.16], [0.45, y + 0.16, y + 1.72], [0.49, y + 1.72, y + 1.8], [0.53, y + 1.8, y + 2.02], [0.48, y + 2.02, y + 2.1], [0.42, y + 2.1, y + 2.18]] : [[0.47, y - 0.5, y + 2.15]]) G.box(-w, a, -w, w, b, w);
}

export default (ctx, near) => {
  const G = ctx.geo(); Q(G); field(G, near); wall(G, near); bed(G, near); if (!near) { pillar(G, 13.4, 76.2, 5, false); pillar(G, 4.4, 80.7, 5.9, false); ctx.put('shore', G); return; }
  ctx.put('shore ground', G); const P = ctx.geo(); Q(P); const stops = paint(P); ctx.put('shore paint', P, { feature: 0.12 });
  const O = ctx.geo(), H = ctx.geo(); for (const [x, z, r, l] of stops) { O.use(0xa5a196, { sty: STY.concrete, rough: 0.9 }); Q(O, x, z, r); const y = ground(x, z); O.box(-l / 2 + 0.42, y - 0.02, -0.07, l / 2 - 0.42, y + 0.12, 0.07); } chain(O, H); pillar(O, 13.4, 76.2, 5, true); pillar(O, 4.4, 80.7, 5.9, true); ctx.put('shore posts', O, { feature: 0.12 }); ctx.put('shore chain', H, { feature: 0.05 });
  const R = ctx.geo(0, 1 << 17); Q(R); rocks(R); ctx.put('shore rocks', R);
};
