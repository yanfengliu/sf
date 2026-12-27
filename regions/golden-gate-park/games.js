import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { letters, width } from '../../src/world/assets/landmarks/kit.js';
import { bench } from './garden.js';
import { stand } from './japan.js';
import { write } from './script.js';
import { ARCHERY, DOGS, HANDBALL, SHOES } from './sport.plan.js';

// What stands at the smaller places for games: stakes and boards of the horseshoe pits, the wall of the handball courts, benches and notice board of the skating place, targets of the archers, fences and benches of the dog yards, benches at the petanque court.
// Ground and lines: sport.ground.js, places: sport.plan.js, sources and guesses: notes.md.
plain('spWood', 'concrete', { weather: [0.16, 0.16, 0.16, 0] });
plain('spPlank', 'concrete', { joint: [0.16, 0, 0.007, 0.4], weather: [0.22, 0.2, 0.2, 0] });
plain('spPlaster', 'concrete', { weather: [0.1, 0.2, 0.08, 0] });
const { PI, hypot, max, round, atan2, cos, sin } = Math, RAD = PI / 180, GREEN = 0x1f4430, IRON = 0x26352c, REDWOOD = 0x4a2a20, TIMBER = 0x5a4c3c, STEEL = 0x7b8083, PALE = 0xb1afa6, STONE = 0x77736a;
// The benches are the same in the far version: they are few, and nothing changes when one comes near.
const seat = (G, near, x, z, y, look, l = 1.9, o = {}) => { G.at(x, 0, z, look * RAD); bench(G, 0, 0, y, l, { wood: GREEN, iron: IRON, supports: 2, ...o }); }; // look: degrees, 0 to the south, 90 to the east

// A low fence: posts and two rails; the wire in it is baked with the fences of the yards.
function fence(W, P, y, high, near, closed = true) { const n = P.length; W.use(0x4d5552, 0.95); for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P[i], b = P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, round(l / 3.05)), at = t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, y(x, z), z]; }; for (let j = 0; j < m; j++) { const p = at(j / m), q = at((j + 1) / m); W.seg(p[0], p[1] - 0.2, p[2], p[0], p[1] + high, p[2], 0.026); W.seg(p[0], p[1] + high, p[2], q[0], q[1] + high, q[2], 0.018); if (near) W.seg(p[0], p[1] + 0.06, p[2], q[0], q[1] + 0.06, q[2], 0.006); } } }
// A notice board under a small roof, as they stand at the park's entrances. It looks to +z of the frame.
function board(G, near, y, lines) {
  const brown = k => G.use(k ? 0x3b251c : REDWOOD, { sty: STY.spWood, rough: 0.8 }); brown(); for (const s of [-1, 1]) { G.box(s * 0.82 - 0.07, y - 0.3, -0.07, s * 0.82 + 0.07, y + 2.35, 0.07, 'bt'); G.use(0x86827a, { sty: STY.concrete, rough: 0.9 }); G.lathe(s * 0.82, 0, [[0.25, y - 0.3], [0.25, y + 0.14], [0.22, y + 0.16], [0, y + 0.16]], 12); brown(); }
  for (const h of [0.72, 1.86]) G.box(-0.75, y + h, -0.06, 0.75, y + h + 0.12, 0.06, 'lr'); G.use(0x8f8468, { sty: STY.spWood, rough: 0.9 }); G.box(-0.75, y + 0.84, -0.03, 0.75, y + 1.86, 0.02, 'blrt'); G.use(0x2c211e, { sty: STY.smooth, rough: 0.6 }); G.box(-0.72, y + 2.02, -0.02, 0.72, y + 2.32, 0.06, '');
  brown(1); G.quad(-1.15, y + 2.32, 0.62, 1.15, y + 2.32, 0.62, 1.15, y + 2.72, 0, -1.15, y + 2.72, 0); G.quad(1.15, y + 2.32, -0.62, -1.15, y + 2.32, -0.62, -1.15, y + 2.72, 0, 1.15, y + 2.72, 0); G.quad(-1.15, y + 2.66, 0, 1.15, y + 2.66, 0, 1.15, y + 2.26, 0.62, -1.15, y + 2.26, 0.62); G.quad(1.15, y + 2.66, 0, -1.15, y + 2.66, 0, -1.15, y + 2.26, -0.62, 1.15, y + 2.26, -0.62); G.box(-1.15, y + 2.26, 0.6, 1.15, y + 2.33, 0.63, ''); G.box(-1.15, y + 2.26, -0.63, 1.15, y + 2.33, -0.6, ''); brown(); for (const s of [-1, 1]) G.box(s * 0.98 - 0.05, y + 2.2, -0.5, s * 0.98 + 0.05, y + 2.36, 0.5, '');
  if (!near) return; G.use(0xb2afa4, { sty: STY.smooth, rough: 0.6 }); lines.forEach(([t, h], i) => write(G, t, 0, y + 2.2 - i * 0.12, 0.062, h, { a: 0.5, d: 0.008 })); for (const [x, h, w, k] of [[-0.6, 1.36, 0.28, 0.4], [-0.27, 1.36, 0.28, 0.4], [0.16, 1.42, 0.44, 0.32]]) G.box(x, y + h, 0.02, x + w, y + h + k, 0.028, 'k');
}

