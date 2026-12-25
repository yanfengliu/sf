import { STY, win, pole } from '../../../src/world/assets/landmarks/kit.js';
import { hoop } from '../../../src/world/assets/landmarks/parts.js';
import { Front, track, FRAME, RAD } from './front.js';

// Flood Building, 870 Market Street: twelve floors of grey sandstone of 1904 (Albert Pissis) on a wedge between Powell, Ellis and Market Street, with a round corner towards the cable car turntable. Lines, bays and heights from the laser scan of 2023, forms from the photographs named in notes.md.
const STONE = 0x777267, SOOT = 0x4b473f, IRON = 0x34322e, R = 6.76;
const old = { depth: 0.3, panes: [2, 2], bar: [0.13, 0.07], glass: '#20272b', shine: 0.12, frame: '#33312d', blinds: 0.4, lit: -0.3, tilt: 0.012, rough: 0.08, kind: 'stone' };
win('fbRow', { ...old, cell: [3.7, 3.6], open: [0.23, 0.11, 0.77, 0.76], joint: [1.3, 0.62, 0.012, 0.16], weather: [0.1, 0.2, 0.07, 0] }); win('fbLow', { ...old, cell: [3.7, 3.0], open: [0.23, 0.14, 0.77, 0.77], joint: [1.9, 0.66, 0.06, 0.42], weather: [0.1, 0.2, 0.07, 0] });
win('fbArch', { ...old, cell: [3.7, 3.7], open: [0.243, 0.1, 0.757, 0.745], arch: 0.257, joint: [1.3, 0.62, 0.012, 0.16], weather: [0.1, 0.2, 0.07, 0] });

// Ledges as [out, height above the sea], from the wall behind them.
const BELT = [[0, 23.7], [0.1, 23.7], [0.1, 24.15], [0.24, 24.3], [0.3, 24.42], [1, 24.52], [1, 24.8], [1.12, 24.95], [1.25, 25.18], [1.25, 25.32], [0, 25.5]];
const DECK = (o, i = 0) => [[0, 31.5], [0.14, 31.6], [0.2, 31.88], [o - 0.2, 31.98], [o - 0.2, 32.32], [o, 32.52], [o, 32.68], [i, 32.72]], STRING = (y, o) => [[0, y - 0.62], [0.1, y - 0.56], [o - 0.1, y - 0.38], [o - 0.1, y - 0.22], [o, y - 0.12], [o, y], [0, y + 0.06]];
const MID = [[0, 43.3], [0.12, 43.3], [0.12, 43.62], [0.28, 43.76], [0.62, 43.85], [0.62, 44.1], [0.8, 44.28], [0.8, 44.42], [0, 44.55]], ENTAB = i => [[i, 43.15], [0.5, 43.15], [0.5, 43.58], [0.58, 43.62], [0.58, 44], [0.72, 44.26], [1.1, 44.32], [1.1, 44.62], [1.3, 44.84], [1.3, 45], [0, 45.06]];
const UPPER = o => [[0, 54.9], [0.1, 54.94], [0.1, 55.24], [0.24, 55.42], [o - 0.1, 55.48], [o - 0.1, 55.72], [o, 55.84], [o, 55.98], [0, 56.1]];
const CROWN = (o, w, top) => [[0, 63.1], [0.1, 63.1], [0.1, 63.55], [0.2, 63.68], [0.2, 64], [0.34, 64.05], [0.34, 64.44], [o - 0.18, 64.5], [o - 0.18, 64.76], [o, 64.95], [o, 65.1], [w, 65.28], [w, top - 0.45], [w + 0.13, top - 0.4], [w + 0.13, top], [-0.35, top], [-0.35, 64.7]], CROWNF = (o, w, top) => [[0, 63.1], [0.34, 64.05], [o - 0.18, 64.5], [o, 65.1], [w, 65.28], [w + 0.06, top], [-0.35, top], [-0.35, 64.7]];
// Floors three to ten of the long walls: sill and head of the windows.
const LOW = [[26.45, 28.35], [29.5, 31.4]], MIDDLE = [[33.35, 35.75], [37.05, 39.35], [40.35, 42.95]], HIGH = [[45, 47.35], [48.5, 50.85], [52, 54.5]];

