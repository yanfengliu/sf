import { STY, win } from '../../src/world/assets/landmarks/styles.js';
import { settle } from './kit.js';
import { FLAGS, cloth } from './flags.js';
import { AT } from './city-hall/plan.js';
import { lie, playgrounds } from './playgrounds.js';
import { hedge, layers, pieces } from './hedge.js';

// The square in front of City Hall: two rows of nine flagpoles, a pole of 32 m, lamps, two playgrounds, the kiosk and the pavilion over the garage.
// Written in the axes of City Hall (u to the east, v to the south), heights above the sea; places and heights from the laser points of 2023 (notes.md).
const TAU = Math.PI * 2, WHITE = 0xe2e0d9, POST = 0x34383b, STEEL = 0x9a9d9c, SHELL = 0xd8d6cd, PALE = 0xd9d7d0, DARK = 0x15181a;
win('ccCafe', { cell: [1.55, 3], open: [0.03, 0.03, 0.97, 0.9], depth: 0.05, glass: '#39474a', shine: 0.3, frame: '#2f3436', blinds: 0, lit: 0.85, tilt: 0.006, rough: 0.09, kind: 'smooth', weather: [0.03, 0.04, 0, 0] });

// A flagpole: the same thin members in both versions; foot and ball only near by.
const mast = (G, L, u, v, y, h, r, near) => {
  L.use(WHITE);
  const shaft = r < .08 ? [[0, 1, .9]] : [[0, .3, 1], [.3, .68, .82], [.68, 1, .6]];
  for (const [a, b, k] of shaft) L.seg(u, y + h * a, v, u, y + h * b, v, r * k);
  if (!near) return;
  L.seg(u, y - .3, v, u, y + .24, v, r * 2.1);
  L.seg(u, y + .24, v, u, y + .36, v, r * 1.35);
  G.use(0xb8963f, { sty: STY.smooth, rough: .3 });
  G.lathe(u, v, Array.from({ length: 9 }, (_, i) => {
    const angle = Math.PI * i / 8;
    return [i === 8 ? 0 : 1.12 * r * Math.sin(angle), y + h + r * (1.06 - 1.12 * Math.cos(angle))];
  }), 14, { smooth: true });
};

const ROW = [100.25, 111.2, 122.2, 133.2, 144.2, 155.2, 166.2, 177.2, 188.2];
const NORTH = ['fifteen', 'headquarters', 'first', 'texas', 'california', 'civil', 'perry', 'us48', 'us50'], SOUTH = ['bennington', 'betsy', 'union', 'california', 'gadsden', 'moultrie', 'liberty', 'continental', 'taunton'];
// lamps on posts, 4.8 m: place, and where the arm points (in the plane of the ground, degrees from the east towards the south)
const LAMPS = [[92.2, -77.1, 0], [92.2, -63.1, 0], [92.2, -48.9, 0], [92.2, -34.8, 0], [106.9, -34.9, 90], [120.2, -34.9, 90], [120.3, -48.9, 0], [120.3, -63.2, 0], [120.2, -77.2, 0], [129.5, -79.3, 90], [139.4, -79.3, 90], [149.2, -79.3, 90], [165.5, -63.1, 180], [165.5, -48.9, 180], [165.5, -34.8, 180], [174.8, -66, 270], [191.2, -63.1, 0], [191.1, -49, 0], [191.2, -34.9, 0],
  [92.3, 34.8, 0], [106.3, 34.8, 270], [120.3, 34.8, 0], [165.4, 34.7, 180], [196.1, 34.8, 180], [92.3, 47.9, 0], [120.4, 47.8, 0], [165.5, 51.7, 180], [196.2, 51.6, 180], [196.3, 62.3, 180], [92.2, 64, 0], [120.1, 63.8, 0], [129.6, 68.3, 270], [139.3, 68.4, 270], [149.2, 68.4, 270], [158.7, 68.4, 270], [167.9, 67.8, 270], [182.1, 67.8, 270], [106.2, 79.3, 90], [120.4, 79.1, 90], [168, 79.4, 90], [181.9, 79.7, 90], [196.2, 79.8, 90]];