// ---- horseshoe pits
export const pits = (ctx, near) => {
  const G = ctx.geo(), W = ctx.thin(), F = stand(SHOES.at[0], SHOES.at[1], -SHOES.turn * RAD), y = SHOES.y, [w, l] = SHOES.pit, U = SHOES.courts * SHOES.gap / 2; F(G);
  for (const e of [-1, 1]) {
    G.use(TIMBER, { sty: STY.spPlank, rough: 0.9 }); G.box(-U, y - 0.3, e * 7.28 - 0.03, U, y + 0.5, e * 7.28 + 0.03, 'b'); G.use(0x43382c, { sty: STY.spWood, rough: 0.9 }); for (let i = 0; i <= SHOES.courts; i++) { const u = -U + i * SHOES.gap; G.box(u - 0.06, y - 0.3, e * 7.36 - 0.05, u + 0.06, y + 0.56, e * 7.36 + 0.05, 'b'); }
    SHOES.u.forEach((u, i) => { const v = e * SHOES.stake; G.use(TIMBER, { sty: STY.spWood, rough: 0.9 }); for (const s of [-1, 1]) { G.box(u + s * (w / 2 + 0.05) - 0.05, y - 0.15, v - l / 2 - 0.1, u + s * (w / 2 + 0.05) + 0.05, y + 0.05, v + l / 2 + 0.1, 'b'); G.box(u - w / 2, y - 0.15, v + s * (l / 2 + 0.05) - 0.05, u + w / 2, y + 0.05, v + s * (l / 2 + 0.05) + 0.05, 'blr'); }
      W.use(STEEL, 1); const [x0, z0] = F.w(u, v), [x1, z1] = F.w(u, v - e * 0.076); W.seg(x0, y - 0.1, z0, x1, y + 0.36, z1, 0.0127); if (near) { F(G, u, 0, e * 7.25, e > 0 ? PI : 0); G.use(PALE, { sty: STY.smooth, rough: 0.7 }); letters(G, String(i + 1), 0, y + 0.18, 0.032, 0.2, { d: 0.004, t: 0.2 }); F(G); } });
  }
  for (const [u, v, t] of [[-26.6, -3.5, 90], [-26.6, 3.5, 90], [26.6, -3.5, -90], [26.6, 3.5, -90]]) { F(G, u, 0, v, t * RAD); bench(G, 0, 0, y, 2.2, { wood: GREEN, iron: IRON, supports: 2 }); } F(G, -28.6, 0, 9.4, 40 * RAD); board(G, near, y + 0.1, [['Horseshoe Pits', 0.12]]); ctx.put('pits', G); ctx.wires('stakes', W, {});
};

