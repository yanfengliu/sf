import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win, ribbon, pierce, pane, head, skyline } from '../../src/world/assets/landmarks/kit.js';
import { settle, settleLines } from './kit.js';
import { aim, paint } from './signs.js';
import { marquee, blade, poster, MAROON } from './balboa-signs.js';

// Balboa Theatre, 1926 by the Reid brothers: a low house with two shops, in its middle a stage-like tower with a curved top, before it the wedge of the marquee and the blade with six letters (balboa-signs.js); behind it the hall, which ends on 38th Avenue.
// Drawn at rest: x runs east from the axis of the tower, z south towards Balboa Street, y metres above the sea. Sizes from the laser scan of 2023; windows, boards and letters from two photographs whose standpoints were computed from it.
const PLACE = frame(-6889.276, 2879.954, 3.6 * Math.PI / 180), HALF = Math.PI / 2, both = f => { f(1); f(-1); };
const CREAM = 0xd3c4a0, SHADE = 0xc6b793, TAN = 0xbc9b74, SILL = 0xc3aa82, ROOF = 0xa29e96, BACK = 0xc4bba6;
plain('baPlaster', 'concrete', { weather: [0.07, 0.1, 0.06, 0] });
plain('baRoof', 'concrete', { joint: [1.8, 0, 0.02, 0.08], weather: [0.14, 0.05, 0.14, 0] });
plain('baTerrazzo', 'stone', { joint: [0.62, 0.62, 0.004, 0.12], weather: [0.05, 0.04, 0.03, 0] });
win('baSash', { cell: [0.55, 0.95], open: [0.1, 0.06, 0.9, 0.95], depth: 0.05, bar: [0, 0.05], panes: [1, 2], glass: '#20262b', frame: '#d9d3c4', blinds: 0.4, lit: 0.3, tilt: 0.03, rough: 0.5, kind: 'metal', weather: [0.04, 0.05, 0, 0] });
win('baPair', { cell: [1, 1.26], open: [0.05, 0.05, 0.95, 0.96], depth: 0.05, bar: [0.04, 0], panes: [2, 1], glass: '#20262b', frame: '#4c3a31', blinds: 0.4, lit: 0.3, tilt: 0.03, rough: 0.5, kind: 'metal', weather: [0.04, 0.05, 0, 0] });
win('baDoor', { cell: [0.83, 2.05], open: [0.14, 0.12, 0.86, 0.93], depth: 0.04, bar: [0, 0], panes: [1, 1], glass: '#5a4327', frame: '#6b4127', blinds: 0, lit: 1, tilt: 0.02, rough: 0.45, kind: 'metal', weather: [0.04, 0.05, 0, 0] });
win('baShop', { cell: [1.02, 2.5], open: [0.03, 0.17, 0.97, 0.98], depth: 0.05, bar: [0, 0], panes: [1, 1], glass: '#171b1d', frame: '#33302d', blinds: 0, lit: 0.34, tilt: 0.02, rough: 0.4, kind: 'metal', weather: [0.03, 0.03, 0, 0] });
const plaster = (G, c = CREAM, seed = 1) => G.use(c, { sty: STY.baPlaster, rough: 0.9, seed }), roof = (G, seed = 3) => G.use(ROOF, { sty: STY.baRoof, rough: 0.92, seed });

export default (ctx, near) => {
  const part = (name, build) => {
    const G = ctx.geo(), g = () => near ? ctx.geo() : G, T = { G, D: g(), M: g(), W: ctx.thin(), near }; aim(T); build(T); ctx.put(name, settle(G, PLACE)); if (!near) return;
    if (T.D.n) ctx.put(`${name}, details`, settle(T.D, PLACE), { feature: 0.08 }); if (T.M.n) ctx.put(`${name}, details, simple`, settle(T.M, PLACE), { until: 10 }); if (T.W.n) ctx.wires(`${name}, frame`, settleLines(T.W, PLACE), { round: true });
  };
  part('balboa house', T => { wings(T); tower(T); entrance(T); hall(T); });
  part('balboa marquee', marquee);
  part('balboa blade', blade);
  lights(ctx);
};

