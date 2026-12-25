// Joint of the LRV4 from outside, one half: end wall, folded bellows, belts with black and yellow stripes that close the gap towards the street, eyelets on the left edge of the section. The other half is this one turned round.
// In a curve the two halves turn against each other by up to 32 degrees; what would open between them is closed by a smooth part of each half that lies around the pivot and hides inside the other one.
import { HALF, END, Y, side } from './lrv.shape.js';
import { span, PI, sin, cos, lerp, weave, round3, rivets, rounded, add } from './shape.js';
import { F } from './lrv.look.js';
const FOLD = [[1.09, 0.8], [1.125, 0.98], [1.185, 1.45], [1.19, 1.85], [1.15, 2.35], [1.085, 2.78], [1.03, 2.905], [0.9, 2.972], [0.5, 2.985]], ring = (z, d) => { const h = FOLD.map(([x, y]) => [x - d, y - (y > 2.85 ? d : 0), z]); return [...h, ...h.map(([x, y]) => [-x, y, z]).reverse()]; };
export function joint(m, q, D) {
  const E = END, rows = [0.803, 1.3, 1.9, 2.5, 2.8, 2.95, Y.seam], Z = [0, 0, 1];
  m.mirrorX(m => { m.use(F.endwall); weave(m, [rows.map(y => [...side(E, y).slice(0, 2), E]), rows.map(y => [0.98, y, E])], { out: Z }); if (!q) { m.use(F.line); weave(m, [rows.map(y => [side(E, y)[0] + 0.0012, y, E]), rows.map(y => [side(E, y)[0] + 0.0012, y, E - 0.008])], { out: [1, 0, 0] }); } });
  m.use(F.gap); m.quad([-0.98, 2.88, E - 0.002], [0.98, 2.88, E - 0.002], [0.98, 3.17, E - 0.002], [-0.98, 3.17, E - 0.002], Z); m.quad([-1.1, 0.5, E - 0.03], [1.1, 0.5, E - 0.03], [1.1, 0.82, E - 0.03], [-1.1, 0.82, E - 0.03], Z);
  // folds: each flank is a strip of its own, so that the light breaks at the edges
  const n = q ? 1 : 6, w = (HALF - E) / n, out = s => p => [p[0], p[1] - 1.9, s * 1.6]; m.use(F.fold); if (q) weave(m, [ring(E, 0.01), ring(HALF, 0.01)], { out: p => [p[0], p[1] - 1.9, 0] }); else for (let i = 0; i < n; i++) { const z = E + i * w; weave(m, [ring(z, 0.036), ring(z + w / 2, 0)], { out: out(-0.5) }); weave(m, [ring(z + w / 2, 0), ring(z + w, 0.036)], { out: out(0.5) }); }
  if (!q) for (const s of [-1, 1]) weave(m, [0, 0.14, 0.28].map(a => FOLD.map(([x, y]) => [s * (x - 0.045) * cos(a), Math.min(y, 2.94), HALF - 0.03 + (x - 0.045) * sin(a)])), { out: [s, 0, 0] });
  if (q) return m; m.quad([-1.0, 2.935, HALF + 0.3], [1.0, 2.935, HALF + 0.3], [1.0, 2.935, HALF - 0.02], [-1.0, 2.935, HALF - 0.02], [0, 1, 0]);
  // belts: reels on the right end wall, hooks on the left one; each half reaches a little over the middle
  for (const [s, x] of [[1, 1.285], [-1, -1.278]]) for (const y of [1.42, 1.21, 1.03]) { m.use(F.black); if (s > 0) m.box(0.055, 0.1, 0.05, { at: [x - 0.004, y, E + 0.025] }); else m.box(0.03, 0.07, 0.02, { at: [x, y, E + 0.01] }); m.use(D.belt ? { ...F.white, decal: D.belt } : F.yellow); const a = E + (s > 0 ? 0.05 : 0.02), b = HALF + 0.12, X = [s, 0, 0]; const r = (z0, z1) => m.quad([x, y - 0.023, z0], [x, y - 0.023, z1], [x, y + 0.023, z1], [x, y + 0.023, z0], X); if (s > 0) r(b, a); else r(a, b); }
  // recessed plates with two eyelets
  for (const y of [2.64, 2.25, 1.867, 1.49, 1.105]) { const L = rounded(0.11, 0.24, 0.05, 2, [6.668, y]), v = (d, x) => L.map(([z, h]) => [-side(z, h)[0] - x, y + (h - y) * d, 6.668 + (z - 6.668) * d]); m.use(F.sheetgrey); weave(m, [v(1.1, 0.0015), v(1, 0.003)], { loop: true, out: [-1, 0, 0] }); m.use(F.dull); const P = v(1, 0.002), o = m.vert([-side(6.668, y)[0] - 0.002, y, 6.668], [-1, 0, 0]), id = P.map(p => m.vert(p, [-1, 0, 0])); for (let i = 0; i < id.length; i++) m.face(o, id[i], id[(i + 1) % id.length]); m.use(F.steel); for (const h of [0.07, -0.07]) m.box(0.012, 0.035, 0.05, { at: [-1.331, y + h, 6.668] }); }
  return m;
}
export const PARTS = { joint };
void span; void PI; void lerp; void round3; void rivets; void add;