// ---- handball: the long wall of the old building is the front wall of four courts; painted lines up the wall, a low bench
export const handball = (ctx, near) => {
  const G = ctx.geo(), F = stand(HANDBALL.at[0], HANDBALL.at[1], -HANDBALL.turn * RAD), y = HANDBALL.y, U = HANDBALL.wide * HANDBALL.courts / 2; F(G); G.use(0x9a968b, { sty: STY.spPlaster, rough: 0.88 }); G.box(-U - 0.3, y - 0.6, 0.02, U + 0.3, y + 5.6, 0.14, 'kb');
  G.use(0xb9b7ae, { sty: STY.smooth, rough: 0.7 }); for (let i = 0; i <= HANDBALL.courts; i++) { const u = -U + i * HANDBALL.wide; G.box(u - 0.025, y, 0.14, u + 0.025, y + 4.9, 0.146, 'kb'); } G.box(-U + 0.025, y + 4.85, 0.14, U - 0.025, y + 4.9, 0.146, 'k'); if (near) for (let i = 0; i < HANDBALL.courts; i++) letters(G, String(i + 1), -U + (i + 0.5) * HANDBALL.wide, y + 5.05, 0.147, 0.36, { d: 0.004, t: 0.18 });
  for (const u of [-9, 3]) { F(G, u, 0, 12.2, PI); bench(G, 0, 0, y + (u < 0 ? 0.02 : 0.1), 2.4, { wood: GREEN, iron: IRON, supports: 2 }); } ctx.put('courts', G);
};

// ---- the skating place at Sixth Avenue
export const skating = (ctx, near) => {
  const G = ctx.geo(); for (const [x, z, t] of [[-3907.9, 3227.6, 72], [-3906.9, 3221.5, 80], [-3906.4, 3215.2, 88], [-3890.4, 3225.2, -110], [-3886.6, 3215.4, -112], [-3882.2, 3205.4, -114]]) seat(G, near, x, z, 72.75, t); G.at(-3902.6, 0, 3240.6, 24 * RAD); board(G, near, 72.7, [['Golden Gate Park', 0.115], ['6th AVENUE', 0.075]]); ctx.put('benches', G);
};

// ---- archery: straw on frames of wood, paper faces with coloured rings, looking to the west
const FACE = [[0.61, 0xa9a89f], [0.488, 0x1d1e20], [0.366, 0x2a6f94], [0.244, 0x9d2a26], [0.122, 0xc29c22]];
export const targets = (ctx, near) => {
  const G = ctx.geo(), [a, b] = ARCHERY.line, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ARCHERY.targets.forEach(([x, z], i) => { const y = ARCHERY.y(x, z), t = atan2(mid[0] - x, mid[1] + (z - mid[1]) * 0.8 - z), r = i % 3 === 1 ? 0.8 : 1; G.at(x, 0, z, t); G.use(0x9a8354, { sty: STY.spWood, rough: 0.95 }); for (let k = 0; k < 3; k++) G.box(-0.66, y + 0.32 + k * 0.45, -0.24, 0.66, y + 0.75 + k * 0.45, 0.2, ''); G.use(TIMBER, { sty: STY.spWood, rough: 0.9 }); for (const s of [-1, 1]) { G.box(s * 0.74 - 0.045, y - 0.2, 0, s * 0.74 + 0.045, y + 1.78, 0.09, 'b'); G.beam(s * 0.74, y - 0.1, -0.95, s * 0.74, y + 1.5, 0, 0.08, 0.06); } G.box(-0.78, y + 0.2, -0.22, 0.78, y + 0.3, 0.2, '');
    FACE.forEach(([q, c], k) => { if (!near && k % 2) return; G.use(c, { sty: STY.smooth, rough: 0.8 }); const o = G.n, n = near ? 24 : 10, d = 0.206 + k * 0.005; G.v(0, y + 1.0, d, 0, 0, 1, 0, 0); for (let j = 0; j <= n; j++) { const w = j / n * 2 * PI; G.v(q * r * cos(w), y + 1.0 + q * r * sin(w), d, 0, 0, 1, 0, 0); } for (let j = 1; j <= n; j++) G.t(o, o + j, o + j + 1); }); });
  // low posts on the line of shooting, benches behind it, the board with the rules
  for (let i = 0; i < 9; i++) { const x = a[0] + (b[0] - a[0]) * i / 8, z = a[1] + (b[1] - a[1]) * i / 8, y = ARCHERY.y(x, z); G.at(x, 0, z, 0.1); G.use(PALE, { sty: STY.spWood, rough: 0.8 }); G.box(-0.05, y - 0.2, -0.05, 0.05, y + 0.42, 0.05, 'b'); } for (const k of [0.12, 0.4, 0.68, 0.92]) { const x = a[0] + (b[0] - a[0]) * k - 5.4, z = a[1] + (b[1] - a[1]) * k; seat(G, near, x, z, ARCHERY.y(x, z), 96, 2.2); }
  G.at(-7735.8, 0, 3544.2, 200 * RAD); board(G, near, ARCHERY.y(-7735, 3544), [['Archery Field', 0.12]]); ctx.put('targets', G);
};