// A flat roof behind parapets: y0 foot, r0 and r1 the roof at the back and at the front, p top of the parapet. skip: sides drawn elsewhere.
function tray(G, x0, z0, x1, z1, y0, r0, r1, p, { t = 0.22, skip = '', c = CREAM, seed = 1 } = {}) {
  plaster(G, c, seed); if (!skip.includes('w')) G.wall(x0, z0, x0, z1, y0, p); if (!skip.includes('e')) G.wall(x1, z1, x1, z0, y0, p); if (!skip.includes('n')) G.wall(x1, z0, x0, z0, y0, p); if (!skip.includes('s')) G.wall(x0, z1, x1, z1, y0, p);
  const a = x0 + t, b = x1 - t, k = z0 + t, d = z1 - t, m = Math.min(r0, r1); G.ring([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], [[a, d], [b, d], [b, k], [a, k]], p);
  plaster(G, SHADE, seed); G.wall(b, d, a, d, m, p); G.wall(b, k, b, d, m, p); G.wall(a, k, b, k, m, p); G.wall(a, d, a, k, m, p); roof(G, seed); G.quad(a, r1, d, b, r1, d, b, r0, k, a, r0, k, a, d, b, k);
}
const glass = (sty, c, o) => pane(STY[sty], c, { rough: 0.4, ...o });
// A round-headed window: the arch is a shallow niche of plaster, the sash stands in its lower part.
const arched = (T, x, w, sill, spring, seed, { depth = 0.16, sash = 0.62 } = {}) => ({
  x, w, sill, spring, rise: w / 2, point: 0, seg: T.near ? 12 : 6, depth,
  back: (G, o, z) => { pane(STY.baPlaster, 0xd9ccaa, { rough: 0.9 })(G, o, z); const h = sill + (spring + w / 2 - sill) * sash, a = x - w / 2 + 0.03, b = x + w / 2 - 0.03; G.use(0xd9d3c4, { sty: STY.baSash, rough: 0.4, seed }); G.quad(a, sill, z + 0.02, b, sill, z + 0.02, b, h, z + 0.02, a, h, z + 0.02, 0, 0, 1, 1); },
});

