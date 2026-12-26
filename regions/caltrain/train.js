import { STY, plain, win } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { A, TURN, bed } from './station.plan.js';

// One of the electric double-deck trains that have run here since 2024: seven cars, 157 m. Shape and paint after six photographs on Commons (CC BY 4.0, CC BY-SA 4.0); lengths, doors and window bands by eye along a side view. No company marks.
// Measures of a car: n = metres back from its front end, y above the rail, z out from its middle.
plain('emuSkin', 'metal', { weather: [0.02, 0.05, 0.02, 0] }); plain('emuLow', 'metal', { joint: [2.6, 0, 0.012, 0.3], weather: [0.10, 0.22, 0.05, 0] });
win('emuGlass', { cell: [1.62, 0.78], open: [0.02, 0.04, 0.98, 0.96], depth: 0.012, panes: [1, 1], bar: [0.03, 0.02], glass: '#0f1315', shine: 0.5, frame: '#0b0d0e', blinds: 0, tilt: 0.002, rough: 0.05, kind: 'metal', weather: [0, 0, 0, 0], lit: 3.12 });
win('emuScreen', { cell: [3, 3], open: [0, 0, 1, 1], depth: 0.01, panes: [1, 1], bar: [0, 0], glass: '#0d1012', shine: 0.6, frame: '#0b0d0e', blinds: 0, tilt: 0.002, rough: 0.04, kind: 'metal', weather: [0, 0, 0, 0], lit: 0 });
const WHITE = 0xc9ccce, RED = 0xb4180f, GREY = 0x474c50, ROOF = 0x7d8285, SILVER = 0x9ba1a4, BLACK = 0x0f1112, CAB = 24.9, MID = 21.42, GAP = 0.32;
const SIDE = [[1.36, 0.38], [1.5, 0.55], [1.5, 1.16], [1.5, 1.24], [1.5, 3.98], [1.44, 4.42], [1.2, 4.70], [0, 4.80]], PAINT = [GREY, GREY, RED, WHITE, RED, RED, ROOF];
const LEVEL = [[0.45, 0.35, 1.44], [0.75, 0.18, 1.5], [1.1, 0.10, 1.5], [1.5, 0.02, 1.5], [1.95, 0.10, 1.5], [2.6, 0.55, 1.5], [3.3, 1.15, 1.5], [3.85, 1.75, 1.5], [4.25, 2.35, 1.46], [4.55, 3.0, 1.36], [4.72, 3.6, 1.16]], ACROSS = [[0, 0], [0.62, 0.06], [1.05, 0.22], [1.26, 0.42], [1.43, 0.85], [1.5, 1.6]], NOSE = 4.6;
const FACE = ['kkwwww', 'kkkwww', 'wllwww', 'wwwrrr', 'ggwrrr', 'ggwrrr', 'ggwrrr', 'ddwrrr', 'sswrrr', 'sswrrr'], INK = { k: BLACK, w: WHITE, r: RED, l: 0x1a1d1f, g: BLACK, d: 0x2a2e31, s: SILVER };

