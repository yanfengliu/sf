import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win, mould, line, pierce, ribbon, ball } from '../../src/world/assets/landmarks/kit.js';
import { rnd } from './kit.js';
import { workshop, aim, paint, flat, fan } from './signs.js';
import { marquee, entrance } from './alexandria-signs.js';

// Alexandria Theatre, 1923 by the Reid brothers in an Egyptian manner: a long hall with leaning gates and palm columns, at the crossing a round corner with six columns, over it a balustrade, before it the marquee of 1942.
// Shown as the laser saw it in 2023: empty since 2004, boarded up, the paint peeling, no letter lit, the tower and the tall sign taken down in January of that year.
// Drawn at rest: x runs east, z south towards Geary Boulevard, y metres above the sea. Sizes from the scan, from measured drawings of 2011 and from a photograph whose standpoint was computed from both.
const PLACE = frame(-5093, 2318, 3.6 * Math.PI / 180), HALF = Math.PI / 2;
const CREAM = 0xdccc9c, SHADE = 0xcab98b, LOWER = 0xe2d6b0, STAIN = 0xb9a573, BARE = 0xbdb59d, RUST = 0x8d5e3c, ROOF = 0xa39f95, TOP = 60.88;
plain('alPlaster', 'concrete', { weather: [0.07, 0.11, 0.06, 0] });
plain('alRoof', 'concrete', { joint: [2.2, 0, 0.02, 0.08], weather: [0.16, 0.06, 0.16, 0] });
plain('alShutter', 'smooth', { joint: [0, 0.11, 0.022, 0.4], weather: [0.1, 0.12, 0.05, 0] });
plain('alBoards', 'smooth', { joint: [1.22, 2.44, 0.014, 0.5], weather: [0.14, 0.16, 0.04, 0] });
win('alBlocks', { cell: [0.94, 1.41], open: [0.03, 0.03, 0.97, 0.97], depth: 0.03, bar: [0.022, 0.022], panes: [5, 7], glass: '#8a8878', frame: '#5b564b', blinds: 0, lit: 0, tilt: 0.06, rough: 0.8, kind: 'metal', weather: [0.06, 0.08, 0, 0] });
win('alShop', { cell: [1.24, 2.5], open: [0.05, 0.2, 0.95, 0.97], depth: 0.05, bar: [0, 0], panes: [1, 1], glass: '#1a1714', frame: '#4c3222', blinds: 0, lit: 0, tilt: 0.02, rough: 0.4, kind: 'metal', weather: [0.05, 0.06, 0, 0] });
const plaster = (G, c = CREAM, seed = 1) => G.use(c, { sty: STY.alPlaster, rough: 0.92, seed });

export default (ctx, near) => {
  const part = workshop(ctx, near, PLACE); part('alexandria hall', T => { hall(T); front(T); east(T); }); part('alexandria corner', drum); part('alexandria marquee', marquee); part('alexandria entrance', entrance);
  // nothing of the theatre is lit any more but one bare bulb behind the bars
  ctx.glow(PLACE.w(8.7, 48.35, 29.7), { cd: 34, tone: [1.35, 0.95, 0.5], reach: 8 });
};

