import { STY, plain, win } from '../../src/world/assets/landmarks/styles.js';
import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { head, mould, pierce, ribbon } from '../../src/world/assets/landmarks/kit.js';
import { stand } from './japan.js';
import { roof, through, north } from './academy-roof.js';
import { write } from './script.js';
import { BACK, BAY, BAYSIDE, BAYZ, COLUMNS, COURT, FLOOR, FRONT, INNER, NOTCH, OUT, PLACE, PORCH, RIB, ROW, SIDE, TOP } from './academy.plan.js';

// California Academy of Sciences, 2008 (Renzo Piano with Stantec): a low house under a planted roof, all round it a canopy of glass with solar cells on slender posts. Left of the entrance the walls of the African Hall of 1934, right of it bare concrete.
// Axes and measures: academy.plan.js, roof: academy-roof.js, sources and guesses: notes.md.
plain('caStone', 'stone', { joint: [1.46, 0.61, 0.012, 0.22], weather: [0.12, 0.24, 0.1, 0] });
plain('caBlock', 'stone', { joint: [0, 0.61, 0.045, 0.5], weather: [0.12, 0.24, 0.1, 0] });
plain('caPanel', 'concrete', { joint: [RIB / 2, 3.35, 0.02, 0.34], weather: [0.17, 0.32, 0.12, 0] });
plain('caCell', 'brick', { joint: [RIB / 7, RIB / 7, 0.016, 0.26], weather: [0.03, 0, 0.04, 0] });
plain('caRibs', 'stone', { joint: [RIB, 0, 0.09, 0.7], weather: [0.03, 0, 0.03, 0] }); // the ribs under the glass, from far away
plain('caWave', 'stone', { joint: [1.25, 0.62, 0.11, 0.85], weather: [0.03, 0, 0.03, 0] }); // the ceiling of the hall: rows of white panels with dark gaps
win('caHall', { cell: [RIB * 2, 10.3], open: [0, 0, 1, 1], depth: 0.02, panes: [1, 4], bar: [0.05, 0.018], glass: '#12181a', shine: 0.1, frame: '#5c6160', blinds: 0, lit: 3.35, tilt: 0.004, rough: 0.05, kind: 'metal', weather: [0, 0, 0, 0] });
win('caOffice', { cell: [RIB * 2, 3.4], open: [0.02, 0.16, 0.98, 0.98], depth: 0.1, panes: [2, 1], bar: [0.04, 0.05], glass: '#1c2528', shine: 0.25, frame: '#6a6f6d', blinds: 0.55, lit: 0.3, tilt: 0.006, rough: 0.06, kind: 'metal', weather: [0.05, 0.08, 0.04, 0] });

const { PI, abs, cos, max, min, round, sin } = Math, STEEL = 0x6f7473, POST = 0x9aa09f, LIME = 0x98907e, CAST = 0x85817a, WT = 87, RED = 0x8e1f22, ORANGE = 0x9c281c, DARK = 0x1a1c1c;
const HALL = 10.2, PROUD = 40.8, Y = 88.46; // half width of the glass front, front of the two old end pavilions, upper side of the glass canopy

