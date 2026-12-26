import { bend, pane, STY } from '../../src/world/assets/landmarks/kit.js';
import { stamp } from './kit.js';
import { C, TAU, above, arch, between, onion, plaster, red, rood, sweep } from './virgin-parts.js';

// The five domes of the cathedral: drums with twelve arched windows each, four open lanterns on square pedestals, onions of gold mosaic. Profiles [radius, height] from the laser scan.
const GREAT = [[3.5, 75.7], [3.68, 76.3], [3.88, 77], [4.02, 77.6], [4.08, 78.2], [4.06, 78.7], [3.99, 79.2], [3.85, 79.7], [3.65, 80.2], [3.37, 80.7], [3.01, 81.2], [2.53, 81.7], [1.99, 82.2], [1.5, 82.7], [1.1, 83.2], [0.8, 83.7], [0.56, 84.2], [0.4, 84.6], [0.27, 84.9]], SMALL = [[1.6, 70.2], [1.72, 70.6], [1.8, 71], [1.85, 71.45], [1.84, 71.75], [1.77, 72.05], [1.6, 72.4], [1.27, 72.8], [0.89, 73.2], [0.58, 73.6], [0.38, 74], [0.23, 74.35], [0.13, 74.62]];
const STILL = { w: (x, y, z) => [x, y, z], r: 0 }, round = (g, R) => bend(g, 0, x => [R * Math.sin(x / R), R * Math.cos(x / R), x / R], STILL), T12 = Math.PI / 12;

// One twelfth of a drum, drawn flat: window (or opening), the wall round it, and the upper wall that stands forward and ends in arches over the windows. o: R radius, y0 foot, r window, sill, spring, ro arches, so their spring, y1 top of the upper wall, out how far it stands forward, deep reveal.
const SEG = 12;
function bay(g, { R, y0, r, sill, spring, ro, so, y1, out, deep, open = false, panes = 5, ex = 16 }) {
  const h = R * T12, A = arch(0, sill, spring, r, SEG), B = arch(0, sill, so, ro, SEG), P = arch(0, null, so, ro, SEG), flat = [[-h, so, 0, 1, 0], [-ro, so, 0, 1, 0]], end = [[ro, so, 0, 1, 0], [h, so, 0, 1, 0]];
  plaster(g); between(g, A, B, [[0, 0], [1, 0]]); g.quad(-ro, y0, 0, ro, y0, 0, ro, sill, 0, -ro, sill, 0); for (const s of [-1, 1]) g.quad(s < 0 ? -h : ro, y0, 0, s < 0 ? -ro : h, y0, 0, s < 0 ? -ro : h, so, 0, s < 0 ? -h : ro, so, 0);
  above(g, P, -h, h, so, y1, out); if (h > ro + 0.02) { sweep(g, flat, [[0, 0], [0, out]]); sweep(g, end, [[0, 0], [0, out]]); } sweep(g, P, [[0, 0], [0, out]]);
  red(g); sweep(g, A, [[0, -deep], [0, 0]]); g.quad(-r, sill, 0, r, sill, 0, r, sill, -deep, -r, sill, -deep); if (h > ro + 0.05) for (const s of [-1, 1]) g.quad(s < 0 ? -h : ro, so - 0.09, 0.006, s < 0 ? -ro : h, so - 0.09, 0.006, s < 0 ? -ro : h, so, 0.006, s < 0 ? -h : ro, so, 0.006);
  if (open) { plaster(g, 0xbdb9b0); for (const s of [-1, 1]) g.quad(s < 0 ? -r : h, y0, -deep, s < 0 ? -h : r, y0, -deep, s < 0 ? -h : r, y1, -deep, s < 0 ? -r : h, y1, -deep); g.quad(r, spring + r * 0.8, -deep, -r, spring + r * 0.8, -deep, -r, y1, -deep, r, y1, -deep); } else pane(STY.hvHopper, C.sash, { nx: 1, ny: panes, rough: 0.5, seed: 4, ex })(g, { x: 0, w: 2 * r, sill, spring, rise: r, point: 0, seg: SEG }, -deep + 0.03);
}
// Dark windows laid on a plain drum, for the view from afar.
const dark = (G, R, w, y0, y1, x = 0, z = 0) => { G.use(0x1b1d1e, { sty: STY.hvPlaster, rough: 0.6 }); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, s = Math.sin(a), c = Math.cos(a), p = (u, y) => [x + R * s + u * c, y, z + R * c - u * s]; G.quad(...p(-w / 2, y0), ...p(w / 2, y0), ...p(w / 2, y1), ...p(-w / 2, y1)); } };