function crown(F, P, o, w, top) { F.ledge(P, CROWN(o, w, top), { far: CROWNF(o, w, top) }); F.teeth(P, 63.72, 0.2, 0.26, 0.34, 0.2); F.teeth(P, 64.08, 0.4, 0.36, o - 0.25, 0.55, STY.mkBlocks); }

// The long walls between the end pieces: n bays from x0 to x1 in the plane z, shops of two bays each below.
function middle(F, x0, x1, n, z, { seed, shops, P = [[x0, z], [x1, z]] }) {
  const p = (x1 - x0) / n, X = i => x0 + (i + 0.5) * p, near = F.near, bays = Array.from({ length: n }, (_, i) => i), w = 2;
  const band = (L, y0, y1, j, sty, look, at, h) => { if (near) { F.wall(x0, x1, y0, y1, z, bays.flatMap(i => L.map(([s, t], k) => F.hole(X(i), w, s, t, { sty: 'Pair', i, j: j + k, seed }))), { sty }); for (const i of bays) for (const [s, t] of L) { F.frame(X(i), w, s, t, z, 0.2, 0.08); F.sill(X(i), w + 0.5, s, z, { d: 0.26 }); } } else L.forEach(([s], k) => F.row(x0, x1, n, k ? (L[k - 1][1] + s) / 2 : y0, k + 1 < L.length ? (L[k][1] + L[k + 1][0]) / 2 : y1, z, look, { sill: s, at, h, j: j + k, seed })); };
  band(LOW, 25.4, 31.6, 3, STY.mkRust, STY.fbLow, 0.14, 3); band(MIDDLE, 32.7, 43.4, 5, STY.mkStone, STY.fbRow, 0.11, 3.6); band(HIGH, 44.5, 55, 8, STY.mkStone, STY.fbRow, 0.11, 3.6);
  // the two top floors: arches between engaged columns
  if (near) { F.wall(x0, x1, 56, 63.2, z, bays.flatMap(i => [F.hole(X(i), 1.9, 56.65, 58.5, { sty: 'Pair', i, j: 11, seed }), F.hole(X(i), 1.9, 59.5, 60.95, { arch: true, sty: 'Light', i, j: 12, seed })])); for (const i of bays) { F.band(X(i), 60.95, 0.97, 0.3, z, 0.12, 10); F.bracket(X(i), 61.85, 62.75, z, 0.34, 0.36, { seg: 3, curl: false }); F.sill(X(i), 2.1, 59.5, z, { feet: false, d: 0.12 }); for (const s of [-1, 1]) F.block(X(i) + s * 1.18 - 0.19, X(i) + s * 1.18 + 0.19, 56.1, 60.95, z, z + 0.12, { G: F.E }); } } else { F.row(x0, x1, n, 56, 59, z, STY.fbRow, { sill: 56.65, at: 0.11, h: 3.6, j: 11, seed }); F.row(x0, x1, n, 59, 63.2, z, STY.fbArch, { sill: 59.5, at: 0.1, h: 3.7, j: 12, seed }); }
  for (let i = 1; i < n; i++) F.column(x0 + i * p, z + 0.14, 56.05, 63.12, 0.37, { cap: 2, seg: 10, rows: [3, 2], scroll: false });
  const L = near ? P : [[x0, z], [x1, z]]; F.ledge(L, BELT, { caps: false }); F.ledge(L, DECK(0.67), { caps: false }); for (const [y, o] of [[36.68, 0.41], [39.98, 0.35], [48.12, 0.42], [51.62, 0.39]]) F.ledge(L, STRING(y, o), { caps: false }); F.ledge(L, MID, { caps: false }); F.ledge(L, UPPER(0.55), { caps: false }); crown(F, L, 1.1, 0.15, 67.95); F.teeth(L, 43.64, 0.18, 0.16, 0.24, 0.17); F.teeth(L, 31.62, 0.26, 0.3, 0.44, 0.5, STY.mkBlocks);
  // shops: stone piers, glass on two floors, red awnings
  const q = (x1 - x0) / shops, g = z - 0.55; for (let k = 0; k <= shops; k++) { const x = x0 + k * q, a = Math.max(x0, x - 0.5), b = Math.min(x1, x + 0.5); F.block(a, b, 11, 23.75, g, z, { skip: 'btk', sty: STY.mkStone }); if (near) { F.block(Math.max(x0, x - 0.58), Math.min(x1, x + 0.58), 11, 12.9, g, z + 0.08); F.block(Math.max(x0, x - 0.58), Math.min(x1, x + 0.58), 18.9, 19.35, g, z + 0.1, { skip: 'k' }); F.block(Math.max(x0, x - 0.58), Math.min(x1, x + 0.58), 23.2, 23.7, g, z + 0.1, { skip: 'k' }); } }
  for (let k = 0; k < shops; k++) { const a = x0 + k * q + 0.5, b = x0 + (k + 1) * q - 0.5; F.shop(a, b, 11.4, near ? 16.4 : 18, g, 3, { i: k * 3, j: 1, seed: seed + 9, foot: 1 }); if (near) { F.block(a, b, 16.4, 16.75, g, g + 0.16, { col: IRON }); F.shop(a, b, 16.75, 18, g, 6, { i: k * 6, j: 1, seed: seed + 9, foot: 0 }); } F.block(a, b, 18, 19.6, g, g + 0.3, { col: SOOT }); F.shop(a, b, 19.6, near ? 23.4 : 23.75, g, 3, { i: k * 3, j: 2, seed: seed + 9, foot: 0 }); if (near) F.block(a, b, 23.4, 23.75, g, z - 0.06, { skip: 'k' }); F.awning(a, b, 18.1, g + 0.3, { out: 1.7, drop: 1.45 }); F.awning(a, b, 23.35, g + 0.12, { out: 1.2, drop: 1.5, apron: 0.2 }); }
}

