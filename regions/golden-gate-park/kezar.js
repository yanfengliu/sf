import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { arc, letters, pierce } from '../../src/world/assets/landmarks/kit.js';
import { stand } from './japan.js';
import { KEZAR as K } from './sport.plan.js';

// Kezar Stadium: concrete terraces with rows of red and grey benches on both sides, the two low houses above them, four masts of floodlights, the yellow posts of the football field, white goals; and the arch of the old stadium at the west end.
// Track, pitch and the sand at the east end: sport.ground.js. Photographs of 2016, aerial picture of 2022, laser scan of 2023 (notes.md).
plain('spStep', 'concrete', { joint: [5.15, 0, 0.018, 0.2], weather: [0.17, 0.3, 0.14, 0] });
plain('spPlaster', 'concrete', { weather: [0.1, 0.2, 0.08, 0] });
plain('spRust', 'concrete', { joint: [0, 0.84, 0.05, 0.5], weather: [0.1, 0.2, 0.08, 0] });
const { PI, cos, sin, round } = Math, RAD = PI / 180, STEP = 0x6d6a63, CREAM = 0xb6ab95, PINK = 0xa17462, SEATS = [0x74777a, 0x8c2a24, 0xa4605a], MAST = 0x7c8286, YELLOW = 0xb8941a, WHITE = 0xb4b3ae, DARK = 0x191b1d;
const F = stand(K.at[0], K.at[1], -K.turn * RAD), { u0, u1, n: MANY, red } = K.blocks, WIDE = (u1 - u0) / MANY;

