import { letters, width } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { C, PI, atan2, cos, edge, hypot, railing, rad, sin } from './plaza-kit.js';
import { BENCHES, BOARDS, CENTRE, CURVED, FLAT, STAIRS, STATUE, TURN, W } from './plaza-lines.js';
import figure from './plaza-strauss.js';

// Things of the visitor plaza: two open shelters beside the toll plaza, seats of concrete, long benches, bollards along the street, boards, the statue of the bridge's chief engineer.
// Places, sizes and heights: laser scan of 2023; seats and bollards also seen on a photograph of the bridge district. What the shelters and benches are made of is guessed (notes.md).
export function flatShelter(ctx, near) { // roof on four posts, low walls round the seats, open to the road
  const G = ctx.geo(), H = frame(...FLAT, TURN), y = 55, out = d => [[-3.4 - d, 2.7 + d], [3.4 + d, 2.7 + d], [3.4 + d, -2.7 - d], [-3.4 - d, -2.7 - d]]; H(G);
  edge(G, out, 57.12, 57.68, near); G.use(C.tan, { sty: STY.roof, rough: 0.95 }); G.cap2(out(-0.09), 57.64); G.use(C.beige, { sty: STY.concrete, rough: 0.9, ao: 0.75 }); G.cap2(out(near ? 0 : -0.01), 57.13, false);
  G.use(C.red, { sty: STY.metal, rough: 0.55 }); for (const x of [-3, 2.85]) for (const z of [-2.35, 2.2]) G.box(x - 0.08, y - 1, z - 0.08, x + 0.08, 57.15, z + 0.08, 'bt');
  G.use(C.beige, { sty: STY.concrete, rough: 0.9, seed: 4 }); for (const [a, b, c, d] of [[-2.92, -2.42, 2.77, -2.28], [-3.07, -2.27, -2.93, 2.12], [2.78, -2.27, 2.92, 2.12], [-2.92, 2.13, -0.9, 2.27], [0.9, 2.13, 2.77, 2.27]]) G.box(a, y - 1, b, c, 55.95, d);
  G.use(0x6d5138, { sty: STY.timber, rough: 0.8 }); G.box(-2.6, 55.4, -2.27, 2.5, 55.47, -1.8); G.use(C.slab, { sty: STY.concrete, rough: 0.9 }); for (const x of [-2.2, 0, 2.1]) G.box(x - 0.08, y - 0.5, -2.2, x + 0.08, 55.4, -1.9, 'bt');
  ctx.put('shelter', G); ctx.glow(H.w(0, 57.05, 0), { cd: 40, tone: 0, reach: 6 });
}

