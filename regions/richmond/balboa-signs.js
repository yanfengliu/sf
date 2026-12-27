import { STY, ribbon, arc } from '../../src/world/assets/landmarks/kit.js';
import { GAS, aim, paint, flat, fan, gas, beside, block, board } from './signs.js';

// The signs of the Balboa Theatre: poster cases, the wedge of the marquee over the sidewalk, the blade with its six letters and the steel that holds it. What marquee and posters announce is invented.
export const MAROON = 0x86352f; const IVORY = 0xdcd0b0, RUST = 0x74372f, HALF = Math.PI / 2, both = f => { f(1); f(-1); };

const POSTER = [[0x2d4a5e, 0xd8b26a, 0xc9c3b2], [0x7a2b24, 0xe0c9a0, 0x2a2624], [0x37503c, 0xd98f4a, 0xe2dac4], [0x54365c, 0xc9b9d0, 0xd9a24e], [0x20364f, 0xb8c9cf, 0xc2553c], [0xb98a3c, 0x39271f, 0xe6dcc2]];
export function poster(T, x, y, z, w, h, i) {
  const { G, D, near } = T, [a, b, c] = POSTER[i % 6]; paint(G, 0x9a958a, { rough: 0.5 }); G.box(x - w / 2, y, z, x + w / 2, y + h, z + 0.07, 'k'); paint(G, a, { ex: 96, rough: 0.3 }); flat(G, x - w / 2 + 0.05, y + 0.05, x + w / 2 - 0.05, y + h - 0.05, z + 0.074); if (!near) return;
  const m = w / 2 - 0.1, k = i % 3; paint(D, b, { ex: 104, rough: 0.3 });
  fan(D, k === 0 ? [[x - m, y + 0.36], [x + m * 0.2, y + 0.3], [x + m, y + 0.52], [x + m * 0.4, y + h * 0.72], [x - m * 0.5, y + h * 0.66]] : k === 1 ? [[x, y + 0.34], [x + m * 0.8, y + h * 0.5], [x, y + h * 0.8], [x - m * 0.8, y + h * 0.5]] : Array.from({ length: 14 }, (_, j) => { const t = j / 14 * Math.PI * 2; return [x + Math.cos(t) * m * 0.72, y + h * 0.56 + Math.sin(t) * m * 0.72]; }), z + 0.078);
  paint(D, c, { ex: 104, rough: 0.3 }); for (const [p, q, l] of [[0.14, 0.05, 0.9], [0.22, 0.07, 0.7], [h - 0.17, 0.05, 0.8]]) flat(D, x - m * l, y + p, x + m * l, y + p + q, z + 0.08);
}

