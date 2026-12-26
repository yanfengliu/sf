import { STY, plain, win, mould, pierce, arc, letters, width, dentils, flag, pole, slope } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { FRONTS, KINDS, NARROW, DEEP, layOf } from './piers.plan.js';

// The bulkhead buildings of the piers: long stuccoed wings with grooved pilasters, and in their middle a portal with one great arch. All of 1915 to 1938 follow one scheme, so one set of tools draws them; what sets them apart stands in piers.plan.js.
const PI = Math.PI, dirt = [0.05, 0.12, 0.05, 0], IRON = 0x2b2c2a, STEP = 0.66; // height of a course of the grooved piers, on the page the same everywhere
plain('piWall', 'stone', { joint: [1.62, STEP, 0.012, 0.1], weather: dirt }); plain('piGroove', 'stone', { joint: [0, STEP, 0.07, 0.42], weather: dirt }); plain('piSoft', 'concrete', { weather: dirt });
plain('piRoll', 'metal', { joint: [0, 0.105, 0.034, 0.34], weather: [0.09, 0.16, 0.06, 0] }); plain('piRoof', 'roof', { weather: [0.2, 0, 0.12, 0] });
// Windows with the panes the nomination counts: near by a sash behind a real reveal, from afar the same with the reveal painted on.
const glass = { glass: '#20272a', shine: 0.13, frame: '#39403b', blinds: 0.3, tilt: 0.012, rough: 0.08, kind: 'metal', weather: [0.04, 0.05, 0.02, 0] };
for (const [name, cell, panes, bar, lit] of [['Up', [0.95, 1.86], [2, 4], [0.045, 0.05], -0.22], ['Low', [1.5, 3.45], [3, 6], [0.045, 0.05], -0.35], ['Five', [1.75, 3.7], [5, 5], [0.035, 0.04], -0.3]]) { win('pi' + name, { ...glass, cell, panes, bar, lit, open: [0.045, 0.02, 0.955, 0.985], depth: 0.05 }); win('pi' + name + 'Far', { ...glass, cell, panes, bar, lit, open: [0.02, 0.012, 0.98, 0.988], depth: 0.32 }); }
win('piGrid', { ...glass, cell: [1.25, 1.3], panes: [1, 1], bar: [0.09, 0.09], open: [0, 0, 1, 1], depth: 0.02, blinds: 0, lit: 0.8 });
win('piBack', { ...glass, cell: [4.7, 5.2], panes: [3, 4], bar: [0.05, 0.05], open: [0.3, 0.26, 0.7, 0.8], depth: 0.2, lit: -0.2, kind: 'concrete', weather: dirt });

// ---- shapes ----
// Wall in the plane z from x0 to x1 and y0 up to top(x) with one hole: straight jambs from `sill`, closed by the line H [[x, y], …] from the left springing to the right one.
function cut(G, x0, x1, y0, top, z, H, sill, depth) {
  const q = (a, b, c, d, e, f, g, h) => { if (c - a > 1e-4) G.quad8(a, b, z, c, d, z, e, f, z, g, h, z, a, b, c, d, e, f, g, h); }, l = H[0][0], r = H.at(-1)[0]; q(x0, y0, l, y0, l, top(l), x0, top(x0)); q(r, y0, x1, y0, x1, top(x1), r, top(r)); if (sill > y0) q(l, y0, r, y0, r, sill, l, sill);
  for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; q(a, b, c, d, c, top(c), a, top(a)); if (depth) G.quad(a, b, z - depth, c, d, z - depth, c, d, z, a, b, z); }
  if (depth) { G.quad(l, sill, z, l, sill, z - depth, l, H[0][1], z - depth, l, H[0][1], z, 0, sill, depth, H[0][1]); G.quad(r, sill, z - depth, r, sill, z, r, H.at(-1)[1], z, r, H.at(-1)[1], z - depth, 0, sill, depth, H.at(-1)[1]); G.quad(l, sill, z, r, sill, z, r, sill, z - depth, l, sill, z - depth); }
}
// Flat arch over an opening w wide that rises by h.
const flat = (x, spring, w, h, n) => { const R = (w * w / 4 + h * h) / (2 * h), a = Math.asin(w / 2 / R); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + 2 * a * i / n; return [x + R * Math.sin(t), spring + h - R + R * Math.cos(t)]; }); };
// What fills a hole, as a fan of upright strips.
const fill = (G, H, sill, z, nx, ny, y1 = null) => { const l = H[0][0], w = H.at(-1)[0] - l, h = (y1 ?? Math.max(...H.map(p => p[1]))) - sill, U = x => (x - l) / w * nx, V = y => (y - sill) / h * ny; for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1], p = y1 ? Math.min(b, y1) : b, q = y1 ? Math.min(d, y1) : d; if (p <= sill + 1e-3 && q <= sill + 1e-3) continue; G.quad8(a, sill, z, c, sill, z, c, q, z, a, p, z, U(a), 0, U(c), 0, U(c), V(q), U(a), V(p)); } };
// A section [[outward from the edge of the opening, z], …] from the outside in, drawn along jambs and round head of a great arch.
function along(G, x, r, spring, y0, S, seg) {
  const at = o => { const R = r + o; return [[x - R, y0], ...arc(x, spring, R, R, 180, 0, seg), [x + R, y0]]; }; for (let k = 0; k + 1 < S.length; k++) { const A = at(S[k][0]), B = at(S[k + 1][0]), za = S[k][1], zb = S[k + 1][1], d = Math.hypot(S[k + 1][0] - S[k][0], zb - za); let s = 0; for (let i = 0; i + 1 < A.length; i++) { const l = Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]); G.quad(A[i][0], A[i][1], za, B[i][0], B[i][1], zb, B[i + 1][0], B[i + 1][1], zb, A[i + 1][0], A[i + 1][1], za, 0, s, d, s + l); s += l; } }
}
// The writer turned by the angle a round (cx, cy) in the plane of the wall: letters on an arc.
const turned = (G, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a), o = { use: (...v) => (G.use(...v), o), quad: (...q) => { for (let i = 0; i < 12; i += 3) { const x = q[i], y = q[i + 1]; q[i] = cx + x * c + y * s; q[i + 1] = cy - x * s + y * c; } return G.quad(...q); } }; return o; };
function sign(G, text, x, y, z, h, R, col) { // dots stand between the words, as on every pier
  const T = [...text], W = T.map(c => c === '·' ? 0.62 * h : width(c, h) + 0.2 * h), all = W.reduce((a, b) => a + b, 0); let s = -all / 2; T.forEach((c, i) => { const a = (s + W[i] / 2) / R, g = turned(G, x + R * Math.sin(a), y - R + R * Math.cos(a), a); s += W[i]; g.use(col, { sty: STY.metal, rough: 0.6 }); if (c === '·') { const d = h * 0.09, m = h * 0.48; g.quad(-d, m - d, z + 0.08, d, m - d, z + 0.08, d, m + d, z + 0.08, -d, m + d, z + 0.08); } else letters(g, c, 0, 0, z + 0.09, h, { t: 0.17, d: 0.09 }); });
}