function car(G, near, L, cab) {
  const skin = { sty: STY.emuSkin, rough: 0.46 }, from = cab ? NOSE : 0, side = (n0, y0, n1, y1, z, s) => s > 0 ? G.quad(-n1, y0, z, -n0, y0, z, -n0, y1, z, -n1, y1, z, 0, 0, n1 - n0, y1 - y0) : G.quad(-n0, y0, -z, -n1, y0, -z, -n1, y1, -z, -n0, y1, -z, 0, 0, n1 - n0, y1 - y0), both = (n0, y0, n1, y1, z = 1.507) => { side(n0, y0, n1, y1, z, 1); side(n0, y0, n1, y1, z, -1); };
  for (let i = 1; i < SIDE.length; i++) { const [z0, y0] = SIDE[i - 1], [z1, y1] = SIDE[i], cuts = cab && i < 4 ? [[from, 8.6, WHITE], [8.6, L, PAINT[i - 1]]] : [[from, L, PAINT[i - 1]]]; for (const [a, b, col] of cuts) { G.use(col, col === GREY ? { sty: STY.emuLow, rough: 0.55 } : skin); G.quad(-b, y0, z0, -a, y0, z0, -a, y1, z1, -b, y1, z1, a, y0, b, y1); G.quad(-a, y0, -z0, -b, y0, -z0, -b, y1, -z1, -a, y1, -z1, a, y0, b, y1); } }
  const wall = (n, out) => { G.use(BLACK, skin); for (const s of [1, -1]) for (let i = 1; i < SIDE.length; i++) { const [z0, y0] = SIDE[i - 1], [z1, y1] = SIDE[i], q = [[-n, y0, 0], [-n, y0, s * z0], [-n, y1, s * z1], [-n, y1, 0]]; G.quad(...((s > 0) === out ? [...q].reverse() : q).flat()); } }; wall(L, false); if (!cab) wall(0, true);
  if (cab) {
    const pt = (i, j, s) => { const [y, n0, w] = LEVEL[j], [z, dn] = ACROSS[Math.min(i, 5)]; return [i > 5 ? -NOSE : -(n0 + dn), y, s * z * w / 1.5]; };
    for (const s of [1, -1]) for (let j = 0; j < 10; j++) for (let i = 0; i < 6; i++) { const k = FACE[j][i], q = [pt(i, j, s), pt(i + 1, j, s), pt(i + 1, j + 1, s), pt(i, j + 1, s)]; G.use(INK[k], k === 'g' ? { sty: STY.emuScreen, rough: 0.05 } : skin); G.quad(...(s > 0 ? [...q].reverse() : q).flat()); }
    G.use(ROOF, skin); for (let i = 0; i < 6; i++) G.quad(...pt(i, 10, 1), ...pt(i + 1, 10, 1), ...pt(i + 1, 10, -1), ...pt(i, 10, -1)); G.use(BLACK, skin); for (let i = 0; i < 6; i++) G.quad(...pt(i, 0, -1), ...pt(i + 1, 0, -1), ...pt(i + 1, 0, 1), ...pt(i, 0, 1));
    G.use(RED, skin); G.tri(-7.6, 3.985, 1.505, -NOSE, 1.83, 1.505, -NOSE, 3.985, 1.505); G.tri(-NOSE, 3.985, -1.505, -NOSE, 1.83, -1.505, -7.6, 3.985, -1.505);
    G.use(BLACK, { sty: STY.emuScreen, rough: 0.05 }); G.quad(-5.55, 2.38, 1.512, -3.35, 2.52, 1.512, -4.1, 3.22, 1.512, -5.55, 3.22, 1.512); G.quad(-3.35, 2.52, -1.512, -5.55, 2.38, -1.512, -5.55, 3.22, -1.512, -4.1, 3.22, -1.512);
  }
  const doors = cab ? [11.6, 20.7] : [1.9, 17.9], up = cab ? [11.4, 21.12] : [3.2, 17.78], low = cab ? [13.75, 20.23] : [4.1, 17.06];
  G.use(BLACK, { sty: STY.emuGlass, rough: 0.05 }); both(up[0], 3.02, up[1], 3.80); both(low[0], 1.36, low[1], 2.14);
  if (!near) return;
  for (const n of doors) { G.use(0x8b9093, skin); both(n, 0.56, n + 1.5, 2.86, 1.510); G.use(0xb9bdbf, skin); for (const e of [0.05, 0.775]) both(n + e, 0.6, n + e + 0.675, 2.82, 1.515); G.use(BLACK, { sty: STY.emuGlass, rough: 0.05 }); for (const e of [0.2, 0.925]) both(n + e, 1.0, n + e + 0.375, 2.6, 1.520); }
  G.use(BLACK, { sty: STY.emuGlass, rough: 0.05 }); for (const n of cab ? [8.5] : [0.75, 20.1]) both(n, 2.0, n + 0.62, 2.85); if (cab) { G.use(0xa9adaf, skin); for (const [a, b, c, d] of [[7.9, 1.25, 9.7, 1.29], [7.9, 3.25, 9.7, 3.29], [7.9, 1.29, 7.94, 3.25], [9.66, 1.29, 9.7, 3.25]]) both(a, b, c, d, 1.508); G.use(0xfff2d8, { sty: STY.glow }); for (const z of [0.72, 0.92]) for (const s of [1, -1]) G.cbox(-0.12, 1.33, s * z, 0.05, 0.07, 0.07); }
  // bogies and boxes under the floor, machines on the roof
  G.use(0x24282a, { sty: STY.smooth, rough: 0.7 }); for (const n of [cab ? 5.6 : 3.1, L - 3.1]) { G.box(-n - 1.75, 0.22, -1.22, -n + 1.75, 0.62, 1.22, 't'); for (const e of [-1.25, 1.25]) for (const z of [-0.78, 0.66]) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, b = (i + 1) / 12 * 2 * Math.PI, X = -n + e, r = 0.43, p = t => [X + r * Math.cos(t), 0.43 + r * Math.sin(t)]; G.quad(...p(a), z + 0.12, ...p(a), z, ...p(b), z, ...p(b), z + 0.12); G.tri(X, 0.43, z + 0.12, ...p(a), z + 0.12, ...p(b), z + 0.12); G.tri(X, 0.43, z, ...p(b), z, ...p(a), z); } } G.box(-L / 2 - 3.4, 0.2, -1.2, -L / 2 + 3.4, 0.5, 1.2, 't');
  G.use(0x3b4043, { sty: STY.smooth, rough: 0.6 }); for (const [a, b] of cab ? [[6.3, 9.6], [L - 2.4, L - 0.5]] : [[0.5, 2.6], [L - 2.6, L - 0.5]]) G.box(-b, 4.66, -0.92, -a, 5.0, 0.92, 'b');
}

// k: how it stands: track (metres across from Townsend Street), and where its end by the hall lies.
export function train(ctx, near, { t, s }) {
  const G = ctx.geo(), W = ctx.thin(), P = frame(A[0], A[1], TURN), rail = u => bed(u, t) + 0.215; let u = s;
  for (let i = 0; i < 7; i++) { const cab = i === 0 || i === 6, L = cab ? CAB : MID, front = i === 0; P(G, front ? u : u + L, t, front ? Math.PI : 0, rail(u + L / 2)); car(G, near, L, cab); if (i < 6) { P(G, u + L, t, 0, rail(u + L)); G.use(BLACK, { sty: STY.smooth, rough: 0.8 }); G.box(-0.05, 0.9, -1.15, GAP + 0.05, 4.35, 1.15, 'lr'); }
    if (i === 1 || i === 5) { P(G); const y = rail(u) + 4.9, c = P.w(u + L - 3.2, 0, t), q = (e, h, z) => { const w = P.w(u + L - 3.2 + e, 0, t + z); return [w[0], y + h, w[2]]; }; W.use(0x2b2f31); for (const z of [-0.45, 0.45]) W.seg(...q(0.9, 0, z), ...q(-0.7, 0.75, z), 0.028).seg(...q(-0.7, 0.75, z), ...q(0.5, 1.55, z), 0.022); for (const e of [0.36, 0.64]) W.seg(...q(e, 1.58, -0.8), ...q(e, 1.58, 0.8), 0.025); }
    u += L + GAP; }
  ctx.put('train', G); if (near) ctx.wires('pantographs', W, { round: true });
}
