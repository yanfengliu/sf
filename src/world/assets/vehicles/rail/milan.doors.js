// Doors of the Milan car: three openings on the right, each with two pairs of varnished leaves that fold outwards, straps and bolts, rubber along the edges that meet, steel sills, and the white boards below the platforms that serve as steps.
import { W, Y, SIDE, PLAT, DOOR, DEEP, q4, board, bezel, bar, row } from './milan.shape.js';
import { rivets, round3, bend, run, add, hash } from './shape.js';
const T = 0.036, CH = 0.012; // thickness of a leaf, metal channel that holds the rubber
// Widths: jamb leaf [width, stile at the jamb, stile at the hinge], free leaf [width, stile at the hinge, stile at the rubber]; heights over the lower edge of the leaf
export const SETS = { end: { half: 0.700, jamb: [0.350, 0.068, 0.052], free: [0.290, 0.050, 0.030], y: 0.737, H: [0, 0.187, 0.833, 0.917, 1.536, 1.577, 1.869, 1.955] }, mid: { half: 0.745, jamb: [0.373, 0.080, 0.050], free: [0.312, 0.073, 0.030], y: 0.790, H: [0, 0.146, 0.788, 0.866, 1.488, 1.525, 1.813, 1.902] } };
export const KINDS = [['end', 'jamb', -1], ['end', 'free', -1], ['end', 'jamb', 1], ['end', 'free', 1], ['mid', 'jamb', -1], ['mid', 'free', -1], ['mid', 'jamb', 1], ['mid', 'free', 1]]; // set, leaf, way it reaches from its hinge along z
const face = (s, out) => ({ t: [0, 0, s], n: [out ? 1 : -1, 0, 0], turn: out ? -s : s, P: out ? (a, y, d = 0) => [d, y, s * a] : (a, y, d = 0) => [-T - d, y, s * a] });
// One leaf: hinge at z = 0, outer face at x = 0, lower edge at y = 0. Wood: two stiles, four rails, each pane in a sloping bead whose lower side is worn grey
export const leaf = ([set, part, s], q, F) => m => {
  const { H } = SETS[set], [w, e0, e1] = SETS[set][part], free = part === 'free', a0 = 0.0015, a1 = w - (free ? CH : 0.0015), g0 = e0, g1 = w - e1 - (free ? CH : 0), top = H[7], P = [[H[1], H[2]], [H[3], H[4]], [H[5], H[6]]], seed = (set === 'mid' ? 9 : 0) + (free ? 3 : 0) + s;
  for (const out of [true, false]) { const f = face(s, out), wood = out ? F.wood : F.grain, k = out ? 0 : 1;
    if (q) { m.use(wood); board(m, f, [a0, g0, g1, a1], [0, H[1], H[2], H[3], H[4], H[5], H[6], top], { hole: (a, y) => a > g0 && a < g1 && P.some(([b, c]) => y > b && y < c) }); continue; }
    m.use(wood); for (const [b, c] of [[a0, g0], [g1, a1]]) q4(m, f.P(b, 0), f.P(c, 0), f.P(c, top), f.P(b, top), f.n); // stiles run through
    for (const [i, [b, c]] of [[0, H[1]], [H[2], H[3]], [H[4], H[5]], [H[6], top]].entries()) { m.use(i === 0 && out ? { ...F.wood, color: F.kick } : wood); q4(m, f.P(g0, b, -0.0025), f.P(g1, b, -0.0025), f.P(g1, c, -0.0025), f.P(g0, c, -0.0025), f.n); }
    for (const [b, c] of P) { const B = [[0, -0.018], [0.009, -0.001]], G = [g0 + 0.009, g1 - 0.009, b + 0.009, c - 0.009]; m.use(F.grain); bezel(m, f, G, B, { sides: 14 }); m.use(out ? F.worn : F.grain); bezel(m, f, G, B, { sides: 1 }); } void k; }
  const f = face(s, true); m.use(F.glass); P.forEach(([b, c], i) => { const e = q ? 0 : 0.009, tilt = (hash(seed, i) - 0.5) * 0.02; q4(m, f.P(g0 + e, b + e, -0.018), f.P(g1 - e, b + e, -0.018), f.P(g1 - e, c - e, -0.018), f.P(g0 + e, c - e, -0.018), [1, tilt, tilt * 0.7]); });
  m.use(F.grain); for (const [a, k] of [[a0, -1], [a1, 1]]) q4(m, f.P(a, 0, 0), f.P(a, 0, -T), f.P(a, top, -T), f.P(a, top, 0), [0, 0, s * k]); if (!q) { q4(m, f.P(a0, 0, 0), f.P(a1, 0, 0), f.P(a1, 0, -T), f.P(a0, 0, -T), [0, -1, 0]); q4(m, f.P(a0, top, 0), f.P(a1, top, 0), f.P(a1, top, -T), f.P(a0, top, -T), [0, 1, 0]); }
  if (free) rubber(m, s, w, top, q, F); if (q) return;
  // bolts through the rails: one in the middle, one beside the seam
  const B = [], ys = [0.105, H[2] + 0.045, H[6] + 0.045]; for (const y of ys) { if (free) { B.push([f.P(0.022, y, 0.001), f.n], [f.P((g0 + g1) / 2, y, 0), f.n]); } else B.push([f.P(w - 0.02, y, 0.001), f.n]); }
  m.use(F.nut); rivets(m, B, 0.009, 0.010, 5);
  if (free) { m.use(F.worn); const c = f.P(0, 0); void c; for (const [u, v, n] of [[0.0015, 0.0115, [0.45, 0, -s]], [0.0115, 0.0235, [1, 0, 0]], [0.0235, 0.0325, [0.45, 0, s]]]) { const d = u < 0.01 ? [0, 0.006] : u < 0.02 ? [0.006, 0.006] : [0.006, 0]; q4(m, f.P(u, 0.004, d[0]), f.P(v, 0.004, d[1]), f.P(v, top - 0.05, d[1]), f.P(u, top - 0.05, d[0]), n); } } // cover strip over the seam
  else for (const y of [0.102, H[2] + 0.043, H[6] + 0.043]) strap(m, f, y, F);
};
// Iron strap of the hinge: from the jamb over the stile, round end, two screws
function strap(m, f, y, F) { const L = 0.185, h = 0.018, d = 0.0055, E = [[-0.004, -h], [L - 0.008, -h], [L, -h + 0.008], [L, h - 0.008], [L - 0.008, h], [-0.004, h]], P = E.map(([a, b]) => f.P(a, y + b, d)); m.use(F.hinge); for (let i = 1; i < P.length - 1; i++) { const A = P[0], B = P[i], C = P[i + 1]; if (f.turn > 0) m.tri(A, B, C, f.n); else m.tri(A, C, B, f.n); } q4(m, f.P(-0.004, y + h, 0), f.P(L - 0.008, y + h, 0), f.P(L - 0.008, y + h, d), f.P(-0.004, y + h, d), [0, 1, 0]); q4(m, f.P(-0.004, y - h, 0), f.P(L - 0.008, y - h, 0), f.P(L - 0.008, y - h, d), f.P(-0.004, y - h, d), [0, -1, 0]); q4(m, f.P(L, y - h + 0.008, 0), f.P(L, y + h - 0.008, 0), f.P(L, y + h - 0.008, d), f.P(L, y - h + 0.008, d), f.t); m.use(F.nut); rivets(m, [[f.P(0.03, y, d), f.n], [f.P(L - 0.028, y, d), f.n]], 0.0065, 0.004, 4); }
// Rubber along the free edge, held by a screwed channel, with a metal shoe below and above
function rubber(m, s, w, top, q, F) {
  const z = v => s * v, R = 0.0605, col = (P, y0, y1) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], n = [d - b, 0, -(c - a) * s]; q4(m, [b, y0, z(a)], [d, y0, z(c)], [d, y1, z(c)], [b, y1, z(a)], (Math.abs(n[0]) + Math.abs(n[2]) > 0 ? [ (c - a) * 1, 0, -(d - b) * s ] : [1, 0, 0])); } };
  m.use(F.lip); if (q) { col([[w - CH, 0], [w + R, -0.004], [w + R, -T]], 0.005, top - 0.03); return; }
  col([[w, -0.002], [w + 0.010, 0.009], [w + 0.026, 0.012], [w + 0.043, 0.006], [w + R, -0.012], [w + R, -T + 0.008], [w + 0.03, -T - 0.006], [w, -T - 0.004]], 0.012, top - 0.035);
  m.use(F.channel); const f = face(s, true), b = face(s, false); bar(m, f, w - CH, w + 0.003, 0.008, top - 0.03, 0, 0.004); bar(m, b, w - CH, w + 0.003, 0.008, top - 0.03, 0, 0.003); for (const y of [0.002, top - 0.04]) bar(m, f, w - 0.02, w + 0.046, y, y + 0.02, -0.02, 0.015);
  m.use(F.nut); rivets(m, row(0.09, top - 0.1, 0.14).map(y => [f.P(w - CH / 2, y, 0.004), f.n]), 0.0032, 0.002, 4);
}
// Boards of the steps. Raised: upright against the plates, with a rounded top edge and three black straps; lowered: lying flat, ribbed on top. Both are meshes of their own that change places.
const LONG = 1.335; export const raised = (q, F) => m => {
  const s = LONG / 2, f = face(1, true), y1 = 0.215, r = 0.035, C = [[-s, 0], [s, 0], [s, y1 - r], ...[1, 2, 3].map(i => [s - r + r * Math.cos(i * Math.PI / 6), y1 - r + r * Math.sin(i * Math.PI / 6)]), ...[0, 1, 2].map(i => [-s + r - r * Math.sin(i * Math.PI / 6), y1 - r + r * Math.cos(i * Math.PI / 6)]), [-s, y1 - r]], D = q ? [[-s, 0], [s, 0], [s, y1], [-s, y1]] : C, d = 0.030, o = 0.008;
  m.use(F.step); const P = D.map(([a, y]) => f.P(a, y, d)); { const c = m.vert(f.P(0, 0.1, d), f.n), id = P.map(p => m.vert(p, f.n)); for (let i = 0; i < id.length; i++) m.face(c, id[(i + 1) % id.length], id[i]); }
  for (let i = 1; i < D.length; i++) { const [a, y] = D[i], [b, z] = D[(i + 1) % D.length], n = [0.25, b - a < 0 ? 1 : 0, b === a && a > 0 ? 1 : b === a ? -1 : 0]; q4(m, f.P(a, y, d), f.P(b, z, d), f.P(b, z, 0), f.P(a, y, 0), n); } void o;
  m.use(F.strap); for (const a of [-0.548, 0, 0.52]) { bar(m, f, a - 0.028, a + 0.028, -0.012, 0.172, 0.028, 0.040); if (!q) { bar(m, f, a - 0.026, a + 0.026, -0.05, -0.012, -0.04, 0.036); m.use(F.nut); rivets(m, [[f.P(a, 0.145, 0.040), f.n], [f.P(a, 0.03, 0.040), f.n]], 0.009, 0.005, 5); m.use(F.strap); } }
};
export const lowered = (q, F) => m => { const s = LONG / 2; m.use(F.step); m.box(0.215, 0.028, LONG, { at: [0.10, 0, 0], bevel: q ? 0 : 0.008, segs: 1 }); m.use(F.sole); m.box(0.17, 0.003, LONG - 0.06, { at: [0.105, 0.0155, 0] }); if (q) return; m.use({ ...F.sole, color: '#4a4741' }); for (let i = 0; i < 6; i++) m.box(0.012, 0.004, LONG - 0.08, { at: [0.035 + i * 0.028, 0.018, 0] }); m.use(F.strap); for (const z of [-0.548, 0, 0.52]) m.box(0.2, 0.012, 0.05, { at: [0.07, -0.02, z] }); void s; };