function wings(T) {
  const { G, D, near } = T;
  tray(G, 3.4, -12, 8.775, 11.38, 54.9, 62.1, 62.55, 63.05, { skip: 's' }); tray(G, -9.875, -8.1, -3.78, 11.38, 54.9, 62.3, 62.55, 63.05, { skip: 's', seed: 2 });
  tray(G, -8.92, -9.9, -3.78, -8.1, 55.2, 62.3, 62.3, 62.8, { skip: 's', t: 0.15 }); tray(G, -8.92, -12.05, 3.4, -9.9, 55.2, 59.6, 59.9, 60.1, { c: BACK, t: 0.15, skip: 's' });
  roof(G); G.quad(-3.78, 60.4, 3, 3.4, 60.4, 3, 3.4, 60.1, -9.9, -3.78, 60.1, -9.9, -3.8, 3, 3.4, -9.9); plaster(G, BACK); G.box(-1.3, 60.1, 0.35, 1.2, 62.85, 3.1, 'b'); for (const [x, z] of [[6, 3], [-7, 1]]) G.box(x - 0.5, 62.2, z - 0.4, x + 0.5, 62.95, z + 0.4, 'b');
  both(s => {
    const [a, b] = s > 0 ? [3.975, 8.775] : [-9.875, -3.975], shop = (G, o, z) => {
      const l = o.x - o.w / 2, r = o.x + o.w / 2; G.use(0x3a3632, { sty: STY.baShop, rough: 0.35, seed: 20 + s }); G.quad(l, 55.3, z, r, 55.3, z, r, 58.72, z, l, 58.72, z, 0, 0, 3, 1);
      G.use(0x8d877c, { sty: STY.baRoof, rough: 0.9 }); G.quad(l, 55.3, 11.4, r, 55.3, 11.4, r, 55.32, z, l, 55.32, z);
    };
    plaster(G); pierce(G, a, b, 54.9, 59, 11.38, [{ x: s * 5.475, w: 3.05, sill: 55.2, spring: 58.72, depth: 1.15, back: shop }]);
    plaster(G); pierce(G, a, b, 59, 63.05, 11.38, [arched(T, s * 4.32, 0.58, 60.12, 61.2, 5), { x: s * 5.4, w: 1, sill: 60.12, spring: 61.38, depth: 0.12, back: glass('baPair', 0x54423a, { seed: 8 + s }) }, arched(T, s * 6.48, 0.58, 60.12, 61.2, 6), arched(T, s * 7.7, 0.74, 60.12, 61.4, 7, { depth: 0.34 })]);
    // ledge over the shops, sills, mouldings of the band, coping
    plaster(G, SHADE); G.box(a, 58.98, 11.38, b, 59.07, 11.44, 'k'); G.box(a, 62.98, 11.38, b, 63.07, 11.43, 'k'); G.use(SILL, { sty: STY.baPlaster, rough: 0.9 });
    for (const y of [61.84, 62.68]) G.box(a, y, 11.38, b, y + 0.07, 11.42, 'k'); for (const [x, w] of [[4.32, 0.36], [5.4, 0.58], [6.48, 0.36], [7.7, 0.44]]) G.box(s * x - w, 60.02, 11.38, s * x + w, 60.12, 11.47, 'k');
    // band of diamonds, on the east it turns the corner
    const row = (x0, x1, k, z) => { G.use(TAN, { sty: STY.baPlaster, rough: 0.92, seed: 4 }); for (let i = 0; i < k; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / k; G.quad(x, 61.95, z, x + 0.24, 62.27, z, x, 62.59, z, x - 0.24, 62.27, z); } };
    row(a, b, s > 0 ? 9 : 11, 11.388); if (s > 0) { G.at(8.775, 0, 0, HALF); row(-11.38, -8.18, 6, 0.008); G.use(SILL, { sty: STY.baPlaster, rough: 0.9 }); for (const y of [61.84, 62.68]) G.box(-11.42, y, 0, -8.1, y + 0.07, 0.04, 'k'); G.at(); }
    if (!near) return; D.use(SILL, { sty: STY.baPlaster, rough: 0.9 });
    for (const [x, w, y] of [[4.32, 0.58, 61.2], [6.48, 0.58, 61.2], [7.7, 0.74, 61.4]]) ribbon(D, [[s * x - w / 2 - 0.035, 60.12], ...head(s * x, y, w + 0.07, w / 2 + 0.035, { point: 0, seg: 12 }), [s * x + w / 2 + 0.035, 60.12]], 0.07, 11.41, 0.03);
    ribbon(D, [[s * 5.4 - 0.54, 60.12], [s * 5.4 - 0.54, 61.42], [s * 5.4 + 0.54, 61.42], [s * 5.4 + 0.54, 60.12]], 0.08, 11.42, 0.04);
    paint(D, 0x8c8577, { rough: 0.6 }); for (const d of [0, 0.62]) D.box(s * (6.93 - d) - 0.03, 55.3, 10.26, s * (6.93 - d) + 0.03, 57.5, 10.31, 'k'); D.use(0xcbbd9b, { sty: STY.baPlaster }); D.box(s * 7.32 - 0.13, 57.9, 11.38, s * 7.32 + 0.13, 58.3, 11.5, 'k');
  });
  G.use(0xb7a888, { sty: STY.baPlaster, rough: 0.9 }); G.box(-9.05, 55, 11.38, -8.15, 57.3, 11.41, 'k');
}

