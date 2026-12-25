// Tools for the old fronts at Market and Powell Street. A front is drawn flat (x from left to right as one sees it from the street, y the height above the sea, z towards the street) and then bent along its line on the ground.
// Near by the openings have depth and the ornament is cut out; from afar the same calls draw a few flat pieces in the same tones.
import { STY, plain, win, mould, pierce, arc, ribbon, dentils, bend } from '../../../src/world/assets/landmarks/kit.js';
import { hoop, disc } from '../../../src/world/assets/landmarks/parts.js';
import { balusters, console_, husk } from '../../civic-center/kit.js';

const RAD = Math.PI / 180, HERE = { w: (x, y, z) => [x, y, z], r: 0 }, soot = [0.1, 0.2, 0.07, 0], FRAME = 0x2f2e2b;
plain('mkStone', 'stone', { joint: [1.3, 0.62, 0.012, 0.16], weather: soot }); plain('mkRust', 'stone', { joint: [1.9, 0.66, 0.06, 0.42], weather: soot }); plain('mkCarve', 'concrete', { weather: [0.1, 0.18, 0.08, 0] });
// Rows of small things as they look from afar: dentils, the blocks under a cornice, balusters.
plain('mkTeeth', 'stone', { joint: [0.42, 0, 0.17, 0.5], weather: soot }); plain('mkBlocks', 'stone', { joint: [0.95, 0, 0.5, 0.5], weather: soot }); plain('mkPosts', 'stone', { joint: [0.33, 0, 0.15, 0.6], weather: soot });
// Windows: a sash, two side by side, the light of an arch, a shop pane. The same with a reveal of the wall's own colour for the far version.
const old = { glass: '#20272b', shine: 0.12, frame: '#33312d', blinds: 0.4, tilt: 0.012, rough: 0.08, kind: 'metal', weather: [0.04, 0.04, 0.02, 0] };
for (const [name, cell, panes, bar, lit] of [['Sash', [1.5, 2.2], [1, 2], [0.03, 0.07], -0.3], ['Pair', [2, 2.3], [2, 2], [0.13, 0.07], -0.3], ['Light', [2.2, 2.4], [2, 2], [0.14, 0.09], -0.3], ['Shop', [2.4, 3.4], [2, 1], [0.07, 0.05], -1], ['Bronze', [2.4, 3], [4, 5], [0.06, 0.05], -0.8], ['Tall', [2.9, 6.6], [3, 5], [0.09, 0.1], -0.3]]) {
  const o = { ...old, cell, panes, bar, lit, ...(lit < -0.5 ? { glass: '#2a3135', blinds: 0, shine: 0.1 } : {}) }; win('mk' + name, { ...o, open: [0.035, 0.025, 0.965, 0.975], depth: 0.05 }); win('mk' + name + 'Far', { ...o, open: [0.02, 0.015, 0.98, 0.985], depth: 0.3 }); }
win('mkYard', { ...old, panes: [1, 2], bar: [0.06, 0.07], cell: [3.1, 3.65], open: [0.3, 0.2, 0.7, 0.78], depth: 0.25, lit: -0.3, kind: 'brick', joint: [0.215, 0.076, 0.011, 0.2], weather: [0.14, 0.2, 0.1, 0] }); plain('mkParty', 'brick', { joint: [0.215, 0.076, 0.011, 0.25], weather: [0.16, 0.2, 0.18, 0] }); // walls no street sees
const rooms = name => Math.max(1, Math.floor(3.4 / { Sash: 1.5, Pair: 2, Light: 2.2, Shop: 2.4, Bronze: 2.4, Tall: 2.9 }[name] + 0.5)); // so many cells of a style share one room behind the glass