export function great(T, ctx) {
  const { G, near } = T, n = near ? 72 : 24;
  if (near) {
    const U = ctx.geo(); U.at(0, 0, 0); bay(U, { R: 3.3, y0: 69.9, r: 0.41, sill: 70.78, spring: 72.83, ro: 0.6, so: 72.86, y1: 74.28, out: 0.12, deep: 0.3 }); round(U, 3.3);
    const F = ctx.geo(); F.at(0, 0, 0); plaster(F); { const h = 3.53 * T12, p = h / 4; for (let k = 0; k < 4; k++) { const x = (2 * k - 3) * p, P = arch(x, null, 74.66, 0.18, 6); above(F, P, x - p, x + p, 74.66, 75.2, 0); sweep(F, P, [[0, -0.08], [0, 0]]); for (const s of [-1, 1]) F.quad(s < 0 ? x - p : x + 0.18, 74.66, -0.08, s < 0 ? x - 0.18 : x + p, 74.66, -0.08, s < 0 ? x - 0.18 : x + p, 74.66, 0, s < 0 ? x - p : x + 0.18, 74.66, 0); } } round(F, 3.53);
    const L = ctx.geo(); L.at(0, 0, 0); lower(L); round(L, 4.09); for (let i = 0; i < 12; i++) for (const X of [U, F, L]) stamp(G, X, 0, 0, 0, i * TAU / 12);
  } else { plaster(G); G.lathe(0, 0, [[4.08, 65.95], [4.08, 68.6]], n); G.lathe(0, 0, [[3.3, 69.9], [3.32, 72.95], [3.43, 73.2], [3.43, 74.28]], n); G.lathe(0, 0, [[3.53, 74.76], [3.53, 75.2]], n); red(G); G.lathe(0, 0, [[4.1, 68.6], [4.1, 69.3]], n); dark(G, 4.12, 0.92, 66.9, 68.8); dark(G, 3.34, 0.72, 70.8, 73.12); }
  red(G); G.lathe(0, 0, near ? [[4.09, 69.3], [4.14, 69.48], [4.2, 69.66], [4.2, 69.77], [4.14, 69.86], [4.02, 69.91], [3.28, 69.94]] : [[4.1, 69.3], [4.2, 69.7], [4.05, 69.92], [3.28, 69.94]], n, { smooth: near }); G.lathe(0, 0, [[3.455, 74.26], [3.455, 75.2]], n); G.lathe(0, 0, [[3.57, 75.26], [3.57, 75.42]], n); if (near) G.lathe(0, 0, [[3.42, 74.24], [3.455, 74.26]], n);
  plaster(G); G.lathe(0, 0, near ? [[3.53, 75.2], [3.62, 75.2], [3.62, 75.27], [3.57, 75.27]] : [[3.53, 75.2], [3.6, 75.27]], n); G.lathe(0, 0, near ? [[3.57, 75.41], [3.7, 75.42], [3.78, 75.5], [3.79, 75.58], [3.72, 75.68], [3.48, 75.71]] : [[3.57, 75.42], [3.79, 75.5], [3.79, 75.62], [3.48, 75.71]], n, { smooth: near });
  onion(G, 0, 0, near ? GREAT : GREAT.filter((_, i) => i % 2 === 0), near ? 64 : 24); rood(G, near, 0, 85.05, 0, 1.415);
}
// The lower drum: each window in a frame that ends in a point; above the springing the wall is red.
function lower(g) {
  const h = 4.09 * T12, A = arch(0, 66.85, 68.43, 0.5, SEG), B = arch(0, 66.85, 68.43, 0.64, SEG); plaster(g); between(g, A, B, [[0, 0], [1, 0]]); g.quad(-0.64, 65.9, 0, 0.64, 65.9, 0, 0.64, 66.85, 0, -0.64, 66.85, 0); for (const s of [-1, 1]) g.quad(s < 0 ? -h : 0.64, 65.9, 0, s < 0 ? -0.64 : h, 65.9, 0, s < 0 ? -0.64 : h, 68.43, 0, s < 0 ? -h : 0.64, 68.43, 0);
  sweep(g, arch(0, 65.98, 68.43, 0.64, 16, { tip: 0.5 }), [[0, 0], [0.02, 0.1, 0.04], [0.15, 0.12, 0.16], [0.2, 0, 0.2]]);
  red(g); above(g, arch(0, null, 68.43, 0.7, SEG), -h, h, 68.43, 69.3, 0); sweep(g, A, [[0, -0.3], [0, 0]]); g.quad(-0.5, 66.85, 0, 0.5, 66.85, 0, 0.5, 66.85, -0.3, -0.5, 66.85, -0.3); pane(STY.hvHopper, C.sash, { nx: 1, ny: 4, rough: 0.5, seed: 9, ex: 14 })(g, { x: 0, w: 1, sill: 66.85, spring: 68.43, rise: 0.5, point: 0, seg: SEG }, -0.26);
}
// A small dome with its lantern, open to all sides.
function lantern(G, near, ctx) {
  const n = near ? 48 : 12; if (near) { const S = ctx.geo(); S.at(0, 0, 0); bay(S, { R: 1.5, y0: 66.55, r: 0.19, sill: 67.03, spring: 68.6, ro: 0.33, so: 68.78, y1: 69.23, out: 0.08, deep: 0.24, open: true }); round(S, 1.5); for (let i = 0; i < 12; i++) stamp(G, S, 0, 0, 0, i * TAU / 12); plaster(G, 0xbdb9b0); G.lathe(0, 0, [[1.3, 66.6], [0, 66.6]], 12); G.lathe(0, 0, [[0, 69.2], [1.3, 69.2]], 12); } else { plaster(G); G.lathe(0, 0, [[1.5, 66.55], [1.52, 68.9], [1.58, 69.23]], n); dark(G, 1.53, 0.35, 67.03, 68.72); }
  red(G); G.lathe(0, 0, [[1.62, 69.23], [1.63, 69.97]], n); if (near) G.lathe(0, 0, [[1.58, 69.21], [1.62, 69.23]], n); plaster(G); G.lathe(0, 0, near ? [[1.63, 69.96], [1.73, 69.98], [1.79, 70.04], [1.79, 70.12], [1.72, 70.19], [1.58, 70.21]] : [[1.63, 69.96], [1.8, 70.05], [1.58, 70.21]], n, { smooth: near });
  onion(G, 0, 0, near ? SMALL : SMALL.filter((_, i) => i % 2 === 0), near ? 44 : 12); rood(G, near, 0, 74.7, 0, 1);
  red(G); for (const [w, a, b] of [[1.93, 64.6, 66], [1.7, 66, 66.55]]) G.box(-w, a, -w, w, b, w);
}
export function small(T, ctx) { const L = ctx.geo(); L.at(0, 0, 0); lantern(L, T.near, ctx); for (const x of [-5.56, 5.56]) for (const z of [-5.56, 5.56]) stamp(T.G, L, x, 0, z); }