// What frames the openings: jambs with their rivets, the soffit under the drip rail, the steel sill, the light board under the middle door
export function openings(m, q, F, R) {
  for (const e of [0, 1]) { const w = PLAT(1, e), { a0, a1, top } = DOOR, d = -DEEP - T - 0.012, sill = Y.sole;
    for (const [c, y0, y1] of [[F.post, sill, Y.belt0], [F.up, Y.belt0, top]]) { m.use(c); q4(m, w.P(a0, y0, 0), w.P(a0, y1, 0), w.P(a0, y1, d), w.P(a0, y0, d), w.t); q4(m, w.P(a1, y0, -0.002), w.P(a1, y1, -0.002), w.P(a1, y1, d), w.P(a1, y0, d), w.t.map(v => -v)); }
    m.use(F.up); q4(m, w.P(a0, top, 0), w.P(a1, top, 0), w.P(a1, top, d), w.P(a0, top, d), [0, -1, 0]); if (!q) { m.use(F.soot); bar(m, w, a0 - 0.002, a0 + 0.002, sill, top, -0.004, 0.0035); }
    m.use(F.lip); bar(m, w, a0 - 0.01, a1 + 0.01, top - 0.05, top + 0.012, d - 0.006, d + 0.010); for (const [u, v] of [[a0 - 0.002, a0 + 0.014], [a1 - 0.014, a1 + 0.002]]) bar(m, w, u, v, sill, top - 0.05, d - 0.006, d + 0.008, { ends: false }); m.use(F.sole); bar(m, w, a0 + 0.006, a1 - 0.006, sill - 0.028, sill, d, 0.012); }
  const w = SIDE(1), h = DOOR.half, d = -DEEP - T - 0.012, y = DOOR.sill;
  for (const s of [-1, 1]) for (const [c, y0, y1] of [[F.post, y, Y.belt0], [F.up, Y.belt0, DOOR.top]]) { m.use(c); q4(m, w.P(s * h, y0, 0), w.P(s * h, y1, 0), w.P(s * h, y1, d), w.P(s * h, y0, d), [0, 0, -s]); if (R) { for (const v of row(y0 + 0.04, y1 - 0.03, 0.067)) R.jamb.push([w.P(s * h, v, -0.028), [0, 0, -s], c]); } }
  if (!q) { m.use(F.soot); for (const s of [-1, 1]) q4(m, w.P(s * (h - 0.0008), y, -0.052), w.P(s * (h - 0.0008), DOOR.top, -0.052), w.P(s * (h - 0.0008), DOOR.top, -0.056), w.P(s * (h - 0.0008), y, -0.056), [0, 0, -s]); }
  m.use(F.up); q4(m, w.P(-h, DOOR.top, 0), w.P(h, DOOR.top, 0), w.P(h, DOOR.top, d), w.P(-h, DOOR.top, d), [0, -1, 0]); m.use(F.lip); bar(m, w, -h - 0.01, h + 0.01, DOOR.top - 0.05, DOOR.top + 0.012, d - 0.006, d + 0.010); for (const s of [-1, 1]) bar(m, w, s * h - 0.013, s * h + 0.013, y, DOOR.top - 0.05, d - 0.006, d + 0.008, { ends: false }); m.use(F.sole); bar(m, w, -h - 0.02, h + 0.05, y - 0.03, y, d, 0.016);
  m.use(F.step); bar(m, w, -0.775, 0.735, 0.400, 0.444, -0.2, 0.012); if (!q) { m.use(F.strap); for (const z of [-0.68, 0.66]) { bar(m, w, z - 0.02, z + 0.02, 0.388, 0.400, -0.2, 0.01); bar(m, w, z - 0.02, z + 0.02, 0.36, 0.52, -0.21, -0.2); } }
}
void W; void round3; void bend; void run; void add;