function poles(ctx, G, F, L, near) {
  for (const [row, names] of [[-24.3, NORTH], [24.4, SOUTH]]) ROW.forEach((u, i) => {
    const y = lie(u, row); mast(G, L, u, row, y, 15.6, 0.12, near);
    cloth(F, u, y + 15.35, row, 2.75, 1.68, FLAGS[names[i]], { seed: i * 1.7 + row, lines: true });
    if (i % 2) return; // every second one carries two floodlights
    if (!near) { G.use(WHITE, { sty: STY.smooth, rough: 0.4 }); for (const s of [-1, 1]) G.box(u + s * 0.8 - 0.26, y + 10.42, row - 0.26, u + s * 0.8 + 0.26, y + 10.7, row + 0.26, 'b'); } else { G.use(WHITE, { sty: STY.smooth, rough: 0.4 }); G.beam(u - 0.8, y + 10.5, row, u + 0.8, y + 10.5, row, 0.08); for (const s of [-1, 1]) { const x = u + s * 0.8; G.use(WHITE, { sty: STY.smooth, rough: 0.4 }); G.lathe(x, row, [[0.27, y + 10.42], [0.29, y + 10.52], [0.17, y + 10.7], [0, y + 10.74]], 10); G.use(0xf4efe2, { sty: STY.smooth, ex: 190 }); G.lathe(x, row, [[0, y + 10.4], [0.25, y + 10.42]], 10); } }
    ctx.glow(world(u, y + 10.2, row), { cd: 2600, tone: 1, reach: 24, seen: 0.35 });
  });
  { const u = 95, v = 76.8, y = lie(u, v); G.use(0xa8a499, { sty: STY.concrete }); G.cyl(u, v, 1.15, y - 0.3, y + 0.42, near ? 20 : 8); mast(G, L, u, v, y + 0.4, 31.3, 0.24, near); cloth(F, u, y + 31.2, v, 8.6, 4.6, FLAGS.us50, { seed: 2.2, lines: true }); }
  for (const [v, h, U] of [[-66.85, 7.6, [127.1, 131.9, 136.7, 141.6, 146.6, 151.5, 156.5, 161.3]], [69.1, 7.95, [127.3, 132.1, 137, 141.9, 146.7, 151.5, 156.4, 161.3]]]) U.forEach((u, i) => { const y = lie(u, v); mast(G, L, u, v, y, h, 0.05, near); cloth(F, u, y + h - 0.1, v, 1.5, 0.9, FLAGS.rainbow, { seed: i * 2.1 + v, lines: true }); });
}

function lamps(ctx, G, L, near) {
  for (const [u, v, turn] of LAMPS) {
    const y = lie(u, v), a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    L.use(POST); L.seg(u, y, v, u, y + 4.76, v, 0.052); G.use(POST, { sty: STY.smooth, rough: 0.5 }); if (near) L.seg(u, y - 0.2, v, u, y + 0.52, v, 0.095);
    G.at(u, 0, v, -a); G.box(-0.08, y + 4.74, -0.14, 0.62, y + 4.82, 0.14, 'b'); G.use(0xf2ecdd, { sty: STY.smooth, ex: 205 }); G.quad(0.12, y + 4.735, 0.1, 0.12, y + 4.735, -0.1, 0.58, y + 4.735, -0.1, 0.58, y + 4.735, 0.1); G.at(0, 0, 0, 0);
    ctx.glow(world(u + c * 0.35, y + 4.6, v + s * 0.35), { cd: 430, tone: 1, reach: 14, seen: 0.16 });
  }
}

