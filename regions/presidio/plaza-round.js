import { letters } from '../../src/world/assets/landmarks/kit.js';
import { ccw } from '../../src/world/assets/landmarks/mesh.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { C, atan2, cos, hypot, max, plate, rad, railing, round, sin } from './plaza-kit.js';
import { ROUND, STACK } from './plaza-lines.js';
import inside, { LIGHTS } from './plaza-round-inside.js';

// The Round House of 1938 above the visitor plaza of the Golden Gate Bridge. Roof (radius 9.20 m), balcony (9.28 m) and ground: laser scan of 2023;
// glass (radius 7.66 m, 36 panes, 55.96 to 58.15 m), sill, soffit, windows below, letters: worked out of a photograph from the lower road whose camera was found; colours: four photographs (notes.md).
// Axes: x east, z south from the middle; angles in degrees from east over south. The balcony faces north and east, the toll plaza lies south-west, level with the floor.
const H = frame(...ROUND, 0), R = { roof: 9.2, glass: 7.66, sill: 7.84, deck: 9.28, base: 8 }, FLOOR = 55, SILL = 55.96, HEAD = 58.15, SOFFIT = 58.44, RIM = 58.77, DECK = [205, 378];
const P = (r, a) => [r * cos(a * rad), r * sin(a * rad)];
// Surface of revolution from angle a to b, seen from outside; profile from the bottom up.
const arc = (G, prof, a, b, step, opt) => G.lathe(0, 0, prof, max(1, round((b - a) / step)), { a0: b * rad, a1: (2 * b - a) * rad, ...opt });
// Turns the writer so that z points outward at the angle a.
const face = (G, a, r = 0) => H(G, ...P(r, a), atan2(cos(a * rad), sin(a * rad)));

function roof(G, near) {
  G.use(C.red, { sty: STY.metal, rough: 0.6 }); const step = near ? 3.75 : 10;
  arc(G, near ? [[9.17, 58.455], [9.2, 58.475], [9.2, 58.54], [9.165, 58.55], [9.165, 58.565], [9.2, 58.575], [9.2, 58.64], [9.165, 58.65], [9.165, 58.665], [9.2, 58.675], [9.2, 58.74], [9.14, RIM], [8.95, RIM], [8.9, 58.6]] : [[9.2, 58.455], [9.2, RIM], [8.95, RIM], [8.9, 58.6]], 0, 360, step);
  G.use(C.roof, { sty: STY.roof, rough: 0.95 }); arc(G, [[8.92, 58.61], [5, 58.42], [0, 58.36]], 0, 360, step); G.use(C.soffit, { sty: STY.concrete, rough: 0.9, ao: 0.6 }); arc(G, [[7.6, SOFFIT], [9.18, 58.456]], 0, 360, step);
  if (near) for (let a = 0; a < 360; a += 5) { face(G, a); G.box(-0.028, 58.35, 7.7, 0.028, 58.47, 9.06, 't'); } H(G);
  // kitchen and shafts stand out of it
  const Q = ccw(STACK); G.use(C.beige, { sty: STY.concrete, rough: 0.9, seed: 3 }); G.prism(Q, 58.2, 59.5, { cap: false }); const out = d => { const m = [-1.6, 3.3]; return Q.map(([x, z]) => { const l = hypot(x - m[0], z - m[1]); return [x + (x - m[0]) / l * d, z + (z - m[1]) / l * d]; }); };
  G.use(C.red, { sty: STY.metal, rough: 0.6 }); G.loft(Q, 59.44, out(0.1), 59.44); G.loft(out(0.1), 59.44, out(0.1), 59.64); G.use(C.roof, { sty: STY.roof, rough: 0.95 }); G.cap2(out(0.1), 59.64);
  G.use(C.steel, { sty: STY.metal, rough: 0.5 }); for (const [x, z, h] of [[-3.3, 3.4, 0.42], [-1.4, 5, 0.42], [1.1, 3.6, 0.9]]) { G.lathe(x, z, [[0.13, 59.6], [0.13, 59.6 + h], [0.27, 59.62 + h], [0.27, 59.7 + h], [0, 59.78 + h]], near ? 12 : 5); }
}