// Mouldings as [out, height under the top].
const EAVE = [[0, -1.42], [0.07, -1.38], [0.1, -1.22], [0.36, -1.08], [0.46, -1.03], [0.46, -0.84], [0.54, -0.78], [0.54, -0.72], [0.38, -0.5], [0.27, -0.14], [0.31, -0.12], [0.31, 0], [-0.32, 0], [-0.32, -0.95]], EAVEF = [[0, -1.42], [0.46, -1.0], [0.54, -0.74], [0.29, -0.12], [0.31, 0], [-0.32, 0], [-0.32, -0.95]];
const CROWN = [[0, -0.86], [0.07, -0.82], [0.07, -0.7], [0.17, -0.64], [0.17, -0.42], [0.32, -0.36], [0.56, -0.32], [0.56, -0.1], [0.66, -0.02], [0.66, 0.03], [0.12, 0.17]], CROWNF = [[0, -0.86], [0.17, -0.5], [0.58, -0.3], [0.66, 0.02], [0.12, 0.17]];

class Pier {
  constructor(ctx, near, p) {
    this.near = near; this.p = p; this.k = KINDS[p.kind]; this.L = layOf(p); this.H = frame(this.L.o[0], this.L.o[1], this.L.turn); this.G = ctx.geo(); this.F = near ? ctx.geo() : null; this.E = near ? ctx.geo() : null; this.T = [this.G, this.F, this.E].filter(Boolean); this.to(); this.ctx = ctx; this.seed = 3 + Math.round(p.g * 7) % 90;
    this.y = p.top - p.g > 9.5 ? { foot: p.g + 0.92, low: p.top - 6.35, band: p.top - 4.9, sill: p.top - 4.68, up: p.top - 2.84, line: p.top - 2.44 } : { foot: p.g + 0.92, low: p.top - 3.55, band: null, line: p.top - 2.15 };
  }
  to(x = 0, z = 0, r = 0) { for (const g of this.T) this.H(g, x, z, r); return this; }
  use(sty = STY.piSoft, col = this.p.col, G = this.G) { return G.use(col, { sty, seed: this.seed }); }
  // An opening for pierce(): a window with nx by ny cells of its style, or with `door` two leaves under a light.
  hole(x, w, sill, spring, sty, { i = 0, door = false, depth = 0.4 } = {}) { const { near, seed } = this, col = near ? this.p.sash : this.p.col; return { x, w, sill, spring, depth: near ? depth : 0, back: (G, o, z) => { G.use(col, { sty: STY['pi' + sty + (near ? '' : 'Far')], rough: 0.5, seed: seed + i }); G.quad(x - w / 2, sill, z, x + w / 2, sill, z, x + w / 2, spring, z, x - w / 2, spring, z, i, 0, i + 1, 1); if (near) this.sash(x, w, sill, spring, z, sty, door); } }; }
  sash(x, w, y0, y1, z, sty, door) {
    const { E } = this, l = x - w / 2, r = x + w / 2, h = y1 - y0, bar = (a, b, c, d, t = 0.06) => E.box(a, b, z, c, d, z + t, 'k'); E.use(this.p.sash, { sty: STY.metal, rough: 0.5 }); bar(l, y0, l + 0.06, y1); bar(r - 0.06, y0, r, y1); bar(l, y1 - 0.07, r, y1); bar(l, y0, r, y0 + 0.08); if (sty === 'Up') bar(l, y0 + h * 0.5 - 0.04, r, y0 + h * 0.5 + 0.04, 0.09);
    if (sty === 'Low' || sty === 'Five') bar(l, y0 + h * (sty === 'Low' ? 0.665 : 0.6) - 0.06, r, y0 + h * (sty === 'Low' ? 0.665 : 0.6) + 0.06, 0.1);
    if (door) { const t = y0 + h * 0.62; E.use(0x33443a, { sty: STY.paint, rough: 0.5 }); for (const s of [-1, 1]) { const a = s < 0 ? l + 0.06 : x + 0.012, b = s < 0 ? x - 0.012 : r - 0.06; bar(a, y0, b, y0 + 0.95, 0.1); bar(a, y0, a + 0.13, t, 0.1); bar(b - 0.13, y0, b, t, 0.1); bar(a, t - 0.14, b, t, 0.1); } E.use(0xb9a566, { sty: STY.metal, rough: 0.35 }); for (const s of [-1, 1]) E.box(x + s * 0.1 - 0.02, y0 + 1.0, z + 0.1, x + s * 0.1 + 0.02, y0 + 1.32, z + 0.15, 'k'); }
  }
  // Grooved pilaster: courses with a gap between them, from afar one face with dark lines at the same heights.
  courses(x0, x1, y0, y1, z, d = 0.075) { const { G } = this; if (!this.near) { this.use(STY.piGroove); G.box(x0, y0, z, x1, y1, z + d, 'bk'); return; } this.use(STY.piSoft); for (let k = Math.ceil(y0 / STEP - 0.6); k * STEP < y1; k++) { const a = Math.max(y0, k * STEP + 0.035), b = Math.min(y1, (k + 1) * STEP - 0.035); if (b - a > 0.08) G.box(x0, a, z, x1, b, z + d, 'k'); } }
  // Dark line in the stucco, drawn as a narrow band that stands out.
  line(P, y, d = 0.035, h = 0.07) { if (!this.near) return; this.use(STY.piSoft, this.p.col, this.F); mould(this.F, P, [[0, y - h], [d, y - h], [d, y], [0, y + 0.02]], { caps: true }); }
  sillAt(x0, x1, y, z = 0) { if (!this.near) return; this.use(STY.piSoft, this.p.col, this.E); this.E.box(x0, y - 0.11, z, x1, y, z + 0.09, 'k'); }

