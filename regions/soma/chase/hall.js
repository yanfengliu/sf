import { STY, plain, win } from '../../../src/world/assets/landmarks/kit.js';
import { C, at, DRUM, CROWN, BEAK, HOOD, EAST, WEST, ROOF, CREASE, SLIT, LOW, MID, RIM, SECOND, GLASSW, GLASSE, HOOD0, HOODTOP, NORTH, NORTH2, BEAKS, SCREEN, FOOT } from './plan.js';

// Chase Center (2019): a round hall wrapped in ribbons of white metal. They start on the wall of the drum, swing outwards and end in the air: one over the glass front towards the bay, one over the north terrace. Two glass fronts between them, a giant screen over the western plaza.
// Every line round the hall is a function of the angle t (plan.js) that gives [radius, height]; the scan is where they come from, joints, slots and mullions are counted on the photographs named in notes.md.
const WHITE = 0xd9d7d0, BROWN = 0x57412f, DARK = 0x211f1d, STEEL = 0xa3a7a8, FLOOR = 0x9c9d9a, DOME = 0xb4b6b4, STONE = 0x57463c, BLACK = 0x1b1b1c, SLOT = 0x45474a;
export const PANEL = 1.9, M = 1.4316, u = t => (420 - t) * M; // a panel is 1.9 degrees or 2.72 m wide
plain('ccPanel', 'metal', { joint: [PANEL * M, 1.95, 0.03, 0.22], weather: [0.04, 0.05, 0.02, 0] });
plain('ccSoffit', 'metal', { joint: [0, 0.45, 0.03, 0.25], weather: [0.05, 0.05, 0.02, 0] });
plain('ccStone', 'stone', { joint: [1.36, 0.62, 0.012, 0.25], weather: [0.06, 0.08, 0.05, 0] });
plain('ccRoof', 'metal', { joint: [3, 0, 0.05, 0.1], weather: [0.05, 0.06, 0.02, 0] });
export const GLASS = [PANEL * M * 10, 10.2]; win('ccGlass', { cell: GLASS, open: [0.0008, 0.003, 0.9992, 0.997], depth: 0.05, panes: [15, 12], bar: [0.05, 0.045], glass: '#2c4850', shine: 0.34, frame: '#9fa8a8', blinds: 0, lit: -1.6, /* one cell is a whole deck of the foyer: it is lit as one room */ tilt: 0.005, rough: 0.05, kind: 'metal' });
win('ccEntry', { cell: [PANEL * M * 4, 3.9], open: [0.005, 0.01, 0.995, 0.985], depth: 0.12, panes: [8, 2], bar: [0.09, 0.09], glass: '#27383d', shine: 0.3, frame: '#c9cbc8', blinds: 0, lit: -1.6, tilt: 0.003, rough: 0.05, kind: 'metal' });