const BOW = [[-2.72, 57.47], [-2.2, 57.6], [-1.75, 57.88], [-1.3, 58.08], [-0.9, 58.27], [-0.4, 58.44], [0.05, 58.57], [0.5, 58.66], [0.95, 58.75], [1.4, 58.81], [1.85, 58.87], [2.3, 58.9]];
export function curvedShelter(ctx, near) { // glazed roof on six bent ribs, rising to the road
  const G = ctx.geo(), T = ctx.thin(), H = frame(...CURVED, TURN), y = 55, X = [-5.15, -3.09, -1.03, 1.03, 3.09, 5.15], Q = near ? BOW : BOW.filter((_, i) => i % 2 === 0 || i === 11); H(G);
  // glass seen from above and from below
  for (let i = 0; i + 1 < Q.length; i++) { const [a, p] = Q[i], [b, q] = Q[i + 1]; for (let k = 0; k < 5; k++) { G.use(0x7f9295, { sty: STY.glass, rough: 0.15 }); G.quad(X[k + 1], p, a, X[k], p, a, X[k], q, b, X[k + 1], q, b); G.use(0x9fb0b0, { sty: STY.smooth, rough: 0.4 }); G.quad(X[k], p - 0.03, a, X[k + 1], p - 0.03, a, X[k + 1], q - 0.03, b, X[k], q - 0.03, b); } }
  T.use(C.red); X.forEach((x, i) => { T.path(Q.map(([z, h]) => H.w(x, h - 0.07, z)), 0.045); if (i % 2 === 0 || i === 5) { T.seg(...H.w(x, y - 0.5, -1.55), ...H.w(x, 57.95, -1.55), 0.06); T.seg(...H.w(x, y - 0.5, 0.5), ...H.w(x, 58.6, 0.5), 0.06); if (near) T.seg(...H.w(x, 57.3, 0.5), ...H.w(x, 58.7, 1.5), 0.03); } });
  for (const [z, h] of [Q[0], Q.at(-1)]) T.seg(...H.w(X[0], h - 0.05, z), ...H.w(X[5], h - 0.05, z), 0.04); if (near) for (const [z, h] of [BOW[4], BOW[7]]) T.seg(...H.w(X[0], h - 0.05, z), ...H.w(X[5], h - 0.05, z), 0.025);
  G.use(C.steel, { sty: STY.glass, rough: 0.15 }); for (const [a, b] of [[-5.1, -3.14], [-3.04, 3.04], [3.14, 5.1]]) G.box(a, 55.25, -1.57, b, 57.1, -1.53, ''); G.use(0x6d5138, { sty: STY.timber, rough: 0.8 }); G.box(-3, 55.42, -1.45, 3, 55.49, -1.02); G.use(C.red, { sty: STY.metal, rough: 0.55 }); for (const x of [-2.7, 0, 2.7]) G.box(x - 0.04, y - 0.5, -1.4, x + 0.04, 55.42, -1.06, 'bt');
  ctx.put('shelter', G); ctx.wires('ribs', T, { round: true }); ctx.glow(H.w(-2, 58.1, 0), { cd: 30, tone: 0, reach: 6 }); ctx.glow(H.w(2.5, 58.1, 0), { cd: 30, tone: 0, reach: 6 });
}

// Red fronts on the risers of the stairs (the stairs themselves: ground.js), a welcome in many languages on them, three railings. Of the real words only those in Latin letters are here.
const WORDS = { 0: 'WELCOME', 4: 'BIENVENIDO', 5: 'WILLKOMMEN', 7: 'BIENVENUE', 9: 'BENVENUTI', 12: 'WELCOME', 14: 'BIENVENIDO', 16: 'WILLKOMMEN', 18: 'BIENVENUE', 20: 'BENVENUTI' };
function stairs(ctx, near, G, L) {
  const T = ctx.thin(), hw = STAIRS.wide / 2; let count = 0;
  for (const [i, j, n] of [[2, 3, STAIRS.n[1]], [0, 1, STAIRS.n[0]]]) {
    const [a, b] = [STAIRS.at[i], STAIRS.at[j]], l = hypot(b[0] - a[0], b[1] - a[1]), F = frame(...a, atan2(a[0] - b[0], a[1] - b[1])), h = (STAIRS.y[j] - STAIRS.y[i]) / n; F(G); G.use(C.red, { sty: STY.concrete, rough: 0.7 }); // z points down the stairs, x to the right for somebody who looks up
    for (let k = 0; k < n; k++) {
      const z = -l * k / n + 0.006, y = STAIRS.y[i] + h * k, w = WORDS[count + n - 1 - k]; G.quad(-hw + 0.02, y + 0.012, z, hw - 0.02, y + 0.012, z, hw - 0.02, y + h - 0.042, z, -hw + 0.02, y + h - 0.042, z);
      if (near && w) { F(L); L.use(0xdcd8cd, { sty: STY.concrete, rough: 0.8 }); letters(L, w, k % 2 ? 0.75 : -0.8, y + 0.026, z + 0.003, 0.066, { t: 0.15, d: 0.002, gap: 0.2 }); }
    }
    count += n;
    for (const x of [-hw + 0.05, 0, hw - 0.05]) {
      const m = near ? 3 : 1, s = h * 0.6, Q = [[0.32, STAIRS.y[i]], [0, STAIRS.y[i] + s]]; for (let q = 1; q <= m; q++) Q.push([-l * q / m, STAIRS.y[i] + s + (STAIRS.y[j] - STAIRS.y[i] - s) * q / m]);
      if (j === 3) Q.push([-l - 0.4, STAIRS.y[3]]); railing(T, Q.map(([z, y]) => F.w(x, y, z)), 0.98, near ? 0.16 : 0);
    }
  }
  ctx.wires('railings', T, { round: true });
}

