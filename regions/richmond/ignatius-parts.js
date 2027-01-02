import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win, mould, annulus, dentils, slope, head, pane } from '../../src/world/assets/landmarks/kit.js';
import { net, stamp, once, squares, acanthus, ionicCapital, ionicBlock, corinthianCapital, atticBase, baluster, tint } from './kit.js';

// St. Ignatius Church: axes, surfaces, colours, heights and the parts that repeat.
// Drawn at rest: x to the right as seen from Fulton Street, z towards the street, y metres above the sea; x = 0, z = 0 lies midway between the axes of the two towers. Fitted to the laser scan of 2023.
export const PLACE = frame(-2876.76, 2933.21, 9.5 * Math.PI / 180), TAU = Math.PI * 2, PI2 = Math.PI / 2;
export const T = 14.955, DOME = -58.8, NAVE = 10.4, EAST = 22.6, WEST = 23.7, BAY = 4.885, FIRST = -6.2; // axis of a tower, middle of the dome, wall of the clerestory, faces of the aisles, bays along the aisles and the southernmost column
export const Y = { foot: 101.4, floor: 105.08, base: 106.47, beam: 114.2, cornice: 116.4, rail: 118.3, string: 119.45, wall: 120.5, upper: 127.9, top: 130.2 };

// ---- surfaces and colours (in even light) ----
plain('siBrick', 'brick', { joint: [0.21, 0.072, 0.01, -0.12], weather: [0.09, 0.16, 0.08, 0] });
plain('siStone', 'stone', { weather: [0.09, 0.2, 0.06, 0] });
plain('siLead', 'stone', { weather: [0.3, 0.6, 0.1, 0] });
win('siBal', { cell: [0.29, 0.98], open: [0.24, 0.03, 0.76, 0.97], depth: 0.02, glass: '#4b463c', frame: '#a89e88', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'stone', weather: [0.08, 0.1, 0.05, 0] });
win('siGlass', { cell: [0.42, 0.5], open: [0.05, 0.05, 0.95, 0.95], depth: 0.015, glass: '#1f1c19', frame: '#37332c', blinds: 0, lit: 0, tilt: 0.02, rough: 0.55, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
export const C = { brick: 0x9d907c, light: 0xa39787, trim: 0xc9c0aa, gold: 0xb48f55, pale: 0xc2aa7c, base: 0xc2b592, attic: 0x998d7c, lead: 0x65707a, dome: 0x62625f, slate: 0x716f6b, felt: 0x8b8882, step: 0xa5a197, door: 0x53483b, bronze: 0x4d3f2d, cross: 0xc49a3c, deep: 0x4a443c, marble: 0xcaa77e };
export const brick = (G, k = 1, seed = 1) => G.use(k === 1 ? C.brick : C.light, { sty: STY.siBrick, rough: 0.9, seed }), stone = (G, c = C.trim, seed = 2, ao = 1) => G.use(c, { sty: STY.siStone, rough: 0.82, seed, ao }), lead = (G, c = C.lead) => G.use(c, { sty: STY.siLead, rough: 0.72, seed: 5 });
export const glass = (G, o, z, { nx = 3, ny = 7, ex = 20 } = {}) => pane(STY.siGlass, 0x3a362f, { nx, ny, rough: 0.7, seed: 3, ex })(G, { point: 0, seg: 10, ...o }, z);
export { STY, stamp };

// ---- entablature: architrave of two bands, brick frieze, cornice on dentils and modillions. P: its face, left to right from outside ----
export function entablature(G, D, near, P, y0, h, { out = 0.92, closed = false, caps = false } = {}) {
  const y = k => y0 + h * k, o = { closed, caps }; stone(G);
  if (!near) { mould(G, P, [[0, y(0)], [0.05, y(0.35)]], o); brick(G); mould(G, P, [[0.02, y(0.35)], [0.02, y(0.6)]], { closed }); stone(G, 0xa79e8b); mould(G, P, [[0.04, y(0.6)], [0.3, y(0.79)]], { closed }); stone(G); mould(G, P, [[0.3, y(0.79)], [out, y(0.81)], [out, y(0.965)], [0, y(1)]], o); return; }
  mould(G, P, [[-0.35, y(0)], [0, y(0)], [0, y(0.12)], [0.035, y(0.125)], [0.035, y(0.26)], [0.07, y(0.27)], [0.11, y(0.31)], [0.11, y(0.345)], [0, y(0.35)]], o); brick(G); mould(G, P, [[0, y(0.35)], [0, y(0.6)]], o); stone(G);
  mould(G, P, [[0, y(0.59)], [0.05, y(0.6)], [0.09, y(0.635)], [0.09, y(0.705)], [0.15, y(0.715)], [0.15, y(0.8)], [out - 0.18, y(0.808)], [out - 0.18, y(0.868)], [out - 0.15, y(0.872)], [out - 0.05, y(0.92)], [out, y(0.94)], [out, y(0.965)], [0, y(1)]], o);
  const Q = closed ? [...P, P[0]] : P, off = d => { const R = []; for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * d, (b[0] - a[0]) / l * d]; R.push([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]]); } return R; };
  for (const s of off(0.09)) dentils(D, s, y(0.637), 0.1, h * 0.062, 0.07, 0.085); for (const s of off(0.15)) dentils(D, s, y(0.722), 0.21, h * 0.078, out - 0.36, 0.34);
}
// Raking cornice of a pediment from a = [x, y] at the left foot to b at the top (or down again); z: face of the wall, out: how far it stands out, back: how far its roof reaches back.
export function rake(G, D, near, a, b, z, out, back) {
  stone(G); slope(G, a, b, near ? [[z, 0], [z + 0.06, 0.05], [z + 0.09, 0.14], [z + 0.13, 0.15], [z + 0.13, 0.27], [z + out - 0.16, 0.28], [z + out - 0.16, 0.39], [z + out - 0.03, 0.48], [z + out, 0.5], [z + out, 0.54], [back, 0.6]] : [[z, 0], [z + 0.13, 0.27], [z + out, 0.28], [z + out, 0.54], [back, 0.6]]);
  if (!near) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 0.52)); stone(D); for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; D.box(x - 0.1, y + 0.13, z + 0.1, x + 0.1, y + 0.275, z + out - 0.22, 'k'); }
}
// Face with an arched head, r half its width, from `foot` to the crown.
export function leaf(G, x, foot, spring, r, z, seg = 10) { const H = head(x, spring, 2 * r, r, { seg, point: 0 }); if (seg < 7) { const V = [[x + r, foot], ...H.slice().reverse()]; for (let k = 0; k + 1 < V.length; k++) if (V[k + 1][0] > x - r - 1e-6) G.tri(x - r, foot, z, V[k][0], V[k][1], z, V[k + 1][0], V[k + 1][1], z); return; } for (let k = 0; k < seg; k++) { const [a, b] = H[k], [c, d] = H[k + 1]; G.quad8(a, foot, z, c, foot, z, c, d, z, a, b, z, a, foot, c, foot, c, d, a, b); } }
// Arches stepping back into a wall from the plane z: radii R from outside to inside, dz deep each; cols: colour of every ring.
export function steps(G, x, foot, spring, R, z, dz, cols = [], seg = 10) { for (let k = 0; k + 1 < R.length; k++) { cols[k]?.(G); annulus(G, x, foot, spring, [2 * R[k], R[k]], [2 * R[k + 1], R[k + 1]], z - k * dz, dz, { seg, point: 0 }); } return z - (R.length - 1) * dz; }
// Flat disc or ring facing +z with a rim.
export function ring(G, x, y, z, r0, r1, d = 0, n = 16) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (r, t) => [x + r * Math.cos(t), y + r * Math.sin(t)], [A, B, E, F] = [p(r1, a), p(r1, b), p(r0, b), p(r0, a)]; if (r0 > 0) G.quad(...F, z, ...A, z, ...B, z, ...E, z); else G.tri(x, y, z, ...A, z, ...B, z); if (d) G.quad(...A, z, ...A, z - d, ...B, z - d, ...B, z); if (d && r0 > 0) G.quad(...F, z - d, ...F, z, ...E, z, ...E, z - d); } }