const CREST = [[0, 66.04], [0.25, 66.01], [0.5, 65.9], [0.75, 65.72], [1.0, 65.58], [1.24, 65.5], [1.3, 65.34], [1.48, 65.17], [1.72, 65.07], [1.94, 65.02], [2.02, 64.86], [2.2, 64.77], [2.53, 64.8]];
const BUMP = [[-0.6, 64.8], [-0.44, 64.9], [-0.33, 65.08], [-0.18, 65.19], [0, 65.23], [0.18, 65.19], [0.33, 65.06], [0.44, 64.92], [0.6, 64.87]];
function tower(T) {
  const { G, near } = T, thin = P => near ? P : P.filter((_, i) => i % 2 === 0 || i === P.length - 1), top = () => plaster(G, SHADE), crest = thin([...CREST.slice(1).map(([x, y]) => [-x, y]).reverse(), ...CREST]);
  tray(G, -3.975, 3, 3.975, 10.92, 60.2, 63.2, 63.72, 63.8, { t: 0.12, skip: 's' });
  plaster(G); pierce(G, -2.53, 2.53, 58.45, 64.6, 11.33, [-1, 1].flatMap(s => [arched(T, s * 1.755, 0.6, 59.75, 61, 11 + s), { x: s * 0.65, w: 0.88, sill: 59.75, spring: 61.25, depth: 0.12, back: glass('baPair', 0x54423a, { seed: 14 + s }) }]));
  plaster(G); skyline(G, crest, 64.6, 10.92, 11.33, { ends: false, top }); plaster(G, SHADE); G.wall(2.53, 10.92, -2.53, 10.92, 63.6, 64.6);
  // the two turrets: blind niches in front and at the side, a hump over each
  both(s => {
    const f = (a, b) => s > 0 ? [a, b] : [-b, -a], [a, b] = f(2.53, 3.73), niche = (x, w, sill, spring) => ({ x, w, sill, spring, rise: w / 2, point: 0, seg: near ? 12 : 6, depth: 0.14, back: pane(STY.baPlaster, 0xcfc09b, { rough: 0.9 }) });
    plaster(G); pierce(G, a, b, 58.45, 64.72, 11.55, [niche(s * 3.155, 0.42, 63.5, 64.4)]); plaster(G); skyline(G, thin(BUMP).map(([x, y]) => [s * (3.13 + x), y]).sort((p, q) => p[0] - q[0]), 64.72, 11.3, 11.55, { top }); plaster(G);
    if (s > 0) { G.wall(2.53, 11.33, 2.53, 11.55, 58.45, 64.8); G.wall(3.73, 11.55, 3.975, 11.3, 54.9, 64.87); } else { G.wall(-2.53, 11.55, -2.53, 11.33, 58.45, 64.8); G.wall(-3.975, 11.3, -3.73, 11.55, 54.9, 64.87); }
    const z = v => -s * v, [p, q] = [z(11.3), z(9.85)].sort((x, y) => x - y); G.at(s * 3.975, 0, 0, s * HALF); plaster(G); pierce(G, p, q, 60, 64.72, 0, [niche(z(10.55), 0.74, 63.15, 64.22)]); plaster(G); skyline(G, thin(BUMP).map(([x, y]) => [z(10.55) + x * 1.2, y]), 64.72, -0.25, 0, { top }); G.at();
    const [x0, x1] = f(2.53, 3.975); plaster(G); G.wall(x1, 9.85, x0, 9.85, 63.5, 64.85); G.wall(s * 2.53, s > 0 ? 9.85 : 10.92, s * 2.53, s > 0 ? 10.92 : 9.85, 63.5, 64.72); G.use(SHADE, { sty: STY.baRoof, rough: 0.9 }); G.quad(x0, 64.71, 11.5, x1, 64.71, 11.5, x1, 64.71, 9.85, x0, 64.71, 9.85);
  });
}