// ---- kiosk, pavilion, ways into the garage, light masts ----
const TABLES = [[185.4, 68.6], [188.9, 66.9], [186.2, 72.2], [189.2, 70.4], [189.1, 73.8], [185.6, 75.6], [189, 77]];
function houses(ctx, G, L, near) {
  { // the kiosk: glass under a flat white roof, a counter to the south, the kitchen's fans on top
    const y = 18.86, a = [167.3, 71.8], b = [180.9, 76.2]; G.use(0x8f8b82, { sty: STY.concrete }); G.box(166.6, y - 0.6, 71.2, 181.6, y + 0.09, 76.8); G.use(0x494f52, { sty: STY.ccCafe, rough: 0.4, seed: 31 }); G.prism([[a[0], a[1]], [a[0], b[1]], [b[0], b[1]], [b[0], a[1]]], y + 0.08, y + 3.3, { cap: false, cell: [1.55, 3.22], floors: 1 }); G.use(0x8a6a4a, { sty: STY.timber, rough: 0.7 }); G.box(a[0] - 0.04, y + 0.08, a[1] - 0.04, a[0] + 4.6, y + 3.3, a[1] + 1.9); G.use(WHITE, { sty: STY.smooth, rough: 0.6 }); G.box(166.1, y + 3.3, 70.9, 182, y + 3.76, 77, ''); G.use(0xb9b8b2, { sty: STY.louvre, rough: 0.6 }); G.box(169.3, y + 2.6, 69.6, 175.8, y + 4.36, 71.9);
    G.use(0x2b2f31, { sty: STY.smooth }); for (const u of [166.5, 174, 181.6]) for (const v of [71.2, 76.7]) G.box(u - 0.06, y, v - 0.06, u + 0.06, y + 3.3, v + 0.06, 'bt');
    if (near) { G.use(0xb2874f, { sty: STY.timber, rough: 0.5 }); G.box(170.4, y + 1.02, 76.2, 177.6, y + 1.1, 76.75, '');  G.use(0xf1e6cc, { sty: STY.smooth, ex: 150 }); for (let u = 168; u < 181; u += 2.1) G.quad(u, y + 3.29, 76.85, u, y + 3.29, 76.45, u + 1.2, y + 3.29, 76.45, u + 1.2, y + 3.29, 76.85);
    }
    for (const [u, v] of TABLES) { const g = lie(u, v); G.use(0xc9c7c0, { sty: STY.smooth, rough: 0.4 }); if (near) { G.lathe(u, v, [[0.24, g], [0.24, g + 0.03], [0.03, g + 0.05], [0.03, g + 0.71]], 8); G.lathe(u, v, [[0, g + 0.7], [0.4, g + 0.71]], 14); } G.lathe(u, v, [[0.4, g + 0.71], [0.4, g + 0.74], [0, g + 0.745]], near ? 14 : 5);
      for (let i = 0; i < 3; i++) { const t = i / 3 * TAU + u; G.at(u + 0.78 * Math.cos(t), g, v + 0.78 * Math.sin(t), -t); G.use(0xcf7a35, { sty: STY.smooth, rough: 0.5 }); G.box(-0.2, 0.43, -0.2, 0.2, 0.46, 0.2, near ? '' : 'blrfk'); G.box(0.17, 0.46, -0.2, 0.2, 0.82, 0.2, near ? '' : 'btfk'); if (near) for (const [x, z] of [[-0.18, -0.18], [-0.18, 0.18], [0.18, -0.18], [0.18, 0.18]]) G.box(x - 0.012, 0, z - 0.012, x + 0.012, 0.43, z + 0.012, 'bt'); G.at(0, 0, 0, 0); } }
    for (const [u, v] of TABLES.slice(0, 3)) { const g = lie(u, v); L.use(PALE); L.seg(u, g + 0.7, v, u, g + 2.5, v, 0.022); G.use(0x2f7f86, { sty: STY.paint, rough: 0.85 }); G.lathe(u, v, [[1.3, g + 2.12], [0.7, g + 2.38], [0, g + 2.56]], 8); G.lathe(u, v, [[0, g + 2.54], [0.7, g + 2.36], [1.3, g + 2.1]], 8); } // three parasols
    for (const u of [170, 178]) ctx.glow(world(u, y + 3, 77.4), { cd: 240, tone: 0, reach: 11 }); }
  { // the pavilion over the garage's stairs and elevator
    const y = 19.44, top = 22.5; G.use(0x8b877e, { sty: STY.concrete }); G.box(137.3, y - 0.6, -76.2, 150.8, y + 0.1, -68.5); G.use(SHELL, { sty: STY.smooth, rough: 0.5 }); const m = near ? 18 : 8, moon = Array.from({ length: m + 1 }, (_, i) => { const t = Math.PI * i / m; return [144.05 - 4.7 * Math.cos(t), -72.95 + 2.7 * Math.sin(t)]; }); // roof with a half-moon of glass
    const R = [[137.5, -68.7], [150.6, -68.7]]; G.box(137.5, top - 0.32, -76, 150.6, top, -72.95, 'f'); for (let i = 0; i < m; i++) { const [a, b] = [moon[i], moon[i + 1]], q = p => [Math.min(150.6, Math.max(137.5, 144.05 + (p[0] - 144.05) * 1.394)), -68.7], c = q(b), d = q(a); G.quad(...[d[0], top, d[1]], ...[c[0], top, c[1]], ...[b[0], top, b[1]], ...[a[0], top, a[1]]); G.quad(...[a[0], top - 0.32, a[1]], ...[b[0], top - 0.32, b[1]], ...[c[0], top - 0.32, c[1]], ...[d[0], top - 0.32, d[1]]); G.wall(b[0], b[1], a[0], a[1], top - 0.32, top); }
    G.wall(...R[0], ...R[1], top - 0.32, top); G.quad(137.5, top, -68.7, 139.35, top, -72.95, 139.35, top, -72.95, 137.5, top, -72.95); G.quad(150.6, top, -68.7, 150.6, top, -72.95, 148.75, top, -72.95, 148.75, top, -72.95); G.wall(137.5, -72.95, 137.5, -68.7, top - 0.32, top); G.wall(150.6, -68.7, 150.6, -72.95, top - 0.32, top);
    G.use(0x3d5257, { sty: STY.skylight, rough: 0.12 }); for (let i = 0; i < m; i++) { const a = moon[i], b = moon[i + 1]; G.tri(144.05, top - 0.06, -72.95, a[0], top - 0.06, a[1], b[0], top - 0.06, b[1]); G.tri(144.05, top - 0.07, -72.95, b[0], top - 0.07, b[1], a[0], top - 0.07, a[1]); } G.use(0xd3d1c8, { sty: STY.panel, rough: 0.5 }); G.box(139.1, top, -75.8, 148.9, top + 0.64, -72.9);
    G.use(0x9b968c, { sty: STY.concrete }); G.box(147.6, y, -75.6, 150.2, top - 0.3, -72.6); G.use(0x494f52, { sty: STY.ccCafe, rough: 0.4, seed: 12 }); for (const [a, b, c, d, n] of [[147.6, -75.6, 137.9, -75.6, 6], [137.9, -75.6, 137.9, -70.2, 3], [137.9, -75.52, 147.6, -75.52, 6], [137.98, -70.2, 137.98, -75.6, 3]]) G.wall(a, b, c, d, y + 0.1, top - 0.32, 0, 0, n, 1);
    G.use(DARK, { sty: STY.smooth }); G.quad(139.4, y + 0.115, -71.6, 146.6, y + 0.115, -71.6, 146.6, y + 0.115, -74.6, 139.4, y + 0.115, -74.6); G.use(0x2b2f31, { sty: STY.smooth }); for (const u of [138, 144, 150.1]) G.box(u - 0.07, y, -69.3, u + 0.07, top - 0.3, -69.16, 'bt'); if (near) { L.use(STEEL); for (const [p, q] of [[[139.3, -71.5], [146.7, -71.5]], [[146.7, -71.5], [146.7, -74.7]], [[139.3, -74.7], [146.7, -74.7]]]) for (const h of [0.55, 1.05]) L.seg(p[0], y + 0.1 + h, p[1], q[0], y + 0.1 + h, q[1], 0.024); for (const [u, v] of [[139.3, -71.5], [143, -71.5], [146.7, -71.5], [146.7, -74.7], [143, -74.7], [139.3, -74.7]]) L.seg(u, y, v, u, y + 1.15, v, 0.03); G.use(0xf1ead8, { sty: STY.smooth, ex: 170 }); for (const u of [140, 143, 146]) G.quad(u, top - 0.33, -69.6, u, top - 0.33, -70, u + 1.2, top - 0.33, -70, u + 1.2, top - 0.33, -69.6); } ctx.glow(world(144, top - 0.6, -70.2), { cd: 420, tone: 1, reach: 11 }); }
  // air shafts of the garage
  for (const [u0, v0, u1, v1, h] of [[98, -37.2, 103.2, -34.7, 2.1], [103.75, -79.8, 106.45, -76.4, 1.8]]) { const y = lie(u0, v0); G.use(0x8a8e8d, { sty: STY.louvre, rough: 0.55 }); G.box(u0, y - 0.3, v0, u1, y + h, v1, 'bt'); G.use(0x5f6464, { sty: STY.smooth, rough: 0.6 }); G.box(u0 - 0.06, y + h - 0.02, v0 - 0.06, u1 + 0.06, y + h + 0.06, v1 + 0.06, ''); }
  // mouths of the two ramps, and the rails round them
  const rail = P => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3.4)), at = t => { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [p[0], a[2] + (b[2] - a[2]) * t, p[1]]; }; L.use(STEEL); for (let k = 0; k < (near ? n : Math.ceil(n / 5)); k++) { const m = near ? n : Math.ceil(n / 5), p = at(k / m), q = at((k + 1) / m); for (const h of near ? [0.42, 0.74, 1.07] : [1.05]) L.seg(p[0], p[1] + h, p[2], q[0], q[1] + h, q[2], h > 1 ? 0.025 : 0.012); if (near) L.seg(...p, p[0], p[1] + 1.07, p[2], 0.022); } } };
  rail([[138.5, -88.35, 19.2], [170.5, -88.35, 18.98], [170.5, -81, 18.98], [138.5, -81, 19.3]]); rail([[196.35, -40.5, 18.8], [196.35, -70.65, 18.66], [203.85, -70.65, 18.4], [203.85, -40.5, 18.62]]);
  G.use(DARK, { sty: STY.smooth, ex: 14 }); G.wall(170.24, -87.5, 170.24, -81.85, 15.6, 18.15); G.wall(197.1, -70.44, 203.1, -70.44, 15.2, 17.75); G.use(0xc7a233, { sty: STY.smooth, rough: 0.6 }); G.box(170, 18.12, -87.6, 170.23, 18.36, -81.75, ''); G.box(197, 17.72, -70.43, 203.2, 17.96, -70.2, ''); if (near) { G.use(0xf1ead8, { sty: STY.smooth, ex: 150 }); for (const v of [-86.2, -83.2]) G.quad(170.2, 17.9, v - 0.5, 170.2, 17.9, v + 0.5, 170.2, 18.02, v + 0.5, 170.2, 18.02, v - 0.5); for (const u of [198.6, 201.6]) G.quad(u - 0.5, 17.5, -70.4, u + 0.5, 17.5, -70.4, u + 0.5, 17.62, -70.4, u - 0.5, 17.62, -70.4); }
  ctx.glow(world(168.6, 17.9, -84.7), { cd: 300, tone: 1, reach: 11 }); ctx.glow(world(200, 17.5, -68.8), { cd: 300, tone: 1, reach: 11 });
  // three masts of light: a white ribbon winding up to a round shade
  for (const [u, v] of [[196.7, 46.3], [197.5, 56.9], [197.5, 67.7]]) { const y = lie(u, v), n = near ? 30 : 8; G.use(0x8d897f, { sty: STY.concrete }); G.cyl(u, v, 0.55, y - 0.3, y + 0.3, near ? 18 : 6); G.use(STEEL, { sty: STY.smooth, rough: 0.35 }); G.lathe(u, v, [[0.09, y + 0.3], [0.06, y + 5.3]], near ? 10 : 5); G.use(WHITE, { sty: STY.smooth, rough: 0.5, ex: 74 }); G.lathe(u, v, [[0, y + 5.28], [1.13, y + 5.3], [1.13, y + 5.4], [0, y + 5.46]], near ? 28 : 8); for (let i = 0; i < n; i++) { const p = (k, e) => { const t = k / n, a = t * 2.2 * TAU, r = 0.42 + 0.66 * Math.sin(Math.PI * (0.15 + 0.7 * t)); return [u + r * Math.cos(a), y + 2.6 + 2.6 * t + e, v + r * Math.sin(a)]; }, a = p(i, -0.17), b = p(i + 1, -0.17), c = p(i + 1, 0.17), d = p(i, 0.17); G.quad(...a, ...b, ...c, ...d); G.quad(...b, ...a, ...d, ...c); } ctx.glow(world(u, y + 3.9, v), { cd: 170, tone: 1, reach: 10, seen: 0.3 }); }
}