// ---- columns ----
// Shaft with hollow flutes, foot at y0; twist: radians it turns on its way up.
export function fluted(G, r0, r1, y0, y1, { n = 20, d = 0.1, rings = 2, twist = 0, sub = 4 } = {}) { const m = n * sub; return net(G, m, rings, (i, j) => { const t = j / rings, a = Math.PI + TAU * i / m + twist * t, r = (r0 + (r1 - r0) * t + 0.03 * r0 * Math.sin(t * Math.PI)) * (1 - d * Math.sin(i % sub / sub * Math.PI)); return [r * Math.sin(a), y0 + (y1 - y0) * t, r * Math.cos(a)]; }, { tone: i => i % sub ? (i % sub * 2 === sub ? 0.76 : 0.88) : 1.08 }); }
// Capital for columns high up: bell, two rows of leaves, rolled corners, slab. Top at y = 0.
export function bell(G, r, h) { const c = G.C; G.C = tint(c, 0.8); G.lathe(0, 0, [[r, -h], [r * 1.05, -h * 0.5], [r * 1.35, -h * 0.17]], 10, { smooth: true }); G.C = c; G.lathe(0, 0, [[r * 0.98, -h * 1.09], [r * 1.14, -h * 1.05], [r, -h]], 12, { smooth: true }); const k = [G.ox, G.oy, G.oz, G.c, G.s], a0 = Math.atan2(k[4], k[3]); for (let i = 0; i < 16; i++) { G.at(k[0], k[1], k[2], a0 + i * TAU / 16); acanthus(G, r * 1.02, -h, h * (i % 2 ? 0.66 : 0.42), r * 0.7, r * 0.5, { m: 2, n: 3 }); } for (let i = 0; i < 4; i++) { G.at(k[0], k[1], k[2], a0 + (i + 0.5) * PI2); G.box(-r * 0.2, -h * 0.42, r * 1.25, r * 0.2, -h * 0.14, r * 1.78, 't'); } G.at(k[0], k[1], k[2], a0); squares(G, 0, 0, [[r * 1.4, -h * 0.15], [r * 1.52, -h * 0.05], [r * 1.52, 0]], { top: true, bottom: true }); return G; }
export function patterns(ctx, near) {
  const make = f => once(() => { const g = ctx.geo(); g.at(0, 0, 0); f(g); return g; }), gold = (g, c = C.gold) => stone(g, c, 7);
  const half = (g, r0, y0, r1, y1) => g.lathe(0, 0, [[r0, y0], [r1, y1]], 3, { a0: Math.PI, a1: TAU, smooth: true }); // from afar: three faces that look outward
  if (!near) return { low: make(g => { gold(g); half(g, 0.41, Y.base, 0.36, Y.beam); g.box(-0.5, Y.beam - 0.38, -0.3, 0.5, Y.beam, 0.44, 'btk'); }), high: make(g => { gold(g); half(g, 0.41, 119.4, 0.34, 126.9); stone(g, C.pale); half(g, 0.36, 126.9, 0.56, 127.9); }), oct: make(g => { stone(g); half(g, 0.4, 134.45, 0.36, 141.05); }), bel: make(g => { stone(g); half(g, 0.33, 146, 0.29, 151.45); }), aed: make(g => { stone(g); half(g, 0.18, 122.14, 0.17, 124.9); }), bal: make(() => {}) };
  return { far: patterns(ctx, false),
    low: make(g => { gold(g); fluted(g, 0.41, 0.355, Y.base + 0.46, Y.beam - 0.34); }), lowEnds: make(g => { gold(g); g.at(0, Y.base, 0); atticBase(g, 0.41, { seg: 20, light: true }); gold(g, C.pale); g.at(0, Y.beam, 0); ionicCapital(g, 0.355, { light: true }); }), lowBlocks: make(g => { gold(g); g.box(-0.56, Y.base, -0.56, 0.56, Y.base + 0.2, 0.56, 'b'); g.box(-0.48, Y.base + 0.2, -0.48, 0.48, Y.base + 0.47, 0.48, 'b'); gold(g, C.pale); g.at(0, Y.beam, 0); ionicBlock(g, 0.355); }),
    high: make(g => { gold(g); fluted(g, 0.4, 0.34, 119.84, 126.92); }), highEnds: make(g => { gold(g); g.at(0, 119.4, 0); atticBase(g, 0.4, { seg: 20, light: true }); gold(g, C.pale); g.at(0, 127.9, 0); corinthianCapital(g, 0.34, 0.98); }), highBlocks: make(g => { gold(g); g.box(-0.52, 119.4, -0.52, 0.52, 119.84, 0.52, 'b'); gold(g, C.pale); g.lathe(0, 0, [[0.36, 126.9], [0.56, 127.9]], 8); }),
    flat: make(g => { gold(g, C.pale); ionicCapital(g, 0.33, { light: true }); }), flatHigh: make(g => { gold(g, C.pale); corinthianCapital(g, 0.32, 0.95, { front: true }); }),
    oct: make(g => { stone(g); fluted(g, 0.37, 0.32, 134.8, 140.35, { n: 14 }); g.at(0, 134.45, 0); atticBase(g, 0.32, { seg: 12, light: true }); g.at(0, 141.05, 0); bell(g, 0.32, 0.66); }),
    bel: make(g => { stone(g); fluted(g, 0.31, 0.265, 146.3, 150.85, { n: 5, sub: 4, d: 0.13, rings: 22, twist: -TAU * 3.2 }); g.at(0, 146, 0); atticBase(g, 0.27, { seg: 12, light: true }); g.at(0, 151.45, 0); bell(g, 0.265, 0.56); }),
    aed: make(g => { stone(g); fluted(g, 0.17, 0.155, 122.32, 124.62, { n: 5, sub: 3, d: 0.14, rings: 22, twist: -TAU * 3.2 }); g.at(0, 122.14, 0); atticBase(g, 0.16, { seg: 10, light: true }); g.at(0, 124.92, 0); bell(g, 0.155, 0.28); }),
    bal: make(g => { stone(g); baluster(g, 0.9, 0.085, 6, true); }),
  };
}
// Flat fluted pilaster on the plane z, w wide, d thick, its order on the heights of the round columns.
export function pilaster(G, D, near, P, x, z, w, d, y0, y1, capital = null) {
  stone(G, C.gold, 7); if (!near) { G.box(x - w / 2, y0, z, x + w / 2, y1, z + d, 'bkt'); return; }
  G.box(x - w * 0.62, y0, z, x + w * 0.62, y0 + 0.17, z + d + 0.1, 'bk'); G.box(x - w * 0.56, y0 + 0.17, z, x + w * 0.56, y0 + 0.45, z + d + 0.05, 'bk'); const a = y0 + 0.45, b = y1 - 0.12; G.wall(x - w / 2, z, x - w / 2, z + d, a, b); G.wall(x + w / 2, z + d, x + w / 2, z, a, b);
  const m = 28; net(G, m, 1, (i, j) => [x - w / 2 + w * i / m, j ? b : a, z + d], { tone: i => i % 4 ? (i % 4 === 2 ? 0.66 : 0.86) : 1.06 }); stone(G, C.pale, 7); G.box(x - w * 0.56, b, z, x + w * 0.56, y1, z + d + 0.05, 'k'); if (capital) { stamp(D, capital(), x, y1, z + d - 0.24); const M = D.afar; stone(M, C.pale, 7); M.box(x - w * 0.56, y1 - (capital === P.flat ? 0.4 : 0.9), z, x + w * 0.56, y1 - 0.1, z + d + 0.05, 'k'); }
}