// ---- dogs
export const dogs = (ctx, near) => {
  const G = ctx.geo(), W = ctx.thin(), [big, small] = DOGS.y; fence(W, DOGS.big, big, DOGS.high, near); fence(W, DOGS.small, small, DOGS.high, near);
  // gates: a small cage of two doors, so that no dog slips out
  DOGS.gates.forEach(([x, z], i) => { const y = (i ? small : big)(x, z), t = i ? -0.06 : PI / 2 + 0.05, c = cos(t), s = sin(t), at = (u, v) => [x + u * c + v * s, z - u * s + v * c]; W.use(0x3f4745, 0.95); for (const v of [0, 1.7]) for (const u of [-0.62, 0.62]) { const p = at(u, v); W.seg(p[0], y - 0.2, p[1], p[0], y + 1.5, p[1], 0.036); } for (const [p, q] of [[at(-0.62, 0), at(-0.62, 1.7)], [at(0.62, 0), at(0.62, 1.7)], [at(-0.62, 1.7), at(0.62, 1.7)]]) for (const h of [0.08, 0.6, DOGS.high]) W.seg(p[0], y + h, p[1], q[0], y + h, q[1], 0.018); });
  for (const [x, z, t] of [[-6988, 3388.5, 30], [-7009, 3391.5, -25], [-6983.5, 3424.5, -110], [-7022, 3435.4, 180], [-7046, 3434.4, 180], [-7063, 3423, 60], [-7052, 3414.8, 40]]) seat(G, near, x, z, big(x, z), t); for (const [x, z, t] of [[-7024, 3447.2, 0], [-7050, 3444, 0], [-7030, 3459.4, 180]]) seat(G, near, x, z, small(x, z), t);
  for (const [x, z, k] of [[-6979.6, 3414.4, 0], [-7060, 3432.6, 0], [-7015.6, 3449.6, 1]]) { const y = (k ? small : big)(x, z); G.at(x, 0, z, 0.3); G.use(0x2b3a33, { sty: STY.smooth, rough: 0.6 }); G.lathe(0, 0, [[0.26, y - 0.1], [0.28, y + 0.86], [0.31, y + 0.88], [0.2, y + 1.0], [0, y + 1.02]], 14); G.use(0x4d5552, { sty: STY.smooth, rough: 0.5 }); G.box(0.55, y - 0.2, -0.03, 0.61, y + 1.45, 0.03, 'b'); G.use(0x2c5a44, { sty: STY.smooth, rough: 0.6 }); G.box(0.46, y + 0.95, 0.03, 0.7, y + 1.4, 0.13, ''); }
  G.at(-6975.8, 0, 3407.6, 96 * RAD); board(G, near, big(-6975.8, 3407.6), [['Dog Training Area', 0.12]]); ctx.put('benches', G); ctx.wires('fences', W, {});
};

// ---- petanque: benches round the pale grit
export const petanque = (ctx, near) => { const G = ctx.geo(); for (const [x, z, t] of [[-6931, 3403.2, 5], [-6921, 3404.4, -8], [-6912.6, 3407.4, -28], [-6918.6, 3422.6, 160], [-6933.6, 3417.2, 160]]) seat(G, near, x, z, 34.52, t); ctx.put('benches', G); };
