// The branch library on the triangle between Columbus Avenue, Lombard Street and the closed end of Mason Street, opened in 2014 (architects: Leddy Maytum Stacy).
// Outline, slope of the roof, the screen round the machines and the rows of solar panels: laser scan of 2023 and the public aerial photograph. Upright panels of brown tile as high as the building, 8 feet wide, with narrow windows between them, a band of glass under the roof and glass on all three corners: descriptions by the architects and the maker of the tiles. Guessed: how high the band is, where in the block the two entrances lie.
import { STY, letters, plain, shade, win } from '../../src/world/assets/landmarks/kit.js';
import { offset } from '../../src/world/assets/landmarks/mesh.js';
import { DOORS, ROOF, WALLS as W, land, roofAt } from './library-plan.js';

plain('libTile', 'stone', { joint: [0.305, 0.61, 0.005, 0.16], weather: [0.10, 0.07, 0.05, 0] });
plain('libRoof', 'ribbed', { joint: [3.05, 0, 0.05, 0.10], weather: [0.16, 0.03, 0.10, 0] });
const glass = { depth: 0.07, glass: '#20282a', shine: 0.34, frame: '#74787a', blinds: 0, lit: 3.22, tilt: 0.004, rough: 0.07, kind: 'metal', weather: [0.03, 0.03, 0, 0] };
win('libGlass', { cell: [1.3, 2.6], open: [0.025, 0.012, 0.975, 0.988], ...glass });
win('libSlot', { cell: [0.61, 2.6], open: [0.05, 0.012, 0.95, 0.988], ...glass });
win('libBand', { cell: [1.525, 1], open: [0.02, 0.04, 0.98, 0.96], ...glass });
win('libDoor', { cell: [1.05, 2.6], open: [0.05, 0.02, 0.95, 0.985], ...glass, depth: 0.05 });
win('libSun', { cell: [1.0, 1.65], open: [0.012, 0.01, 0.988, 0.99], depth: 0.004, panes: [6, 10], bar: [0.004, 0.004], glass: '#10151f', shine: 0.3, frame: '#8c9094', blinds: 0, lit: 0, tilt: 0.004, rough: 0.12, kind: 'metal', weather: [0.05, 0, 0, 0] });