// ---- balustrade along P (left to right from outside), 1.9 m high from y: base, balusters between piers every `bay` metres, rail. B: balusters, S: what stands for them from afar ----
export function balustrade(G, B, S, near, P, y, bal, { bay = BAY, pier = 0.95, h = 1.9, t = 0.4 } = {}) {
  const b = y + 0.62, r = y + h - 0.36;
  if (!near) { for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / bay)), s = L / n, m = Math.round(L / 0.29); G.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0])); stone(G); G.quad(0, y, 0, L, y, 0, L, b, 0, 0, b, 0); G.box(0, r, -t, L, y + h, 0.05, 'blr'); G.use(0xb0a68f, { sty: STY.siBal, rough: 0.9, seed: 2 }); G.quad(0, b, -0.05, L, b, -0.05, L, r, -0.05, 0, r, -0.05, 0, 0, m, 1); G.quad(L, b - 0.6, -t + 0.05, 0, b - 0.6, -t + 0.05, 0, r, -t + 0.05, L, r, -t + 0.05, 0, 0, m, 1); brick(G, 2, 4); for (let k = 0; k <= n; k++) { const x0 = Math.max(0, k * s - pier / 2), x1 = Math.min(L, k * s + pier / 2); G.quad(x0, b, 0, x1, b, 0, x1, r, 0, x0, r, 0); } } G.at(0, 0, 0); return; }
  for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.max(1, Math.round(L / bay)), s = L / n; for (const W of new Set([G, B, S])) W.at(p[0], 0, p[1], a);
    stone(G); G.box(0, y, -t, L, b, 0, 'b'); G.box(0, r, -t, L, y + h - 0.13, 0, ''); G.box(-0.04, y + h - 0.13, -t - 0.06, L + 0.04, y + h, 0.06, '');
    brick(G, 2, 4); for (let k = 0; k <= n; k++) { const x0 = Math.max(0, k * s - pier / 2), x1 = Math.min(L, k * s + pier / 2); G.box(x0, b, -t, x1, r, 0, 'bt'); if (k === n) break; const u = k * s + pier / 2 + 0.03, v = (k + 1) * s - pier / 2 - 0.03, m = Math.max(1, Math.round((v - u) / 0.29));
      if (near) for (let j = 0; j < m; j++) stamp(B, bal(), u + (j + 0.5) * (v - u) / m, b, -t / 2, 0, { k: (r - b) / 0.9 });
      const Z = near ? S : G; Z.use(0xb0a68f, { sty: STY.siBal, rough: 0.9, seed: 2 }); for (const [e, f, g] of [[u, v, -t / 2 + 0.05], [v, u, -t / 2 - 0.05]]) Z.quad(e, b, g, f, b, g, f, r, g, e, r, g, 0, 0, m, 1); brick(G, 2, 4); } }
  for (const W of new Set([G, B, S])) W.at(0, 0, 0);
}
// Small thing on a roof, seen from afar: a double pyramid.
export const dot = (G, x, y, z, r, h = r, down = h) => { for (let k = 0; k < 4; k++) { const p = i => [x + r * Math.sin(i * PI2), z + r * Math.cos(i * PI2)], [a, b] = p(k), [c, d] = p(k + 1); G.tri(a, y, b, c, y, d, x, y + h, z); if (down) G.tri(c, y, d, a, y, b, x, y - down, z); } };