// The line on the ground: straight pieces { a, b } and arcs { c, r, from, to } (degrees, 0 east, 90 south, falling), from left to right as seen from the street.
export function track(parts, x0 = 0) {
  let s = x0; const L = parts.map(p => { const len = p.r ? (p.from - p.to) * RAD * p.r : Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), q = { ...p, s, len }; s += len; return q; });
  const at = x => { const p = L.find(q => x <= q.s + q.len + 1e-6) ?? L.at(-1), t = x - p.s; if (p.r) { const a = p.from * RAD - t / p.r; return [p.c[0] + p.r * Math.cos(a), p.c[1] + p.r * Math.sin(a), Math.PI / 2 - a]; } const c = (p.b[0] - p.a[0]) / p.len, d = (p.b[1] - p.a[1]) / p.len; return [p.a[0] + c * t, p.a[1] + d * t, Math.atan2(-d, c)]; };
  const cuts = (a, b, step) => { const X = [a]; for (const p of L) if (p.r) { const n = Math.ceil(p.len / step); for (let i = 0; i <= n; i++) { const x = p.s + p.len * i / n; if (x > a + 0.04 && x < b - 0.04) X.push(x); } } X.push(b); return X; }; // where flat pieces have to be cut to follow the arcs
  return { at, cuts, x0, x1: s, to: (x, y, z) => { const [px, pz, a] = at(x); return [px + z * Math.sin(a), y, pz + z * Math.cos(a)]; } };
}

// A leaf of a capital, turned by a from the front; [foot, tip, how far the foot and the tip stand out, half width] in radii.
const leaf = (G, x, y, z, r, a, [h0, h1, o0, o1, w]) => { const s = Math.sin(a), q = Math.cos(a), P = (o, u, h) => [x + (s * o + q * u) * r, y + h * r, z + (q * o - s * u) * r], k = h0 * 0.28 + h1 * 0.72, A = P(o0, -w, h0), B = P(o0, w, h0), C = P(o0 + 0.12, w * 0.95, k), D = P(o0 + 0.12, -w * 0.95, k), E = P(o1, w * 0.55, h1), H = P(o1, -w * 0.55, h1), J = P(o1 + 0.06, 0, h1 - 0.26); G.quad(...A, ...B, ...C, ...D); G.quad(...D, ...C, ...E, ...H); G.tri(...H, ...E, ...J); };
const simple = S => { const o = Math.max(...S.map(p => p[0])), a = S.findIndex(p => p[0] === o), b = S.findLastIndex(p => p[0] === o); return o < 0.9 ? [S[0], S[b], S.at(-1)] : [S[0], S[a], S[b], S.at(-1)]; };