// ---- the hall: outer walls in one line, from the round corner round the back to the front ----
const LINE = [[12.6, 24.9], [12.6, 14.55], [12.26, 14.55], [12.26, -4.2], [12.6, -4.2], [12.6, -14.5], [7.5, -24.7], [-6.25, -24.7], [-11.6, -15], [-12.42, 31.15], [6.1, 31.15]];
function hall(T) {
  const { G, near } = T, up = x => 61.08 - 0.092 * Math.abs(x - 0.5), slope = P => { for (let i = 1; i + 1 < P.length; i++) G.tri(...[P[0], P[i], P[i + 1]].flatMap(([x, z]) => [x, up(x), z])); };
  plaster(G, CREAM, 2); mould(G, LINE, [[0, 44.6], [0, TOP], [-0.3, TOP], [-0.3, 59.4]]); G.wall(11.4, 24.9, 12.6, 24.9, 48.5, TOP); G.wall(6.1, 31.15, 6.1, 30.4, 59.3, TOP);
  G.use(ROOF, { sty: STY.alRoof, rough: 0.94, seed: 3 }); slope([[0.5, 27.6], [0.5, -24.5], [-6.1, -24.5], [-11.35, -15], [-12.15, 27.6]]); slope([[0.5, -24.5], [0.5, 27.6], [11.1, 27.6], [11.72, 25.1], [12.32, 24.7], [12.32, -14.6], [7.4, -24.5]]);
  G.quad(-12.2, 60.02, 30.9, 6.36, 60.02, 30.9, 6.36, 60.02, 27.6, -12.2, 60.02, 27.6); G.tri(-12.2, 59.9, 27.6, 12, 59.9, 27.6, 0.5, up(0.5), 27.6);
  G.use(0xaca89f, { sty: STY.alRoof, rough: 0.94, seed: 4 }); G.lathe(0.6, 4.4, [[11, 59.8], [8.5, 61.12], [6.5, 61.8], [4.5, 62.4], [2.5, 62.86], [0, 63.2]], near ? 40 : 16, { smooth: true });
  paint(G, 0x8b867c, { rough: 0.7 }); for (const [x, z, w, h] of [[3.5, 28.4, 0.45, 0.5], [-7.5, 21, 0.6, 0.7], [-7.8, -9, 0.5, 0.6], [6.4, -17, 0.7, 0.8], [0.6, 4.4, 0.5, 2.9]]) G.box(x - w, up(x) - 0.4, z - w, x + w, up(x) + h, z + w, 'b');
}

// An Egyptian gate on a wall in the plane z: a roll climbs two leaning edges and crosses under a hollow cornice with a heavy slab. a, b: ends of the slab; k: how far it stands out; back: how far the slab reaches behind the wall.
function gate(T, a, b, z, k = 1, back = 0) {
  const { G, near } = T, e = 0.85 * k, s = 0.7, y = 57.42, r = 0.17, n = near ? 10 : 4, C = near ? [[0, 57.62], [0.04, 57.92], [0.14, 58.2], [0.32, 58.47], [0.6, 58.68]] : [[0, 57.62], [0.14, 58.2], [0.6, 58.68]];
  plaster(G, SHADE); mould(G, [[a + e, z - 0.02], [a + e, z], [b - e, z], [b - e, z - 0.02]], C.map(([o, v]) => [o * k, v])); plaster(G, CREAM, 5); mould(G, [[a + e, z - 0.02], [a + e, z], [b - e, z], [b - e, z - 0.02]], [[0.6 * k, 58.68], [e, 58.7], [e, 59.35], [-back - 0.02, 59.35]]);
  G.tube(a + s, y, z + 0.03, b - s, y, z + 0.03, r, r, n);
  for (const [p, q] of [[a + s, a], [b - s, b]]) { G.tube(q, 48.9, z + 0.03, p, y, z + 0.03, r, r, n); G.tube(q - 0.36, 48.76, z + 0.04, q + 0.36, 48.76, z + 0.04, 0.2, 0.2, n); if (near) { ball(G, p, y, z + 0.03, r * 1.02, 10); for (const u of [-0.36, 0.36]) ball(G, q + u, 48.76, z + 0.04, 0.2, 10); } }
}
// A capital that opens like a palm: levels [height, half its width, how far it stands out].
function flare(G, x, z, L) {
  for (let i = 0; i + 1 < L.length; i++) { const [a, h, o] = L[i], [b, k, p] = L[i + 1]; G.quad(x - h, a, z + o, x + h, a, z + o, x + k, b, z + p, x - k, b, z + p); G.quad(x - h, a, z, x - h, a, z + o, x - k, b, z + p, x - k, b, z); G.quad(x + h, a, z + o, x + h, a, z, x + k, b, z, x + k, b, z + p); }
  const [y, h, o] = L[L.length - 1]; G.quad(x - h, y, z + o, x + h, y, z + o, x + h, y, z, x - h, y, z);
}
// Small windows that never were any: a panel a little darker than the wall, framed near by.
function blind(T, x, y, z, w = 0.55, h = 1) {
  const { G, D, near } = T; plaster(G, SHADE, 7); flat(G, x - w / 2, y, x + w / 2, y + h, z + 0.008); if (!near) return;
  plaster(D); ribbon(D, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]], 0.07, z + 0.045, 0.045, { closed: true });
}
// Where the paint came off, and where rust ran down: only near by.
const patch = (D, x, y, z, s, i, c = BARE) => { plaster(D, c, 30 + i); fan(D, Array.from({ length: 9 }, (_, j) => { const a = j / 9 * Math.PI * 2, r = s * (0.35 + 0.65 * rnd(i, j, 5)); return [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 1.15]; }), z); };
const TINT = [0xc2a26c, 0xb5905a, 0xa57d4e, 0xc9ad78];
const streak = (D, x, y, z, i, long = 0.6) => { const w = 0.008 + 0.022 * rnd(i, 1), l = long * (0.45 + 0.55 * rnd(i, 2)); plaster(D, TINT[Math.floor(rnd(i, 3) * 4)], 40 + i); D.quad(x - w * 0.6, y - l, z, x + w * 0.6, y - l, z, x + w, y, z, x - w, y, z); };