// ---- the marquee ----
const LOW = 58.5, HIGH = 60.26, ROWS = [[59.56, 60.0], [59.09, 59.5], [58.65, 59.03]], TURN = 0.7395, LONG = 4.6;
const SHOWS = { 1: ['NIGHT FERRY TO ZIRA', 'MR PELICAN RETURNS', 'CLASSICS EVERY THURS'], [-1]: ['MR PELICAN RETURNS', 'THE LAST FOGHORN', 'MATINEE SAT 11 AM'] };
export function marquee(T) {
  const { G, D, M, W, near } = T; both(s => {
    // one side: x from the point to the wall, on the west side mirrored
    aim(T, s * 0.325, 0, 14.8, s * TURN); const x = v => s * v, span = (a, b) => s > 0 ? [a, b] : [-b, -a], [a, b] = span(0, LONG), [c, d] = span(0.12, 4.42);
    paint(G, MAROON, { ex: 26, rough: 0.5 }); flat(G, a, LOW, b, HIGH, 0); board(T, c, d, ROWS, SHOWS[s], 0.012, { seams: [0.46, 1.09, 1.71, 2.33, 2.95, 3.57, 4.1].map(x) }); paint(G, MAROON, { ex: 26, rough: 0.5 }); for (const y of [LOW, HIGH - 0.03]) G.box(a, y, 0, b, y + 0.03, 0.07, 'k');
    for (const y of [60.09, 60.18, 58.55]) gas(T, span(0.05, 4.4).map(v => [v, y]), 0.05, GAS.red, { r: 0.013, wide: near ? 2 : 2.6 });
    if (near) for (const y of [60.05, 58.51]) gas(T, Array.from({ length: 13 }, (_, i) => [x(4.12 + i * 0.022), y + (i % 4 === 1 || i % 4 === 2 ? 0.17 : 0)]), 0.07, GAS.red, { r: 0.007, wide: 0 });
    // its end at the wall: a pilaster that bends over the sign, with tubes along it
    const end = [[4.62, LOW - 0.02], ...arc(4.4, 60.32, 0.22, 0.22, 0, 90, near ? 7 : 3), [4.2, 60.54]].map(([p, y]) => [x(p), y]); paint(G, MAROON, { ex: 18, rough: 0.5 }); ribbon(G, end, 0.24, 0.09, 0.36, { back: true });
    for (const o of near ? [-0.05, 0, 0.05] : [0]) gas(T, beside(end, o), 0.11, o ? GAS.green : GAS.white, { r: 0.01, wide: o || !near ? 2.4 : 0, ex: 150 });
  }); aim(T);
  // deck, back of the boards, soffit with its ribs and tubes
  const E = [3.725, 11.7]; paint(G, 0x8f8b84, { rough: 0.9 }); G.tri(-E[0], 59.68, 11.33, 0, 59.68, 15.1, E[0], 59.68, 11.33); paint(G, 0x7d6f66, { rough: 0.7 }); G.wall(0.1, 14.72, 3.5, 11.6, 59.6, HIGH); G.wall(-3.5, 11.6, -0.1, 14.72, 59.6, HIGH); G.wall(3.5, 11.6, 0.1, 14.72, 59.6, HIGH); G.wall(-0.1, 14.72, -3.5, 11.6, 59.6, HIGH);
  paint(G, MAROON, { rough: 0.5 }); G.quad(0.325, HIGH, 14.8, E[0], HIGH, E[1], 3.5, HIGH, 11.6, 0.1, HIGH, 14.72); G.quad(-E[0], HIGH, E[1], -0.325, HIGH, 14.8, -0.1, HIGH, 14.72, -3.5, HIGH, 11.6); paint(G, 0xd9cca9, { rough: 0.8, ex: 16 }); G.tri(-E[0], LOW, 11.33, E[0], LOW, 11.33, 0, LOW, 15.1);
  for (let k = 1; k <= (near ? 9 : 3); k++) both(s => {
    const o = near ? k * 0.27 : k * 0.8, l = LONG - o * 1.95, g = near ? D : G; if (l < 0.4) return; g.at(s * 0.02, 0, 14.95 - o * 1.35, s * TURN); const [a, b] = s > 0 ? [0, l] : [-l, 0], m = (a + b) / 2, h = Math.min(0.62, l * 0.2);
    paint(g, k % 2 ? 0xd9cca9 : 0xcbbd97, { rough: 0.8, ex: 16 }); g.box(a, LOW - 0.08, -0.07, b, LOW, 0.07, 't'); if (near && k % 3) { paint(g, 0xe8dcb0, { rough: 0.3, ex: 190 }); for (const q of l > 2 ? [m - l * 0.24, m + l * 0.24] : [m]) g.box(q - h, LOW - 0.05, 0.1, q + h, LOW - 0.02, 0.13, 't'); } g.at();
  });
  // the point: ribs with tubes, a tongue that bends over the top and one below
  const Z = 14.74, seg = near ? 24 : 10; paint(G, MAROON, { ex: 20, rough: 0.5 }); G.lathe(0, Z, [[0.29, LOW - 0.05], [0.29, 60.28]], seg); G.lathe(0, Z, [[0.29, 60.28], [0, 60.28]], seg);
  for (let i = 0; i < 8; i++) {
    const y = 58.74 + i * 0.172; paint(G, IVORY, { rough: 0.5, ex: 30 }); G.lathe(0, Z, near ? [[0.29, y], [0.355, y + 0.02], [0.372, y + 0.05], [0.355, y + 0.08], [0.29, y + 0.1]] : [[0.3, y], [0.36, y + 0.05], [0.3, y + 0.1]], seg, { smooth: near });
    if (near) { paint(D, GAS.red, { rough: 0.2, ex: 205 }); D.lathe(0, Z, [[0.385, y + 0.038], [0.401, y + 0.05], [0.385, y + 0.062]], 28, { smooth: true }); } paint(M, GAS.red, { rough: 0.4, ex: 180 }); M.lathe(0, Z, [[0.378, y + 0.03], [0.378, y + 0.07]], near ? 14 : 10);
  }
  both(u => {
    const P = (u > 0 ? [[-0.36, 60.02], ...arc(-0.12, 60.28, 0.24, 0.24, 180, 90, 6), [0.72, 60.52]] : [[-0.36, 58.72], ...arc(-0.12, 58.54, 0.24, 0.24, 180, 270, 6), [0.5, 58.3]]).map(([p, y]) => [p - Z, y]); aim(T, 0.17, 0, 0, HALF); paint(G, IVORY, { rough: 0.5, ex: 34 }); ribbon(G, P, 0.13, 0, 0.34, { back: true }); aim(T);
    if (!near) { paint(G, GAS.aqua, { ex: 170 }); G.box(-0.17, u > 0 ? 60.05 : 58.35, Z + 0.43, 0.17, u > 0 ? 60.4 : 58.7, Z + 0.44, 'k'); return; }
    const O = beside(P, u * 0.085), out = i => [O[i][1], -O[i][0]]; for (const [q, c] of [[-0.11, GAS.aqua], [0, GAS.white], [0.11, GAS.aqua]]) { paint(D, c, { rough: 0.2, ex: 190 }); for (let i = 0; i + 1 < P.length; i++) D.tube(q, ...out(i), q, ...out(i + 1), 0.011, 0.011, 5); }
  });
  if (!near) return; W.use(RUST, 0.8); both(s => { W.seg(s * 2.99, 62.49, 11.4, s * 1.6, HIGH, 13.45, 0.022); W.seg(s * 2.6, 61.6, 11.4, s * 2.6, HIGH, 12.6, 0.012); });
}

