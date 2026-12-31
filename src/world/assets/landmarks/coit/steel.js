// The steel windows and doors of the gallery: frames and rails of angle iron, panes of 58 by 58 cm in putty, a plate at the foot. Near by the thin bars are real, farther away the glass has them painted at the same places (look.js).
import { CON, STEEL, S } from './look.js';
import { Y } from './plan.js';
import { along, at, gap } from './forms.js';
const { cos, sin, PI, hypot, min, max } = Math, ROWS = [92.06, 92.65, 93.235, 93.82, 94.4], ROW = 2.34, PANE = 0.55;

// One flat third of a front between a and b (frame of its side, turned by r). doors: the middle two leaves are doors; ajar: they stand open.
export function window3(q, r, a, b, { doors = false, ajar = false, seed = 1 } = {}) {
  const { body: G, fine: F, near } = q, L = hypot(b[0] - a[0], b[1] - a[1]), y0 = Y.sill, y1 = Y.soffit, set = g => { at(g, r); return along(g, a, b); }; set(G);
  if (!near) { G.use(CON, { sty: S.bay, rough: 0.5, seed }); return G.quad(0, y0, 0, L, y0, 0, L, y1, 0, 0, y1, 0, 0, 0, 1, 1); }
  const c = L / 2, h = 0.59, bar = 94.4, steel = (g, k = 1) => g.use(STEEL, { sty: S.metal, rough: 0.52, seed, ao: k }), post = (x, w, d, u0 = y0, u1 = y1) => G.box(x - w / 2, u0, -0.05, x + w / 2, u1, d, 'btk'), rail = (x0, x1, y, t, d) => G.box(x0, y, -0.05, x1, y + t, d, 'lrk');
  // frame: posts from the floor to the lintel, the bar over the doors, the rim
  steel(G, 0.9); for (const x of [0.03, L - 0.03]) post(x, 0.06, 0.03); for (const s of [-1, 1]) post(c + s * (h + 0.045), 0.055, 0.035); rail(0, L, bar + 0.002, 0.098, 0.04); rail(0, L, y1 - 0.055, 0.055, 0.03); post(c, 0.03, 0.02, bar + 0.1, y1);
  // darkness behind it all, except behind an open door
  G.use(0x1b1b1a, { sty: S.dark, rough: 0.9, ao: 0.3 }); for (const [x0, x1] of ajar ? [[0, c - h], [c + h, L]] : [[0, L]]) G.quad(x0, y0, -0.06, x1, y0, -0.06, x1, y1, -0.06, x0, y1, -0.06); if (ajar) G.quad(c - h, bar + 0.05, -0.06, c + h, bar + 0.05, -0.06, c + h, y1, -0.06, c - h, y1, -0.06);
  // the panes beside and above the leaves
  const glass = (x0, x1, u0, u1, z) => { G.use(0x808080, { sty: S.glass, rough: 0.06, seed: seed * 7 + Math.round(x0 * 9) }); G.quad(x0, u0, z, x1, u0, z, x1, u1, z, x0, u1, z, x0 / PANE, (u0 - ROWS[0]) / ROW, x1 / PANE, (u1 - ROWS[0]) / ROW); };
  for (const s of [-1, 1]) { const x0 = s < 0 ? 0.06 : c + h + 0.07, x1 = s < 0 ? c - h - 0.07 : L - 0.06; glass(x0, x1, ROWS[0], ROWS[4], -0.02); glass(x0, x1, bar + 0.1, y1 - 0.055, -0.02); glass(s < 0 ? c - h - 0.02 : c + 0.015, s < 0 ? c - 0.015 : c + h + 0.02, bar + 0.1, y1 - 0.055, -0.02); steel(G); G.quad(x0, y0, -0.012, x1, y0, -0.012, x1, ROWS[0], -0.012, x0, ROWS[0], -0.012, 0, 0, 0.6, 0.34); rail(x0, x1, ROWS[0] - 0.02, 0.05, 0.01); rail(x0, x1, y0, 0.05, 0.01); rail(x0, x1, ROWS[4], 0.045, 0.012); }
  // the two leaves
  for (const s of [-1, 1]) { const p = G.place(c + s * h, 0, 0.012), t = ajar ? s * (s < 0 ? 1.36 : 1.42) : 0; for (const g of [G, F]) { set(g); g.at(p[0], 0, p[2], Math.atan2(g.s, g.c) + t); } leaf(G, F, s, h - 0.008, bar, steel, doors, c + s * h); set(G); }
  set(F); steel(F); for (const s of [-1, 1]) { const x0 = s < 0 ? 0.06 : c + h + 0.07, x1 = s < 0 ? c - h - 0.07 : L - 0.06; for (const y of ROWS.slice(1, 4)) F.box(x0, y - 0.0125, -0.02, x1, y + 0.0125, 0.012, 'lrk'); }
  if (ajar) room(q, r);
}
// A leaf w wide that hangs on x = 0 and reaches to the middle (s: -1 the left one). from: where along the window it hangs, so that the passage behind all panes is one. Its stiles, rails, plate, glass; near by bars, hinges, handle and closer.
function leaf(G, F, s, w, top, steel, door, from) {
  const X = x => -s * x, box = (g, x0, x1, u0, u1, z0, z1, k = '') => g.box(min(X(x0), X(x1)), u0, z0, max(X(x0), X(x1)), u1, z1, k), y = Y.sill + 0.012, e = 0.042; steel(G);
  box(G, 0, e, y, top, -0.022, 0.022, 'b'); box(G, w - e, w, y, top, -0.022, 0.022, 'b'); for (const [u, t] of [[y, 0.05], [ROWS[0] - 0.02, 0.05], [top - 0.05, 0.05]]) box(G, e, w - e, u, u + t, -0.02, 0.02, 'lr');
  for (const z of [0.009, -0.009]) { const f = z > 0 ? -s : s, x0 = X(f > 0 ? e : w - e), x1 = X(f > 0 ? w - e : e); G.quad(x0, y + 0.05, z, x1, y + 0.05, z, x1, ROWS[0] - 0.02, z, x0, ROWS[0] - 0.02, z, 0, 0, 0.5, 0.3); }
  G.use(0x808080, { sty: S.glass, rough: 0.06, seed: 31 + s }); for (const z of [0.004, -0.004]) { const f = z > 0 ? -s : s, x0 = X(f > 0 ? e : w - e), x1 = X(f > 0 ? w - e : e); G.quad(x0, ROWS[0] + 0.03, z, x1, ROWS[0] + 0.03, z, x1, top - 0.05, z, x0, top - 0.05, z, (from + x0) / PANE, 0.03 / ROW, (from + x1) / PANE, (top - 0.05 - ROWS[0]) / ROW); }
  steel(F); for (const u of ROWS.slice(1, 4)) box(F, e, w - e, u - 0.0125, u + 0.0125, -0.016, 0.016, 'lr'); if (!door) return;
  for (const u of [92.0, 93.1, 94.2]) F.lathe(X(-0.004), 0.026, [[0.011, u], [0.011, u + 0.09]], 6); F.use(0x8d8a80, { sty: S.metal, rough: 0.35 }); box(F, e, w - e, 92.72, 92.75, 0.05, 0.075, 'lr'); for (const x of [e + 0.02, w - e - 0.02]) box(F, x - 0.012, x + 0.012, 92.715, 92.755, 0.018, 0.055, 'bt'); F.use(0x77736a, { sty: S.metal, rough: 0.45 }); box(F, 0.06, 0.34, top - 0.11, top - 0.055, 0.02, 0.066);
}
// What one sees through the open door: floor of tiles, ceiling, the painted wall across the passage. A picture of our own: hills, orchards and people at work in the colours of the thirties, nobody's mural.
function room(q, r) {
  const G = q.body, z1 = 5.86, x0 = -5.3, x1 = 0.9, y0 = Y.sill - 0.004, y1 = 95.02, dim = 0.3, plan = [[x0, 9.2], [-4.06, 9.52], [-1.33, 10.22], [x1, 10.22], [x1, z1], [x0, z1]]; at(G, r); G.use(0x8a5545, { sty: S.tile, rough: 0.42, seed: 3, ao: 0.55 }); G.cap2(plan, y0); G.use(0xb9b2a2, { sty: S.dark, rough: 0.9, ao: dim }); G.cap2(plan, y1, false); G.quad(x0, y0, 9.2, x0, y0, z1, x0, y1, z1, x0, y1, 9.2); G.quad(x1, y0, z1, x1, y0, 10.22, x1, y1, 10.22, x1, y1, z1); G.quad(x0, y0, z1, x1, y0, z1, x1, y0 + 0.75, z1, x0, y0 + 0.75, z1);
  const COL = [0x8a7a52, 0x5e6b4a, 0x9a6f4a, 0x4f5f6c, 0xa8925e, 0x7a4c3c, 0x6d7f86, 0x3f4a3c], rnd = k => { const v = Math.sin(k * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }, z = z1 + 0.006, foot = y0 + 0.75, n = 14; G.use(0x9fa9a8, { sty: S.dark, rough: 0.92, ao: dim }); G.quad(x0, foot, z1, x1, foot, z1, x1, y1, z1, x0, y1, z1);
  for (let k = 0; k < 3; k++) { G.use(COL[k * 2], { sty: S.dark, rough: 0.92, ao: dim }); const hill = x => foot + (2 - k) * 0.55 + 0.5 + 0.35 * sin(x * (1.1 + k * 0.4) + k * 2) + 0.12 * sin(x * 3.1 + k), d = (x1 - x0) / n; for (let i = 0; i < n; i++) { const p = x0 + d * i, e = p + d; G.quad8(p, foot, z + k * 0.006, e, foot, z + k * 0.006, e, hill(e), z + k * 0.006, p, hill(p), z + k * 0.006, 0, 0, 1, 0, 1, 1, 0, 1); } }
  for (let i = 0; i < 9; i++) { const x = x0 + 0.5 + i * 0.66 + rnd(i) * 0.2, H = 1.35 + rnd(i + 20) * 0.25, w = 0.2 + rnd(i + 40) * 0.06, zz = z + 0.024, y = foot + 0.02; G.use(COL[(i * 3 + 1) % 8], { sty: S.dark, rough: 0.92, ao: dim }); G.quad(x - w, y, zz, x + w, y, zz, x + w * 0.9, y + H * 0.84, zz, x - w * 0.9, y + H * 0.84, zz); G.use([0xa57c5e, 0x7d5a44, 0xb58d6e][i % 3], { sty: S.dark, rough: 0.9, ao: dim }); const o = G.v(x, y + H * 0.93, zz, 0, 0, 1, 0, 0); for (let k = 0; k <= 10; k++) { const t = k / 10 * 2 * PI; G.v(x + cos(t) * 0.09, y + H * 0.93 + sin(t) * 0.12, zz, 0, 0, 1, 0, 0); if (k) G.t(o, o + k, o + k + 1); } }
}
// A slit in a flat wall x0..x1, y0..y1 at z: a splayed niche, deep in it a pane a hand wide.
export function slit(G, x0, x1, y0, y1, z, { x, wide, sill, head }, near) {
  const w = wide / 2; if (!near) { gap(G, x0, x1, y0, y1, z, [x - w, x + w, sill, head], 0.12); G.use(0x2a2a28, { sty: S.pane, rough: 0.15 }); return G.quad(x - w, sill, z - 0.12, x + w, sill, z - 0.12, x + w, head, z - 0.12, x - w, head, z - 0.12); }
  const i = 0.065, d = 0.14, e = 0.3; gap(G, x0, x1, y0, y1, z, [x - w, x + w, sill, head], d); gap(G, x - w, x + w, sill, head, z - d, [x - i, x + i, sill + 0.05, head - 0.05], e - d); G.use(STEEL, { sty: S.metal, rough: 0.5, ao: 0.6 }); gap(G, x - i, x + i, sill + 0.05, head - 0.05, z - e, [x - i + 0.018, x + i - 0.018, sill + 0.07, head - 0.07], 0.02);
  G.use(0x808080, { sty: S.glass, rough: 0.06, seed: 5, ao: 0.6 }); G.quad(x - i, sill + 0.05, z - e - 0.02, x + i, sill + 0.05, z - e - 0.02, x + i, head - 0.05, z - e - 0.02, x - i, head - 0.05, z - e - 0.02, 0, 0, 1, 1);
}