// ---- the front on Geary Boulevard ----
const COL = [-7, -2.95, 1.1], MID = [-9.05, -4.97, -0.92, 3.1];
function front(T) {
  const { G, D, near } = T, Z = 31.42, shops = [[-9.8, 3.9], [-5.83, 3.75], [-1.33, 3.85], [2.8, 3.7]];
  plaster(G, LOWER, 8); pierce(G, -12.42, 5.9, 44.6, 50, Z, shops.map(([x, w], i) => ({
    x, w, sill: 45.5, spring: 48.45, depth: 0.21, back: (g, o, z) => {
      const l = x - w / 2, r = x + w / 2, q = (y0, y1, ...uv) => g.quad(l, y0, z, r, y0, z, r, y1, z, l, y1, z, ...uv);
      if (i === 0) { g.use(0x4c3222, { sty: STY.alShop, rough: 0.35, seed: 21 }); q(45.7, 48.45, 0, 0, 3, 1); paint(g, 0x4c3222, { rough: 0.6 }); q(45.5, 45.7); } else { g.use([0, 0x8f8a7d, 0x9a8460, 0x747b79][i], { sty: i === 2 ? STY.alBoards : STY.alShutter, rough: 0.7, seed: 20 + i }); q(45.5, 48.45, 0, 0, w, 2.95); }
    },
  })));
  plaster(G); pierce(G, -12.42, 5.9, 50, 54.2, Z, MID.flatMap((m, i) => [-0.68, 0.68].map(o => ({ x: m + o, w: 0.94, sill: 51.24, spring: 52.65, depth: 0.09, back: (g, h, z) => { g.use(0x5b564b, { sty: STY.alBlocks, rough: 0.8, seed: 50 + i * 2 + (o > 0) }); g.quad(h.x - 0.47, 51.24, z, h.x + 0.47, 51.24, z, h.x + 0.47, 52.65, z, h.x - 0.47, 52.65, z, 0, 0, 1, 1); } }))));
  plaster(G); G.wall(-12.42, Z, 5.9, Z, 54.2, 58.8); G.wall(5.9, Z, 5.9, 30.3, 48.5, 58.8); gate(T, -12.8, 5.8, Z, 0.82, 0.27);
  for (const i of [0, 1, 3]) blind(T, MID[i], 55.2, Z, 0.52);
  // ledge under the panes of glass brick, mouldings over the shops, three slim columns with a ball on top
  plaster(G, SHADE); G.box(-10.4, 50.86, Z, 4.6, 51.2, Z + 0.2, 'k'); G.box(-12.42, 49.94, Z, 5.8, 50.08, Z + 0.12, 'k'); G.box(-12.42, 49.62, Z, 5.8, 49.7, Z + 0.07, 'k');
  for (const x of COL) {
    plaster(G); G.lathe(x, Z, [[0.23, 51.2], [0.19, 56.2]], near ? 14 : 6, { smooth: near }); flare(G, x, Z, near ? [[56.2, 0.21, 0.2], [56.42, 0.23, 0.22], [56.68, 0.29, 0.28], [56.86, 0.37, 0.36], [56.94, 0.42, 0.42], [57.06, 0.44, 0.44]] : [[56.2, 0.21, 0.2], [56.68, 0.3, 0.29], [57.06, 0.44, 0.44]]);
    if (near) { ball(G, x, 57.24, Z + 0.12, 0.2, 12); plaster(D, SHADE); for (let i = -3; i <= 3; i++) D.box(x + i * 0.055 - 0.014, 56.22, Z + 0.2, x + i * 0.055 + 0.014, 56.42, Z + 0.235, 'k'); } else G.box(x - 0.17, 57.06, Z, x + 0.17, 57.42, Z + 0.28, 'k');
    plaster(G); G.box(x - 0.3, 59.35, 31.15, x + 0.3, TOP, 31.29, 'k');
  }
  // a lamp shaped like a beehive in the third bay, dark
  plaster(G, SHADE); G.lathe(MID[2], Z, [[0.27, 55.3], [0.25, 55.55], [0.15, 55.92], [0, 56.12]], near ? 14 : 6, { smooth: true }); paint(G, 0x35302a, { rough: 0.8 }); G.lathe(MID[2], Z, [[0, 55.34], [0.26, 55.3]].reverse(), near ? 14 : 6);
  // blank sign boards; the wall that closes the gap to the neighbour, and the foot of the corner that runs out over it
  paint(G, 0x26231f, { rough: 0.55 }); G.box(-11.6, 48.6, Z, -7.9, 49.3, Z + 0.12, 'k'); G.box(-7.7, 48.6, Z, -0.1, 49.24, Z + 0.1, 'k'); paint(G, 0xc9c3b2, { rough: 0.55 }); G.box(0.95, 48.6, Z, 4.7, 49.28, Z + 0.12, 'k');
  plaster(G, LOWER, 9); G.wall(-13.95, Z - 0.08, -12.42, Z - 0.08, 44.6, 48.6); G.quad(-13.95, 48.6, Z - 0.08, -12.42, 48.6, Z - 0.08, -12.42, 48.6, Z - 0.5, -13.95, 48.6, Z - 0.5); paint(G, 0x6d5f49, { rough: 0.7 }); G.box(-13.7, 45.6, Z - 0.08, -12.7, 47.75, Z - 0.03, 'k');
  const F = [[-12.42, 57.3], [-12.72, 53.6], [-13.05, 51], [-13.32, 50.2], [-13.9, 49.5], [-13.9, 48.6]]; plaster(G); for (let i = 0; i + 1 < F.length; i++) { const [a, y] = F[i], [b, v] = F[i + 1]; G.quad(b, v, Z, -12.42, v, Z, -12.42, y, Z, a, y, Z); G.quad(b, v, Z - 0.4, b, v, Z, a, y, Z, a, y, Z - 0.4); }
  if (!near) return;
  for (let i = 0; i < 40; i++) streak(D, -12.5 + 18 * rnd(i, 9), 59.33, Z + 0.703, i, 0.55); for (const [x, y, s] of [[-10.6, 53.4, 0.35], [-3.9, 54.3, 0.28], [4.3, 53.5, 0.42], [0.2, 50.5, 0.3], [-11.9, 51.9, 0.3]]) patch(D, x, y, Z + 0.006, s, Math.round(x * 7 + 200));
}