  // One bay between two pilasters, or the piece of wall that takes its place.
  bay(c, x0, x1, i) {
    const { G, y, p, near } = this, m = (x0 + x1) / 2, top = p.top - 1.36, foot = p.g - 1, wide = !NARROW.includes(c); this.use(STY.piWall);
    if (!y.band) { this.low(c, x0, x1, i, m, top, foot); return; }
    if ('sg'.includes(c)) { // gate for a railway track: high, square, with a plain frame
      const w = 4.7, h = p.top - 3.9; pierce(G, x0, x1, foot, top, 0, [{ x: m, w, sill: p.g - 0.02, spring: h, depth: near ? 0.75 : 0.01, back: (g, o, z) => { if (c === 's') { g.use(0x6f7169, { sty: STY.piRoll, rough: 0.55, seed: 5 }); g.quad(o.x - w / 2, o.sill, z, o.x + w / 2, o.sill, z, o.x + w / 2, h, z, o.x - w / 2, h, z, 0, o.sill, w, h); } else { g.use(p.sash, { sty: STY.piGrid, rough: 0.4, seed: 8 }); g.quad(o.x - w / 2, o.sill, z, o.x + w / 2, o.sill, z, o.x + w / 2, h, z, o.x - w / 2, h, z, 0, 0, 4, 5); if (near) this.sash(o.x, 1.8, o.sill, o.sill + 3.4, z, 'Low', true); } } }]);
      if (near) { this.use(STY.piSoft, p.col, this.F); const F = this.F; F.box(m - w / 2 - 0.62, h, 0, m + w / 2 + 0.62, h + 0.6, 0.1, 'k'); F.box(m - w / 2 - 0.7, h + 0.6, 0, m + w / 2 + 0.7, h + 0.74, 0.2, 'k'); for (const s of [-1, 1]) { F.box(m + s * (w / 2 + 0.31) - 0.31, y.foot, 0, m + s * (w / 2 + 0.31) + 0.31, h, 0.1, 'kbt'); this.guard(m + s * (w / 2), 0.02, s); } } return;
    }
    // above: four or two small windows on one long sill
    const n = wide ? 4 : 2, pitch = 1.43, U = Array.from({ length: n }, (_, k) => this.hole(m + (k - (n - 1) / 2) * pitch, 0.95, y.sill, y.up, 'Up', { i: i * 7 + k, depth: 0.42 })); pierce(G, x0, x1, y.band, top, 0, U); this.sillAt(x0 + 0.7, x1 - 0.7, y.sill);
    this.use(STY.piWall);
    if ('av'.includes(c)) { // flat arch
      const w = 4.1, spring = p.g + 3.85, H = flat(m, spring, w, 0.72, near ? 10 : 4), d = near ? 0.65 : 0; cut(G, x0, x1, foot, () => y.band, 0, H, c === 'a' ? p.g - 0.02 : p.g + 0.92, d); const s0 = c === 'a' ? p.g - 0.02 : p.g + 0.92;
      if (c === 'a') { G.use(near ? 0x3c403c : 0x33363a, { sty: STY.piGrid, rough: 0.4, seed: 9 + i }); fill(G, H, s0, -d + 0.002, 3, 4); if (near) this.sash(m, 1.9, s0, p.g + 2.95, -d, 'Low', true); } else { G.use(p.sash, { sty: STY.piGrid, rough: 0.4, seed: 4 + i }); fill(G, H, s0, -d + 0.002, 4, 3); }
      if (near) { const F = this.F, R = flat(m, spring, w + 0.9, 0.8, 10); this.use(STY.piSoft, p.col, F); for (let q = 0; q + 1 < H.length; q++) { const a = H[q], b = H[q + 1], e = R[q + 1], f = R[q]; F.quad(a[0], a[1], 0.1, b[0], b[1], 0.1, e[0], e[1] + 0.3, 0.1, f[0], f[1] + 0.3, 0.1); F.quad(f[0], f[1] + 0.3, 0.1, e[0], e[1] + 0.3, 0.1, e[0], e[1] + 0.3, 0, f[0], f[1] + 0.3, 0); F.quad(b[0], b[1], 0.1, a[0], a[1], 0.1, a[0], a[1], 0, b[0], b[1], 0); } if (c === 'a') for (const s of [-1, 1]) this.guard(m + s * w / 2, 0.02, s); }
      return;
    }
    const low = wide ? [[-1.62, c === 'd'], [1.62, false]] : [[0, c === 'e']]; pierce(G, x0, x1, foot, y.band, 0, low.map(([o, door], k) => this.hole(m + o, 1.5, door ? p.g + 0.02 : y.foot + 0.03, y.low, 'Low', { i: i * 5 + k + 40, door, depth: 0.45 }))); for (const [o, door] of low) if (!door) this.sillAt(m + o - 0.88, m + o + 0.88, y.foot + 0.03, 0.07);
  }
  // The same for the low wings of the thirties.
  low(c, x0, x1, i, m, top, foot) {
    const { G, y, p, near } = this; if (c === 'B') { G.quad(x0, foot, 0, x1, foot, 0, x1, top, 0, x0, top, 0, x0, foot, x1, top); return; }
    if (c === 'R') { const w = 5.2, h = p.g + 4.7; pierce(G, x0, x1, foot, top, 0, [{ x: m, w, sill: p.g - 0.02, spring: h, depth: near ? 0.5 : 0.01, back: (g, o, z) => { g.use(0x777a73, { sty: STY.piRoll, rough: 0.55, seed: 5 + i }); g.quad(m - w / 2, o.sill, z, m + w / 2, o.sill, z, m + w / 2, h, z, m - w / 2, h, z, 0, o.sill, w, h); } }]); if (near) for (const s of [-1, 1]) this.guard(m + s * w / 2, 0.02, s); return; }
    if (c === 'N') { pierce(G, x0, x1, foot, top, 0, [this.hole(m, 1.7, p.g + 0.02, y.low, 'Low', { i: i + 60, door: true })]); return; }
    const small = c === 'U', head = small ? p.g + 4.05 : y.low, X = [-1.95, 1.95]; pierce(G, x0, x1, foot, top, 0, X.flatMap((o, k) => [this.hole(m + o, 1.75, y.foot + 0.03, head, 'Five', { i: i * 5 + k + 40 }), ...(small ? [this.hole(m + o, 1.75, head + 0.85, head + 2.0, 'Up', { i: i * 3 + k + 80 })] : [])])); for (const o of X) { this.sillAt(m + o - 1, m + o + 1, y.foot + 0.03, 0.07); if (small) this.sillAt(m + o - 1, m + o + 1, head + 0.85); }
  }
  // Cast iron at the foot of a gate, against the wheels of wagons.
  guard(x, z, s) { const { E } = this; E.use(IRON, { sty: STY.metal, rough: 0.6 }); E.lathe(x, z, [[0.24, this.p.g - 0.3], [0.24, this.p.g + 0.55], [0.17, this.p.g + 0.86], [0, this.p.g + 0.98]], 8, { smooth: true }); }

