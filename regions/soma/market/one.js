import { STY, plain, egg, ribbon } from '../../../src/world/assets/landmarks/kit.js';
import { husk, rosette } from '../../civic-center/kit.js';
import { Front, track, RAD, spread } from './front.js';

// One Powell, the head office of the Bank of Italy of 1921 (Bliss & Faville): pale granite round three streets, great arches in three rows, a round corner with the portal towards the cable car turntable. Planes, bays and heights from the laser scan of 2023, forms from the photographs named in notes.md.
const GRANITE = 0xb7b1a6, BRONZE = 0x3a352e, R = 9.2;
plain('opStone', 'stone', { joint: [1.6, 0.65, 0.022, 0.42], weather: [0.06, 0.12, 0.05, 0] }); plain('opLow', 'stone', { joint: [1.7, 0.72, 0.04, 0.36], weather: [0.07, 0.16, 0.06, 0] });

// The lines of the walls: west front, front to the plaza, round corner, Powell Street.
const NW = [987.8, 1849.8], SW = [991.78, 1872.93], N1 = [0.1696, 0.9855], NE = [1041.83, 1844.13], N2 = [0.9866, -0.1633], dot = (a, b) => a[0] * b[0] + a[1] * b[1], d1 = dot(N1, SW) - R, d2 = dot(N2, NE) - R, det = N1[0] * N2[1] - N1[1] * N2[0];
const AXIS = [(d1 * N2[1] - d2 * N1[1]) / det, (N1[0] * d2 - N2[0] * d1) / det], A1 = Math.atan2(N1[1], N1[0]) / RAD, A2 = Math.atan2(N2[1], N2[0]) / RAD, T1 = [AXIS[0] + R * N1[0], AXIS[1] + R * N1[1]], T2 = [AXIS[0] + R * N2[0], AXIS[1] + R * N2[1]];
const west = track([{ a: NW, b: SW }]), main = track([{ a: SW, b: T1 }, { c: AXIS, r: R, from: A1, to: A2 }, { a: T2, b: NE }]), LW = west.x1, L = main.x1, ARC = Math.hypot(T1[0] - SW[0], T1[1] - SW[1]), on = a => ARC + R * (A1 - a) * RAD;
const BAYS = [...Array.from({ length: 7 }, (_, i) => 4.36 + 6.73 * i), on(36), L - 10.5, L - 4.2], GATE = [on(50.5), on(21.5)], OUT = 1.45;

// Mouldings as [out, height above the sea].
const LOW = [[0, 23.3], [0.24, 23.34], [0.24, 23.58], [0.32, 23.64], [0.32, 23.94], [0.74, 24.02], [0.74, 24.28], [0.93, 24.48], [0.93, 24.64], [0, 24.7]], BELT = [[0, 38.85], [0.1, 38.88], [0.1, 39.05], [0.3, 39.3], [0.3, 39.45], [0.41, 39.55], [0.41, 39.7], [0, 39.8]];
const FRIEZE = [[0, 46.75], [0.16, 46.8], [0.16, 47.05], [0.07, 47.15], [0.07, 48.95], [0.16, 49.05], [0.16, 49.25], [0, 49.3]];
const CROWN = [[0, 49.4], [0.14, 49.5], [0.14, 49.85], [0.24, 49.92], [0.24, 50.4], [0.4, 50.48], [0.4, 51.1], [1.2, 51.18], [1.2, 51.48], [1.36, 51.62], [1.48, 52], [1.6, 52.45], [1.6, 52.62], [0.12, 52.78], [0.12, 54.65], [0.24, 54.7], [0.24, 55], [-0.4, 55], [-0.4, 52.5]], CROWNF = [[0, 49.5], [0.4, 50.7], [1.2, 51.18], [1.6, 52.62], [0.12, 52.78], [0.16, 55], [-0.4, 55], [-0.4, 52.5]];