// ---- the long side on 18th Avenue ----
const PIL = [-10.15, -5.15, -0.25];
function east(T) {
  const { G, D, W, near } = T, P = 12.26, B = 12.6; aim(T, 0, 0, 0, HALF); gate(T, -24.5, -15.15, B); gate(T, 4.8, 13.85, B);
  for (const c of [-19.8, 9.3]) for (const o of [-2.2, 0, 2.2]) blind(T, c + o, 55.55, B); for (const x of [-12.6, -7.65, -2.7, 2.25]) blind(T, x, 53.95, P);
  // the lower part was painted over again and again
  plaster(G, LOWER, 11); for (const [a, b] of [[-14.5, -10.7], [-9.6, -5.7], [-4.6, -0.8], [0.3, 4.15]]) flat(G, a, 46, b, 50.45, P + 0.006); for (const [a, b, y] of [[-24.2, -17.4, 48.3], [6.2, 10.4, 49.2], [11.2, 14.3, 48.4]]) flat(G, a, 45.6, b, y, B + 0.006);
  plaster(G); G.tube(-14.55, 57.35, P + 0.02, 4.2, 57.35, P + 0.02, 0.15, 0.15, near ? 10 : 4);
  for (const x of PIL) {
    plaster(G, CREAM, 12); G.box(x - 0.5, 45, P, x + 0.5, 48.7, B, 'k'); flare(G, x, P, near ? [[48.7, 0.53, 0.34], [56.1, 0.44, 0.34], [56.36, 0.47, 0.38], [56.62, 0.58, 0.5], [56.82, 0.74, 0.66], [56.93, 0.86, 0.78]] : [[48.7, 0.53, 0.34], [56.1, 0.44, 0.34], [56.62, 0.58, 0.5], [56.93, 0.86, 0.78]]);
    G.box(x - 0.9, 56.93, P, x + 0.9, 57.06, P + 0.82, 'k'); G.box(x - 0.45, 57.06, P, x + 0.45, TOP, P + 0.29, 'k'); const n = near ? 10 : 4; for (const [y, l, r, z] of [[57.35, 0.55, 0.2, B - 0.02], [48.72, 0.74, 0.22, B + 0.02]]) { G.tube(x - l, y, z, x + l, y, z, r, r, n); if (near) for (const s of [-l, l]) ball(G, x + s, y, z, r, 10); }
    if (near) { plaster(D, SHADE); for (const y of [55.84, 55.94, 56.04]) D.box(x - 0.46, y, P, x + 0.46, y + 0.035, B + 0.02, 'k'); }
  }
  for (const [a, b] of [[-13.9, -12], [-4.35, -2.4]]) { paint(G, 0xc8b98e, { rough: 0.6 }); G.box(a, 46.1, P, b, 48.35, P + 0.05, 'k'); if (near) { paint(D, 0x5f5641, { rough: 0.7 }); D.box((a + b) / 2 - 0.012, 46.2, P + 0.05, (a + b) / 2 + 0.012, 48.33, P + 0.056, 'k'); } }
  paint(G, RUST, { rough: 0.7 }); G.tube(3.75, 46.4, P + 0.14, 3.75, 60, P + 0.14, 0.075, 0.075, near ? 8 : 4); G.box(3.55, 59.9, P, 3.95, 60.35, P + 0.3, 'k');
  // fire escape: a balcony with a roof, a steep stair, a landing whose ladder is gone
  const [a, b] = [-22.1, -18.3], F = 51.62; plaster(G, SHADE, 13); G.box(a, F - 0.13, B, b, F, B + 1.24, 'k'); G.box(a - 0.05, 54.36, B, b + 0.05, 54.5, B + 1.3, 'k'); for (const x of [a + 0.06, b - 0.06]) G.box(x - 0.045, F, B + 1.12, x + 0.045, 54.36, B + 1.21, 'tb');
  paint(G, 0x7d7054, { rough: 0.6 }); G.box(-21, F, B, -19.2, F + 2.1, B + 0.05, 'k'); plaster(G, SHADE, 14); G.box(-19.7, 48.84, B + 0.25, -16.1, 48.9, B + 1.1); G.beam(-20.35, F - 0.1, B + 1.02, -18.9, 48.9, B + 1.02, 0.06, 0.16); G.beam(-20.35, F - 0.1, B + 0.36, -18.9, 48.9, B + 0.36, 0.06, 0.16);
  if (near) {
    plaster(D, SHADE, 15); for (let i = 1; i < 11; i++) { const t = i / 11; D.box(-20.35 + 1.45 * t - 0.12, F - 0.12 - 2.6 * t, B + 0.38, -20.35 + 1.45 * t + 0.12, F - 0.08 - 2.6 * t, B + 1); }
    W.use(0xb5a578, 0.8); const S = (x0, y0, z0, x1, y1, z1, r) => W.seg(z0, y0, -x0, z1, y1, -x1, r), rail = (x0, x1, y, z, h, n) => { for (const v of [0.5, 1]) S(x0, y + h * v, z, x1, y + h * v, z, 0.02); for (let i = 0; i <= n; i++) S(x0 + (x1 - x0) * i / n, y, z, x0 + (x1 - x0) * i / n, y + h, z, i % 6 ? 0.009 : 0.022); };
    rail(a, b, F, B + 1.2, 1.05, 30); rail(-19.7, -16.1, 48.9, B + 1.06, 0.95, 5); for (const x of [a, b]) for (const v of [0.53, 1.05]) S(x, F + v, B, x, F + v, B + 1.2, 0.02);
    for (const x of [a + 0.3, b - 0.3]) S(x, F - 0.1, B + 1.1, x, F - 1.15, B, 0.035); for (const x of [-19.2, -16.6]) { S(x, 48.84, B + 1, x, 48.1, B, 0.03); S(x, 48.84, B, x, 48.84, B + 1, 0.03); } for (const z of [B + 0.36, B + 1.02]) S(-20.35, F + 0.85, z, -18.9, 49.8, z, 0.02);
    for (let i = 0; i < 56; i++) { const g = i % 2; streak(D, (g ? 4.9 : -24.4) + 9 * rnd(i, 19), 59.33, B + 0.853, 70 + i, 0.55); } for (const [x, y, s, z] of [[-16.6, 53.1, 0.4, B], [-13.4, 51.4, 0.5, P], [-7.2, 58.8, 0.3, P], [1.6, 51.7, 0.45, P], [7.4, 52.9, 0.5, B], [12.4, 54.2, 0.35, B], [-23.2, 50.2, 0.4, B]]) patch(D, x, y, z + 0.007, s, Math.round(x * 5 + 300));
  }
  aim(T);
}