// Floors three to twelve round one pair of windows, on the flat ends of the fronts and on the three faces of the round corner: wall from a to b, windows round c; between c - hw and c + hw floors five to seven lie back in the plane `inner`.
function group(F, c, a, b, z, { inner, hw, seed, i, d = 1.24 }) {
  const near = F.near, two = L => [-1, 1].flatMap((s, k) => L.map(([y0, y1, arch], j) => F.hole(c + s * d, 1.46, y0, y1, { i: i * 2 + k, j: j + Math.round((y0 - 14) / 3.8), seed, arch })));
  F.wall(a, b, 25.4, 31.6, z, two([[26.1, 28.2], [29.35, 31.2]]), { sty: STY.mkRust });
  if (a < c - hw - 0.01) { F.wall(a, c - hw, 32.7, 43.4, z); F.side(c - hw, inner, z, 32.7, 43.2, true); } if (b > c + hw + 0.01) { F.wall(c + hw, b, 32.7, 43.4, z); F.side(c + hw, inner, z, 32.7, 43.2, false); }
  F.wall(c - hw, c + hw, 32.7, 40.2, inner, [F.hole(c, 2.2, 33.2, 35.35, { sty: 'Pair', i, j: 5, seed }), F.hole(c, 2.2, 36.85, 38.05, { arch: true, sty: 'Light', i, j: 6, seed })]); F.wall(c - hw, c + hw, 40.2, 43.4, inner, [-1.42, 0, 1.42].map((u, k) => F.hole(c + u, 0.95, 40.6, 42.6, { i: i * 3 + k, j: 7, seed })));
  F.wall(a, b, 45, 55, z, two([[45.15, 47.2], [48.45, 50.6], [52.15, 54.15]])); F.wall(a, b, 56, 63.2, z, two([[56.4, 58.15], [59.45, 60.9, true]]));
  if (!near) return;
  for (const s of [-1, 1]) for (const [y0, y1] of [[26.1, 28.2], [29.35, 31.2]]) F.frame(c + s * d, 1.46, y0 - 0.1, y1, z, 0.2, 0.08);
  F.frame(c, 2.2, 33.2, 35.35, inner, 0.2, 0.08); F.band(c, 38.05, 1.12, 0.62, inner, 0.1, 14); F.band(c, 38.05, 1.5, 0.3, inner, 0.18, 14); F.bracket(c, 39.1, 40.15, inner, 0.42, 0.55, { seg: 5 }); for (const s of [-1, 1]) { F.pilaster(c + s * 1.62, inner, 36.7, 38.05, 0.62, 0.14, { cap: 0.5, base: 0.1 }); F.block(c + s * 0.71 - 0.13, c + s * 0.71 + 0.13, 40.45, 42.75, inner, inner + 0.12, { G: F.E }); }
  F.ledge([[c - hw, inner], [c + hw, inner]], STRING(36.7, 0.24), { caps: false }); F.ledge([[c - hw, inner], [c + hw, inner]], STRING(40.5, 0.24), { caps: false });
  F.frame(c, 4.5, 45, 54.55, z, 0.24, 0.1); F.block(c - 0.33, c + 0.33, 45, 54.5, z, z + 0.06, { G: F.E }); for (const s of [-1, 1]) for (const y of [47.35, 50.75]) { F.sill(c + s * d, 1.75, y + 1.05, z, { feet: false, d: 0.14 }); F.block(c + s * d - 0.6, c + s * d + 0.6, y + 0.12, y + 0.72, z, z + 0.05, { G: F.E, skip: 'k' }); }
  for (const s of [-1, 1]) { F.band(c + s * d, 60.9, 0.75, 0.32, z, 0.14, 10); F.bracket(c + s * d, 61.6, 62.6, z, 0.36, 0.4, { seg: 3, curl: false }); F.sill(c + s * d, 1.6, 59.4, z, { feet: false, d: 0.12 }); F.block(c + s * d - 0.6, c + s * d + 0.6, 58.35, 59.05, z, z + 0.05, { G: F.E, skip: 'k' }); } for (const [u, w] of [[-2.14, 0.3], [0, 0.94], [2.14, 0.3]]) { F.block(c + u - w / 2, c + u + w / 2, 56.15, 60.7, z, z + 0.12, { G: F.E }); F.block(c + u - w / 2 - 0.05, c + u + w / 2 + 0.05, 60.7, 60.95, z, z + 0.18, { G: F.E, skip: 'k' }); }
}