  // Wing from x0 to x1 with one bay a letter; free: which ends stand free.
  wing(x0, x1, bays, free) {
    const { G, F, y, p, near } = this, B = [...bays], n = B.filter(c => NARROW.includes(c)).length, one = !y.band, plainWall = B.includes('B'), slim = plainWall ? 0 : one ? 5.0 : 5.7, w = (x1 - x0 - n * slim) / (B.length - n), X = [x0]; for (const c of B) X.push(X.at(-1) + (NARROW.includes(c) ? slim : w));
    const D = p.deep, top = p.top, P = [...(free[0] ? [[x0, -D]] : []), [x0, 0], [x1, 0], ...(free[1] ? [[x1, -D]] : [])]; B.forEach((c, i) => this.bay(c, X[i], X[i + 1], i));
    if (!plainWall) X.forEach((x, i) => { const end = i === 0 ? free[0] ? [-0.075, 1.75] : [0, 0.95] : i === B.length ? free[1] ? [-1.75, 0.075] : [-0.95, 0] : [-0.7, 0.7]; this.courses(x + end[0], x + end[1], y.foot, y.line - 0.12, 0); });
    this.use(STY.piSoft); mould(G, P, [[0.07, p.g - 1], [0.07, y.foot - 0.1], [0, y.foot]]); mould(G, P, (near ? EAVE : EAVEF).map(([o, h]) => [o, top + h])); if (!plainWall) this.line(P, y.line);
    G.use(0x8d8a81, { sty: STY.piRoof }); G.quad(x0, top - 0.95, -0.32, x1, top - 0.95, -0.32, x1, top - 0.95, -D, x0, top - 0.95, -D, x0, 0, x1, D);
    this.use(STY.piBack); const k = Math.max(1, Math.round((x1 - x0) / 4.7)); this.to(x1, -D, PI); G.quad(0, p.g - 1, 0, x1 - x0, p.g - 1, 0, x1 - x0, top - 0.3, 0, 0, top - 0.3, 0, 0, -0.2, k, one ? 1.45 : 1.98); this.use(STY.piSoft); G.box(0, top - 0.95, -0.25, x1 - x0, top - 0.28, 0.06, 'b'); this.to();
    if (free[0]) this.side(x0, true); if (free[1]) this.side(x1, false);
  }
  // The end of a wing: one bay that goes round the corner.
  side(x, left) {
    const { G, y, p } = this, D = p.deep, one = !y.band, top = p.top - 1.36, foot = p.g - 1; left ? this.to(x, -D, -PI / 2) : this.to(x, 0, PI / 2); const m = D / 2, n = 90; this.use(STY.piWall);
    if (one) pierce(G, 0, D, foot, top, 0, [-1.6, 1.6].map((o, k) => this.hole(m + o, 1.75, y.foot + 0.03, y.low, 'Five', { i: n + k }))); else { pierce(G, 0, D, y.band, top, 0, [-1.15, 1.15].map((o, k) => this.hole(m + o, 0.95, y.sill, y.up, 'Up', { i: n + k, depth: 0.42 }))); this.use(STY.piWall); pierce(G, 0, D, foot, y.band, 0, [this.hole(m, 1.7, p.g + 0.02, y.low, 'Low', { i: n + 3, door: true })]); this.sillAt(2, D - 2, y.sill); }
    const c = [[0, 1.75], [D - 1.75, D]]; for (const [a, b] of c) this.courses(a, b, y.foot, y.line - 0.12, 0); this.to();
  }