// T: { near, G (stone), F (ornament, near only), E (fine edges, near only), V (what stands for F and E from afar, near only) }.
export class Front {
  constructor(T, path, col) { Object.assign(this, T); this.path = path; this.col = col; this.step = T.near ? 1 : 2.5; this.M = [T.G, T.F, T.E, T.V].filter(Boolean); this.from = this.M.map(g => g.n); }
  end() { this.M.forEach((g, i) => bend(g, this.from[i], this.path.at, HERE)); return this; }
  line(P) { const R = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, z0] = P[i - 1], [b, z1] = P[i]; if (b - a > 0.05) for (const x of this.path.cuts(a, b, this.step).slice(1, -1)) R.push([x, z0 + (z1 - z0) * (x - a) / (b - a)]); R.push(P[i]); } return R; }
  // ---- walls and openings ----
  // An opening for wall(): w wide, from sill to spring, with a round head or not; `sty` fills it, i and j number the room behind.
  hole(x, w, sill, spring, { arch = false, sty = 'Sash', i = 0, j = 0, seed = 0, depth = 0.32, nx = 1, ny = 1, col = null } = {}) {
    const near = this.near, k = rooms(sty), S = STY['mk' + sty + (near ? '' : 'Far')], c = near ? FRAME : col ?? this.col, rise = arch ? w / 2 : 0, h = spring + rise - sill;
    return { x, w, sill, spring, rise, point: 0, seg: near ? 10 : w < 3 ? 4 : 6, depth: near ? depth : 0, back: (G, o, z) => { G.use(c, { sty: S, rough: 0.5, seed }); const H = arch ? arc(x, spring, w / 2, w / 2, 180, 0, o.seg) : [[x - w / 2, spring], [x + w / 2, spring]], U = p => i * k + (p - x + w / 2) / w * nx, V = p => j + (p - sill) / h * ny; for (let q = 0; q + 1 < H.length; q++) { const [a, b] = H[q], [d, e] = H[q + 1]; G.quad8(a, sill, z, d, sill, z, d, e, z, a, b, z, U(a), V(sill), U(d), V(sill), U(d), V(e), U(a), V(b)); } } };
  }
  wall(x0, x1, y0, y1, z, holes = [], { sty = STY.mkStone, col = this.col, seed = 0 } = {}) { const { G } = this, C = this.path.cuts(x0, x1, this.step).filter(x => !holes.some(o => Math.abs(x - o.x) < o.w / 2 + 0.02)); for (let i = 0; i + 1 < C.length; i++) { G.use(col, { sty, seed }); pierce(G, C[i], C[i + 1], y0, y1, z, holes.filter(o => o.x > C[i] && o.x < C[i + 1])); } }
  // One storey of equal windows as a single piece, for the far version: n cells whose window lies as the style says; `sill` stands at the share `at` of a cell h high.
  row(x0, x1, n, y0, y1, z, sty, { sill, at, h, i = 0, j = 0, seed = 0 }) { const { G } = this, V = y => j + at + (y - sill) / h; G.use(this.col, { sty, seed }); G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, i, V(y0), i + n, V(y1)); }
  side(x, z0, z1, y0, y1, right, col = this.col, sty = STY.mkStone) { const { G } = this; G.use(col, { sty }); right ? G.quad(x, y0, z1, x, y0, z0, x, y1, z0, x, y1, z1, 0, y0, z1 - z0, y1) : G.quad(x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0, 0, y0, z1 - z0, y1); }
  flat(x0, x1, y, z0, z1, up, col = this.col) { const { G } = this; G.use(col, { sty: STY.mkCarve }); const C = this.path.cuts(x0, x1, this.step); for (let i = 0; i + 1 < C.length; i++) { const a = C[i], b = C[i + 1]; up ? G.quad(a, y, z1, b, y, z1, b, y, z0, a, y, z0) : G.quad(a, y, z0, b, y, z0, b, y, z1, a, y, z1); } }
  // ---- ledges ----
  ledge(P, prof, { far = null, caps = true, col = this.col, sty = STY.mkCarve, G = this.G } = {}) { G.use(col, { sty }); mould(G, this.line(P), this.near ? prof : far ?? simple(prof), { caps }); }
  // Row of blocks w wide, h high and d deep under a ledge; from afar a band with dark joints.
  teeth(P, y, w, h, d, gap, sty = STY.mkTeeth) { const L = this.line(P); if (this.near) { this.F.use(this.col, { sty: STY.mkCarve }); dentils(this.F, L, y, w, h, d, gap); } const g = this.near ? this.V : this.G; g.use(this.col, { sty }); mould(g, L, [[d * 0.55, y], [d * 0.55, y + h]]); }
  // Balustrade from x0 to x1 with its middle in the plane z.
  rail(x0, x1, y0, y1, z, { out = 0.13 } = {}) { const L = this.line([[x0, z], [x1, z]]), g = this.near ? this.V : this.G; if (this.near) { const { G, F } = this; G.use(this.col, { sty: STY.mkCarve }); mould(G, L, [[out, y0], [out, y0 + 0.14], [-out, y0 + 0.14]]); mould(G, L, [[-out, y1 - 0.17], [out, y1 - 0.17], [out, y1], [-out, y1], [-out, y1 - 0.17]]); F.use(this.col, { sty: STY.mkCarve }); balusters(F, [x0, z], [x1, z], y0 + 0.14, y1 - y0 - 0.3, { pitch: 0.34, r: 0.1, seg: 5 }); } g.use(this.col, { sty: STY.mkPosts }); mould(g, L, this.near ? [[0, y0 + 0.14], [0, y1 - 0.17]] : [[0.1, y0], [0.1, y1], [-0.1, y1]]); }
  block(x0, x1, y0, y1, z0, z1, { col = this.col, skip = 'bk', G = this.G, sty = STY.mkCarve } = {}) { G.use(col, { sty }); G.box(x0, y0, z0, x1, y1, z1, skip); }
  // ---- round windows, frames ----
  frame(x, w, y0, y1, z, t = 0.17, d = 0.07) { if (!this.near) return; const { E } = this; E.use(this.col, { sty: STY.mkCarve }); ribbon(E, [[x - w / 2 - t / 2, y0], [x - w / 2 - t / 2, y1 + t / 2], [x + w / 2 + t / 2, y1 + t / 2], [x + w / 2 + t / 2, y0]], t, z + d, d); }
  sill(x, w, y, z, { h = 0.16, d = 0.2, feet = true } = {}) { if (!this.near) return; const { E } = this; E.use(this.col, { sty: STY.mkCarve }); E.box(x - w / 2, y - h, z, x + w / 2, y, z + d, 'k'); if (feet) for (const s of [-1, 1]) E.box(x + s * (w / 2 - 0.2) - 0.09, y - h - 0.24, z, x + s * (w / 2 - 0.2) + 0.09, y - h, z + d * 0.7, 'kt'); }
  band(x, spring, r, t, z, d, seg = 12, G = this.near ? this.E : this.G) { G.use(this.col, { sty: STY.mkCarve }); ribbon(G, arc(x, spring, r + t / 2, r + t / 2, 180, 0, this.near ? seg : 6), t, z + d, d); }
  bracket(x, y0, y1, z, out, w, { seg = 6, curl = true, G = this.near ? this.F : this.G } = {}) { G.use(this.col, { sty: STY.mkCarve }); this.near ? console_(G, x, y0, y1, z, out, w, { seg, leaf: curl }) : G.quad(x - w / 2, y0, z + out * 0.3, x + w / 2, y0, z + out * 0.3, x + w / 2, y1, z + out, x - w / 2, y1, z + out); }
  wreath(x, y, z, r) { if (!this.near) return; const { E } = this; E.use(this.col, { sty: STY.mkCarve }); hoop(E, x, y, [[r, z], [r * 0.94, z + 0.1], [r * 0.7, z + 0.1], [r * 0.64, z + 0.02]], 14); disc(E, x, y, z + 0.05, r * 0.5, 10); for (const [a, b, s] of [[0, r * 1.45, 0.8], [-r * 0.55, r * 1.25, 0.55], [r * 0.55, r * 1.25, 0.55], [0, -r * 1.45, 0.75], [0, -r * 2.3, 0.62], [0, -r * 2.95, 0.4]]) husk(E, x + a, y + b, z, s, 0.1, b < 0 ? -1 : 1); }
  // ---- columns ----
  capital(x, z, y0, y1, r, { turn = 1.3, rows = [5, 4], scroll = true, leafed = this.col } = {}) {
    const { G, F } = this, h = y1 - y0, a0 = (0.5 + turn / 2) * Math.PI, half = turn * Math.PI / 2; G.use(leafed, { sty: STY.mkCarve }); G.lathe(x, z, [[r * 0.87, y0], [r * 0.95, y0 + h * 0.55], [r * 1.32, y1 - h * 0.15]], 8, { smooth: true, a0, a1: a0 + turn * Math.PI }); G.box(x - r * 1.42, y1 - h * 0.15, z - r * 1.1, x + r * 1.42, y1, z + r * 1.42, 'k');
    F.use(leafed, { sty: STY.mkCarve }); const q = h / r; rows.forEach((n, k) => { for (let i = 0; i < n; i++) leaf(F, x, y0, z, r, -half + (i + 0.5) / n * half * 2, k ? [q * 0.22, q * 0.7, 0.94, 1.44, 0.3] : [q * 0.02, q * 0.42, 0.9, 1.3, 0.32]); }); if (scroll) for (const s of [-1, 1]) { const p = x + s * r * 1.12, w = z + r * 1.12; F.lathe(p, w, [[0, y1 - h * 0.42], [r * 0.26, y1 - h * 0.34], [r * 0.3, y1 - h * 0.24], [r * 0.12, y1 - h * 0.14]], 6, { smooth: true }); }
  }
  column(x, z, y0, y1, r, { cap = 2.6, seg = 12, turn = 1.3, rows, scroll, leafed } = {}) {
    const { G } = this, c = y1 - r * cap, a0 = (0.5 + turn / 2) * Math.PI, o = { smooth: true, a0, a1: a0 + turn * Math.PI }; G.use(this.col, { sty: STY.mkCarve }); if (!this.near) { G.lathe(x, z, [[r * 1.1, y0], [r * 0.92, c], [r * 1.3, y1]], r < 0.4 ? 3 : 4, o); return; }
    G.box(x - r * 1.32, y0, z - r * 1.1, x + r * 1.32, y0 + r * 0.32, z + r * 1.32, 'bk'); G.lathe(x, z, [[r * 1.28, y0 + r * 0.32], [r * 1.32, y0 + r * 0.5], [r * 1.14, y0 + r * 0.66], [r * 1.17, y0 + r * 0.84], [r, y0 + r], [r, y0 + (c - y0) * 0.36], [r * 0.87, c - r * 0.12], [r * 0.97, c - r * 0.05], [r * 0.88, c]], seg, o); this.capital(x, z, c, y1, r, { turn, rows, scroll, leafed });
  }
  // Flat pilaster w wide and d proud, with leaves on its capital.
  pilaster(x, z, y0, y1, w, d, { cap = w * 0.95, base = 0.3, plain: bare = false, leafed = this.col } = {}) {
    const { G, F } = this, a = x - w / 2, b = x + w / 2; G.use(this.col, { sty: STY.mkCarve }); if (!this.near) { G.box(a, y0, z, b, y1, z + d, 'btk'); return; }
    G.box(a - 0.05, y0, z, b + 0.05, y0 + base, z + d + 0.05, 'bk'); G.box(a, y0 + base, z, b, y1 - cap * 0.16, z + d, 'btk'); G.box(a - w * 0.14, y1 - cap * 0.16, z, b + w * 0.14, y1, z + d + w * 0.16, 'k'); F.use(leafed, { sty: STY.mkCarve }); F.box(a - 0.03, y1 - cap - 0.06, z, b + 0.03, y1 - cap, z + d + 0.03, 'k'); if (bare) return;
    const r = w / 2, q = cap / r; for (const [u, k] of [[-0.62, 0], [0, 0], [0.62, 0], [-0.32, 1], [0.32, 1]]) leaf(F, x + u * r * 1.05, y1 - cap, z + d - r * 0.86, r, 0, k ? [q * 0.2, q * 0.68, 0.9, 1.2, 0.34] : [q * 0.02, q * 0.42, 0.9, 1.12, 0.32]); for (const s of [-1, 1]) leaf(F, x + s * r * 0.95, y1 - cap, z + d - r * 0.86, r, 0, [q * 0.5, q * 0.86, 0.88, 1.2, 0.24]);
  }
  // ---- shops ----
  // Glass from x0 to x1 in n panes with posts between them, on a low plinth.
  shop(x0, x1, y0, y1, z, n, { i = 0, j = 0, seed = 0, foot = 0.45, post = 0.09, col = FRAME, sty = 'Shop' } = {}) {
    const { G } = this, k = rooms(sty), near = this.near, C = this.path.cuts(x0, x1, this.step), U = x => i * k + (x - x0) / (x1 - x0) * n; if (foot) { G.use(col, { sty: STY.metal, rough: 0.5 }); for (let q = 0; q + 1 < C.length; q++) G.quad(C[q], y0, z + 0.06, C[q + 1], y0, z + 0.06, C[q + 1], y0 + foot, z + 0.06, C[q], y0 + foot, z + 0.06); }
    G.use(col, { sty: STY['mk' + sty + (near ? '' : 'Far')], rough: 0.4, seed }); for (let q = 0; q + 1 < C.length; q++) G.quad(C[q], y0 + foot, z, C[q + 1], y0 + foot, z, C[q + 1], y1, z, C[q], y1, z, U(C[q]), j, U(C[q + 1]), j + 1);
    if (near) { this.E.use(col, { sty: STY.metal, rough: 0.45 }); for (let q = 0; q <= n; q++) { const x = x0 + (x1 - x0) * q / n; this.E.box(x - post / 2, y0, z, x + post / 2, y1, z + 0.12, 'btk'); } }
  }
  // Awning of cloth: from the height y at the wall down by `drop` over `out`, with a short apron.
  awning(x0, x1, y, z, { out = 1.5, drop = 1.1, apron = 0.3, col = 0x431315 } = {}) { const { G } = this, a = y - drop, w = z + out; G.use(col, { sty: STY.concrete, rough: 0.95 }); G.quad(x0, a, w, x1, a, w, x1, y, z, x0, y, z); G.quad(x0, a - apron, w, x1, a - apron, w, x1, a, w, x0, a, w); if (!this.near) return; G.quad(x1, a - apron, w, x0, a - apron, w, x0, a, w, x1, a, w); G.quad(x1, a, w, x0, a, w, x0, y, z, x1, y, z); G.tri(x0, a, z, x0, a, w, x0, y, z); G.tri(x1, a, w, x1, a, z, x1, y, z); }
}
// What the openings [from, to] leave of the wall between a and b.
export const spread = (a, b, L) => { const R = []; let x = a; for (const [l, r] of L.slice().sort((p, q) => p[0] - q[0])) { if (l > x + 0.02) R.push([x, l]); x = Math.max(x, r); } if (b > x + 0.02) R.push([x, b]); return R; };
export { arc, ribbon, FRAME, RAD };