// ---- surfaces between two lines. lo is the lower or the outer one: the front looks outwards or upwards; swapped it looks inwards or down.
const breaks = (t0, t1, every) => { const T = [t0]; for (let k = Math.ceil(t0 / every + 0.05); k * every < t1 - 0.05 * every; k++) T.push(k * every); T.push(t1); return T; };
function strip(G, lo, hi, t0, t1, every, mode = 'panel') {
  const T = breaks(t0, t1, every); for (let i = T.length - 1; i > 0; i--) {
    const p = T[i], q = T[i - 1], [ra, ya] = lo(p), [rb, yb] = lo(q), [rc, yc] = hi(q), [rd, yd] = hi(p), a = at(p, ra), b = at(q, rb), c = at(q, rc), d = at(p, rd);
    let U = [u(p), u(q)], V = [0, 0, Math.hypot(rc - rb, yc - yb), Math.hypot(rd - ra, yd - ya)]; if (mode === 'glass') { U = U.map(x => x / GLASS[0]); V = [ya, yb, yc, yd].map(y => (y - CREASE.east) / GLASS[1] + 10); } else if (mode === 'entry') { U = U.map(x => x / (PANEL * M * 4)); V = [ya, yb, yc, yd].map(y => (y - ya) / 3.9); }
    G.quad8(a[0], ya, a[1], b[0], yb, b[1], c[0], yc, c[1], d[0], yd, d[1], U[0], V[0], U[1], V[1], U[1], V[2], U[0], V[3]);
  }
}
// A cut end at the angle t: corners [radius, height] anticlockwise as seen with the hall's axis on the left (looking towards smaller angles); side -1 is the other end.
function cut(G, t, P, side = 1, cell = null) { const Q = side > 0 ? P : [...P].reverse(); for (let i = 1; i + 1 < Q.length; i++) { const [a, b, c] = [Q[0], Q[i], Q[i + 1]].map(([r, y]) => [...at(t, r), y, r]), U = p => side * p[3] / (cell?.[0] ?? 1) + 40, V = p => cell ? (p[2] - CREASE.east) / cell[1] + 10 : p[2]; G.quad8(a[0], a[2], a[1], b[0], b[2], b[1], c[0], c[2], c[1], c[0], c[2], c[1], U(a), V(a), U(b), V(b), U(c), V(c), U(c), V(c)); } }