// An end piece of a front from x0 to x1 in the plane z, its sides running back to l and r. `corner`: its right end is an edge of the building whose ledges the next front brings round.
function pavilion(F, x0, x1, z, { l = z - 0.6, r = z - 0.6, seed, corner = false }) {
  const c = (x0 + x1) / 2, near = F.near, P = corner ? [[x0, l], [x0, z], [x1 - 1.85, z]] : [[x0, l], [x0, z], [x1, z], [x1, r]], inner = z - 0.45, o = { caps: false }, hole = { ...F.hole(c, 4.7, 11, 19.4, { arch: true, sty: 'Shop', i: 3, j: 1, nx: 3, seed: seed + 9 }) };
  F.side(x0, l, z, 11, 67, false); if (!corner) F.side(x1, r, z, 11, 67, true);
  // rusticated arch over two floors, a frieze above it
  if (near) { F.wall(x0, x1, 11, 24.4, z, [{ ...hole, depth: 0.85, back: null }], { sty: STY.mkRust }); const g = z - 0.85; F.shop(c - 2.35, c + 2.35, 11.4, 16.3, g, 3, { i: 9, j: 1, seed: seed + 9, foot: 1 }); F.block(c - 2.35, c + 2.35, 16.3, 17.1, g, g + 0.22, { col: SOOT }); F.wall(c - 2.35, c + 2.35, 17.1, 21.8, g, [], { col: FRAME }); hole.back = F.hole(c, 4.7, 17.1, 19.4, { arch: true, sty: 'Light', i: 9, j: 2, nx: 2, ny: 2, seed: seed + 9 }).back; hole.back(F.G, { seg: 12 }, g + 0.02);
    const { E, F: O } = F; for (let i = 0; i < 11; i++) { const a = Math.PI * (1 - (i + 0.06) / 11), b = Math.PI * (1 - (i + 0.94) / 11), q = i === 5 ? 0.3 : 0.12, m = i & 1 ? 3.25 : 3.7, K = (t, k) => [c + k * Math.cos(t), 19.4 + k * Math.sin(t)]; O.use(STONE, { sty: STY.mkCarve }); const A = K(a, 2.35), B = K(b, 2.35), C = K(b, m), D = K(a, m); O.quad(...A, z + q, ...B, z + q, ...C, z + q, ...D, z + q); O.quad(...A, z, ...A, z + q, ...D, z + q, ...D, z); O.quad(...B, z + q, ...B, z, ...C, z, ...C, z + q); O.quad(...D, z + q, ...C, z + q, ...C, z, ...D, z); O.quad(...A, z, ...B, z, ...B, z + q, ...A, z + q); }
    for (const [a, b] of [[x0, c - 2.35], [c + 2.35, x1]]) { F.ledge([[a, z], [b, z]], [[0, 18.6], [0.1, 18.6], [0.1, 19.15], [0.2, 19.25], [0.2, 19.42], [0, 19.5]]); F.block(a, b, 11, 12.9, z, z + 0.12, { skip: 'bk' }); } F.bracket(c - 3.45, 21.4, 23.9, z, 0.72, 0.7); F.bracket(c + 3.45, 21.4, 23.9, z, 0.72, 0.7);
  } else F.wall(x0, x1, 11, 24.4, z, [F.hole(c, 4.7, 11, 16.3, { sty: 'Shop', i: 9, j: 1, nx: 3, seed: seed + 9 }), F.hole(c, 4.7, 17.1, 19.4, { arch: true, sty: 'Light', i: 9, j: 2, nx: 2, ny: 2, seed: seed + 9 })], { sty: STY.mkRust });
  F.ledge(P, BELT, o); F.rail(x0 + 0.2, x1 - (corner ? 0.9 : 0.2), 25.3, 26.3, z + 0.92); if (near) for (const x of [x0 + 0.5, x1 - 0.5]) F.block(x - 0.45, x + 0.45, 25.3, 26.42, z, z + 1.1);
  group(F, c, x0, x1, z, { inner, hw: 2.72, seed, i: 5 });
  F.ledge(P, DECK(1.03), o); if (near) F.flat(c - 2.72, c + 2.72, 32.71, inner, z, true); for (const s of [-1, 1]) { F.bracket(c + s * 3.4, 29.6, 31.95, z, 0.8, 0.62); F.block(c + s * 3.4 - 0.58, c + s * 3.4 + 0.58, 32.7, 33.9, z, z + 0.72); F.column(c + s * 3.4, z + 0.12, 33.9, 43.18, 0.42); } F.rail(c - 2.8, c + 2.8, 32.7, 33.85, z + 0.55); F.teeth(P, 31.62, 0.26, 0.3, 0.7, 0.5, STY.mkBlocks);
  F.ledge(P, ENTAB(0), o); F.flat(c - 2.72, c + 2.72, 43.16, inner, z + 0.5, false); F.teeth(P, 44.04, 0.18, 0.2, 0.8, 0.17); F.block(x0 + 0.1, x1 - 0.1, 45, 46.2, z - 0.3, z + 0.85); if (near) for (const s of [-1, 1]) F.block(c + s * 3.4 - 0.5, c + s * 3.4 + 0.5, 45, 46.35, z, z + 0.98);
  F.ledge(P, UPPER(0.52), o); if (near) F.teeth(P, 55.26, 0.14, 0.14, 0.2, 0.14); for (const s of [-1, 1]) { F.pilaster(c + s * 3.45, z, 56.05, 63.12, 0.86, 0.2); F.wreath(c + s * 3.35, 53, z, 0.55); } crown(F, P, 1.14, 0.18, 68.4);
}