// Scroll of leaves along a frieze: a stem in waves with a flower in every bend.
const leafage = (F, x0, x1, y, z, h) => { if (!F.near) return; const { E } = F, n = Math.round((x1 - x0) / (h * 1.5)), p = (x1 - x0) / n; E.use(GRANITE, { sty: STY.mkCarve }); ribbon(E, Array.from({ length: n * 5 + 1 }, (_, i) => [x0 + p * i / 5, y + Math.sin(i / 5 * Math.PI) * h * 0.4]), h * 0.13, z + 0.07, 0.07); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * p, s = i % 2 ? 1 : -1; rosette(E, x, y + s * h * 0.02 * -5, z, h * 0.3, 0.1, 7); for (const q of [-1, 1]) husk(E, x + q * p * 0.36, y - s * h * 0.34, z, h * 0.42, 0.07, -s); } };
const shield = (F, x, y) => { if (!F.near) { F.block(x - 0.65, x + 0.65, y - 0.85, y + 0.85, 0, 0.12, { skip: 'btkrl' }); return; } const { E } = F; F.block(x - 0.66, x + 0.66, y - 0.86, y + 0.86, 0, 0.07, { G: E, skip: 'k' }); egg(E, x, y, 0.06, 0.42, 0.62, 0.16, { seg: 8, rings: 5 }); for (const [a, b] of [[-0.45, 0.62], [0.45, 0.62], [-0.45, -0.62], [0.45, -0.62]]) rosette(E, x + a, y + b, 0.07, 0.22, 0.08, 5); };

// All walls of one front between x0 and x1 with bays at X; `flat`: bays whose ground floor has a straight window.
function front(F, x0, x1, X, { seed, flat = [], skip = -1, piers, P, end = x1 }) {
  const near = F.near, all = X.map((x, i) => ({ x, i })), H = all.filter(o => o.i !== skip), o = { caps: false }, mids = X.slice(1).map((x, i) => (x + X[i]) / 2);
  F.wall(x0, x1, 11, 23.4, 0, H.map(({ x, i }) => F.hole(x, 2.9, 12.4, flat.includes(i) ? 19.6 : 19.5, { arch: !flat.includes(i), sty: 'Bronze', i, j: 1, seed, depth: 0.55 })), { sty: STY.opLow });
  F.wall(x0, x1, 24.5, 34.9, 0, all.map(({ x, i }) => F.hole(x, 2.9, 26.5, 31.85, { arch: true, sty: 'Tall', i, j: 2, seed, depth: 0.45 })), { sty: STY.opStone });
  F.wall(x0, x1, 34.9, 39.2, 0, X.flatMap((x, i) => [-1, 1].map((s, k) => F.hole(x + s * 1.05, 1.25, 36, 38.25, { i: i * 2 + k, j: 4, seed, depth: 0.3 }))), { sty: STY.opStone });
  F.wall(x0, x1, 39.5, 47, 0, all.map(({ x, i }) => F.hole(x, 2.75, 40.1, 44.12, { arch: true, sty: 'Tall', i, j: 5, seed, depth: 0.4 })), { sty: STY.opStone });
  F.ledge(P, LOW, { ...o, far: [[0, 23.3], [0.3, 23.9], [0.93, 24.5], [0, 24.7]] }); F.teeth(P, 23.68, 0.24, 0.3, 0.66, 0.36, STY.mkBlocks); F.ledge(P[0][0] === P[1][0] ? [P[0], P[1], [end, 0]] : [P[0], [end, 0]], BELT, o); const Q = P[0][0] === P[1][0] ? [P[0], P[1], [end, 0]] : [P[0], [end, 0]]; F.teeth(Q, 39.06, 0.13, 0.16, 0.24, 0.12);
  F.ledge(Q, FRIEZE, { ...o, far: [[0, 46.8], [0.12, 49.3], [0, 49.4]] }); F.ledge(Q, CROWN, { ...o, far: CROWNF }); F.teeth(Q, 49.95, 0.22, 0.38, 0.44, 0.2); F.teeth(Q, 50.55, 0.42, 0.52, 1.05, 0.55, STY.mkBlocks);
  leafage(F, x0 + 0.3, end - 0.3, 48.05, 0.07, 1.6);
  for (const m of mids) shield(F, m, 45.1);
  for (const { x, i } of all) {
    if (i !== skip) { if (flat.includes(i)) F.frame(x, 2.9, 12.4, 19.6, 0, 0.36, 0.1); else { F.band(x, 19.5, 1.45, 0.34, 0, 0.12, 14); if (near) for (const s of [-1, 1]) F.block(x + s * 1.62 - 0.17, x + s * 1.62 + 0.17, 12.4, 19.5, 0, 0.12, { G: F.E }); F.bracket(x, 20.7, 22.5, 0, 0.42, 0.62); if (near) { F.E.use(GRANITE, { sty: STY.mkCarve }); egg(F.E, x, 21.85, 0.34, 0.27, 0.38, 0.24, { seg: 7, rings: 5 }); } } }
    F.band(x, 31.85, 1.45, 0.4, 0, 0.14, 14); F.band(x, 44.12, 1.375, 0.4, 0, 0.14, 14); if (near) for (const s of [-1, 1]) { F.block(x + s * 1.65 - 0.2, x + s * 1.65 + 0.2, 26.4, 31.85, 0, 0.14, { G: F.E }); F.block(x + s * 1.575 - 0.2, x + s * 1.575 + 0.2, 40, 44.12, 0, 0.14, { G: F.E }); } for (const y of [33, 45.2]) { F.bracket(x, y, y + 1.5, 0, 0.46, 0.55); if (near) { F.E.use(GRANITE, { sty: STY.mkCarve }); for (const q of [-1, 1]) rosette(F.E, x + q * 0.42, y + 1.2, 0.02, 0.27, 0.14, 6); husk(F.E, x, y + 0.75, 0.33, 0.62, 0.1, -1); } }
    if (near) { F.block(x - 1.45, x + 1.45, 29.5, 30.05, -0.45, -0.34, { col: BRONZE, G: F.E, skip: 'k' }); F.block(x - 1.375, x + 1.375, 42.5, 43.1, -0.4, -0.3, { col: BRONZE, G: F.E, skip: 'k' }); for (const s of [-1, 1]) F.sill(x + s * 1.05, 1.5, 36, 0, { feet: false, d: 0.1 }); }
    if (i !== skip) F.rail(x - 1.85, x + 1.85, 24.68, 26.35, 0.48); F.block(x - 2.9 + (x - 2.9 < x0 ? x0 - x + 2.9 : 0), x - 1.85, 24.68, 26.42, 0.28, 0.66); F.block(x + 1.85, Math.min(x + 2.9, x1), 24.68, 26.42, 0.28, 0.66);
  }
  // pairs of flat pilasters between the arches of the ground floor
  for (const m of piers) for (const q of [-0.53, 0.53]) F.pilaster(m + q, 0, 12.2, 23.34, 0.84, 0.18, { cap: 1.1 }); if (near) for (const [a, b] of spread(x0, x1, H.map(({ x }) => [x - 1.45, x + 1.45]))) F.block(a, b, 11, 12.25, 0, 0.26);
}