// Frame of a pane or a leaf of a door: middle at the angle a, half its width, from y0 to y1, transoms, breadth of the bars, height of the lowest one.
function frameOf(G, a, r, half, y0, y1, rows = [], b = 0.05, low = b) {
  face(G, a, r); G.use(C.red, { sty: STY.metal, rough: 0.5 }); G.box(-half, y0, -0.03, half, y0 + low, 0.03, 'lr'); G.box(-half, y1 - b, -0.03, half, y1, 0.03, 'lr'); for (const y of rows) G.box(-half, y - b / 2, -0.03, half, y + b / 2, 0.03, 'lr'); if (b < 0.05) for (const e of [-1, 1]) G.box(e * (half - 0.03) - 0.03, y0 + low, -0.03, e * (half - 0.03) + 0.03, y1 - b, 0.03, 'bt'); H(G);
}
function walls(G, near) {
  const beige = seed => G.use(C.beige, { sty: STY.concrete, rough: 0.88, seed }), step = near ? 5 : 10;
  // ring of 36 panes: a door towards the stairs, one towards the toll plaza, solid wall before the kitchen
  for (let k = 0; k < 36; k++) {
    const a = 2.5 + 10 * k, solid = k > 7 && k < 14, door = k === 0 || k === 5;
    if (solid) continue; const three = k % 5 === 2, D = R.sill - 0.02;
    // frames only: one looks through the glass into the room (plaza-round-inside.js); from afar just the mullions
    if (door) { for (const e of near ? [2.5, 7.5] : []) frameOf(G, a + e, D * cos(2.5 * rad), D * sin(2.5 * rad), FLOOR, 57.3, [], 0.045, 0.24); frameOf(G, a + 5, D * cos(5 * rad), D * sin(5 * rad), 57.3, HEAD); for (const e of [a, a + 10]) { face(G, e); G.use(C.beige, { sty: STY.concrete, rough: 0.88 }); G.box(-0.03, FLOOR - 0.1, 7.58, 0.03, SILL, R.sill, 'b'); G.use(C.red, { sty: STY.metal, rough: 0.5 }); G.box(-0.045, SILL, R.glass, 0.045, HEAD, R.sill + 0.03, 'bt'); } H(G); }
    else if (near) frameOf(G, a + 5, R.glass * cos(5 * rad), R.glass * sin(5 * rad), SILL, HEAD, three ? [SILL + 0.73, SILL + 1.46] : []);
    { G.use(C.red, { sty: STY.metal, rough: 0.5 }); for (const e of k === 14 ? [a, a + 10] : [a + 10]) if (!(e === 82.5 && k !== 7)) { face(G, e); G.box(-0.045, SILL, R.glass - 0.05, 0.045, HEAD, R.glass + 0.05, 'btk'); } H(G); }
  }
  beige(4); arc(G, [[R.sill, FLOOR - 0.05], [R.sill, SILL], [R.glass - 0.02, SILL + 0.02]], DECK[0], 362.5, step); arc(G, [[R.sill, 53.4], [R.sill, SILL], [R.glass - 0.02, SILL + 0.02]], 12.5, 52.5, step); arc(G, [[R.sill, 53.4], [R.sill, SILL], [R.glass - 0.02, SILL + 0.02]], 62.5, DECK[0], step);
  arc(G, [[R.sill, SILL], [R.sill, SOFFIT]], 82.5, 142.5, step); arc(G, [[R.glass, HEAD], [R.glass + 0.07, HEAD], [R.glass + 0.07, SOFFIT]], 2.5, 362.5, step);
  for (const a of [82.5, 142.5]) { face(G, a); G.box(-0.02, SILL, R.glass - 0.1, 0.02, SOFFIT, R.sill - 0.003, 'bt'); } H(G);
  if (near) { G.use(C.red, { sty: STY.metal, rough: 0.6 }); for (const a of [97, 128]) { face(G, a, R.sill * cos(3.5 * rad)); G.box(-0.46, FLOOR - 0.2, -0.05, 0.46, 57.08, 0.05, 'b'); } H(G); }
  // the floor below, open to the lower road: a door, two barred windows, a block below the head of the stairs
  beige(5); arc(G, [[R.base, 50.6], [R.base, 54.86]], 195, 385, step); { const [a, b] = [335.4, 358]; arc(G, [[9.14, 50.9], [9.14, 54.83]], a, b, near ? 5.65 : 11.3); face(G, a); G.quad(0, 50.9, 9.14, 0, 50.9, 7.9, 0, 54.83, 7.9, 0, 54.83, 9.14); face(G, b); G.quad(0, 50.9, 7.9, 0, 50.9, 9.14, 0, 54.83, 9.14, 0, 54.83, 7.9); H(G); }
  face(G, 330.2, R.base - 0.03); G.use(C.tan, { sty: STY.metal, rough: 0.6 }); G.box(-0.45, 52.3, 0, 0.45, 54.95 - 0.5, 0.07, 'b'); G.use(C.black, { sty: STY.metal }); for (const a of [314, 293.7]) { face(G, a, R.base - 0.03); G.box(-0.22, 54.03, 0, 0.22, 54.37, 0.045, ''); if (near) { G.use(C.steel, { sty: STY.metal }); for (const x of [-0.12, 0, 0.12]) G.box(x - 0.012, 54.03, 0.05, x + 0.012, 54.37, 0.075, ''); G.use(C.black, { sty: STY.metal }); } } H(G);
}