// Where the leaves hang, for the facts: [leaf, shut, open] in the frame of the car. Every pair folds outwards and then stands at right angles to the wall.
export function hang() {
  const o = [], place = (w, yaw, a, s, set, J, K) => { const S = SETS[set], wj = S.jamb[0], up = [w.n[0], 0, w.n[2]], along = w.t.map(v => v * (w.t[2] > 0 ? 1 : -1)), at = (p, y) => [p[0], S.y, p[2], y], H = w.P(a, 0, -DEEP), M = add(H, along, s * wj), G = add(H, up, wj, along, s * (2 * T + 0.006)); o.push([J, at(H, yaw), at(H, yaw + s * Math.PI / 2)], [K, at(M, yaw), at(G, yaw - s * Math.PI / 2)]); };
  const doors = []; for (const e of [0, 1]) { const w = PLAT(1, e), yaw = Math.atan2(-w.n[2], w.n[0]), c = (DOOR.a0 + DOOR.a1) / 2; o.length = 0; const k = e ? 1 : -1; place(w, yaw, c - SETS.end.half, k, 'end', e ? 2 : 0, e ? 3 : 1); place(w, yaw, c + SETS.end.half, -k, 'end', e ? 0 : 2, e ? 1 : 3); const B = w.P(c + 0.005, 0, 0.002), up = add(B, w.n, -0.10), I = add(B, w.n, -0.24), O = add(B, w.n, 0.01); doors.push({ z: B[2], leaves: [...o], step: [[8, [B[0], 0.480, B[2], yaw], [up[0], 0.572, up[2], yaw]], [9, [I[0], 0.620, I[2], yaw], [O[0], 0.425, O[2], yaw]]] }); }
  { const w = SIDE(1); o.length = 0; place(w, 0, SETS.mid.half, -1, 'mid', 4, 5); place(w, 0, -SETS.mid.half, 1, 'mid', 6, 7); doors.splice(1, 0, { z: 0, leaves: [...o], step: [] }); } return doors;
}