// The portal on the round corner: an arch in a piece of wall that stands forward, between two pairs of banded columns.
function gate(F) {
  const [a, b] = GATE, c = (a + b) / 2, near = F.near; F.wall(a, b, 11, 23.4, OUT, [F.hole(c, 2.25, 11.2, 18.6, { arch: true, sty: 'Bronze', i: 7, j: 1, seed: 71, depth: 1.2 })], { sty: STY.opLow }); F.side(a, 0, OUT, 11, 24.4, false); F.side(b, 0, OUT, 11, 24.4, true); F.band(c, 18.6, 1.125, 0.4, OUT, 0.14, 14); F.bracket(c, 19.7, 21.9, OUT, 0.45, 0.6); if (near) { for (const s of [-1, 1]) F.block(c + s * 1.32 - 0.19, c + s * 1.32 + 0.19, 11.2, 18.6, OUT, OUT + 0.14, { G: F.E }); F.block(c - 1.12, c + 1.12, 14.6, 15.1, OUT - 1.2, OUT - 1, { col: BRONZE }); }
  F.flat(a, b, 24.69, 0, OUT, true); F.rail(a + 0.2, b - 0.2, 24.68, 26.35, OUT + 0.4);
  for (const x of [a + 0.34, b - 0.34]) { F.block(x - 0.42, x + 0.42, 11, 12.6, OUT, OUT + 0.72); F.column(x, OUT + 0.28, 12.6, 23.36, 0.4, { seg: 14 }); if (near) for (const [y0, y1] of [[14.4, 15.8], [18.2, 19.6]]) { F.F.use(GRANITE, { sty: STY.mkCarve }); F.F.lathe(x, OUT + 0.28, [[0.4, y0], [0.46, y0 + 0.06], [0.46, y1 - 0.06], [0.4, y1]], 12, { a0: 1.15 * Math.PI, a1: 2.45 * Math.PI }); } }
}