// ---- the canopy ----
// Its glass in rectangles [x0, x1, z0, z1, sort, ribs run along z?]: 0 the bare rim, 1 panes with solar cells, 2 panes without. Left open above the ferns before both wings and above the windows at the back of the short sides.
const GLASS = (() => {
  const L = [], add = (...r) => L.push(r), R = 1.05, D = 79.1, M = 73.5, IN = 44.55;
  for (const k of [1, -1]) {
    const q = (x0, x1, a, b, s, d = true) => add(x0, x1, ...(k > 0 ? [a, b] : [-b, -a]), s, d); q(-NOTCH[0], NOTCH[0], OUT[1] - R, OUT[1], 0); q(-NOTCH[0], NOTCH[0], NOTCH[1], OUT[1] - R, 1); q(-D, D, IN, NOTCH[1], 1); for (const s of [1, -1]) s > 0 ? q(D, OUT[0], IN, NOTCH[1], 0) : q(-OUT[0], -D, IN, NOTCH[1], 0);
    if (k < 0) q(-M, M, -BACK, IN, 2); else { const z0 = 41.05, z1 = 43.95, H = [-1, 1].flatMap(s => Array.from({ length: 5 }, (_, i) => s * (25.55 + BAY * (i + 0.5)))).sort((a, b) => a - b); q(-M, M, 40.3, z0, 2); q(-M, M, z1, IN, 2); let u = -M; for (const c of H) { q(u, c - BAY / 2 + 0.36, z0, z1, 2); u = c + BAY / 2 - 0.36; } q(u, M, z0, z1, 2); }
  }
  for (const s of [1, -1]) {
    const q = (a, b, z0, z1, t) => add(...(s > 0 ? [a, b] : [-b, -a]), z0, z1, t, false); q(M, D, -IN, IN, 1); q(D, OUT[0], -IN, IN, 0);
    q(SIDE, 70.1, BACK, 40.3, 2); q(73.1, M, BACK, 40.3, 2); let u = BACK; for (const [a, b] of [[-43.4, -40.51], [-39.79, -33.21], [-32.49, -25.91], [-25.19, -18.61]]) { q(70.1, 73.1, u, a, 2); u = b; } q(70.1, 73.1, u, 40.3, 2); q(BAYSIDE, SIDE, ...BAYZ, 2);
  }
  add(-PORCH, PORCH, INNER, 40.3, 2, true); add(-11.3, 11.3, BACK, -41, 2, true); return L;
})();
const RIM = [[-NOTCH[0], OUT[1]], [NOTCH[0], OUT[1]], [NOTCH[0], NOTCH[1]], [OUT[0], NOTCH[1]], [OUT[0], -NOTCH[1]], [NOTCH[0], -NOTCH[1]], [NOTCH[0], -OUT[1]], [-NOTCH[0], -OUT[1]], [-NOTCH[0], -NOTCH[1]], [-OUT[0], -NOTCH[1]], [-OUT[0], NOTCH[1]], [-NOTCH[0], NOTCH[1]]];
// G: steel, S: glass with solar cells, which shades what lies below, C: clear glass and the undersides, through which the sun shines.
function canopy(G, S, C, wire, near) {
  const above = [[0x7b8482, STY.smooth], [0x4e5659, STY.caCell], [0x8b908c, STY.smooth]], below = [[0xd9d2b6, STY.concrete], [0xdccfae, STY.caCell], [0xd2c8aa, STY.concrete]], N = north(C), night = (x, z) => 4 + 11 * Math.exp(-((x / 26) ** 2)) * (z > 0 ? 1 : 0.4);
  for (const [x0, x1, z0, z1, s, lengthwise] of GLASS) {
    const T = s === 1 ? S : C; T.use(above[s][0], { sty: above[s][1], rough: 0.72 }); T.quad(x0, Y, z1, x1, Y, z1, x1, Y, z0, x0, Y, z0, x0, -z1, x1, -z0);
    if (near) { C.use(below[s][0], { sty: below[s][1], rough: 0.7, ex: round(night((x0 + x1) / 2, z0)) }); through(C, [x0, Y + 0.012, z0], [x1, Y + 0.012, z0], [x1, Y + 0.012, z1], [x0, Y + 0.012, z1], [x0, z0, x1, z1], N); }
    else { const h = Y + 0.012; C.use(shade(below[s][0], 0.86), { sty: STY.caRibs, rough: 0.7, ex: round(night((x0 + x1) / 2, z0)) }); lengthwise ? through(C, [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [x0, z0, x1, z1], N) : through(C, [x1, h, z0], [x1, h, z1], [x0, h, z1], [x0, h, z0], [z0, x0, z1, x1], N); }
  }
  G.use(0x6d8a8a, { sty: STY.smooth, rough: 0.3 }); G.loft(RIM, near ? Y - 0.05 : Y - 0.12, RIM, TOP); const I = RIM.map(([x, z]) => [x - Math.sign(x) * 0.05, z - Math.sign(z) * 0.05]); G.ring(RIM, I, TOP);
  // beams over the posts
  G.use(STEEL, { sty: STY.smooth, rough: 0.6 }); const yb = 87.72, yt = 88.05, beamx = (x0, x1, z) => G.box(x0, yb, z - 0.11, x1, yt, z + 0.11, ''), beamz = (x, z0, z1) => G.box(x - 0.11, yb, z0, x + 0.11, yt, z1, ''); for (const k of [1, -1]) { beamx(-ROW[0] - 0.5, ROW[0] + 0.5, k * ROW[1]); beamz(k * ROW[0], -ROW[1] + 0.12, ROW[1] - 0.12); beamz(k * SIDE, ...BAYZ); } beamx(-PORCH, PORCH, FRONT); beamx(-11.3, 11.3, -41.2);
  if (!near) { // every second rib as one plate, for its shade on the walls
    G.use(STEEL, { sty: STY.smooth, rough: 0.6 }); const y0 = Y - 0.32, y1 = Y - 0.03, y2 = Y - 0.1; for (let i = -62; i <= 62; i += 2) { const x = i * RIB, s = (i / 2) % 2; for (const k of [1, -1]) { const a = k > 0 ? (abs(x) < PORCH ? INNER : 40.3) : -51, b = k > 0 ? 51 : (abs(x) < 11.2 ? -41 : BACK); const p = k > 0 ? y0 : y2, q = k > 0 ? y2 : y0; s ? G.quad(x, q, b, x, p, a, x, y1, a, x, y1, b) : G.quad(x, p, a, x, q, b, x, y1, b, x, y1, a); } }
    for (let i = -34; i <= 34; i += 2) { const z = i * RIB, s = (i / 2) % 2; for (const k of [1, -1]) { const inner = z > BAYZ[0] && z < BAYZ[1] ? BAYSIDE : SIDE, a = min(k * inner, k * 80), b = max(k * inner, k * 80), p = k > 0 ? y0 : y2, q = k > 0 ? y2 : y0; s ? G.quad(a, p, z, b, q, z, b, y1, z, a, y1, z) : G.quad(b, q, z, a, p, z, a, y1, z, b, y1, z); } } return; }
  // ribs: upright plates, deepest over the beam, thin at both ends; a bright bar on the glass above each
  const rib = (P, p, side) => { const w = 0.035, y1 = Y - 0.012; const pt = (t, y, o) => side ? [t, y, p + o] : [p + o, y, t]; G.use(STEEL, { sty: STY.smooth, rough: 0.6 }); for (let i = 0; i + 1 < P.length; i++) { const [a, h] = P[i], [b, k] = P[i + 1], f = (o, r) => { const A = pt(a, y1 - h, o), B = pt(b, y1 - k, o), C = pt(b, y1, o), D = pt(a, y1, o); r ? G.quad(...A, ...B, ...C, ...D) : G.quad(...B, ...A, ...D, ...C); }; f(w, side); f(-w, !side); const A = pt(a, y1 - h, -w), B = pt(b, y1 - k, -w), C = pt(b, y1 - k, w), D = pt(a, y1 - h, w); side ? G.quad(...A, ...B, ...C, ...D) : G.quad(...D, ...C, ...B, ...A); }
    const [a, h] = P.at(-1), A = pt(a, y1 - h, -w), B = pt(a, y1 - h, w), C = pt(a, y1, w), D = pt(a, y1, -w), fw = a > P[0][0]; side === fw ? G.quad(...B, ...A, ...D, ...C) : G.quad(...A, ...B, ...C, ...D); G.use(0x7d8b8d, { sty: STY.smooth, rough: 0.45 }); const lo = min(P[0][0], a), hi = max(P[0][0], a), y = Y + 0.016; side ? G.quad(lo, y, p + 0.03, hi, y, p + 0.03, hi, y, p - 0.03, lo, y, p - 0.03) : G.quad(p - 0.03, y, hi, p + 0.03, y, hi, p + 0.03, y, lo, p - 0.03, y, lo); };
  for (let i = -63; i <= 63; i++) { const x = i * RIB; for (const k of [1, -1]) { const inner = k > 0 ? (abs(x) < PORCH - 0.1 ? null : 40.3) : (abs(x) < 11.2 ? 41 : -BACK); if (inner === null) { rib([[INNER, 0.14], [40.5, 0.3], [47.45, 0.38], [51.1, 0.08]], x, false); continue; } rib([[inner, 0.16], [47.45, 0.38], [51.1, 0.08]].map(([t, h]) => [k * t, h]), x, false); } }
  for (let i = -39; i <= 39; i++) { const z = i * RIB, inside = abs(z) < 43.9, bay = z > BAYZ[0] && z < BAYZ[1]; for (const k of [1, -1]) rib([...(inside ? (bay ? [[BAYSIDE, 0.14], [SIDE, 0.3]] : [[SIDE, 0.16]]) : []), [ROW[0], 0.38], [80.05, 0.08]].map(([t, h]) => [k * t, h]), z, true); }
  // crossed rods that keep the frame square
  const rod = (a, b, c, d) => { wire([a, 87.9, b], [c, 87.9, d], 0.014, STEEL); wire([a, 87.9, d], [c, 87.9, b], 0.014, STEEL); }; for (const k of [1, -1]) for (const i of [-10, -7, -4, -1, 1, 4, 7, 10]) { const x = (i - 0.5) * BAY; rod(x, k * 47.3, x + BAY, k * (k > 0 ? 40.7 : 43.2)); } for (const k of [1, -1]) for (const i of [-4, -1, 2, 5]) { const z = (i - 0.5) * BAY; rod(k * 76.5, z, k * 70, z + BAY); }
}
const footOf = (x, z) => z < -44 && x < 70 ? 69.4 : x < -70 && z > 44 ? 75.4 : 76;

// ---- the walls ----
// A shell-headed niche in the wall z, its floor at y0, the spring of its half dome at y1.
function niche(G, x, y0, y1, r, z, n = 12) {
  const at = (t, e = 0) => [x - r * cos(t) * cos(e), y1 + r * sin(e), z - 0.8 * r * sin(t) * cos(e)]; for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n, [p, , q] = at(a), [s, , t] = at(b); G.use(shade(LIME, 0.62 + 0.24 * abs(cos((a + b) / 2))), { sty: STY.concrete, rough: 0.95 }); G.quad(p, y0, q, s, y0, t, s, y1, t, p, y1, q); G.tri(p, y0, q, x, y0, z, s, y0, t); for (let j = 0; j < 4; j++) { const e = PI / 2 * j / 4, f = PI / 2 * (j + 1) / 4; G.use(shade(LIME, (i % 2 ? 0.86 : 0.62) * (1 - j * 0.05)), { sty: STY.concrete, rough: 0.95 }); j === 3 ? G.tri(...at(a, e), ...at(b, e), x, y1 + r, z) : G.quad(...at(a, e), ...at(b, e), ...at(b, f), ...at(a, f)); } }
}
function pavilion(G, a, b, near) {
  const m = (a + b) / 2 + (a > -40 ? -0.4 : 0.4), z = PROUD, w = 1, r = 0.92, sill = 78.85, spring = 82; G.use(shade(LIME, 1.03), { sty: STY.caBlock, rough: 0.95 }); for (const x of [a, b - w]) G.box(x, 74, z - 0.4, x + w, WT, z + 0.07, 'bt'); G.use(LIME, { sty: STY.caStone, rough: 0.95 });
  if (near) { pierce(G, a + w, b - w, 74, WT, z, [{ x: m, w: r * 2, sill, spring, rise: r, point: 0, seg: 16, depth: 0.01 }]); niche(G, m, sill, spring, r, z - 0.01); G.use(shade(LIME, 1.06), { sty: STY.concrete, rough: 0.95 }); ribbon(G, [[m - r - 0.13, sill - 0.05], ...head(m, spring, r * 2 + 0.26, r + 0.13, { point: 0, seg: 16 }), [m + r + 0.13, sill - 0.05]], 0.24, z + 0.075, 0.08); G.box(m - 1.3, sill - 0.24, z, m + 1.3, sill - 0.04, z + 0.14, ''); G.box(m - 1.16, 83.75, z, m + 1.16, 85.1, z + 0.06, 'k'); G.use(shade(LIME, 0.94), { sty: STY.concrete, rough: 0.95 }); G.box(m - 1, 83.9, z + 0.05, m + 1, 84.95, z + 0.085, 'k'); }
  else { G.wall(a + w, z, b - w, z, 74, WT); G.use(shade(LIME, 0.66), { sty: STY.concrete, rough: 0.95 }); G.box(m - r, sill, z - 0.1, m + r, spring + r * 0.8, z + 0.02, 'k'); G.use(shade(LIME, 1.06), { sty: STY.concrete }); G.box(m - 1.16, 83.75, z - 0.1, m + 1.16, 85.1, z + 0.05, 'k'); }
}
function walls(G, near) {
  const wall = (x0, z0, x1, z1, y0 = 74, y1 = WT, col = CAST, sty = STY.caPanel) => { G.use(col, { sty, rough: 0.93 }); G.wall(x0, z0, x1, z1, y0, y1); }, gap = (x0, z0, x1, z1) => { G.use(DARK, { sty: STY.concrete, rough: 0.96, ao: 0.6 }); G.wall(x0, z0, x1, z1, WT - 0.3, TOP + 0.1); };
  // the old wing: ashlar between two pavilions, plinth and cornice
  const [a, b, c, d] = [-SIDE, -60.8, -22.4, -PORCH]; pavilion(G, a, b, near); pavilion(G, c, d, near); G.use(LIME, { sty: STY.caStone, rough: 0.95 }); G.wall(b, FRONT, c, FRONT, 74, WT); G.wall(b, PROUD, b, FRONT, 74, WT); G.wall(c, FRONT, c, PROUD, 74, WT);
  const line = [[a, PROUD], [b, PROUD], [b, FRONT], [c, FRONT], [c, PROUD], [d, PROUD]]; G.use(shade(LIME, 1.05), { sty: STY.concrete, rough: 0.95 }); mould(G, line, near ? [[0.07, 86.02], [0.12, 86.06], [0.12, 86.2], [0.2, 86.28], [0.26, 86.44], [0.4, 86.56], [0.42, 86.8], [0, 86.92]] : [[0.07, 86.02], [0.14, 86.24], [0.42, 86.6], [0.42, 86.8], [0, 86.92]], { caps: true }); mould(G, line, [[0.16, 74], [0.16, 77.62], [0.07, 77.7]], { caps: true });
  G.use(shade(LIME, 0.9), { sty: STY.concrete }); G.quad(a, WT, PROUD, b, WT, PROUD, b, WT, 39.9, a, WT, 39.9); G.quad(b, WT, FRONT, c, WT, FRONT, c, WT, 39.9, b, WT, 39.9); G.quad(c, WT, PROUD, d, WT, PROUD, d, WT, 39.9, c, WT, 39.9);
  // the new wing, the porch, the short sides with their glazed bays, the back above the light well
  wall(PORCH, FRONT, SIDE, FRONT); wall(-PORCH, PROUD, -PORCH, INNER, 74, 87.3); wall(PORCH, INNER, PORCH, FRONT, 74, 87.3); wall(-PORCH, INNER, -HALL, INNER, 74, 88.4); wall(HALL, INNER, PORCH, INNER, 74, 88.4); G.use(shade(CAST, 0.95), { sty: STY.concrete }); G.quad(PORCH, WT, FRONT, SIDE, WT, FRONT, SIDE, WT, 39.9, PORCH, WT, 39.9);
  for (const [x0, x1] of [[-SIDE, -PORCH], [PORCH, SIDE]]) gap(x0, 40.05, x1, 40.05); gap(-PORCH - 0.02, 40.05, -PORCH - 0.02, INNER); gap(PORCH + 0.02, INNER, PORCH + 0.02, 40.05);
  const glass = (x0, z0, x1, z1, y0, y1, cells, floors, sty) => { G.use(0x6a6f6d, { sty, rough: 0.6 }); G.wall(x0, z0, x1, z1, y0, y1, 0, 0, cells, floors); }, office = STY.caOffice, [p, q] = BAYZ;
  for (const k of [1, -1]) {
    const w = (za, zb, y0, y1, o = 0, col, sty) => { const x = k * (SIDE - o); k > 0 ? wall(x, zb, x, za, y0, y1, col, sty) : wall(x, za, x, zb, y0, y1, col, sty); }, low = 76.8; w(q, k > 0 ? FRONT : PROUD, 74, 88.3); w(BACK, p, 69, low); w(BACK, p, WT, 88.3); w(p, q, 74, FLOOR + 0.02, SIDE - BAYSIDE); w(p, q, 87.38, 88.4, SIDE - BAYSIDE, STEEL, STY.smooth);
    k > 0 ? glass(SIDE, p, SIDE, BACK, low, WT, 10, 3, office) : glass(-SIDE, BACK, -SIDE, p, low, WT, 10, 3, office); k > 0 ? glass(BAYSIDE, q, BAYSIDE, p, FLOOR + 0.02, 87.38, 16, 1, STY.caHall) : glass(-BAYSIDE, p, -BAYSIDE, q, FLOOR + 0.02, 87.38, 16, 1, STY.caHall);
    k > 0 ? (wall(SIDE, q, BAYSIDE, q, 74, 88.4), wall(BAYSIDE, p, SIDE, p, 74, 88.4)) : (wall(-BAYSIDE, q, -SIDE, q, 74, 88.4), wall(-SIDE, p, -BAYSIDE, p, 74, 88.4));
    k > 0 ? (wall(26, BACK, 11.3, BACK, 69, 88.3), glass(SIDE, BACK, 26, BACK, 69.75, WT, 18, 5, office), wall(SIDE, BACK, 26, BACK, WT, 88.3), wall(SIDE, BACK, 26, BACK, 68.6, 69.75)) : (wall(-11.3, BACK, -26, BACK, 69, 88.3), glass(-26, BACK, -SIDE, BACK, 69.75, WT, 18, 5, office), wall(-26, BACK, -SIDE, BACK, WT, 88.3), wall(-26, BACK, -SIDE, BACK, 68.6, 69.75));
  }
  G.use(0x8c9291, { sty: STY.smooth, rough: 0.5 }); for (const k of [1, -1]) { const x = k * BAYSIDE; for (let i = 0; i <= 16; i++) { const z = p + (q - p) * i / 16; G.box(min(x, x + k * 0.12), FLOOR, z - 0.04, max(x, x + k * 0.12), 87.4, z + 0.04); } for (const y of [79.32, 82.3, 85]) G.box(min(x, x + k * 0.08), y - 0.05, p, max(x, x + k * 0.08), y + 0.05, q, ''); }
  wall(11.3, BACK, 11.3, -41, 69, 88.4); wall(-11.3, -41, -11.3, BACK, 69, 88.4); wall(11.3, -41, -11.3, -41, 69, FLOOR + 0.02); glass(11.3, -41, -11.3, -41, FLOOR + 0.02, 88.3, 9, 1, STY.caHall);
  // the bridge from the back door over the light well to the drive
  G.use(0x6b6860, { sty: STY.concrete, rough: 0.92 }); const y0 = FLOOR - 0.02, y1 = 77.44, zz = [-43.05, -81.3]; G.quad(2.7, y0 - 0.45, zz[0], 2.7, y1 - 0.45, zz[1], 2.7, y1, zz[1], 2.7, y0, zz[0]); G.quad(-3.15, y1 - 0.45, zz[1], -3.15, y0 - 0.45, zz[0], -3.15, y0, zz[0], -3.15, y1, zz[1]); G.quad(-3.15, y0, zz[0], 2.7, y0, zz[0], 2.7, y1, zz[1], -3.15, y1, zz[1], 0, 0, 5.85, 38); G.quad(-3.15, y1 - 0.45, zz[1], 2.7, y1 - 0.45, zz[1], 2.7, y0 - 0.45, zz[0], -3.15, y0 - 0.45, zz[0]); for (const x of [-3.03, 2.58]) G.beam(x, y0 + 0.48, zz[0], x, y1 + 0.48, zz[1], 0.2, 1.18, 0, 1, 0, true); for (const z of [-54, -66]) for (const x of [-2.4, 1.9]) G.box(x, 68.8, z - 0.25, x + 0.5, FLOOR - 0.45, z + 0.25);
}