// The entrance: piers with poster cases, a floor that climbs to the doors, walls of dark red terrazzo.
function entrance(T) {
  const { G, D, near } = T, W = 2.745, Z = 7.8; plaster(G); both(s => { const [a, b] = s > 0 ? [W, 3.73] : [-3.73, -W]; G.wall(a, 11.55, b, 11.55, 54.9, 58.5); }); both(s => poster(T, s * 3.24, 56.55, 11.55, 0.74, 1.18, s > 0 ? 0 : 1));
  G.use(0x54271f, { sty: STY.baTerrazzo, rough: 0.35, seed: 6 }); G.wall(-W, 11.55, -W, Z, 54.9, 58.5); G.wall(W, Z, W, 11.55, 54.9, 58.5); G.use(0xb5a68d, { sty: STY.baTerrazzo, rough: 0.5, seed: 7 }); G.quad(-W, 55.26, 11.6, W, 55.26, 11.6, W, 55.9, Z, -W, 55.9, Z, -W, 11.6, W, Z);
  plaster(G, 0xcdbd98); G.wall(-W, Z, W, Z, 55.9, 58.5); G.use(0x74482c, { sty: STY.baDoor, rough: 0.35, seed: 9 }); G.quad(-2.08, 55.9, Z + 0.03, 2.08, 55.9, Z + 0.03, 2.08, 57.95, Z + 0.03, -2.08, 57.95, Z + 0.03, 0, 0, 5, 1); G.use(0x6b4127, { sty: STY.dark, rough: 0.6 }); G.box(-2.16, 57.95, Z, 2.16, 58.05, Z + 0.07, 'k');
  plaster(G, 0xcdbd98); G.quad(-W, 58.45, Z, W, 58.45, Z, W, 58.45, 11.5, -W, 58.45, 11.5); both(s => { for (const [k, z] of [[2, 10.45], [3, 8.95]]) { aim(T, -s * W, 0, z, s * HALF); poster(T, 0, 56.4 + (11.5 - z) * 0.12, 0, 0.8, 1.15, k + (s > 0 ? 0 : 2)); } }); aim(T); if (!near) return;
  paint(D, 0x3b3733, { rough: 0.4 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (i !== 2) { const x = -1.664 + i * 0.832 + s * 0.3; D.box(x - 0.015, 56.75, Z + 0.05, x + 0.015, 57.1, Z + 0.1, 'k'); }
  D.tube(1.5, 56.18, 11.3, 1.5, 56.72, 8.3, 0.022, 0.022, 6); for (const z of [11.3, 9.8, 8.3]) D.tube(1.5, 55.3 + (11.6 - z) * 0.168, z, 1.5, 56.18 + (11.3 - z) * 0.18, z, 0.02, 0.02, 6);
}

function hall(T) {
  const { G, D, near } = T, X = -25.75, M = -20.45; tray(G, -22.5, -28.9, 8.875, -12.05, 55.3, 64.7, 65.05, 65.75, { c: BACK, seed: 12, t: 0.25 }); plaster(G, BACK); G.box(-1.2, 64.8, -27.4, 3.3, 65.95, -25.8, 'b');
  // the end on 38th Avenue: a gable with a curved top between two lower shoulders
  const V = [[5.1, 62.95], [4.6, 63.2], [3.6, 63.72], [2.6, 64.32], [1.8, 64.88], [1, 65.38], [0, 65.6]], P = [...V.map(([d, y]) => [M - d, y]), ...V.slice(0, -1).reverse().map(([d, y]) => [M + d, y])], arms = [[-28.9, M - 5.1], [M + 5.1, -12.05]];
  G.at(X, 0, 0, -HALF); plaster(G, CREAM, 13); skyline(G, P, 56, -0.25, 0, { ends: false }); for (const [a, b] of arms) G.wall(a, 0, b, 0, 56, 61.4); G.at();
  plaster(G, CREAM, 14); G.wall(-22.5, -28.9, X, -28.9, 55.6, 61.9); G.wall(X, -12.05, -22.5, -12.05, 55.6, 61.9); G.wall(-22.5, M - 5.1, X, M - 5.1, 61, 62.95); G.wall(X, M + 5.1, -22.5, M + 5.1, 61, 62.95);
  roof(G, 15); for (const [a, b] of arms) G.quad(X, 61.35, b, -22.5, 62.1, b, -22.5, 62.1, a, X, 61.35, a, 0, 0, 3.2, 3.4);
  G.quad(X + 0.25, 62.95, M + 5.1, -22.5, 62.95, M + 5.1, -22.5, 65.08, M, X + 0.25, 65.08, M, 0, 0, 3, 5.4); G.quad(X + 0.25, 65.08, M, -22.5, 65.08, M, -22.5, 62.95, M - 5.1, X + 0.25, 62.95, M - 5.1, 0, 0, 3, 5.4);
  aim(T, X, 0, 0, -HALF); for (const [z, y] of [[M - 2.6, 57.4], [M + 2.6, 57.5]]) { paint(G, MAROON, { rough: 0.5 }); G.box(z - 0.92, y, 0, z + 0.92, y + 2.15, 0.05, 'k'); if (near) { paint(D, 0x3d191f, { rough: 0.5 }); D.box(z - 0.012, y, 0.05, z + 0.012, y + 2.15, 0.058, 'k'); } } plaster(G, SHADE); G.box(M - 5.1, 61.36, 0, M + 5.1, 61.5, 0.07, 'k'); aim(T);
}

// After dark the tower stands in the red of its own sign.
function lights(ctx) {
  const w = PLACE.w, RED = [4.2, 0.1, 0.05], WARM = [1.3, 0.95, 0.55]; both(s => { for (const y of [66.2, 63.4]) ctx.glow(w(s * 1.05, y, 12.7), { cd: 30, tone: RED, reach: 9.5 }); ctx.glow(w(s * 1.9, 60.9, 12.9), { cd: 16, tone: RED, reach: 6 }); ctx.glow(w(s * 3, 58.6, 15.6), { cd: 22, tone: [1.6, 0.8, 0.7], reach: 8 }); });
  ctx.flood(w(0, 58.35, 13), w(0, 55.2, 13.2), { cd: 620, tone: WARM, wide: 1.45, reach: 9 }); ctx.glow(w(0, 58.1, 9.4), { cd: 70, tone: WARM, reach: 7 });
}