// The round corner: x runs along the wall from its middle, plane 0 is the wall of the upper floors.
function drum(F) {
  const X = a => a * RAD * R, L = X(-97.25), M = X(105.75), P = [[L, 0], [M, 0]], near = F.near, o = { caps: false }, IN = -0.83, seed = 41;
  for (const k of [-1, 0, 1]) group(F, X(63 * k), X(63 * k - 31.5), X(63 * k + 31.5), 0, { inner: IN, hw: X(31.5), seed, i: 8 + k }); for (const [a, b] of [[L, X(-94.5)], [X(94.5), M]]) { F.wall(a, b, 25.4, 31.6, 0, [], { sty: STY.mkRust }); F.wall(a, b, 32.7, 43.4, IN); F.wall(a, b, 45, 55, 0); F.wall(a, b, 56, 63.2, 0); }
  const C = [-95, -84, -38, -26.5, 26.5, 38, 84, 95].map(X); for (const x of C) { F.bracket(x, 29.6, 31.95, 0, 0.85, 0.62); F.block(x - 0.56, x + 0.56, 32.7, 33.92, IN, 1); F.column(x, 0.44, 33.92, 43.18, 0.42, { turn: 1.5 }); F.pilaster(x, 0, 56.05, 63.12, 0.8, 0.2); } for (const a of [-63, 0, 63]) F.rail(X(a - 21), X(a + 21), 32.7, 33.85, 0.78); for (const a of [-94.5, -31.5, 31.5, 94.5]) F.wreath(X(a), 53, 0, 0.55);
  F.ledge(P, DECK(1.05, IN), o); F.teeth(P, 31.62, 0.26, 0.3, 0.72, 0.5, STY.mkBlocks); F.ledge(P, ENTAB(IN), o); F.teeth(P, 44.04, 0.18, 0.2, 0.8, 0.17); F.ledge(P, UPPER(0.5), o); if (near) F.teeth(P, 55.26, 0.14, 0.14, 0.2, 0.14); crown(F, P, 1.38, 0.45, 68.4);
  // balustrade over the great columns, solid between the window groups
  for (const a of [-63, 0, 63]) F.rail(X(a - 18), X(a + 18), 45, 46.3, 0.92); for (const [a, b] of [[-97, -81], [-45, -18], [18, 45], [81, 105]]) { F.ledge([[X(a), 0.92], [X(b), 0.92]], [[0.13, 45], [0.13, 46.05], [0.2, 46.1], [0.2, 46.3], [-0.2, 46.3], [-0.2, 45]], { far: [[0.14, 45], [0.14, 46.3], [-0.2, 46.3], [-0.2, 45]] }); }
  if (near) for (const a of [-63, 0, 63]) { F.F.use(STONE, { sty: STY.mkCarve }); hoop(F.F, X(a), 66.7, [[0.72, 0.45], [0.7, 0.55], [0.54, 0.55], [0.5, 0.48]], 20); for (const s of [-1, 1]) F.frame(X(a + s * 17), 2.6, 65.75, 67.6, 0.45, 0.1, 0.05); }
  // shop: dark piers, glass on two floors, a flat glass canopy with a pale edge between them
  const W = [-72, -36, 0, 36, 72], G0 = -0.35; for (const a of [-94, -54, -18, 18, 54, 94]) F.block(X(a) - 0.3, X(a) + 0.3, 11, 23.8, G0 - 0.1, 0.08, { col: SOOT, skip: 'btk' });
  F.ledge(P, [[0, 23.3], [0.12, 23.3], [0.12, 24.1], [0.3, 24.3], [0.95, 24.5], [0.95, 24.85], [1.15, 25.1], [1.15, 25.35], [0, 25.5]], o); F.teeth(P, 24.2, 0.16, 0.18, 0.42, 0.16); F.ledge(P, [[0, 18.75], [0.16, 18.9], [0.16, 19.5], [0.26, 19.6], [0.26, 19.85], [0, 20]], { ...o, col: SOOT });
  F.wall(L, X(-94) - 0.28, 11, 23.8, G0, [], { col: SOOT }); F.wall(X(94) + 0.28, M, 11, 23.8, G0, [], { col: SOOT });
  W.forEach((a, k) => { const l = X(a - 18) + 0.28, r = X(a + 18) - 0.28; F.shop(l, r, 11.35, 16.5, G0, 3, { i: k * 3, j: 1, seed: seed + 9, foot: 0.5 }); F.shop(l, r, 17, 18.8, G0, 5, { i: k * 5, j: 2, seed: seed + 9, foot: 0 }); F.shop(l, r, 19.9, 23.4, G0, 2, { i: k * 3, j: 3, seed: seed + 9, foot: 0 }); });
  F.ledge(P, [[-0.3, 16.5], [1.75, 16.72], [1.75, 17.02], [-0.3, 17.06]], { ...o, col: 0xcfd2cf, sty: STY.metal }); if (near) for (const a of [-54, -18, 18, 54]) { const q = F.path.to; F.T.path([q(X(a), 18.7, 0.1), q(X(a), 17, 1.6)], 0.03); }
}