function roofs(T) {
  const { G } = T, U = [0.9855, -0.1696], at = (u, v) => [SW[0] + U[0] * u - N1[0] * v, SW[1] + U[1] * u - N1[1] * v], ring = Array.from({ length: 6 }, (_, i) => { const a = (A1 + (A2 - A1) * i / 5) * RAD; return [AXIS[0] + (R - 0.5) * Math.cos(a), AXIS[1] + (R - 0.5) * Math.sin(a)]; }), W = 53.9;
  const hole = [at(5, 8), at(44, 8), at(44, 10.6), at(5, 10.6)], north = [at(W + 0.2, 20), at(30, 20.4), at(30, 18.4), at(10, 18.4), at(10, 23.5), at(0, 23.5)], out = [at(0.4, 0.4), ...ring, ...north]; G.use(0x77746e, { sty: STY.roof }); G.cap2([...out, out[0], ...[...hole, hole[0]].reverse()], 52.7); G.cap2([at(10, 18.4), at(30, 18.4), at(30, 24), at(10, 24)], 43.4);
  // the long skylight between the two halves of the roof, the houses of the lifts, the blind walls to the north
  const wall = (a, b, y0, y1, sty, col, cells) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); G.use(col, { sty, seed: 9 }); cells ? G.wall(a[0], a[1], b[0], b[1], y0, y1, 0, 0, Math.round(l / 3.1), Math.round((y1 - y0) / 3.65)) : G.wall(a[0], a[1], b[0], b[1], y0, y1); }; hole.forEach((a, i) => wall(hole[(i + 1) % 4], a, 47.4, 52.7, STY.concrete, 0xa8a298)); G.use(0x7f979b, { sty: STY.smooth, rough: 0.2 }); G.cap2([hole[0], hole[1], hole[2], hole[3]], 47.5);
  for (let i = 0; i + 1 < north.length; i++) { wall(north[i], north[i + 1], 11, 55, STY.mkYard, 0xaea798, true); wall(north[i + 1], north[i], 52.6, 55, STY.concrete, 0xa8a298); } for (const [a, b] of [[at(30, 18.4), at(30, 24)], [at(30, 24), at(10, 24)]]) wall(a, b, 11, 43.4, STY.mkYard, 0xaea798, true); G.at(SW[0], 0, SW[1], Math.atan2(0.1696, 0.9855)); for (const [u0, v0, u1, v1, y] of [[33, 16.2, 50, 20.8, 56.4], [28, 13.6, 33.5, 16.6, 55.2], [4, 13.4, 8.4, 16, 55.8], [11, 13.8, 25, 17, 54.2]]) { G.use(0xa39d91, { sty: STY.concrete }); G.box(u0, 52.6, -v1, u1, y, -v0); } G.at();
}

export default (ctx, near) => {
  const T = { near, G: ctx.geo(), F: near ? ctx.geo() : null, E: near ? ctx.geo() : null, V: near ? ctx.geo() : null };
  const m = new Front(T, main, GRANITE), a = 1.85; front(m, 0, L, BAYS, { seed: 71, skip: 7, piers: [1.45, ...BAYS.slice(1, 7).map((x, i) => (x + BAYS[i]) / 2), 47.95, 56.2, L - 7.35, L - 1.4], P: [[0, -a], [0, 0], [GATE[0], 0], [GATE[0], OUT], [GATE[1], OUT], [GATE[1], 0], [L, 0]] }); gate(m); m.end();
  const w = new Front(T, west, GRANITE), X = [4.55, 11.73, 18.92]; front(w, 0, LW, X, { seed: 81, flat: [1], piers: [1.55, 8.14, 15.32, 21.9], P: [[0, 0], [LW - a, 0]], end: LW - a }); w.end(); roofs(T);
  const q = main.to; for (const x of [BAYS[0], BAYS[2], BAYS[4], BAYS[6], BAYS[7]]) { ctx.flood(q(x, 25, 0.85), q(x, 38, -0.3), { cd: 4200, tone: 3, wide: 0.8, reach: 22 }); } ctx.glow(q(BAYS[7], 15.6, 1.2), { cd: 240, tone: 3, reach: 10, seen: 0 });
  ctx.put('one powell', T.G); if (near) { ctx.put('one powell ornament', T.F, { feature: 0.14 }); ctx.put('one powell edges', T.E, { feature: 0.07 }); ctx.put('one powell from afar', T.V, { until: 5.7, shadow: false }); }
};