const C = Math.cos(AT[2]), S = Math.sin(AT[2]), world = (u, y, v) => [AT[0] + u * C + v * S, y, AT[1] - u * S + v * C];

// Knee-high shrubs along the fences of the playgrounds.
const LOW = [[[167.7, -62.2], [167.7, -32.2], 3.2], [[166.2, -64.2], [175.2, -64.2], 2.5], [[187.7, -65], [187.7, -28.8], 2], [[167.8, 31.6], [167.8, 60.3], 3.3], [[187.9, 28.4], [187.9, 64], 2], [[166.4, 63], [175.6, 63], 2.6]];
function shrubs(ctx, near) { const T = layers(ctx, near); LOW.forEach(([a, b, wide], k) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = near ? Math.max(2, Math.round(l / 2.2)) : l > 20 ? 2 : 1; hedge(T, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; return [u, v, lie(u, v) - 0.02, near ? 0.34 + 0.3 * Math.abs(Math.sin(i * 2.4 + k * 1.7)) : 0.53]; }), { wide, high: 0.64, step: near ? 0.7 : 30, wave: 0.13, turned: 0.7, many: 62, size: 0.1, slim: 0.5, side: [0x3f4426, 0x767240], top: [0x4b4f2b, 0x8a8350], seed: 300 + k, foot: 0.2 }); }); for (const [name, g, o] of pieces(T, 0.1, 'square, low shrubs')) { settle(g, ...AT); ctx.put(name, g, o); } }

export default (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), P = near ? ctx.geo() : G, L = ctx.thin(), B = near ? ctx.thin() : null;
  poles(ctx, G, F, L, near); lamps(ctx, G, L, near); playgrounds(P, L, B, near); houses(ctx, P, L, near);
  for (const g of new Set([G, F, P])) settle(g, ...AT); ctx.put('square, poles and lamps', G); ctx.put('square, flags', F); if (near) ctx.put('square, playgrounds and kiosk', P); shrubs(ctx, near);
  for (const M of [L, B]) if (M) for (let i = 0; i < M.n; i++) for (const Q of [M.A, M.B]) { const j = i * 4, p = world(Q[j], Q[j + 1], Q[j + 2]); Q[j] = p[0]; Q[j + 2] = p[2]; }
  ctx.wires('square, ropes and rails', L, { round: true }); if (B) ctx.wires('square, fence bars', B, { round: true, feature: 0.03 });
};