export default (ctx, near) => {
  const G = ctx.geo(), E = ctx.geo(), step = near ? PANEL : PANEL * 3, S = (lo, hi, t0, t1, mode) => strip(G, lo, hi, t0, t1, step, mode);
  const white = () => G.use(WHITE, { sty: STY.ccPanel, rough: 0.42, seed: 5 }), brown = () => G.use(BROWN, { sty: STY.ccSoffit, rough: 0.6, seed: 9 }), faces = [];
  // A ribbon: its face, a lip above and one below, as thick as `lip`. The lean brings the upper edge nearer to the axis.
  function ribbon(t0, t1, r, y0, y1, { lean = 0.095, lip = 0.9, under = null, brownish = false } = {}) {
    const lo = t => [r(t), y0(t)], hi = t => [r(t) - lean * (y1(t) - y0(t)), y1(t)]; white(); S(lo, hi, t0, t1); faces.push([lo, hi, t0, t1]);
    const top = t => { const [a, y] = hi(t); return [a - lip, y]; }; if (near || lip > 1) S(hi, top, t0, t1); const foot = under ?? (t => [r(t) - lip, y0(t) + 0.05]); if (near || under) { if (brownish) brown(); S(foot, lo, t0, t1); } return { lo, hi, top };
  }
  const wall = d => t => DRUM(t) + d, inner = d => t => [DRUM(t) + d, 0];
  // ---- the dark wall that shows in the slits; the stone foot in the south
  G.use(DARK, { sty: STY.smooth, rough: 0.8 }); for (const [r0, y0, r1, h] of [[4.6, 6, 1.2, 21.4], [1.2, 21.4, 1.1, 0]]) strip(G, t => [DRUM(t) - r0, y0], t => [DRUM(t) - r1, h || (t < 187 ? RIM(t) - 0.4 : 37.4)], 50, 410, PANEL * 3);
  G.use(STONE, { sty: STY.ccStone, seed: 21 }); S(t => [DRUM(t) - 2.7, 2.4], t => [DRUM(t) - 2.7, FOOT.south + 0.1], 50, 173.5);
  // ---- the drum below the crease: it leans outwards
  const foot = (t0, t1, y, top) => { const lo = t => [DRUM(t) + 0.55 - 0.16 * (top - y), y], hi = t => [DRUM(t) + 0.55, top]; white(); S(lo, hi, t0, t1); faces.push([lo, hi, t0, t1]); S(hi, t => [DRUM(t) - 0.4, top], t0, t1); if (y === FOOT.south) S(t => [DRUM(t) - 2.8, y], lo, t0, t1); }; foot(50, 173.5, FOOT.south, CREASE.south); foot(238.5, 350, 6.4, CREASE.north);
  // ---- the ribbons, from below
  const flat = y => () => y, plus = (f, d) => t => f(t) + d, min = (f, g) => t => Math.min(f(t), g(t));
  ribbon(51, 173.5, wall(0.1), flat(CREASE.south + 0.05), LOW);
  ribbon(51, 173.5, wall(0), plus(LOW, SLIT), MID); ribbon(173.5, 238.5, wall(0), plus(GLASSW, 0.3), MID); ribbon(238.5, 262, wall(0), flat(CREASE.north + 0.05), MID);
  ribbon(51, 98, wall(-0.1), min(plus(MID, SLIT), plus(RIM, -0.05)), RIM);
  ribbon(163, 187.5, wall(0.05), min(plus(MID, SLIT), plus(RIM, -0.05)), RIM); ribbon(187.5, 262, wall(0.05), plus(MID, SLIT), plus(SECOND, -0.35)); ribbon(262, 322, wall(0.05), plus(NORTH, SLIT), flat(30.2)); ribbon(322, 346, wall(0.05), plus(NORTH, SLIT), min(NORTH2, flat(29.6))); ribbon(262, 350, wall(0), flat(CREASE.north + 0.05), NORTH);
  // ---- the crown: in the west close to the drum, then out over the north terrace (two ribbons with a glass slot between them) and out over the eastern front
  const deep = (f, y0, k, most) => t => [DRUM(t) - 0.3, y0(t) - Math.min(most, k * Math.max(0, f(t) - DRUM(t)))], o = { brownish: true };
  ribbon(187.5, 268, CROWN, plus(SECOND, 0.1), RIM, { ...o, under: deep(CROWN, SECOND, 0.12, 1) });
  const B = BEAKS, lower = ribbon(268, B.end, BEAK, B.low0, B.low1, { ...o, lean: -0.1, lip: 0.4, under: deep(BEAK, B.low0, 0.06, 0.9) }), upper = ribbon(268, B.cut, BEAK, B.up0, B.up1, { ...o, lean: -0.05, lip: 0.6, under: deep(BEAK, B.up0, 0.08, 1.1) });
  const hood = ribbon(311, 408.5, HOOD, HOOD0, flat(HOODTOP), { ...o, lean: 0.12, under: deep(HOOD, HOOD0, 0.16, 2.6) });
  white(); const end = (t, R, y0, y1, drop, lean, side = 1) => cut(G, t, [[DRUM(t) - 1, y0 - drop], [R, y0], [R - lean * (y1 - y0), y1], [DRUM(t) - 1, y1]], side);
  end(B.end, BEAK(B.end), B.low0(B.end), B.low1(B.end), 0.85, -0.1); end(B.cut, BEAK(B.cut), B.up0(B.cut), B.up1(B.cut), 1, -0.05); end(408.5, HOOD(408.5), HOOD0(408.5), HOODTOP, 2.6, 0.12); end(50.8, DRUM(51), CREASE.south, 39, 0, 0.04, -1);
  // the slot in the beak: glass set back, a deck before it, brown at its end
  const back = t => BEAK(t) - 1.5; G.use(0x8f959a, { sty: STY.ccGlass, seed: 31 }); S(t => [back(t), B.low1(t) - 0.6], t => [back(t), B.up0(t) + 0.2], ...B.glass, 'glass'); brown(); cut(G, B.glass[1], [[DRUM(B.glass[1]) - 1, 33], [back(B.glass[1]), 33], [back(B.glass[1]), 38.6], [DRUM(B.glass[1]) - 1, 38.6]]); G.use(FLOOR, { sty: STY.concrete }); S(t => [BEAK(t) - 0.4, B.low1(t) - 0.7], t => [DRUM(t) - 0.5, B.low1(t) - 0.7], 268, B.end);
  // ---- the eastern front: glass that leans out up to the crease and back above it, columns that carry the crown, the entrances on the street and on the terrace
  { const g = () => G.use(0x8f959a, { sty: STY.ccGlass, seed: 33 }), y = CREASE.east, r = (t, h) => EAST(t) - (h < y ? 0.1 : 0.085) * Math.abs(h - y), foot = [[350, 382.4, 15.7], [382.4, 407.3, 12.6]], top = t => [r(t, GLASSE(t)), GLASSE(t)];
    for (const [a, b, h] of foot) { g(); S(t => [r(t, h), h], t => [EAST(t), y], a, b, 'glass'); } S(t => [EAST(t), y], top, 350, 407.3, 'glass'); cut(G, 407.3, [[72, 12.6], [r(407.3, 12.6), 12.6], [EAST(407.3), y], top(407.3), [72, GLASSE(407.3)]], 1, GLASS);
    G.use(STEEL, { sty: STY.smooth, rough: 0.4 }); S(top, t => [top(t)[0] - 0.35, GLASSE(t)], 350, 407.3); G.use(FLOOR, { sty: STY.concrete }); S(t => [top(t)[0] - 0.35, GLASSE(t) - 0.15], t => [DRUM(t) - 0.6, GLASSE(t) - 0.15], 350, 407.3); g(); S(t => [DRUM(t) - 0.6, GLASSE(t) - 0.2], t => [DRUM(t) - 0.6, HOOD0(t) - Math.min(2.4, 0.15 * (HOOD(t) - DRUM(t)))], 351, 407.3, 'glass');
    G.use(BLACK, { sty: STY.smooth, rough: 0.35 }); S(t => [r(t, 11.8) + 0.12, 11.7], t => [r(t, 12.6) + 0.12, 12.62], 382.4, 407.3); G.use(0x8d8f8e, { sty: STY.ccSoffit }); S(t => [EAST(t) - 5.8, 11.72], t => [r(t, 11.8) + 0.12, 11.72], 382.4, 407.3); G.use(0x9a9c9a, { sty: STY.ccEntry, seed: 35 }); S(t => [EAST(t) - 5.7, 3.5], t => [EAST(t) - 5.7, 11.75], 380, 407.3, 'entry');
    white(); cut(G, 407.2, [[70, 2.6], [EAST(407.3) - 5.6, 2.6], [EAST(407.3) - 5.6, 12.7], [70, 12.7]]); cut(G, 407.1, [[70, 2.6], [EAST(407.3) - 5.6, 2.6], [EAST(407.3) - 5.6, 12.7], [70, 12.7]], -1); G.use(STONE, { sty: STY.ccStone, seed: 23 }); cut(G, 382.4, [[74, 2.6], [EAST(382.4) - 0.2, 2.6], [EAST(382.4) - 0.2, 15.6], [74, 15.6]]);
    white(); const lip = t => EAST(t) + 1.1; S(t => [lip(t), 14.8], t => [lip(t), 15.75], 351.5, 382.4); S(t => [lip(t), 15.75], t => [r(t, 15.7) - 0.1, 15.8], 351.5, 382.4); S(t => [EAST(t) - 3.2, 14.85], t => [lip(t), 14.8], 351.5, 382.4); cut(G, 351.5, [[73, 14.8], [lip(351.5), 14.8], [lip(351.5), 15.75], [73, 15.75]], -1); G.use(0x9a9c9a, { sty: STY.ccEntry, seed: 36 }); S(t => [EAST(t) - 3.1, 11.2], t => [EAST(t) - 3.1, 15], 350, 383, 'entry');
    for (const t of [405.4, 400.2, 394, 387, 379.5, 371]) { const [x, z] = at(t, EAST(t) - 2.1); G.use(STEEL, { sty: STY.smooth, rough: 0.45 }); if (t > 383) G.lathe(x, z, [[0.55, 2.6], [0.55, 11.8]], near ? 20 : 8, { smooth: true }); G.lathe(x, z, [[0.55, GLASSE(t) - 0.4], [0.55, HOOD0(t) + 0.2]], near ? 20 : 8, { smooth: true }); }
  }
  // ---- the western front: glass over a white canopy, the doors below it, the screen before its southern end
  { const r = (t, h) => WEST(t) + 0.05 * (17 - h), g = () => G.use(0x8f959a, { sty: STY.ccGlass, seed: 37 }), [a, b] = [173.5, 238.5], top = t => [r(t, GLASSW(t)), GLASSW(t)]; g(); S(t => [r(t, 11.3), 11.3], top, a, b, 'glass'); white(); S(top, t => [DRUM(t) - 0.5, GLASSW(t) + 0.02], a, b); cut(G, a, [[72, 5.8], [r(a, 5.8), 5.8], top(a), [72, GLASSW(a)]], -1);
    const lip = t => WEST(t) + 2.3, c0 = SCREEN.t1 + 0.4, e = 222; S(t => [r(t, 11.3), 6], t => [r(t, 11.3), 11.35], e, b); cut(G, e, [[71, 6], [r(e, 11.3), 6], [r(e, 11.3), 11.35], [71, 11.35]], -1); S(t => [lip(t), 10.15], t => [lip(t), 11.45], c0, e); S(t => [lip(t), 11.45], t => [r(t, 11.4) - 0.1, 11.5], c0, e); S(t => [WEST(t) - 1.7, 10.2], t => [lip(t), 10.15], a, e); cut(G, e, [[71, 10.15], [lip(e), 10.15], [lip(e), 11.45], [71, 11.45]]); G.use(0x9a9c9a, { sty: STY.ccEntry, seed: 39 }); S(t => [WEST(t) - 1.6, 6], t => [WEST(t) - 1.6, 10.3], a, e, 'entry');
    screen(ctx, G, E, near, S, white); }
  // ---- the roof: a gutter behind the ribbons, the wall of the flat dome, the dome
  const rtop = t => t < 187.5 ? DRUM(t) - 0.9 : t < 268 ? CROWN(t) - 0.8 : t < B.cut ? BEAK(t) + 0.15 : HOOD(t) - 0.12 * (HOODTOP - HOOD0(t)), rim = t => t < 268 ? RIM(t) : t < B.cut ? B.up1(t) : HOODTOP, deck = t => t < 268 ? 37.5 : t < B.cut ? 40.6 : 39.7, Q = [[51, 187.4], [187.6, 267.9], [268.1, B.cut - 0.1], [B.cut + 0.1, 408.4]];
  for (const [a, b] of Q) { const m = (a + b) / 2, y = deck(m), w = t => rtop(t) - (t > 268 && t < B.cut ? 0.6 : 0.9); white(); S(t => [w(t), rim(t)], t => [w(t), y], a, b); G.use(FLOOR, { sty: STY.roof, seed: 3 }); S(t => [w(t) + 0.1, y], t => [ROOF(t) - 0.2, y], a, b); G.use(DOME, { sty: STY.ccPanel, rough: 0.5 }); S(t => [ROOF(t), y], t => [ROOF(t), 41.5], a, b); }
  white(); for (const [t, y0, y1, r0, r1, side] of [[268, 37.4, 40.7, 65, 76.6, -1], [B.cut, 39.6, 40.7, 65, 87.6, 1], [50.6, 37.4, 39.8, 63, 74, 1]]) cut(G, t, [[r0, y0], [r1, y0], [r1, y1], [r0, y1]], side);
  G.use(DOME, { sty: STY.ccRoof, rough: 0.6 }); const D = [[1, 41.5], [0.85, 42.25], [0.64, 43.2], [0.36, 44.25], [0.01, 44.75]]; for (let i = 0; i + 1 < D.length; i++) S(t => [ROOF(t) * D[i][0], D[i][1]], t => [ROOF(t) * D[i + 1][0], D[i + 1][1]], 50, 410);
  G.use(WHITE, { sty: STY.ccPanel, rough: 0.5 }); { const p = (t, r) => at(t, r), R = [p(249, 62), p(264, 62), p(264, 71), p(249, 71)]; G.loft(R, 41, R, 42.7); G.cap2(R, 42.7); }
  if (near) for (const [t, r] of [[47, 72], [48.6, 74.5], [312, 82], [316, 84], [343, 63.5], [350, 63.5], [173, 65]]) { const [x, z] = at(t, r); G.use(STEEL, { sty: STY.smooth }); G.box(x - 0.08, 39, z - 0.08, x + 0.08, 43.4, z + 0.08); G.box(x - 0.06, 43.3, z - 0.06, x + 1.5, 43.42, z + 0.06); }
  // ---- the dark slots in the panels
  if (near) { E.use(SLOT, { sty: STY.smooth, rough: 0.7 }); let n = 0; const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
    for (const [lo, hi, t0, t1] of faces) { n++; for (let k = Math.ceil(t0 / PANEL); (k + 1) * PANEL < t1; k++) for (let j = 0; j < 8; j++) { if (h(k, j, n) > 0.78) continue; const tm = (k + 0.5) * PANEL, H = hi(tm)[1] - lo(tm)[1], v = j * 1.95 + 0.16 + 0.45 * Math.floor(4 * h(k, j, n + 7)); if (v > H - 0.25) continue; const long = h(k, j, n + 3) > 0.45, w = long ? 0.46 : 0.2, m = tm + (h(k, j, n + 5) - 0.5) * (PANEL - 2 * w - 0.1), P = [[m + w, v], [m - w, v], [m - w, v + 0.1], [m + w, v + 0.1]].map(([t, q]) => { const a = lo(t), b = hi(t), f = q / (b[1] - a[1]), p = at(t, a[0] + (b[0] - a[0]) * f + 0.025); return [p[0], a[1] + (b[1] - a[1]) * f, p[1]]; }); E.quad(...P[0], ...P[1], ...P[2], ...P[3]); } } }
  // ---- after dark: the white wall washed from below, warm light under the crown and in the entrances, the screen on the plaza
  for (const [t, r, y, h] of [[70, 92, 4.6, 24], [104, 98, 4.8, 26], [140, 98, 6.8, 26], [168, 95, 8, 27], [292, 92, 12.4, 22], [338, 90, 12.6, 24]]) { const [x, z] = at(t, r), [a, b] = at(t, DRUM(t)); ctx.flood([x, y, z], [a, h, b], { cd: 3800, tone: 3, wide: 0.95, reach: 42 }); }
  for (const [t, d, y, cd] of [[400, -4, 32.4, 260], [388, -4, 31, 260], [374, -3, 29.4, 220], [360, -1.4, 28.2, 160], [395, -3.4, 9.6, 420], [366, -1, 13.4, 320], [208, 0.6, 9.3, 420]]) { const [x, z] = at(t, (t > 300 ? EAST : WEST)(t) + d); ctx.glow([x, y, z], { cd, tone: 2, reach: 24, seen: 0 }); } { const t = (SCREEN.t0 + SCREEN.t1) / 2, [x, z] = at(t, WEST(t) + 8); ctx.glow([x, 15, z], { cd: 1100, tone: 4, reach: 34, seen: 0 }); }
  ctx.put('hall', G); if (near) ctx.put('hall slots', E, { feature: 0.2, shadow: false });
};

