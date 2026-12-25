// Doors of the LRV4: leaves that move outwards and slide along the wall, the plates of the floor that sink to two steps at stops in the street, and the well they stand in.
// Kinds of leaves: 0 single door with its rubber at the front, 3 the same with the rubber at the rear (for the left side), 1 and 2 the front and rear half of a double door.
// A leaf is drawn about the middle of its lower edge: x = 0 on the outside of the wall, +x outwards, +z to the rear on the right side of the car. The left side takes the same leaf turned round.
import { Y, side } from './lrv.shape.js';
import { span, sheet, surf, weave, pierced, rounded, round3, brick, bend, add, PI } from './shape.js';
import { F } from './lrv.look.js';
import { IN } from './lrv.look.js';
import { DOOR } from './lrv.body.js';
import { fill, seam } from './lrv.front.js';
export const LOW = 0.305, HIGH = 2.936;
const H = HIGH - LOW, S = (z, y) => { const p = side(z, y + LOW); return [p[0] - 1.325, y, z]; }, red = Y.red - LOW, band = Y.band - LOW, head = [0.764, 2.355];
export const leaf = (kind, q, D) => m => {
  const dbl = kind % 3, w = dbl ? 0.3635 : 0.528, e = kind % 2 ? 1 : -1, g = dbl ? 0.017 : 0.044, z0 = e < 0 ? -w + g : -w, z1 = e < 0 ? w : w - g, c = dbl ? -e * 0.004 : 0, g2 = dbl ? 0.19 : 0.202, o = { rough: q ? 0 : 0.01 }, Z = q ? [z0, z1] : [z0, (z0 + z1) / 2, z1];
  m.use(F.skirt); sheet(m, S, Z, q ? [0, red] : [0, red / 2, red], o); m.use(F.red); sheet(m, S, Z, [red, band]); m.use(F.white); const L = rounded(g2 * 2, head[1] - head[0], 0.004, 1, [c, (head[0] + head[1]) / 2]); pierced(m, S, [z0, z1], [band, 2.5], L, { ...o }); sheet(m, S, Z, q ? [2.5, H] : [2.5, 2.57, H]);
  const G = rounded(g2 * 2 - 0.07, head[1] - head[0] - 0.09, 0.02, q ? 1 : 2, [c, (head[0] + head[1]) / 2]); m.use(F.band); pierced(m, S, [c - g2, c + g2], head, G); m.use(F.pane); fill(m, S, G);
  // inside and edges
  const T = (z, y) => { const p = S(z, y); return [p[0] - 0.042, p[1], p[2]]; }; m.use(IN.wall); pierced(m, T, [z0, z1], [0, H], G, { flip: -1 }); m.use(IN.seal); for (const [z, s] of [[z0, -1], [z1, 1]]) weave(m, [[0, 0.0], [0, -0.042]].map(([, x]) => [0, 2.5, H].map(y => { const p = S(z, y); return [p[0] + x, y, z]; })), { out: [0, 0, s] }); m.use(F.line); m.quad([0, 0, z0], [0, 0, z1], [-0.042, 0, z1], [-0.042, 0, z0], [0, -1, 0]);
  // rubber on the edge that meets the frame or the other leaf
  const a = e < 0 ? z0 : z1, P = [[0, -0.001], [0.12, 0.003], [0.78, 0.0035], [1, -0.008], [1, -0.04]]; for (const [k, look] of [[[0, 1], F.rubber], [[1, 2], F.seal], [[2, 3, 4], F.rubber]]) { if (q && k[0]) break; m.use(look); weave(m, (q ? P : k.map(i => P[i])).map(([t, x]) => (q ? [0, H] : [0, 2.5, H]).map(y => { const p = S(a, y); return [p[0] + x, y, a + e * g * t]; })), { out: [1, 0, 0] }); }
  if (!q) { m.use(F.seal); seam(m, S, [[c - g2 + 0.008, head[0] + 0.008], [c + g2 - 0.008, head[0] + 0.008], [c + g2 - 0.008, head[1] - 0.008], [c - g2 + 0.008, head[1] - 0.008]], 0.016, { loop: true, lift: 0.0015 }); }
  if (q) return;
  m.use(IN.frame); for (const s of [1, -1]) { const y = 1.02 + s * 0.07; m.box(0.004, 0.085, 0.045, { at: [-0.044, y + 0.35, -e * (w - 0.12)] }); break; }
  if (!dbl && D.fares) { m.use({ ...F.band, decal: D.fares }); const d = (z, y) => add(S(z, y), [1, 0, 0], 0.0015); surf(m, d, [0.153, -0.153], [1.267, 1.417]); } if (D.bike) { m.use({ ...F.band, decal: D.bike }); const z = c, y = dbl ? 1.695 : 1.576; surf(m, (z, y) => add(S(z, y), [1, 0, 0], 0.0015), [z + 0.054, z - 0.054], [y - 0.054, y + 0.054]); }
  m.use(F.signs); for (const i of [0, -1]) round3(m, [0.0012, 2.26, c + i * 0.0865], [1, 0, 0], [[0.036, 0.0004], [0, 0.0005]], 11); m.tri([0.0014, 2.294, c + 0.131], [0.0014, 2.222, c + 0.0885], [0.0014, 2.294, c + 0.046], [1, 0, 0]);
};
// Plate of the floor in front of a door with the riser that hangs from its outer edge: yellow edge, grey tread. Its origin is the middle of the outer edge at the height one walks on
export const PLATE = 0.272, plate = (kind, q) => m => {
  const w = kind % 2 ? 0.695 : 0.49, low = kind > 1 ? -0.085 : -0.262; m.use(IN.yellow); m.box(0.05, 0.03, w * 2, { at: [-0.025, -0.015, 0] }); m.box(PLATE - 0.05, 0.03, 0.05, { at: [-(PLATE + 0.05) / 2, -0.015, w - 0.025] }); m.box(PLATE - 0.05, 0.03, 0.05, { at: [-(PLATE + 0.05) / 2, -0.015, -w + 0.025] }); m.use(IN.tread); m.quad([-PLATE, 0, w - 0.05], [-0.05, 0, w - 0.05], [-0.05, 0, -w + 0.05], [-PLATE, 0, -w + 0.05], [0, 1, 0]);
  m.use(IN.steel); m.quad([-0.03, low, w], [-0.03, low, -w], [-0.03, -0.03, -w], [-0.03, -0.03, w], [1, 0, 0]); if (!q) { m.use(IN.seal); for (const x of [-0.09, -0.15, -0.21]) m.box(0.012, 0.004, w * 2 - 0.16, { at: [x, 0.001, 0] }); }
};
// The well under the plates, the frame round the opening
export function wells(m, q) {
  m.mirrorX(m => { for (const [k, d] of DOOR.entries()) { const [a, b] = d.z, x0 = 1.29 - 2 * PLATE, x1 = 1.3; m.use(IN.iron); m.quad([x0, 0.33, b], [x0, 0.33, a], [x0, Y.floor, a], [x0, Y.floor, b], [1, 0, 0]); m.quad([x0, 0.315, b], [x1, 0.315, b], [x1, 0.315, a], [x0, 0.315, a], [0, 1, 0]); for (const [z, s] of [[a + 0.03, 1], [b - 0.03, -1]]) { const p = [[x0, 0.315, z], [x1, 0.315, z], [x1, Y.floor, z], [x0, Y.floor, z]]; if (s > 0) m.quad(...p, [0, 0, 1]); else m.quad(p[1], p[0], p[3], p[2], [0, 0, -1]); }
    m.use(F.sill); m.box(0.05, 0.028, b - a - 0.06, { at: [1.254, 0.312, (a + b) / 2] }); m.use(F.rubber); // jambs and lintel
    const y0 = 0.3, y1 = Y.drip, z0 = a + (k ? 0 : 0.045); weave(m, [[1.324, 0], [1.262, 0]].map(([x]) => [[x, y0, z0], [x, y1, z0]]), { out: [0, 0, 1] }); weave(m, [[1.324, 0], [1.262, 0]].map(([x]) => [[x, y0, b], [x, y1, b]]), { out: [0, 0, -1] }); for (const [u, v] of [[a - 0.15, z0 + 0.03], [b - 0.03, b + 0.15]]) m.quad([1.259, y0, v], [1.259, y0, u], [1.259, y1, u], [1.259, y1, v], [1, 0, 0]); m.quad([1.31, y1, a], [1.31, y1, b], [1.23, y1, b], [1.23, y1, a], [0, -1, 0]);
    if (q) continue; m.use(IN.iron); m.box(0.12, 0.09, b - a - 0.08, { at: [1.2, 2.88, (a + b) / 2] }); m.use(IN.steel); m.rod([1.25, 2.79, a + 0.04], [1.25, 2.79, b - 0.04], 0.012, 6); } });
}
export const PARTS = { leaf0: (m, q, D) => leaf(0, q, D)(m), leaf1: (m, q, D) => leaf(1, q, D)(m), leaf2: (m, q, D) => leaf(2, q, D)(m), leaf3: (m, q, D) => leaf(3, q, D)(m), plate0: (m, q) => plate(0, q)(m), plate1: (m, q) => plate(1, q)(m), plate2: (m, q) => plate(2, q)(m), wells };
void brick; void bend; void PI; void span;