// One side: x along the track, the field towards +z, z0 and z1 the front and the back of the terraces.
function terraces(G, W, w, s, near) {
  const n = round((s.v1 - s.v0) / 0.95), d = (s.v1 - s.v0) / n, r = (s.head - s.foot) / n, x0 = s.turned ? -u1 : u0, x1 = s.turned ? -u0 : u1, deep = 77.7, concrete = () => G.use(STEP, { sty: STY.spStep, rough: 0.92 });
  for (let k = 0; k < n; k++) { const z = -s.v0 - k * d, y = s.foot + r * (k + 1), y0 = k ? y - r : deep; if (k) concrete(); else G.use(0x86695c, { sty: STY.spStep, rough: 0.9 }); G.wall(x0, z, x1, z, y0, y); concrete(); G.quad(x0, y, z, x1, y, z, x1, y, z - d, x0, y, z - d, x0, 0, x1, d); G.wall(x0, z - d, x0, z, deep, y); G.wall(x1, z, x1, z - d, deep, y); }
  for (let b = 0; b < MANY; b++) { // rows of benches, block by block, with stairs between them
    const a = x0 + b * WIDE + (b ? 0.6 : 0.15), c = x0 + (b + 1) * WIDE - (b < MANY - 1 ? 0.6 : 0.15); G.use(SEATS[red[b]], { sty: STY.smooth, rough: 0.55 });
    for (let k = 0; k < n; k++) { const z = -s.v0 - k * d - 0.4, y = s.foot + r * (k + 1); if (!near) { G.quad(a, y + 0.42, z, c, y + 0.42, z, c, y + 0.42, z - 0.32, a, y + 0.42, z - 0.32); G.quad(a, y + 0.08, z, c, y + 0.08, z, c, y + 0.42, z, a, y + 0.42, z); } else { G.box(a, y + 0.38, z - 0.3, c, y + 0.42, z, ''); G.box(a, y + 0.2, z - 0.3, c, y + 0.3, z - 0.27, ''); } }
  }
  if (near) { G.use(0x4b4f52, { sty: STY.smooth, rough: 0.6 }); for (let b = 0; b < MANY; b++) for (let k = 0; k < n; k++) for (let i = 0; i < 7; i++) { const x = x0 + b * WIDE + 0.95 + (WIDE - 1.9) * i / 6, z = -s.v0 - k * d - 0.4, y = s.foot + r * (k + 1); G.box(x - 0.025, y, z - 0.28, x + 0.025, y + 0.38, z - 0.03, 'bt'); } concrete(); for (let b = 1; b < MANY; b++) for (let k = 1; k < n; k++) { const x = x0 + b * WIDE, z = -s.v0 - k * d, y = s.foot + r * k; G.box(x - 0.52, y, z, x + 0.52, y + r / 2, z + 0.34, 'kb'); } }
  // rails: before the first row, behind the last one
  const at = (x, y, z) => { const p = w(x, z); return [p[0], y, p[1]]; }, rail = (z, y, high, gap) => { const m = round((x1 - x0) / gap); W.use(0x5c6164, 0.95); for (const h of near ? [high, high * 0.52] : [high]) for (let i = 0; i < MANY; i++) W.seg(...at(x0 + i * WIDE, y + h, z), ...at(x0 + (i + 1) * WIDE, y + h, z), 0.024); for (let i = 0; i <= m; i++) { const x = x0 + (x1 - x0) * i / m; W.seg(...at(x, y - 0.1, z), ...at(x, y + high, z), 0.024); } }; rail(-s.v0 - 0.08, s.foot + r, 0.95, near ? 2.2 : 7.7); rail(-s.v1 - 0.25, s.head, 1.07, near ? 2.2 : 7.7);
}
// A house above the terraces: shutters under a deep eave; with a cabin and the dark board of the score on the south side.
function house(G, x0, x1, z0, z1, y, wall, eave, cabin, near) {
  G.use(CREAM, { sty: STY.spPlaster, rough: 0.9 }); G.box(x0, y - 1, z0, x1, y + wall, z1, 'bt'); G.use(PINK, { sty: STY.spPlaster, rough: 0.85 }); G.box(x0 - 0.03, y - 1, z0 - 0.03, x1 + 0.03, y + 0.5, z1 + 0.03, 'b');
  G.use(CREAM, { sty: STY.spPlaster, rough: 0.9 }); G.box(x0 - 0.7, y + wall + 0.02, z0 - 0.7, x1 + 0.7, y + eave, z1 + 0.9, ''); G.use(PINK, { sty: STY.spPlaster, rough: 0.85 }); G.box(x0 - 0.76, y + eave, z0 - 0.76, x1 + 0.76, y + eave + 0.09, z1 + 0.96, '');
  const n = 6; for (let i = 0; i < n; i++) { const a = x0 + 0.9 + (x1 - x0 - 1.8) * i / n + 0.35, b = x0 + 0.9 + (x1 - x0 - 1.8) * (i + 1) / n - 0.35, door = i === 1 || i === 4; G.use(door ? 0x4a3428 : 0x5d6266, { sty: door ? STY.smooth : STY.louvre, rough: 0.6 }); G.box(a, y + (door ? 0.02 : 0.95), z1, door ? a + 1.5 : b, y + wall - 0.12, z1 + 0.05, 'k'); }
  if (!cabin) return; const c = (x0 + x1) / 2, e = y + eave + 0.09; G.use(CREAM, { sty: STY.spPlaster, rough: 0.9 }); G.box(c - 7.4, e, z0 + 1, c + 7.4, e + 2.6, z1 - 2.2, 'b'); G.use(PINK, { sty: STY.spPlaster, rough: 0.85 }); G.box(c - 7.7, e + 2.6, z0 + 0.7, c + 7.7, e + 2.78, z1 - 1.9, ''); G.use(DARK, { sty: STY.smooth, rough: 0.35 }); G.box(c - 5.2, e + 0.35, z1 - 2.2, c + 5.2, e + 2.25, z1 - 2.12, 'k'); if (!near) return;
  G.use(0x8a7430, { sty: STY.smooth, rough: 0.5 }); letters(G, 'HOME', c - 3.6, e + 1.72, z1 - 2.1, 0.26, { d: 0.02 }); letters(G, 'GUEST', c + 3.6, e + 1.72, z1 - 2.1, 0.26, { d: 0.02 });
}
// Rows of floodlights on a mast; they look down to the field at +z.
function mast(G, W, w, x, z, y, near) {
  G.use(MAST, { sty: STY.smooth, rough: 0.5 }); G.lathe(x, z, [[0.36, y - 0.5], [0.34, y + 0.4], [0.2, 114.6], [0, 114.65]], near ? 10 : 5);
  for (let j = 0; j < 3; j++) { const h = 113.3 + j * 0.95, wide = 2.0 + j * 0.42, n = 5 + j; G.use(MAST, { sty: STY.smooth, rough: 0.5 }); G.box(x - wide - 0.2, h - 0.05, z + 0.22, x + wide + 0.2, h + 0.05, z + 0.32, near ? '' : 'bt'); if (!near) { G.use(0x3a3d40, { sty: STY.smooth, rough: 0.5 }); G.box(x - wide, h - 0.3, z + 0.32, x + wide, h + 0.3, z + 0.6, 'k'); continue; } for (let i = 0; i < n; i++) { const a = x - wide + 2 * wide * i / (n - 1); G.use(0x3a3d40, { sty: STY.smooth, rough: 0.5 }); G.tube(a, h + 0.12, z + 0.32, a, h - 0.12, z + 0.72, 0.16, 0.31, 9); G.use(0x9ca3a6, { sty: STY.smooth, rough: 0.15 }); G.tube(a, h - 0.119, z + 0.718, a, h - 0.12, z + 0.72, 0.3, 0.001, 9); } }
  if (near) { W.use(MAST, 0.9); const p = (a, h, d) => { const q = w(a, d); return [q[0], h, q[1]]; }; for (const s of [-1, 1]) W.seg(...p(x + s * 0.2, 112.2, z + 0.26), ...p(x + s * 2.7, 115.2, z + 0.26), 0.03); }
}
export default (ctx, near) => {
  const G = ctx.geo(), S = ctx.geo(), W = ctx.thin(), turned = (x, z) => F.w(-x, -z), [north, south] = K.stands;
  F(S); terraces(S, W, F.w, north, near); house(S, -12.5, 13.3, -77.2, -69.6, 83.85, 2.35, 4.6, false, near); for (const x of [-29.2, 24.6]) mast(S, W, F.w, x, -69.8, 83.8, near);
  F(S, 0, 0, 0, PI); terraces(S, W, turned, { ...south, turned: true }, near); house(S, -13.4, 13.6, -76.8, -69.2, 84.75, 2.4, 4.7, true, near); for (const x of [-27.2, 27.4]) mast(S, W, turned, x, -68.8, 84.7, near);
  // yellow posts of the football field on both ends, goals of the pitch
  for (const s of [-1, 1]) {
    const x = s < 0 ? -55.2 : 54.2, z = 0.75, o = x + s * 1.9; F(G); G.use(YELLOW, { sty: STY.smooth, rough: 0.4 }); G.use(0x5c2a2e, { sty: STY.smooth, rough: 0.8 }); G.lathe(o, z, [[0.2, 78], [0.2, 80.1], [0.12, 80.12]], near ? 10 : 5); G.use(YELLOW, { sty: STY.smooth, rough: 0.4 });
    const P = [[o, 80.1], [o, 80.6], [o - s * 0.18, 81.1], [o - s * 0.6, 81.42], [x, 81.47]]; for (let i = 0; i + 1 < P.length; i++) G.tube(P[i][0], P[i][1], z, P[i + 1][0], P[i + 1][1], z, 0.1, 0.1, near ? 8 : 4); G.box(x - 0.06, 81.41, z - 3.56, x + 0.06, 81.53, z + 3.56, ''); for (const e of [-1, 1]) G.tube(x, 81.5, z + e * 3.5, x, 88.4, z + e * 3.5, 0.05, 0.05, near ? 8 : 4);
    const g = s < 0 ? K.pitch.u[0] : K.pitch.u[1], y = 78.5, m = (K.pitch.v[0] + K.pitch.v[1]) / 2, at = (a, h, b) => { const p = F.w(g + s * a, m + b); return [p[0], y + h, p[1]]; }; W.use(WHITE, 1); for (const e of [-3.66, 3.66]) { W.seg(...at(0, 0, e), ...at(0, 2.44, e), 0.055); if (near) { W.seg(...at(0, 2.44, e), ...at(0.9, 2.44, e), 0.025); W.seg(...at(0.9, 2.44, e), ...at(2, 0, e), 0.025); W.seg(...at(0, 0.02, e), ...at(2, 0.02, e), 0.025); } } W.seg(...at(0, 2.44, -3.66), ...at(0, 2.44, 3.66), 0.055);
    if (near) { W.use(0x9b9c98, 1); for (let i = 0; i <= 24; i++) { const b = -3.66 + 7.32 * i / 24; W.seg(...at(0, 2.42, b), ...at(0.9, 2.42, b), 0.0025); W.seg(...at(0.9, 2.42, b), ...at(2, 0.02, b), 0.0025); } for (let i = 0; i <= 9; i++) W.seg(...at(0.9 + 1.1 * i / 9, 2.42 - 2.4 * i / 9, -3.66), ...at(0.9 + 1.1 * i / 9, 2.42 - 2.4 * i / 9, 3.66), 0.0025); for (const e of [-3.66, 3.66]) for (let i = 1; i < 8; i++) { const h = 2.42 * i / 8; W.seg(...at(0, h, e), ...at(2 - 1.1 * h / 2.42, h, e), 0.0025); } }
  }
  ctx.put('terraces', S); ctx.put('goals', G); ctx.wires('rails', W, {});
};