// Fire escape before the windows round x: a platform with railings at every floor and steep stairs between them.
function escape(F, x, z) {
  const Y = [25.4, 28.95, 32.75, 36.75, 40.05, 44.55, 48.2, 51.7, 56.05, 59.1], q = F.path.to, T = F.T, near = F.near, a = x - 1.55, b = x + 1.55, d = z + 1.15; for (const [i, y] of Y.entries()) {
    F.block(a, b, y - 0.06, y, z, d, { skip: '', col: 0x86806f, sty: STY.metal }); const s = i % 2 ? 1 : -1; if (!near) continue; for (const h of [0.5, 0.98]) T.path([q(a, y + h, z), q(a, y + h, d), q(b, y + h, d), q(b, y + h, z)], h > 0.9 ? 0.025 : 0.014); for (let k = 0; k <= 10; k++) { const p = q(a + 3.1 * k / 10, y, d), u = q(a + 3.1 * k / 10, y + 0.98, d); T.seg(...p, ...u, 0.012); }
    const t = Y[i + 1]; if (t) for (const w of [0.42, 0.95]) { T.seg(...q(x - s * 1.1, y, z + w), ...q(x + s * 0.9, t, z + w), 0.028); T.seg(...q(x - s * 1.1, y + 0.8, z + w), ...q(x + s * 0.9, t + 0.8, z + w), 0.018); } if (t) for (let k = 1; k < 12; k++) { const y1 = y + (t - y) * k / 12, u = x - s * 1.1 + s * 2 * k / 12; T.seg(...q(u, y1, z + 0.42), ...q(u, y1, z + 0.95), 0.016); }
  }
  if (near) for (const w of [0.42, 0.95]) T.seg(...q(x + 1, 25.4, z + w), ...q(x + 4.6, 20.2, z + w), 0.03);
}