// ---- the round corner ----
const CX = 6.36, CZ = 25.08, RAD = Math.PI / 180, AXES = [1, 18.2, 35.4, 52.6, 69.8, 87], round = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * RAD; return [CX + r * Math.sin(t), CZ + r * Math.cos(t)]; });
function drum(T) {
  const { G, D, near } = T, n = near ? 36 : 12, P = round(5.45, -6, 96, n), at = (r, a) => aim(T, CX + r * Math.sin(a * RAD), 0, CZ + r * Math.cos(a * RAD), a * RAD), band = (c, prof, seed = 1) => { plaster(G, c, seed); mould(G, P, prof, { soft: 25 }); };
  band(CREAM, [[0, 48.5], [0, 57.22]], 2); band(SHADE, [[0, 57.21], [0.22, 57.24], [0.24, 57.46], [0, 57.49]]); band(STAIN, [[0, 57.49], [0, 58.24]], 3); band(SHADE, [[0, 58.24], [0.08, 58.29], [0.08, 58.42], [0, 58.47], [0, 58.88]]);
  plaster(G, 0xcdb887, 4); mould(G, round(5.45, -7, 97, n), [[0, 58.87], [1.08, 58.87], [1.08, 59.55], [-0.4, 59.55]], { soft: 25, caps: true });
  G.use(ROOF, { sty: STY.alRoof, rough: 0.94, seed: 5 }); { const Q = round(5.45, 0, 90, near ? 18 : 6); for (let i = 0; i + 1 < Q.length; i++) G.tri(CX, 60.02, CZ, Q[i][0], 60.02, Q[i][1], Q[i + 1][0], 60.02, Q[i + 1][1]); }
  AXES.forEach((a, i) => {
    // column with its palm capital, a flat pilaster and a stepped bracket under the slab, a post of the balustrade
    at(5.55, a); plaster(G, CREAM, 6 + i); const seg = near ? 18 : 6; G.lathe(0, 0, [[0.3, 50.2], [0.26, 55.94]], seg, { smooth: near });
    if (near) for (const y of [55.94, 56, 56.06]) G.lathe(0, 0, [[0.26, y], [0.29, y + 0.015], [0.29, y + 0.045], [0.26, y + 0.06]], seg, { smooth: true }); G.lathe(0, 0, near ? [[0.27, 56.12], [0.3, 56.35], [0.36, 56.58], [0.46, 56.76], [0.53, 56.85]] : [[0.27, 55.94], [0.36, 56.58], [0.53, 56.85]], seg, { smooth: near });
    paint(G, 0x82917d, { rough: 0.7 }); G.lathe(0, 0, [[0.55, 56.85], [0.55, 56.93], [0, 56.93]], seg);
    at(5.45, a); plaster(G, SHADE, 6 + i); G.box(-0.25, 56.93, 0, 0.25, 58.1, 0.27, 'k'); G.box(-0.26, 58.1, 0, 0.26, 58.88, 0.5, 'k'); G.box(-0.26, 58.36, 0.5, 0.26, 58.88, 0.72, 'k'); G.box(-0.26, 58.55, 0.72, 0.26, 58.88, 0.86, 'k');
    at(5.42, a); plaster(G, i % 3 === 2 ? 0xc2b48e : CREAM, 16 + i); G.box(-0.27, 59.55, 0, 0.27, 60.9, 0.5); if (!near) return;
    // lotus leaves pressed into the capital, bare plaster at the posts
    at(5.55, a); plaster(D, 0xa99868, 6); const R = y => y < 56.35 ? 0.27 + (y - 56.12) * 0.13 : y < 56.58 ? 0.3 + (y - 56.35) * 0.26 : 0.36 + (y - 56.58) * 0.55, on = (f, y) => [Math.sin(f) * (R(y) + 0.008), y, Math.cos(f) * (R(y) + 0.008)];
    for (let k = -3; k <= 3; k++) for (const s of [1, 0.55]) for (const u of [-1, 1]) for (let j = 0; j < 4; j++) { const p = t => on((k * 30 + u * 15 * s * (1 - t ** 1.7)) * RAD, 56.16 + 0.6 * s * t); D.tube(...p(j / 4), ...p((j + 1) / 4), 0.011, 0.011, 4); }
    at(5.42, a); if (i !== 1) patch(D, (rnd(i, 5) - 0.5) * 0.2, 60.1 + rnd(i, 6) * 0.35, 0.505, 0.16 + 0.1 * rnd(i, 7), 60 + i);
  });
  for (let i = 0; i < 5; i++) {
    // between them: a small dark window in the frieze, above it a parapet with three slots one can look through
    const m = AXES[i] + 8.6; at(5.45, m); paint(G, 0x4f4630, { rough: 0.9 }); flat(G, -0.15, 57.58, 0.15, 58.03, 0.01); if (near) { plaster(D, SHADE); ribbon(D, [[-0.15, 57.58], [0.15, 57.58], [0.15, 58.03], [-0.15, 58.03]], 0.05, 0.035, 0.035, { closed: true }); }
    if (!near) { at(5.4, m); plaster(G, CREAM, 23); G.box(-0.6, 59.55, 0, 0.6, 60.78, 0.2); paint(G, 0x7f7866, { rough: 0.9 }); for (const s of [-0.31, 0, 0.31]) flat(G, s - 0.06, 59.9, s + 0.06, 60.6, 0.205); continue; }
    for (let k = -3; k <= 3; k++) { at(5.4, m + k * 0.155 / 5.5 / RAD); plaster(G, k === 1 || i === 3 ? 0xcfc4a2 : CREAM, 23 + i); if (k % 2) G.box(-0.1, 59.55, 0, 0.1, 60.78, 0.2); else for (const [y, v] of [[59.55, 59.9], [60.6, 60.78]]) G.box(-0.064, y, 0.005, 0.064, v, 0.195); }
    plaster(D, 0xa99868, 7); for (let k = 0; k < 13; k++) { at(5.53, m - 5.4 + k * 0.9); D.box(-0.026, 58.31, 0, 0.026, 58.41, 0.03, 'k'); }
  }
  if (near) for (let i = 0; i < 110; i++) { at(6.53, -5 + 100 * rnd(i, 29)); streak(D, 0, 59.54, 0.004 + (i % 5) * 0.0006, 120 + i, 0.66); if (i < 8) patch(D, 0, 59.2 + 0.15 * rnd(i, 31), 0.008, 0.12 + 0.13 * rnd(i, 32), 90 + i, i % 2 ? BARE : 0xb09c6c); }
  aim(T);
}