// The screen over the plaza: a white frame that follows the bend of the front, in it a picture of our own: a ball before bands of blue and gold.
function screen(ctx, G, E, near, S, white) {
  const Z = SCREEN, r = d => t => WEST(t) + Z.out + d, { t0, t1, y0, y1, frame: f } = Z, a = f / M; white(); const ring = (y, h, p, q) => S(t => [r(0.12)(t), y], t => [r(0.12)(t), h], p, q); ring(y0, y0 + f, t0, t1); ring(y1 - f, y1, t0, t1); ring(y0 + f, y1 - f, t0, t0 + a); ring(y0 + f, y1 - f, t1 - a, t1);
  S(t => [r(0.12)(t), y1], t => [WEST(t) + 1.2, y1], t0, t1); S(t => [WEST(t) + 1.2, y0], t => [r(0.12)(t), y0], t0, t1); for (const [t, s] of [[t0, -1], [t1, 1]]) cut(G, t, [[WEST(t) + 1.2, y0], [r(0.12)(t), y0], [r(0.12)(t), y1], [WEST(t) + 1.2, y1]], s); G.use(0x3a3c3d, { sty: STY.smooth }); S(t => [WEST(t) + 1.2, y1], t => [WEST(t) + 1.2, y0], t0, t1);
  // s runs from the left edge of the picture to the right one, h from its foot to its head
  const W = (t1 - t0 - 2 * a) * M * 1.0, H = y1 - y0 - 2 * f, P = (s, h, d = 0) => { const t = t1 - a - s * (t1 - t0 - 2 * a), [x, z] = at(t, r(d)(t)); return [x, y0 + f + h * H, z]; }, quad = (q, d, col, ex) => { G.use(col, { sty: STY.smooth, rough: 0.35, ex }); G.quad(...P(...q[0], d), ...P(...q[1], d), ...P(...q[2], d), ...P(...q[3], d)); }, n = near ? 12 : 6;
  const mix = (a, b, k) => [16, 8, 0].reduce((c, s) => c | Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k) << s, 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) quad([[i / n, j / 6], [(i + 1) / n, j / 6], [(i + 1) / n, (j + 1) / 6], [i / n, (j + 1) / 6]], 0, mix(mix(0x123a78, 0x2f86c8, (i + 0.5) / n), 0x9cc4dc, j / 9), 85);
  for (const [s, w, col] of [[-0.12, 0.1, 0xe2b13c], [0.03, 0.05, 0xf0ead8], [0.13, 0.03, 0xe2b13c]]) for (let j = 0; j < 4; j++) { const X = h => Math.max(0, s + h * 0.42), q = [[X(j / 4), j / 4], [X(j / 4) + w, j / 4], [X((j + 1) / 4) + w, (j + 1) / 4], [X((j + 1) / 4), (j + 1) / 4]]; quad(q, 0.012, col, 85); }
  const c = [0.7, 0.47], R = 0.37, m = near ? 40 : 16, ball = (k, w) => [c[0] + R * k * Math.cos(w) * H / W, c[1] + R * k * Math.sin(w)]; for (let i = 0; i < m; i++) { const w0 = i / m * 2 * Math.PI, w1 = (i + 1) / m * 2 * Math.PI; for (const [k0, k1] of [[0, 0.4], [0.4, 0.72], [0.72, 1]]) /* in rings: the screen is bent, a flat fan would dip behind it */ quad([ball(k0, w0), ball(k1, w0), ball(k1, w1), ball(k0, w1)], 0.024, mix(0xd9742b, 0xb65a1e, (1 - Math.sin(w0 + 0.6)) / 2), 80); }
  const seam = (F, k) => { for (let i = 0; i < k; i++) { const p = F(i / k), q = F((i + 1) / k), dx = (q[0] - p[0]) * W, dy = (q[1] - p[1]) * H, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 0.1 / W, ny = dx / l * 0.1 / H; quad([[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]], 0.036, 0x2a1a12, 20); } }, k = near ? 14 : 6, X = v => c[0] + v * R * H / W, Y = v => c[1] + v * R;
  seam(s => [X(2 * s - 1), Y(0.12 * Math.sin(Math.PI * s))], k); seam(s => [X(0.1 * Math.sin(Math.PI * s)), Y(2 * s - 1)], k); for (const g of [-1, 1]) seam(s => { const w = (s - 0.5) * 1.9; return [X(g * (1.28 - 0.86 * Math.cos(w))), Y(0.86 * Math.sin(w))]; }, k);
}