// The statue on its round step: plates of bronze round it, a light let into its top (place, size and height: scan; the rest: photographs).
function statue(ctx, near, G, L) {
  const { at, face, top } = STATUE, S = frame(...at, PI - face * rad), n = near ? 56 : 20, on = (g, r, a) => S(g, r * sin(a), r * cos(a), a);
  H0(G); G.use(0x6b6a66, { sty: STY.concrete, rough: 0.7 }); G.lathe(...at, [[1.2, top - 0.04], [1.23, top - 0.04], [1.23, top - 0.008], [1.222, top], [0, top]], n); G.use(0x5f4d35, { sty: STY.metal, rough: 0.5 }); G.lathe(...at, [[1.205, 49], [1.205, top - 0.035]], n);
  S(G); G.use(0x4b4235, { sty: STY.gpBronze, rough: 0.5 }); G.box(-0.36, top - 0.02, -0.33, 0.36, top + 0.08, 0.33); S(G, 0, 0, 0, top + 0.08); figure(G, near);
  const p = S.w(0, top, 0.8); H0(G); G.use(0xf3dfb4, { sty: STY.smooth, rough: 0.4, ex: 170 }); G.lathe(p[0], p[2], [[0.11, top + 0.004], [0, top + 0.004]], near ? 16 : 5); ctx.glow(S.w(0, top + 0.1, 0.8), { cd: 34, tone: 0, reach: 4.5 });
  if (!near) return; G.use(C.steel, { sty: STY.metal, rough: 0.35 }); G.lathe(p[0], p[2], [[0.145, top], [0.14, top + 0.008], [0.11, top + 0.009]], 16); G.use(0x2c2419, { sty: STY.metal, rough: 0.6 }); for (let k = 0; k < 8; k++) { on(G, 1.205, (22.5 + 45 * k) * rad); G.box(-0.004, 49.2, -0.02, 0.004, top - 0.04, 0.002, 'btk'); }
  for (const [text, y, h] of [['JOSEPH STRAUSS LEGACY CIRCLE', 49.6, 0.05], ['CHIEF ENGINEER OF THE GOLDEN GATE BRIDGE', 49.52, 0.03]]) { L.use(0xb79a68, { sty: STY.metal, rough: 0.35 }); let u = -width(text, h, 0.22) / 2; for (const c of text) { const w = c === ' ' ? 0.42 * h : width(c, h, 0.22) + 0.22 * h; if (c !== ' ') { on(L, 1.205, (u + w / 2) / 1.205); letters(L, c, 0, y, 0.004, h, { t: 0.15, d: 0.003 }); } u += w; } }
}