  portal() {
    const { G, F, E, p, k, near, ctx } = this, g = p.g, z1 = DEEP - 0.08, z2 = DEEP + 0.12, W = k.w - 0.2, D = p.deep, yc = k.c - 1.38, late = !!k.late, spring = g + k.spring, r = k.r, seg = near ? 32 : 12, rise = k.rise, rake = x => yc + rise * Math.max(0, 1 - Math.abs(x) / k.in), m = p.mid; this.to(m);
    // the gable with the great hole in it; the stones round the arch
    const H = arc(0, spring, r, r, 180, 0, seg); this.use(STY.piWall); cut(G, -k.in - 0.05, k.in + 0.05, g - 1, x => rake(x) - 0.3, z1, H, g - 0.02, 0);
    const zd = z1 - 1.85, S = late ? [[k.ring, z1], [k.ring, z1 + 0.07], [k.ring - 0.1, z1 + 0.16], [0.46, z1 + 0.16], [0.42, z1 + 0.07], [0.2, z1 + 0.07], [0.12, z1 + 0.13], [0, z1 + 0.13], [-0.06, z1 + 0.02], [-0.16, z1 - 0.32], [-0.16, z1 - 0.5], [-0.42, z1 - 0.62], [-0.55, z1 - 0.95], [-0.55, zd]] : [[0, z1], [-0.05, z1 - 0.05], [-0.09, z1 - 0.22], [-0.26, z1 - 0.62], [-0.52, z1 - 0.95], [-0.72, z1 - 1.08], [-0.72, z1 - 1.2], [-0.8, z1 - 1.22], [-0.8, zd]], ins = late ? 0.55 : 0.8; this.use(STY.piSoft); along(G, 0, r, spring, g - 0.02, near ? S : late ? [[0, z1], [-0.16, z1 - 0.4], [-0.55, z1 - 0.8], [-0.55, zd]] : [[0, z1], [-0.26, z1 - 0.6], [-0.8, z1 - 1.2], [-0.8, zd]], seg);
    if (near && !late) this.stones(r, spring, g + 1.5, k.ring, z1); this.key(r, spring, z1, late);
    // the two corner piers with base, shaft, necking
    for (const s of [-1, 1]) { const Q = s < 0 ? [[-W, -D], [-W, z2], [-k.in, z2], [-k.in, z1 - 0.02]] : [[k.in, z1 - 0.02], [k.in, z2], [W, z2], [W, -D]], a = s < 0 ? -W : k.in, b = s < 0 ? -k.in : W; this.use(STY.piWall); mould(G, Q, [[0, g - 1], [0, yc - 0.6]]); this.use(STY.piSoft); const N = k.c - 3.62; mould(G, Q, near ? [[0, N], [0.05, N + 0.02], [0.08, N + 0.08], [0.08, N + 0.17], [0, N + 0.22]] : [[0, N], [0.08, N + 0.05], [0, N + 0.22]]); if (late) this.courses(a + 0.32, b - 0.32, g + 1.5, N - 0.12, z2);
      const T = s < 0 ? [[-W, -1.2], [-W, z2], [-r - 0.02, z2]] : [[r + 0.02, z2], [W, z2], [W, -1.2]]; mould(G, T, near ? [[0.13, g - 1], [0.13, g + 0.92], [0.1, g + 0.98], [0.1, g + 1.16], [0.05, g + 1.24], [0.05, g + 1.36], [0, g + 1.45], [z1 - z2, g + 1.46]] : [[0.13, g - 1], [0.12, g + 1.1], [0, g + 1.44], [z1 - z2, g + 1.46]], { caps: true });
      if (!late) { const x = s * (k.in + 1.0); if (near) { this.use(STY.piSoft, p.col, F); F.box(x - 0.46, g + 2.1, z2, x + 0.46, g + 4.62, z2 + 0.05, 'k'); F.use(0x15181a, { sty: STY.dark }); F.box(x - 0.27, g + 2.3, z2 + 0.05, x + 0.27, g + 4.4, z2 + 0.055, 'k'); } else { G.use(0x24272a, { sty: STY.dark }); G.box(x - 0.27, g + 2.3, z2, x + 0.27, g + 4.4, z2 + 0.02, 'k'); } }
      if (k.doors) { const x = s * (r + 1.6); this.use(STY.piSoft); G.box(x - 0.85, g - 0.02, z2 + 0.14, x + 0.85, g + 3.3, z2 + 0.2, 'k'); G.use(p.sash, { sty: STY['piLow' + (near ? '' : 'Far')], seed: 3 }); G.quad(x - 0.62, g, z2 + 0.21, x + 0.62, g, z2 + 0.21, x + 0.62, g + 3.05, z2 + 0.21, x - 0.62, g + 3.05, z2 + 0.21, 0, 0, 1, 1); if (near) this.sash(x, 1.24, g, g + 3.05, z2 + 0.21, 'Low', true); }
      // cornice of the corner block with its parapet, a hollow box
      const C = s < 0 ? [[-W, -D], [-W, z1], [-k.in, z1]] : [[k.in, z1], [W, z1], [W, -D]], prof = near ? CROWN : CROWNF; this.use(STY.piSoft); mould(G, C, prof.map(([o, h]) => [o, yc + h])); if (near && k.dentils) { F.use(p.col, { sty: STY.piSoft }); dentils(F, C, yc - 0.63, 0.13, 0.2, 0.27, 0.12); }
      const w0 = s < 0 ? -W - 0.12 : k.in - 0.12, w1 = s < 0 ? -k.in + 0.12 : W + 0.12, O = [[w0, z1 + 0.12], [w1, z1 + 0.12], [w1, -D], [w0, -D]]; mould(G, O, [[0, yc + 0.1], [0, k.c - 0.16], [0.05, k.c - 0.14], [0.05, k.c], [-0.34, k.c], [-0.34, k.c - 0.85]], { closed: true }); G.use(0x8d8a81, { sty: STY.piRoof }); G.quad(w0, k.c - 0.85, z1, w1, k.c - 0.85, z1, w1, k.c - 0.85, -D, w0, k.c - 0.85, -D, w0, 0, w1, D);
    }
    // raking cornice, the parapet over it, the block on the peak with the mast
    const A = CROWN.map(([o, h]) => [z1 + o, h]), B = [[z1 + 0.12, 0.17], [z1 + 0.04, 1.0], [z1 + 0.1, 1.03], [z1 + 0.1, 1.16], [z1 - 0.42, 1.16], [z1 - 0.42, 0.1]]; this.use(STY.piSoft); for (const [a, b] of [[[-k.in, yc], [0, yc + rise]], [[0, yc + rise], [k.in, yc]]]) { slope(G, a, b, near ? A : CROWNF.map(([o, h]) => [z1 + o, h])); slope(G, a, b, B); }
    if (near && k.dentils) { F.use(p.col, { sty: STY.piSoft }); for (const s of [-1, 1]) for (let x = 0.2; x < k.in - 0.1; x += 0.25) { const y = rake(x) - 0.63; F.box(s * x - 0.065, y, z1 + 0.17, s * x + 0.065, y + 0.2, z1 + 0.29, 'k'); } }
    const e = k.cap, yb = rake(e) + 0.6; G.box(-e, yb, z1 - 1.75, e, k.peak, z1 + 0.16, 'b'); if (near) { this.use(STY.piSoft, p.col, F); F.box(-e - 0.05, k.peak - 0.16, z1 - 1.8, e + 0.05, k.peak + 0.03, z1 + 0.21, ''); }
    G.use(0x8d8a81, { sty: STY.piRoof }); for (const s of [-1, 1]) { const a = [s * k.in, yc + 0.35], b = [0, yc + rise + 0.35], [l, q] = s < 0 ? [a, b] : [b, a]; G.quad(l[0], l[1], z1 - 0.3, q[0], q[1], z1 - 0.3, q[0], q[1], -D, l[0], l[1], -D, 0, 0, k.in, D); }
    this.use(STY.piBack); this.to(m, -D, PI); G.quad(-W, g - 1, 0, W, g - 1, 0, W, yc + 0.35, 0, -W, yc + 0.35, 0, 0, -0.2, 5, 2.4); this.use(STY.piSoft); G.tri(-k.in, yc + 0.35, 0, k.in, yc + 0.35, 0, 0, yc + rise + 0.35, 0); this.to(m);
    const zm = z1 - 0.9, [mx, , mz] = this.H.w(m, 0, zm); if (near) { pole(G, 0, zm, k.peak, k.mast, 0.085); const d = 0.07; flag(F, d, k.mast - 0.25, zm, 2.4, 1.3, 'us', { seed: p.g * 9 }); flag(F, d, k.mast - 1.9, zm, 1.9, 1.05, 'ca', { seed: p.g * 5 }); } else { const Q = ctx.thin(); Q.use(0xe4e2dc, 1); Q.seg(mx, k.peak, mz, mx, k.mast, mz, 0.06); ctx.wires('mast', Q, { round: true }); }
    this.gate(r - ins, spring, zd, H);
    if (near) { sign(F, `·PIER·${p.no}·`, 0, late ? spring + r + 1.42 : yc + rise - 2.42, z1, late ? 0.7 : 0.88, late ? 6 : 7, 0x35342f); for (const s of [-1, 1]) this.guard(s * r, z1 + 0.02, s); this.boxes(r, z2); }
    this.to();
  }
  // Wedges round the arch with a gap between them, and blocks down the jambs.
  stones(r, spring, y0, b, z) {
    const { G } = this, n = 21, gap = 0.006, d = 0.07; this.use(STY.piSoft); for (let i = 0; i < n; i++) { const a0 = PI * (1 - i / n) - gap, a1 = PI * (1 - (i + 1) / n) + gap, P = (a, R) => [R * Math.cos(a), spring + R * Math.sin(a)], q = [P(a0, r + 0.02), P(a1, r + 0.02), P(a1, r + b), P(a0, r + b)]; G.quad(...q[0], z + d, ...q[1], z + d, ...q[2], z + d, ...q[3], z + d); for (let k = 0; k < 4; k++) { const u = q[k], v = q[(k + 1) % 4]; G.quad(...v, z + d, ...u, z + d, ...u, z, ...v, z); } }
    for (const s of [-1, 1]) for (let k = Math.ceil(y0 / STEP); (k + 1) * STEP < spring + 0.1; k++) { const l = r + 0.02, w = 0.95, a = s < 0 ? -l - w : l, e = s < 0 ? -l : l + w; G.box(a, k * STEP + 0.035, z, e, (k + 1) * STEP - 0.035, z + d, 'k'); }
  }
  key(r, spring, z, late) { const { G } = this, y0 = spring + r + (late ? -0.12 : 0.03), y1 = spring + r + (late ? 1.27 : 1.75), a = late ? 0.42 : 0.4, b = late ? 0.56 : 0.56, d = late ? 0.4 : 0.2; this.use(STY.piSoft); G.quad(-a, y0, z + d * 0.7, a, y0, z + d * 0.7, b, y1, z + d, -b, y1, z + d); G.quad(-b, y1, z + d, b, y1, z + d, b, y1, z, -b, y1, z); G.quad(-a, y0, z, -a, y0, z + d * 0.7, -b, y1, z + d, -b, y1, z); G.quad(a, y0, z + d * 0.7, a, y0, z, b, y1, z, b, y1, z + d); G.quad(-a, y0, z - 0.3, a, y0, z - 0.3, a, y0, z + d * 0.7, -a, y0, z + d * 0.7); if (this.near && late) { const { F } = this; this.use(STY.piSoft, this.p.col, F); F.box(-b - 0.09, y1, z, b + 0.09, y1 + 0.12, z + d + 0.08, 'k'); for (const s of [-1, 1]) F.box(s * 0.24 - 0.07, y0 + 0.35, z + d * 0.72, s * 0.24 + 0.07, y1 - 0.2, z + d + 0.05, 'k'); } }
  // What closes the arch: R its radius inside, z the plane it stands in.
  gate(R, spring, z) {
    const { G, E, F, p, near } = this, g = p.g, seg = near ? 24 : 12, H = arc(0, spring, R, R, 180, 0, seg), full = 2 * R, roll = (x0, x1, y0, y1, col, zz = z) => { G.use(col, { sty: STY.piRoll, rough: 0.55, seed: 11 }); G.quad(x0, y0, zz, x1, y0, zz, x1, y1, zz, x0, y1, zz, 0, y0, x1 - x0, y1); }, y0 = g - 0.02, beam = (x0, x1, a, b, d = 0.14, col = p.sash) => { const q = near ? E : G; q.use(col, { sty: STY.metal, rough: 0.5 }); q.box(x0, a, z, x1, b, z + d, 'k'); };
    if (p.fill === 'roll') { G.use(0x767970, { sty: STY.piRoll, rough: 0.55, seed: 11 }); const l = H[0][0]; for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; G.quad8(a, y0, z, c, y0, z, c, d, z, a, b, z, a - l, y0, c - l, y0, c - l, d, a - l, b); } beam(-R, R, spring + R * 0.42, spring + R * 0.42 + 0.5, 0.2, 0x767970); return; }
    const t = spring - 0.55; // under the transom doors, over it the light of the arch
    G.use(p.sash, { sty: STY.piGrid, rough: 0.4, seed: 2 }); const up = arc(0, spring, R, R, 180, 0, seg); fill(G, up, t + 0.5, z + 0.001, Math.round(full / 1.25), 4); beam(-R, R, t, t + 0.5, 0.22);
    if (p.fill === 'double' || p.fill === 'mullions') { const col = p.fill === 'double' ? 0x6d6f66 : 0x5d605a, open = g + 3.3; roll(-R, -0.12, open, t, col); G.use(0x101112, { sty: STY.dark }); G.quad(-R, y0, z - 0.05, -0.12, y0, z - 0.05, -0.12, open, z - 0.05, -R, open, z - 0.05); roll(0.12, R, y0, t, col); beam(-0.14, 0.14, y0, t, 0.26); beam(-R, -0.12, open - 0.12, open + 0.02, 0.1, 0x4a4c47); }
    else if (p.fill === 'open') { G.use(0x101112, { sty: STY.dark }); G.quad(-R, y0, z - 0.05, R, y0, z - 0.05, R, t, z - 0.05, -R, t, z - 0.05); if (near) { E.use(0x8b8f8c, { sty: STY.metal, rough: 0.45 }); for (const s of [-1, 1]) for (let i = 0; i <= 12; i++) { const x = s * (R - 0.05 - i * 0.17); E.box(x - 0.018, y0 + 0.08, z, x + 0.018, g + 2.75, z + 0.036, 'kb'); } for (const s of [-1, 1]) for (const h of [0.08, 1.4, 2.72]) E.box(Math.min(s * R, s * (R - 2.15)), g + h, z, Math.max(s * R, s * (R - 2.15)), g + h + 0.05, z + 0.05, 'k'); } }
    else { G.use(p.sash, { sty: STY.piGrid, rough: 0.4, seed: 6 }); const n = Math.round(full / 1.25); G.quad(-R, y0, z, R, y0, z, R, t, z, -R, t, z, 0, 0, n, 4); beam(-R, R, g + 2.75, g + 2.95, 0.16); if (near) { for (const x of [-R * 0.42, R * 0.42]) { this.sash(x - 0.9, 1.7, y0, g + 2.75, z, '', false); this.sash(x + 0.9, 1.7, y0, g + 2.75, z, '', false); } } }
    const [a, , b] = this.H.w(p.mid, 0, z + 0.9); this.ctx.glow([a, spring + R * 0.3, b], { cd: 520, reach: 9 });
  }
  // Lit boxes of sheet metal beside the arch: number and "Entrance", there since the thirties.
  boxes(r, z) { const { F, E, p } = this, y = p.g + 2.62; for (const s of [-1, 1]) { const x = s * (r + (this.k.doors ? 1.6 : 0.75)), q = this.k.doors ? y + 0.95 : y; F.use(0x2f3a35, { sty: STY.metal, rough: 0.5 }); F.box(x - 0.52, q, z, x + 0.52, q + 0.44, z + 0.24, 'k'); E.use(0xe9e4d2, { sty: STY.paint, ex: 60 }); letters(E, s < 0 ? `PIER ${p.no}` : 'ENTRANCE', x, q + 0.14, z + 0.246, s < 0 ? 0.17 : 0.13, { t: 0.18, d: 0.004 }); } }
}

export function front(ctx, near, no) {
  const p = { ...FRONTS[no], no }, D = new Pier(ctx, near, p); p.wings.forEach(([a, b, bays], i, all) => D.wing(a, b, bays, [i === 0 && p.ends[0], i === all.length - 1 && p.ends[1]])); D.portal();
  ctx.put('front', D.G); if (near) { ctx.put('mouldings', D.F, { feature: 0.12 }); ctx.put('sashes', D.E, { feature: 0.05 }); }
  // lamps on the wall between the bays light the sidewalk; the street's own lamps do the rest
  const at = (x, y, z) => { const [a, , b] = D.H.w(x, 0, z); return [a, y, b]; }, k = D.k; for (const s of [-1, 1]) ctx.flood(at(p.mid + s * (k.r + 1.4), p.g + 1.6, 2.6), at(p.mid + s * 3, k.c, 0.6), { cd: 2600, tone: 1 });
}