// ---- the entrance ----
const POSTS = [-HALL, ...[-7, -5, -3, -1, 1, 3, 5, 7].map(i => i * RIB), HALL], RAILS = [79.32, 80.42, 82.3, 85, 87.38];
function entrance(G, H, near) {
  const z = INNER; G.use(0x8c9291, { sty: STY.smooth, rough: 0.5 }); for (const x of POSTS) G.box(x - 0.045, FLOOR, z - 0.16, x + 0.045, 88.4, z + 0.1); for (const y of RAILS) G.box(-HALL, y - 0.05, z - 0.06, HALL, y + 0.05, z + 0.07, ''); G.use(0x3d4342, { sty: STY.smooth, rough: 0.7 }); G.box(-HALL - 0.6, 87.4, z - 0.12, HALL + 0.6, 88.95, z - 0.02, 'b');
  for (let i = 0; i + 1 < POSTS.length; i++) { G.use(0x6f7675, { sty: STY.concrete, rough: 0.6, ex: 40, ao: 0.75 }); G.box(POSTS[i] + 0.05, RAILS[1] + 0.06, z - 0.02, POSTS[i + 1] - 0.05, RAILS[2] - 0.06, z + 0.02, ''); }
  hall(H, near); if (!near) return;
  // doors: a pair in every field but the outer ones
  G.use(0x7b8180, { sty: STY.smooth, rough: 0.4 }); for (let i = 1; i + 2 < POSTS.length; i++) { const a = POSTS[i] + 0.05, b = POSTS[i + 1] - 0.05, m = (a + b) / 2; for (const x of [a + 0.03, m - 0.03, m + 0.03, b - 0.03]) G.box(x - 0.025, FLOOR, z - 0.03, x + 0.025, RAILS[0] - 0.05, z + 0.03, ''); G.box(a, FLOOR + 0.02, z - 0.03, b, FLOOR + 0.16, z + 0.03, ''); for (const x of [m - 0.14, m + 0.14]) G.box(x - 0.015, 77.95, z + 0.05, x + 0.015, 78.7, z + 0.08, ''); }
}
// The hall behind the glass and the court beyond it, open to the sky through its roof: the same from afar, in fewer pieces.
function hall(H, near) {
  const z = INNER;
  const [a, b, c, d] = COURT, floor = FLOOR + 0.02, wall = (x0, z0, x1, z1, y0, y1, col, sty = STY.concrete, ex = 42, ao = 0.42) => { H.use(col, { sty, rough: 0.9, ex, ao }); H.wall(x0, z0, x1, z1, y0, y1); }; H.use(0x4f4c46, { sty: STY.panel, rough: 0.5, ex: 34, ao: 0.5 }); H.quad(a, floor, z, b, floor, z, b, floor, c, a, floor, c, a, -z, b, -c);
  wall(a, z, a, d, floor, 88.3, 0x99958a); wall(b, d, b, z, floor, 88.3, 0x99958a); wall(a, d, a, c, floor, 86.2, 0x7c7a71); wall(b, c, b, d, floor, 86.2, 0x7c7a71); wall(a, c, b, c, 82.2, 88.3, 0x73716a); wall(a, c, b, c, floor, 82.2, 0x6a665d, STY.concrete, 38); H.use(0x5c6160, { sty: STY.caHall }); for (const [x0, x1] of [[-8.6, -3.2], [3.2, 8.6]]) H.wall(x0, c + 0.02, x1, c + 0.02, floor, 81.4, 0, 0, 2, 0.42);
  const n = near ? 10 : 4, bow = t => 87.3 - 1.15 * sin(PI * t) ** 2; H.use(0xaca89c, { sty: STY.caWave, rough: 0.9, ex: 44, ao: 0.45 }); for (let i = 0; i < n; i++) { const z0 = z - 0.2 + (d - z + 0.2) * i / n, z1 = z - 0.2 + (d - z + 0.2) * (i + 1) / n; H.quad(a, bow(i / n), z0, a, bow((i + 1) / n), z1, b, bow((i + 1) / n), z1, b, bow(i / n), z0, z0, a, z1, b); }
  // sails of white cloth that shade the court
  for (let k = 0; k < 6; k++) { const x0 = a + 0.5 + k * 3.5, x1 = x0 + 2.7, m = near ? 9 : 3, y = t => 86 - 1.7 * sin(PI * t); for (let i = 0; i < m; i++) { const t = i / m, u = (i + 1) / m, z0 = d - 0.4 + (c - d + 0.8) * t, z1 = d - 0.4 + (c - d + 0.8) * u; H.use(0x8a8982, { sty: STY.concrete, rough: 0.9, ex: 41, ao: 0.6 }); through(H, [x0, y(u), z1], [x1, y(u), z1], [x1, y(t), z0], [x0, y(t), z0], [0, 0, 1, 1]); H.quad(x0, y(t) + 0.02, z0, x1, y(t) + 0.02, z0, x1, y(u) + 0.02, z1, x0, y(u) + 0.02, z1); } }
  if (!near) { H.use(RED, { sty: STY.smooth, rough: 0.5, ex: 26, ao: 0.6 }); H.wall(-4.6, 28.6, 4.6, 28.6, floor, floor + 1.08); return; }
  // desks, red beams with lamps, slender posts round the court
  H.use(RED, { sty: STY.smooth, rough: 0.5, ex: 26, ao: 0.6 }); H.box(-4.6, floor, 27.6, 4.6, floor + 1.08, 28.6); for (const y of [82.35]) for (const q of [d + 0.3, 27]) H.box(a, y, q - 0.12, b, y + 0.26, q + 0.12, ''); H.use(0xb1b1aa, { sty: STY.smooth, rough: 0.5, ex: 30 }); H.box(-4.7, floor + 1.08, 27.5, 4.7, floor + 1.14, 28.7, ''); for (const x of [-7.3, -2.45, 2.45, 7.3]) for (const q of [d, 4, c + 0.6]) H.box(x - 0.09, floor, q - 0.09, x + 0.09, 86.4, q + 0.09); for (const x of [-7.6, 7.6]) { H.use(0x4a3d2c, { sty: STY.concrete, ex: 26 }); H.box(x - 1.3, floor, 30.2, x + 1.3, floor + 1.1, 31); }
}