// Boards about the bridge: a red frame with a printed panel that looks to the plaza (places and heights: scan; what is on them: guessed). Strips of light along the foot of the planters (photograph of 2013).
const PRINT = [[0x2d4a60, 0x8c7a5c], [0x6d7a78, 0x34424a], [0x8a4a35, 0x51636b], [0x3c5a50, 0x9b8f78]], GLOW = [[[-54.735, 17.3, 49.15], [-54.735, 27.8, 49.31], 0], [[-54.7, 17.215, 49.15], [-46.05, 17.215, 49.22], 1], [[-37.15, 16.915, 49.24], [-14.9, 16.915, 49.58], 1]];
function boards(ctx, near, G) {
  const B = frame(...CENTRE, TURN); B(G); let k = 0;
  for (const [u0, u1, v, foot, top, n] of BOARDS) for (let i = 0; i < n; i++, k++) {
    const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, w = b - a, low = top - (n > 1 ? 1.55 : 1.05), h = top - 0.02 - low, [c, d] = PRINT[k % 4], flat = (x0, x1, y0, y1, col, e) => { G.use(col, { sty: STY.smooth, rough: 0.35 }); G.quad(x1, y0, v - 0.02 - e, x0, y0, v - 0.02 - e, x0, y1, v - 0.02 - e, x1, y1, v - 0.02 - e); };
    G.use(C.red, { sty: STY.metal, rough: 0.55 }); if (near) for (const x of i + 1 === n ? [a + 0.03, b - 0.03] : [a + 0.03]) G.box(x - 0.03, foot - 0.4, v - 0.035, x + 0.03, top, v + 0.035, 'b'); else for (const x of [a + 0.03, b - 0.03]) G.box(x - 0.03, foot - 0.4, v - 0.03, x + 0.03, low, v + 0.03, 'bt');
    G.box(a + (near ? 0.06 : 0), low, v - 0.02, b - (near ? 0.06 : 0), top - (near ? 0.02 : 0), v + 0.02, 'k'); flat(a + 0.06, b - 0.06, low, top - 0.02, 0xc9c5b8, 0); if (!near) continue;
    flat(a + 0.06, b - 0.06, top - 0.02 - h * 0.14, top - 0.02, C.orange, 0.005); flat(a + 0.1, a + w * 0.58, low + h * 0.34, low + h * 0.8, c, 0.005); flat(a + w * 0.62, b - 0.1, low + h * 0.5, low + h * 0.8, d, 0.005);
    for (let q = 0; q < 6; q++) { const l = q < 3 ? [0.62, 0.9, 0.42 - 0.08 * q] : [0.1, 0.55, 0.24 - 0.06 * (q - 3)]; flat(a + w * l[0], a + w * l[1], low + h * l[2], low + h * (l[2] + 0.018), 0x5a5953, 0.005); }
  }
  G.use(0xa67838, { sty: STY.smooth, rough: 0.5, ex: 80 }); const lo = 0.065, hi = 0.09;
  for (const [[x, z, y], [q, r, s], ahead] of GLOW) { if (ahead) G.quad(x, y + lo, z, q, s + lo, r, q, s + hi, r, x, y + hi, z); else G.quad(q, s + lo, r, x, y + lo, z, x, y + hi, z, q, s + hi, r); for (const t of [0.2, 0.5, 0.8]) ctx.glow(B.w(x + (q - x) * t + (ahead ? 0 : 0.25), y + (s - y) * t + 0.12, z + (r - z) * t + (ahead ? 0.25 : 0)), { cd: 5, tone: [1.5, 0.95, 0.45], reach: 3 }); }
}

export function things(ctx, near) {
  const G = ctx.geo(), box = (c, hx, hz, y0, y1) => { frame(...c, TURN)(G); near ? G.loft([[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]], y0, [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]], y1 - 0.03).loft([[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]], y1 - 0.03, [[0.03 - hx, hz - 0.03], [hx - 0.03, hz - 0.03], [hx - 0.03, 0.03 - hz], [0.03 - hx, 0.03 - hz]], y1).cap2([[0.03 - hx, hz - 0.03], [hx - 0.03, hz - 0.03], [hx - 0.03, 0.03 - hz], [0.03 - hx, 0.03 - hz]], y1) : G.box(-hx, y0, -hz, hx, y1, hz); };
  G.use(C.slab, { sty: STY.concrete, rough: 0.92, seed: 9 }); for (const [x, z, y] of [[-4899.6, -652.8, 50.24], [-4896.4, -649.1, 50.21], [-4893.6, -645.8, 50.22], [-4890.6, -642.2, 50.27]]) box([x, z], 1.02, 0.95, 49.3, y);
  for (const [x, z, y] of BENCHES) { G.use(C.slab, { sty: STY.concrete, rough: 0.92, seed: 9 }); box([x, z], 1.85, 0.36, 49, y - 0.09); G.use(0x755a40, { sty: STY.timber, rough: 0.8 }); frame(x, z, TURN)(G); G.box(-1.95, y - 0.085, -0.5, 1.95, y, 0.5); }
  G.use(0xa49f90, { sty: STY.concrete, rough: 0.9 }); for (let i = 0; i < 6; i++) { const [x, z] = W(CENTRE, 9.9, 17.5 + 2.12 * i); H0(G); G.lathe(x, z, [[0.27, 49.3], [0.27, 49.62], [0.17, 50.55], [0.15, 50.6], [0, 50.61]], near ? 16 : 6); }
  const L = near ? ctx.geo() : null; stairs(ctx, near, G, L); statue(ctx, near, G, L); boards(ctx, near, G); ctx.put('plaza', G); if (L) ctx.put('words', L, { feature: 0.02 });
}
const H0 = G => G.at(0, 0, 0, 0);