const P0 = [1051.48, 1776.68], P1 = [1063.3, 1847.63], M0 = [1079.9, 1851.3], M1 = [1112.4, 1818.9], AXIS = [1070.55, 1849.95], T0 = [0.16433, 0.98638], N0 = [-0.98638, 0.16433], on = (t, n) => [P0[0] + T0[0] * t + N0[0] * n, P0[1] + T0[1] * t + N0[1] * n], E0 = on(0.85, -41.45), E1 = on(0.85, 0.35);
const COURT = [[1068, 1790.6], [1074.6, 1833.6], [1085.8, 1822.2], [1081.4, 1788.4]];

function roofs(T) {
  const { G } = T, ring = Array.from({ length: 10 }, (_, i) => { const a = (200 - i * 21) * RAD; return [AXIS[0] + 6.6 * Math.cos(a), AXIS[1] + 6.6 * Math.sin(a)]; }), to = (a, b, n, t) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l, d = (b[1] - a[1]) / l; return [a[0] + c * t - d * n, a[1] + d * t + c * n]; };
  const F0 = [1099.02, 1805.68], H = [E0[0], E0[1]], out = [on(0.9, -0.2), on(70.4, -0.4), ...ring, to(M0, M1, -1.1, 0.4), to(M0, M1, -1.1, 45), F0, H], hole = [...COURT, COURT[0]].reverse();
  G.use(0x6b6862, { sty: STY.roof }); G.cap2([...out, out[0], ...hole], 64.75);
  // walls that no street sees: towards the neighbours in Market and Ellis Street, and round the light court
  const wall = (a, b, y0, y1, sty, col, cell) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); G.use(col, { sty, seed: 7 }); cell ? G.wall(a[0], a[1], b[0], b[1], y0, y1, 0, 0, Math.round(l / 3.1), Math.round((y1 - y0) / 3.65)) : G.wall(a[0], a[1], b[0], b[1], y0, y1); };
  // the slots on both sides of the round corner end in a wall
  const back = a => [AXIS[0] + 5.9 * Math.cos(a * RAD), AXIS[1] + 5.9 * Math.sin(a * RAD)]; for (const [a, b] of [[on(70.75, -1.7), back(205)], [back(2), to(M0, M1, -2.6, 0)]]) wall(a, b, 11, 67.5, STY.mkStone, STONE);
  const nm = to(M0, M1, -0.45, 45.2); wall([nm[0], nm[1]], F0, 11, 67.6, STY.mkParty, 0x857b6e); wall(F0, H, 11, 27.5, STY.mkParty, 0x857b6e); wall(F0, H, 27.5, 65, STY.mkYard, 0x857b6e, true); wall(F0, H, 65, 67.6, STY.mkParty, 0x857b6e); wall(H, F0, 64.7, 67.6, STY.concrete, 0x77736a); wall(F0, nm, 64.7, 67.6, STY.concrete, 0x77736a); 
  COURT.forEach((a, i) => { const b = COURT[(i + 1) % 4]; wall(b, a, 24.4, 64.75, STY.mkYard, 0xb5ad9d, true); }); G.use(0x77756f, { sty: STY.roof }); G.cap2(COURT, 24.4);
  const box = (x, z, w, d, y1, col = STONE) => { G.at(x, 0, z, Math.atan2(-T0[0], T0[1]) * -1); G.use(col, { sty: STY.concrete }); G.box(-w / 2, 64.7, -d / 2, w / 2, y1, d / 2, 'b'); G.at(); }; box(1090.2, 1789.5, 9.5, 21, 68.2); box(1089.4, 1784, 5.5, 6.5, 71.6); box(1090.6, 1795.5, 6, 5, 70.4); box(1058.6, 1800, 3.4, 5, 67.3, 0x8a857a); box(1093, 1829, 4.5, 4.5, 67.8);
  G.at(1077.4, 0, 1808, Math.atan2(-T0[0], T0[1]) * -1); G.use(0x8fa0a4, { sty: STY.smooth, rough: 0.25 }); for (const s of [-1, 1]) s > 0 ? G.quad(0, 27.7, 14, 0, 27.7, -14, 3.6, 25, -14, 3.6, 25, 14) : G.quad(0, 27.7, -14, 0, 27.7, 14, -3.6, 25, 14, -3.6, 25, -14); G.at();
  pole(G, AXIS[0], AXIS[1], 64.7, 80.5, 0.09); G.use(STONE, { sty: STY.concrete }); G.cyl(AXIS[0], AXIS[1], 0.5, 64.7, 65.6, 8);
}