// ---- what stands before it ----
function pylon(G) { const [a, b, z0, z1, y] = [13.98, 15.32, 58.2, 58.8, 84.02], m = (a + b) / 2; G.use(ORANGE, { sty: STY.smooth, rough: 0.6 }); G.box(a, 76.2, z0, b, y, z1); }
function signs(ctx, F, near) {
  if (!near) return; const G = ctx.geo(); for (const k of [1, -1]) { F(G, 14.65, 0, 58.5, k > 0 ? 0 : PI); G.use(0xc4c0b8, { sty: STY.smooth, rough: 0.6 }); [['CALIFORNIA', 79.72, 0.155], ['ACADEMY OF', 79.46, 0.155], ['SCIENCES', 79.17, 0.19]].forEach(([t, y, h]) => write(G, t, -0.52, y, 0.302, h, { t: 0.13, d: 0.006 })); ['natural history museum', 'planetarium', 'aquarium', 'rainforest'].forEach((t, i) => write(G, t, -0.52, 78.86 - i * 0.13, 0.302, 0.07, { t: 0.13, d: 0.004 })); }
  F(G); G.use(0xb1ada2, { sty: STY.smooth, rough: 0.7 }); [['CALIFORNIA', 80.55, 0.2], ['ACADEMY OF', 80.23, 0.2], ['SCIENCES', 79.86, 0.25]].forEach(([t, y, h]) => write(G, t, -15.55, y, PROUD + 0.196, h, { t: 0.13, d: 0.006 })); ctx.put('lettering', G, { feature: 0.02, shadow: false });
}
const BANNERS = [15.45, 18.45, 21.55];
// Three long banners on the concrete, one dark one on the stone: the hill with its round lights, a fish, the planet and its moon.
function banners(G, near) {
  const cloth = (x0, x1, z, col) => { G.use(col, { sty: STY.smooth, rough: 0.8 }); G.box(x0, 79.25, z + 0.13, x1, 85.55, z + 0.17, ''); if (near) { G.use(0x8c9291, { sty: STY.smooth, rough: 0.5 }); for (const y of [79.22, 85.56]) G.box(x0 - 0.12, y - 0.03, z, x1 + 0.12, y + 0.03, z + 0.18, 'k'); } }, z = FRONT + 0.172, disc = (x, y, r, col, a0 = 0, a1 = 2 * PI, e = 1, d = 0.004) => { const n = near ? 20 : 8; G.use(col, { sty: STY.smooth, rough: 0.8 }); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; G.tri(x, y, z + d, x + r * cos(a), y + r * e * sin(a), z + d, x + r * cos(b), y + r * e * sin(b), z + d); } };
  cloth(-15.85, -13.75, PROUD, 0x26282a); for (const [i, c] of [0x33586a, 0x1f3f5c, 0x191c2e].entries()) cloth(BANNERS[i] - 1.05, BANNERS[i] + 1.05, FRONT, c); const [p, q, r] = BANNERS;
  G.use(0x5d7a34, { sty: STY.smooth, rough: 0.8 }); G.quad(p - 1.05, 79.27, z + 0.004, p + 1.05, 79.27, z + 0.004, p + 1.05, 80.6, z + 0.004, p - 1.05, 80.6, z + 0.004); disc(p, 80.6, 1.02, 0x5d7a34, 0, PI, 1.35); for (const [x, y] of [[-0.45, 80.9], [0, 81], [0.45, 80.9], [-0.25, 81.35], [0.25, 81.35], [0, 81.7]]) disc(p + x, y, 0.13, 0xb9bdb6, 0, 2 * PI, 0.8, 0.008); disc(p + 0.4, 84.2, 0.36, 0xb98a35);
  disc(q - 0.1, 82.4, 0.72, 0xb06a26, 0, 2 * PI, 0.62); G.use(0xb06a26, { sty: STY.smooth, rough: 0.8 }); G.tri(q + 0.45, 82.4, z + 0.006, q + 1.02, 81.95, z + 0.006, q + 1.02, 82.85, z + 0.006); disc(q - 0.5, 82.5, 0.07, 0x15181a, 0, 2 * PI, 1, 0.008); for (const [x, y, o] of [[-0.6, 83.6, 0.12], [-0.35, 84.1, 0.09], [-0.55, 84.5, 0.07]]) disc(q + x, y, o, 0x7c9fb0); disc(r, 82.1, 0.78, 0x4f7f98); disc(r - 0.25, 82.35, 0.36, 0x5f8148, 0, 2 * PI, 0.7, 0.008); disc(r + 0.25, 81.7, 0.27, 0x5f8148, 0, 2 * PI, 0.8, 0.008); disc(r + 0.55, 84.1, 0.22, 0xa7a69c);
}
export const LIFTS = [20.4, 23.9, 45.3, 48.5]; // glass lift to the garage
// Lamp posts with two red bells each, the glass lift to the garage, the railing round its stair, ticket machines, benches.
export const LAMPS = [[54.85, 76.7], [62.1, 76.3], [69.5, 75.2]].flatMap(([z, y]) => [-3.65, 3.68].map(x => [x, z, y]));
function furniture(G, wire, near) {
  for (const [x, z, y] of LAMPS) { G.use(0x9d9f9b, { sty: STY.smooth, rough: 0.5 }); near ? G.cyl(x, z, 0.075, y - 0.4, 80.4, 12) : G.box(x - 0.07, y - 0.4, z - 0.07, x + 0.07, 80.4, z + 0.07); if (near) G.tube(x - 0.4, 80.22, z, x + 0.4, 80.22, z, 0.028, 0.028, 8, true); for (const s of [-1, 1]) { G.use(0xa5301f, { sty: STY.smooth, rough: 0.5 }); near ? G.lathe(x + s * 0.42, z, [[0.145, 79.99], [0.135, 80.04], [0.1, 80.2], [0.055, 80.24], [0.055, 80.28], [0.09, 80.32], [0.09, 80.45]], 14) : G.box(x + s * 0.42 - 0.11, 79.99, z - 0.11, x + s * 0.42 + 0.11, 80.45, z + 0.11, ''); if (near) { G.lathe(x + s * 0.42, z, [[0.09, 80.45], [0, 80.46]], 14); G.use(0xc9c4b2, { sty: STY.smooth, rough: 0.5, ex: 190 }); G.lathe(x + s * 0.42, z, [[0, 80.02], [0.14, 80.0]], 14); } } }
  // the lift
  const [a, b, c, d] = LIFTS, y = 76.9, t = 80.85; G.use(0x37444a, { sty: STY.smooth, rough: 0.12 }); G.box(a + 0.08, y, c + 0.08, b - 0.08, t - 0.1, d - 0.08); G.use(0xa3352c, { sty: STY.smooth, rough: 0.5 }); const w = 0.12; for (const x of near ? [a, (a + b) / 2 - w / 2, b - w] : [a, b - w]) for (const z of [c, d - w]) G.box(x, y - 0.2, z, x + w, t, z + w); G.box(a, t, c, b, t + 0.14, d, ''); if (near) for (const h of [1.1, 2.3]) { for (const z of [c, d - w]) G.box(a + w, y + h, z + 0.01, b - w, y + h + 0.08, z + w - 0.01, ''); for (const x of [a, b - w]) G.box(x + 0.01, y + h, c + w, x + w - 0.01, y + h + 0.08, d - w, ''); }
  for (const [x, z, y] of [[-14.7, 54.8, 76.7], [-14.7, 58.45, 76.51], [14.55, 51, 76.9], [14.55, 54.85, 76.7]]) { G.use(0x5a574f, { sty: STY.concrete, rough: 0.9, ao: 0.6 }); if (near) G.box(x - 1.75, y - 0.3, z - 0.28, x + 1.75, y + 0.3, z + 0.28); G.use(0x85807a, { sty: STY.concrete, rough: 0.9 }); G.box(x - 2.05, y + 0.29, z - 0.42, x + 2.05, y + 0.46, z + 0.42, ''); }
  for (const x of [-15.5, -14.15]) { G.use(0xa5a8a4, { sty: STY.smooth, rough: 0.5 }); G.box(x - 0.45, FLOOR - 0.1, 47.9, x + 0.45, FLOOR + 1.62, 48.6); if (near) { G.use(0x4c5250, { sty: STY.smooth, rough: 0.5 }); G.quad(x - 0.36, FLOOR + 0.12, 48.606, x + 0.36, FLOOR + 0.12, 48.606, x + 0.36, FLOOR + 0.2, 48.606, x - 0.36, FLOOR + 0.2, 48.606); } }
  if (!near) return; const rail = P => P.forEach(([x, z], i) => { if (i) { const [p, q] = P[i - 1]; for (const h of [0.12, 0.3, 0.48, 0.66, 0.84, 1.06]) wire([p, FLOOR - 0.05 + h, q], [x, FLOOR - 0.05 + h, z], h > 1 ? 0.024 : 0.009, 0xa9aca8); const l = Math.hypot(x - p, z - q), n = max(1, round(l / 1.3)); for (let k = 0; k <= n; k++) wire([p + (x - p) * k / n, FLOOR - 0.1, q + (z - q) * k / n], [p + (x - p) * k / n, FLOOR + 1.01, q + (z - q) * k / n], 0.018, 0xa9aca8); } }); rail([[13.4, 44], [13.4, 46.95], [18.4, 46.95], [18.4, 44]]); G.use(0x7b776e, { sty: STY.concrete, rough: 0.95, ao: 0.8 }); for (const [x0, x1, z0, z1] of [[13.45, 13.6, 43.9, 46.9], [18.2, 18.35, 43.9, 46.9], [13.6, 18.2, 46.75, 46.9]]) G.box(x0, FLOOR - 0.2, z0, x1, FLOOR + 0.14, z1);
  // handrails on the steps, beside the lamps
  for (const x of [-3.95, 3.95]) { const P = [[68.45, 75.22], [66.95, 75.75], [65.7, 76.3]]; P.forEach(([z, y], i) => { wire([x, y - 0.05, z], [x, y + 0.92, z], 0.024, 0x7f8481); if (i) for (const h of [0.5, 0.92]) wire([x, P[i - 1][1] + h, P[i - 1][0]], [x, y + h, z], 0.022, 0x7f8481); }); wire([x, 77.22, 65.7], [x, 77.22, 65.25], 0.022, 0x7f8481); }
  G.use(0x3d413f, { sty: STY.smooth, rough: 0.6 }); G.cyl(-11.6, 48.4, 0.28, FLOOR - 0.1, FLOOR + 0.95, 14);
}