// ---- the blade ----
export function blade(T) {
  const { G, D, W, near } = T, H = 0.255, n = near ? 6 : 2;
  const plan = (z0, z1, h) => { const r = 0.23, P = [[-h, z0]]; for (let i = 0; i <= n; i++) { const a = Math.PI - HALF * i / n; P.push([-h + r + Math.cos(a) * r, z1 - r + Math.sin(a) * r]); } for (let i = 0; i <= n; i++) { const a = HALF * (1 - i / n); P.push([h - r + Math.cos(a) * r, z1 - r + Math.sin(a) * r]); } P.push([h, z0]); return P; };
  const body = (c, z0, z1, y0, y1, h, ex) => { const P = plan(z0, z1, h); paint(G, c, { ex, rough: 0.42 }); G.prism(P, y0, y1, { roofSty: STY.thSheet }); paint(G, c, { rough: 0.6 }); for (let i = 1; i + 1 < P.length; i++) G.tri(P[0][0], y0, P[0][1], P[i + 1][0], y0, P[i + 1][1], P[i][0], y0, P[i][1]); };
  body(MAROON, 11.9, 12.95, 61.62, 68.42, H, 16); body(MAROON, 11.62, 12.95, 61.36, 61.62, H, 16); body(MAROON, 11.72, 12.92, 60.98, 61.36, H - 0.03, 8); for (const y of [68.1, 68.23, 68.36]) body(IVORY, 11.9, 12.975, y, y + 0.075, H + 0.022, 26); for (const [a, b, y] of [[11.68, 12.97, 61.25], [11.8, 12.93, 61.12], [12.0, 12.8, 60.98]]) body(IVORY, a, b, y, y + 0.075, H + 0.022, 26);
  both(s => { aim(T, s * H, 0, 0, s * HALF); [...'BALBOA'].forEach((c, i) => block(T, c, -s * 12.335, 66.97 - i * 1.056, 0, 1, { face: IVORY, tube: GAS.rose, ex: 62 })); if (near) { paint(D, 0xb9b3a4, { rough: 0.2 }); ribbon(D, [[-s * 12.71, 64.9], [-s * 12.71, 67.95]], 0.018, 0.05, 0.018); } }); aim(T);
  // the steel behind it: posts, arms to the wall, the trestle on the roof, a rail round the top
  if (!near) { G.use(RUST, { sty: STY.dark, rough: 0.8 }); both(s => { const x = s * 0.19; for (const q of [[x, 63.5, 7.6, x, 68.45, 10.9], [x, 63.7, 10.55, x, 68.2, 10.75], [x, 68.4, 10.9, x, 68.6, 11.9], [x, 67.15, 9.95, x, 67.15, 11.9], [s * 0.25, 67.1, 10.55, s * 1.85, 63.7, 10.4]]) G.beam(...q, 0.045, 0.045); }); return; }
  W.use(RUST, 0.8); const S = (...a) => W.seg(...a); both(s => {
    const x = s * 0.19; for (const [y0, z0, y1, z1, r] of [[61.4, 11.78, 68.66, 11.78, 0.035], [63.5, 7.6, 66.85, 9.65, 0.045], [66.85, 9.65, 68.45, 10.9, 0.045], [68.45, 10.9, 68.66, 11.8, 0.04], [63.7, 10.55, 68.25, 10.7, 0.04], [63.6, 9.6, 66.85, 9.65, 0.035], [65.42, 8.85, 65.42, 11.9, 0.035], [67.15, 9.9, 67.15, 11.9, 0.035], [65.42, 8.9, 67.15, 10.62, 0.022], [67.15, 9.9, 65.42, 10.6, 0.022], [65.5, 10.65, 67.15, 11.78, 0.022], [67.15, 10.7, 68.55, 11.78, 0.022]]) S(x, y0, z0, x, y1, z1, r);
    S(s * 0.25, 67.15, 10.6, s * 1.85, 63.72, 10.4, 0.035); S(s * 0.2, 65.5, 9.1, s * 1.95, 64.75, 10.95, 0.03); for (const y of [61.9, 62.75, 63.9, 65.1]) { S(x, y, 11.36, x, y, 11.9, 0.028); S(x, y - 0.34, 11.36, x, y, 11.75, 0.016); }
    const e = s * 0.36; S(e, 68.45, 11.85, e, 68.78, 11.85, 0.018); S(e, 68.45, 13.02, e, 68.78, 13.02, 0.018); S(e, 68.78, 11.85, e, 68.78, 13.02, 0.018);
  });
  for (const z of [11.85, 13.02]) S(-0.36, 68.78, z, 0.36, 68.78, z, 0.018); for (let y = 61.9; y < 68.6; y += 0.42) S(-0.19, y, 11.78, 0.19, y, 11.78, 0.012); for (const [y, z] of [[63.6, 9.6], [65.42, 8.85], [66.85, 9.65], [67.15, 10.65], [68.45, 10.9]]) S(-0.19, y, z, 0.19, y, z, 0.03);
}