const { atan2, floor, hypot, max, min, round } = Math, TILE = 0x74675b, METAL = 0xb9bab6, DARK = 0x3a3d3e, BAND = 1.05, EDGE = 0.46, LANTERN = 3.9, PANEL = 2.44, SLOT = 0.61;
export default (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), S = STY, up = (x, z) => roofAt(x, z) - EDGE + 0.02;
  // ---- the three sides, each from its left corner as one looks at it
  W.forEach((A, i) => {
    const B = W[(i + 1) % 3], L = hypot(B[0] - A[0], B[1] - A[1]), ex = (B[0] - A[0]) / L, ez = (B[1] - A[1]) / L, turn = atan2(-ez, ex), P = s => [A[0] + ex * s, A[1] + ez * s], top = s => up(...P(s)), low = s => land(i, s / L) - 0.35, door = DOORS.find(d => d.side === i);
    G.at(A[0], 0, A[1], turn); F.at(A[0], 0, A[1], turn);
    const pane = (g, sty, s0, s1, y, h, z, cell, seed) => { const n = max(1, round((s1 - s0) / cell)); g.use(0x808080, { sty: S[sty], rough: 0.07, seed }); g.quad(s0, y(s0), z, s1, y(s1), z, s1, h(s1), z, s0, h(s0), z, 0, 0, n, max(1, round((h((s0 + s1) / 2) - y((s0 + s1) / 2)) / 2.6))); };
    const band = s => top(s) - BAND, N = floor((L - 2 * LANTERN + SLOT) / (PANEL + SLOT)), s0 = (L - (N * (PANEL + SLOT) - SLOT)) / 2, at = k => s0 + k * (PANEL + SLOT), open = door ? round((door.at * L - s0) / (PANEL + SLOT)) : -9;
    for (const [a, b] of [[0, s0], [L - s0, L]]) pane(G, 'libGlass', a, b, low, top, 0, 1.3, 3 + i); // the glass of the corners, from the ground up to the roof
    { const n = round((L - 2 * s0) / 1.525); G.use(0x808080, { sty: S.libBand, rough: 0.07, seed: 7 }); G.quad(s0, band(s0), 0, L - s0, band(L - s0), 0, L - s0, top(L - s0), 0, s0, top(s0), 0, 0, 0, n, 1); }
    for (let k = 0; k < N; k++) {
      const a = at(k), b = a + PANEL, z = 0.14; if (k < N - 1 && k !== open && k !== open - 1) pane(G, 'libSlot', b, b + SLOT, low, band, 0, SLOT, 11 + k);
      if (k === open) continue; // one panel stands back for the entrance
      G.use(shade(TILE, 0.94 + 0.12 * ((k * 37 + i * 11) % 10) / 10), { sty: S.libTile, rough: 0.42, seed: k + i * 20 }); G.quad(a, low(a), z, b, low(b), z, b, band(b), z, a, band(a), z, a, low(a), b, band(b)); G.quad(a, low(a), 0, a, low(a), z, a, band(a), z, a, band(a), 0, 0, low(a), z, band(a)); G.quad(b, low(b), z, b, low(b), 0, b, band(b), 0, b, band(b), z, 0, low(b), z, band(b)); G.quad(a, band(a), z, b, band(b), z, b, band(b), 0, a, band(a), 0, a, 0, b, z);
    }
    if (door) { // glass doors under a thin roof of steel, over them the name of the house
      const a = at(open) - SLOT, b = at(open) + PANEL + SLOT, y = door.y, h = y + 2.62; pane(G, 'libDoor', a, b, () => y - 0.02, () => h, -0.02, 1.05, 21); pane(G, 'libGlass', a, b, () => h, band, 0, 1.3, 22); G.use(shade(TILE, 0.8), { sty: S.concrete, rough: 0.9 }); G.quad(a, low(a), 0.02, b, low(b), 0.02, b, y - 0.02, 0.02, a, y - 0.02, 0.02);
      G.use(DARK, { sty: S.metal, rough: 0.5 }); G.box(a - 0.2, h + 0.02, 0, b + 0.2, h + 0.2, 1.5, ''); if (near) { F.use(0xd9d7cf, { sty: S.metal, rough: 0.5 }); letters(F, 'PUBLIC LIBRARY', (a + b) / 2, h + 0.26, 1.42, 0.34, { d: 0.04, t: 0.055 }); }
    }
    if (near) { // frames of the corners and a bar under the band; a plinth of dark stone along the ground
      F.use(0x6d7173, { sty: S.metal, rough: 0.45 }); for (const e of [0, 1]) for (let k = 0; k <= 3; k++) { const s = e ? L - s0 * k / 3 : s0 * k / 3; F.box(s - 0.035, low(s), -0.02, s + 0.035, top(s), 0.07, 'b'); }
      F.beam(s0, band(s0), 0.05, L - s0, band(L - s0), 0.05, 0.09, 0.12, 0, 1, 0, true); for (let k = 0; k <= N; k++) { const s = min(L - s0, max(s0, at(k) - SLOT / 2)); F.box(s - 0.03, band(s), 0, s + 0.03, top(s), 0.09, ''); }
      F.use(0x4c4a47, { sty: S.concrete, rough: 0.9 }); for (let k = 0; k < N; k++) if (k !== open) { const a2 = at(k), b2 = a2 + PANEL, h = max(land(i, a2 / L), land(i, b2 / L)) + 0.12; F.box(a2 - 0.01, low(a2), 0.14, b2 + 0.01, h, 0.165, 'b'); }
    }
  });
  // ---- the roof: one plane that climbs to the corner in the south, a sharp metal edge all round, its soffit over the glass
  G.at(0, 0, 0, 0); F.at(0, 0, 0, 0); const flat = (g, P, h, down) => { const v = P.map(([x, z]) => [x, roofAt(x, z) + h, z]), [a, b, c] = down ? [v[2], v[1], v[0]] : v; g.tri(...a, ...b, ...c); };
  G.use(0xc6c5bf, { sty: S.libRoof, rough: 0.8, seed: 2 }); flat(G, offset(ROOF, -0.12), 0); G.use(0x9c9d99, { sty: S.metal, rough: 0.6 }); flat(G, ROOF, -EDGE, true); G.use(METAL, { sty: S.metal, rough: 0.42 });
  ROOF.forEach((A, i) => { const B = ROOF[(i + 1) % 3], I = offset(ROOF, -0.12), C = I[i], D = I[(i + 1) % 3], y = p => roofAt(...p); G.quad(A[0], y(A) - EDGE, A[1], B[0], y(B) - EDGE, B[1], B[0], y(B) + 0.05, B[1], A[0], y(A) + 0.05, A[1], 0, 0, 30, EDGE); G.quad(A[0], y(A) + 0.05, A[1], B[0], y(B) + 0.05, B[1], D[0], y(D) + 0.05, D[1], C[0], y(C) + 0.05, C[1], 0, 0, 30, 0.12); });
  // the screen round the machines and what looks over it
  { const K = [[552.0, -133.1], [563.6, -134.9], [564.9, -126.4], [553.3, -124.6]].reverse(), T = 20.02; K.forEach((a, i) => { const b = K[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]); for (const back of [0, 1]) { const [p, q] = back ? [b, a] : [a, b]; G.use(back ? 0x7d807e : 0x8f928f, { sty: S.louvre, rough: 0.6 }); G.quad(p[0], roofAt(...p) - 0.05, p[1], q[0], roofAt(...q) - 0.05, q[1], q[0], T, q[1], p[0], T, p[1], 0, 0, l, T - roofAt(...p)); } });
    const m = (x, z, w, d, h) => { G.at(x, 0, z, 0.155); G.use(0xa3a5a1, { sty: S.metal, rough: 0.6 }); G.box(-w / 2, roofAt(x, z) - 0.1, -d / 2, w / 2, roofAt(x, z) + h, d / 2, 'b'); if (near) for (const s of [-1, 1]) { F.at(x, 0, z, 0.155); F.use(0x2f3233, { sty: S.metal, rough: 0.6 }); F.lathe(s * w * 0.22, 0, [[min(w * 0.18, 0.5), roofAt(x, z) + h], [min(w * 0.18, 0.5), roofAt(x, z) + h + 0.09], [0, roofAt(x, z) + h + 0.07]], 14); } }; m(559.2, -129.6, 2.6, 6.2, 2.35); m(555.6, -128.4, 1.9, 3.2, 1.5); m(562.6, -131.4, 1.6, 2.4, 1.35); G.at(0, 0, 0, 0); F.at(0, 0, 0, 0); }
  // the solar panels: five rows, turned to the south
  [[557.0, -122.6, 569.4, -124.6], [558.6, -119.2, 570.0, -121.0], [561.2, -116.0, 570.6, -117.5], [564.4, -112.9, 571.1, -114.0], [567.3, -109.9, 571.8, -110.6]].forEach(([x0, z0, x1, z1], r) => { const l = hypot(x1 - x0, z1 - z0), n = round(l), y = roofAt((x0 + x1) / 2, (z0 + z1) / 2), a = atan2(-(z1 - z0), x1 - x0); G.at(x0, y, z0, a); const f = 1.44, h = 0.78, d = 0.16; G.use(0x808080, { sty: S.libSun, rough: 0.12, seed: r }); G.quad(0, d, f / 2, l, d, f / 2, l, d + h, -f / 2, 0, d + h, -f / 2, 0, 0, n, 1); G.use(0x9a9d9e, { sty: S.metal, rough: 0.6 }); G.quad(l, d - 0.04, f / 2, 0, d - 0.04, f / 2, 0, d + h - 0.04, -f / 2, l, d + h - 0.04, -f / 2, 0, 0, l, 1); G.quad(l, 0, -f / 2 - 0.02, 0, 0, -f / 2 - 0.02, 0, d + h, -f / 2, l, d + h, -f / 2, 0, 0, l, h);
    if (near) { F.at(x0, y, z0, a); F.use(0x8c9092, { sty: S.metal, rough: 0.5 }); for (let k = 0; k <= n; k += 2) { const s = min(l - 0.05, k + 0.05); F.beam(s, 0, f / 2 - 0.1, s, d, f / 2 - 0.1, 0.04, 0.04); F.beam(s, 0, -f / 2 + 0.1, s, d + h - 0.1, -f / 2 + 0.1, 0.04, 0.04); } } });
  ctx.put('library', G, {}); if (near) ctx.put('library fine', F, { feature: 0.05 });
};