// ---- the arch: x along its front (to the right as seen from the field), z towards the field in the east; y = 82.75, middle of the opening at 0
export const arch = (ctx, near) => {
  const G = ctx.geo(), A = stand(-3313.55, 3863.8, PI / 2), y = 82.75, H = 7.55, D = 1.9, r = 3.02, spring = 4.45, cream = (sty = STY.spPlaster) => G.use(CREAM, { sty, rough: 0.9 }), pink = () => G.use(PINK, { sty: STY.spPlaster, rough: 0.88 }), seg = near ? 20 : 10;
  for (const side of [0, 1]) { // both faces alike: the wall with the opening, rusticated piers, a base of pink plaster
    A(G, 0, 0, 0, side * PI); cream(); pierce(G, -4.7, 4.7, y - 1.2, y + 10.1, D - 0.3, [{ x: 0, w: 2 * r, sill: y - 1.2, spring: y + spring, rise: r, point: 0, seg }], { depth: D - 0.3 });
    for (const s of [-1, 1]) { const a = s < 0 ? -H : 4.7, b = s < 0 ? -4.7 : H; cream(STY.spRust); G.box(a, y + 2.42, D - 0.4, b, y + 10.1, D, 'kbt'); pink(); G.box(a - (s < 0 ? 0.1 : 0), y - 1.2, D - 0.4, b + (s > 0 ? 0.1 : 0), y + 2.42, D + 0.1, 'kb'); G.box(s < 0 ? -4.7 : r + 0.25, y - 1.2, D - 0.32, s < 0 ? -r - 0.25 : 4.7, y + 2.3, D - 0.2, 'kb'); }
    pink(); G.box(-4.7, y + 9.2, D - 0.34, 4.7, y + 10.1, D - 0.26, 'k'); cream(); G.box(-H - 0.08, y + 10.1, D - 0.4, H + 0.08, y + 10.45, D + 0.1, 'k'); G.box(-H, y + 10.45, D - 0.4, H, y + 11.2, D + 0.02, 'kbt');
    if (near) { const P = arc(0, y + spring, r + 0.18, r + 0.18, 180, 0, seg), Q = arc(0, y + spring, r + 0.36, r + 0.36, 180, 0, seg); for (let i = 0; i < seg; i++) G.quad(P[i][0], P[i][1], D - 0.27, P[i + 1][0], P[i + 1][1], D - 0.27, Q[i + 1][0], Q[i + 1][1], D - 0.27, Q[i][0], Q[i][1], D - 0.27); }
  }
  A(G); cream(); G.wall(H, D - 0.4, H, -D + 0.4, y - 1.2, y + 11.2); G.wall(-H, -D + 0.4, -H, D - 0.4, y - 1.2, y + 11.2); pink(); G.box(-H - 0.55, y + 11.2, -D - 0.5, H + 0.55, y + 11.9, D + 0.5, ''); G.box(-H - 0.3, y + 10.95, -D - 0.25, H + 0.3, y + 11.2, D + 0.25, 't'); cream(); G.box(-H, y + 11.9, -D, H, y + 13.45, D, 'b'); if (near) G.box(-H - 0.06, y + 13.4, -D - 0.06, H + 0.06, y + 13.55, D + 0.06, 'b');
  // the two ticket booths behind it
  for (const [x, z] of [[9.4, -9.2], [-9.4, -9.2]]) { cream(); G.box(x - 1.6, y - 0.6, z - 1.3, x + 1.6, y + 2.9, z + 1.3, 'bt'); pink(); G.box(x - 1.95, y + 2.9, z - 1.65, x + 1.95, y + 3.15, z + 1.65, ''); G.box(x - 1.64, y - 0.6, z - 1.34, x + 1.64, y + 0.75, z + 1.34, 'b'); G.use(DARK, { sty: STY.smooth, rough: 0.2 }); G.box(x - 0.8, y + 1.05, z + 1.3, x + 0.8, y + 2.2, z + 1.36, 'k'); G.box(x - 0.8, y + 1.05, z - 1.36, x + 0.8, y + 2.2, z - 1.3, 'f'); }
  ctx.put('arch', G);
};