export default (ctx, near) => {
  const F = stand(...PLACE), G = ctx.geo(), S = ctx.geo(), C = ctx.geo(), E = ctx.geo(), W = ctx.thin(); for (const g of [G, S, C, E]) F(g);
  const wire = (p, q, r, col) => { const [a, b] = F.w(p[0], p[2]), [c, d] = F.w(q[0], q[2]); W.use(col); W.seg(a, p[1], b, c, q[1], d, r); };
  walls(G, near); canopy(E, S, C, wire, near); for (const [x, z] of COLUMNS) { const y = footOf(x, z); if (near) { E.use(POST, { sty: STY.smooth, rough: 0.5 }); E.tube(x, y, z, x, 87.74, z, 0.105, 0.105, 10); } else wire([x, y, z], [x, 87.74, z], 0.1, POST); }
  const H = ctx.geo(); F(H); entrance(E, H, near); banners(G, near); pylon(G); furniture(E, wire, near); if (near) signs(ctx, F, near);
  roof(ctx, near, F, wire); ctx.put('walls', G, {}); ctx.put('canopy', E, {}); ctx.put('solar cells', S, {}); ctx.put('glass of the canopy', C, { shadow: false }); ctx.put('hall', H, near ? { feature: 0.5 } : {}); ctx.wires('rails and rods', W, {});
  // after dark: the bells along the walk, lamps under the canopy, the hall behind its glass
  const at = (x, y, z) => { const [a, b] = F.w(x, z); return [a, y, b]; }; for (const [x, z] of LAMPS) for (const s of [-1, 1]) { ctx.glow(at(x + s * 0.42, 79.9, z), { cd: 60, tone: 0, reach: 9, seen: 0.12 }); ctx.flood(at(x + s * 0.42, 79.95, z), at(x + s * 0.3, 75, z), { cd: 420, tone: 0, wide: 74, reach: 11 }); } for (const x of [-7.3, 0, 7.3]) ctx.flood(at(x, 81.5, 46.6), at(x, 88.4, 43), { cd: 1500, tone: 0, wide: 62, reach: 13 }); for (const [x, z] of [[-5, 29], [5, 29], [0, 12], [0, -4]]) ctx.glow(at(x, 84, z), { cd: 700, tone: 1, reach: 20 });
};