export default (ctx, near) => {
  const T = { near, G: ctx.geo(), F: near ? ctx.geo() : null, E: near ? ctx.geo() : null, V: near ? ctx.geo() : null, T: ctx.thin() }; T.T.use(0x86806f, 0.85);
  const powell = new Front(T, track([{ a: P0, b: P1 }]), STONE), market = track([{ a: M0, b: M1 }]), ellis = track([{ a: E0, b: E1 }]);
  pavilion(powell, 0.5, 9, 0.35, { l: -1.5, seed: 11 }); middle(powell, 9, 61.9, 14, 0.05, { seed: 12, shops: 7 }); pavilion(powell, 61.9, 70.75, 0.38, { r: -1.7, seed: 13 }); escape(powell, 10.95, 0.1); escape(powell, 59.95, 0.1); powell.end();
  const m = new Front(T, market, STONE); pavilion(m, 0, 8, -0.45, { l: -2.6, seed: 21 }); middle(m, 8, 36.8, 8, -0.8, { seed: 22, shops: 4 }); pavilion(m, 36.8, 45.2, -0.45, { r: -3, seed: 23 }); m.end();
  const e = new Front(T, ellis, STONE); pavilion(e, 0, 8.3, 0.35, { l: -3, seed: 31 }); middle(e, 8.3, 33.3, 7, 0.05, { seed: 32, shops: 4 }); pavilion(e, 33.3, 41.8, 0.35, { seed: 33, corner: true }); e.end();
  const d = new Front(T, track([{ c: AXIS, r: R, from: 107.75 + 97.25, to: 2 }], -97.25 * RAD * R), STONE); drum(d); d.end(); roofs(T);
  // after dark: lamps on the balconies of the round corner, and the light of the shop under its canopy
  const q = d.path.to, X = a => a * RAD * R; for (const a of [-45, 0, 45]) { ctx.flood(q(X(a), 46.4, 1.25), q(X(a), 61, 0.1), { cd: 9500, tone: 3, wide: 0.75, reach: 24 }); ctx.flood(q(X(a), 33.2, 0.7), q(X(a), 42, -0.6), { cd: 3600, tone: 3, wide: 0.8, reach: 14 }); ctx.glow(q(X(a), 16.3, 1.2), { cd: 260, tone: 3, reach: 11, seen: 0 }); }
  ctx.put('flood', T.G); if (near) { ctx.put('flood ornament', T.F, { feature: 0.14 }); ctx.put('flood edges', T.E, { feature: 0.07 }); ctx.put('flood from afar', T.V, { until: 5.7, shadow: false }); ctx.wires('flood iron', T.T, { round: true, feature: 0.05 }); }
};