function balcony(G, near) {
  const [a, b] = DECK, step = near ? 4 : 10; G.use(C.slab, { sty: STY.concrete, rough: 0.9 }); arc(G, [[9.24, FLOOR + 0.02], [R.sill - 0.05, FLOOR + 0.02]], a, b, step); G.use(C.soffit, { sty: STY.concrete, ao: 0.6 }); arc(G, [[7.9, 54.83], [9.26, 54.83]], a, b, step);
  G.use(C.red, { sty: STY.metal, rough: 0.6 }); arc(G, near ? [[9.28, 54.8], [9.28, 54.98], [9.32, 55], [9.32, 55.07], [9.24, 55.07], [9.24, FLOOR]] : [[9.3, 54.8], [9.3, 55.07], [9.2, 55.07]], a, b, step);
  for (const e of [a, b]) { face(G, e); G.box(-0.03, 54.8, R.sill - 0.1, 0.03, 55.06, 9.3, ''); } G.use(C.soffit, { sty: STY.concrete, rough: 0.8, ao: 0.7 }); if (near) for (let q = 212; q < 372; q += 8) { face(G, q); plate(G, [[9.22, 54.66], [7.95, 54.36], [7.95, 54.835], [9.22, 54.835]], -0.05, 0.05); } H(G);
}

export default (ctx, near) => {
  const G = ctx.geo(), T = ctx.thin(); H(G); roof(G, near); walls(G, near); balcony(G, near); { const I = near ? ctx.geo() : G; inside(I, near); if (near) ctx.put('room', I, { feature: 0.04 }); H(G); }
  const rim = (r, a, y) => H.w(P(r, a)[0], y, P(r, a)[1]), Q = Array.from({ length: near ? 20 : 11 }, (_, i, n = near ? 19 : 10) => rim(9.26, DECK[0] + (DECK[1] - DECK[0]) * i / n, FLOOR + 0.05)); railing(T, Q, 1.12, near ? 0.15 : 0);
  if (near) {
    for (const k of [34, 29, 24]) for (const [p, q] of [[12.2, 2.8], [2.8, 12.2]]) { T.use(0xc9c7c0); T.seg(...rim(R.glass + 0.03, 10 * k + p, SILL + 0.05), ...rim(R.glass + 0.03, 10 * k + q, HEAD - 0.05), 0.011); } // cross rods in some panes
    const L = ctx.geo(), N = 'ROUND HOUSE CAFE'; L.use(0x8d8f8e, { sty: STY.metal, rough: 0.45 }); [...N].forEach((c, i) => { if (c !== ' ') { face(L, 366.6 - 41.6 * i / (N.length - 1), 9.06); letters(L, c, 0, RIM + 0.02, 0.06, 0.4, { t: 0.16, d: 0.1, back: true }); } }); ctx.put('letters', L, { feature: 0.05 });
  }
  ctx.put('round house', G); ctx.wires('railing', T, { round: true });
  for (let a = 215; a < 375; a += 26) ctx.glow(rim(8.5, a, 58.3), { cd: 16, tone: 0, reach: 5.5 }); // small lamps in the soffit light the balcony
  for (const p of LIGHTS) ctx.glow(p, { cd: 55, tone: [1.35, 1, 0.55], reach: 6.5 });
  for (const a of [57.5, 112]) ctx.glow(rim(8.5, a, 58.3), { cd: 16, tone: 0, reach: 5.5 });
};
