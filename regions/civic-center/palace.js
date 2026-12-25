import { STY, plain, win, shade, mould, arc, ribbon } from '../../src/world/assets/landmarks/kit.js';
import { balusters, console_, triglyph } from './kit.js';

// Parts that the palaces round Civic Center Plaza share (auditorium, museum, state and federal building): windows with real frames, hoods on consoles, balconies, balustrades, Doric friezes, urns, arches with a splayed reveal.
// Everything is drawn in a face: x to the right, z out of the wall, heights above the sea. `near` false gives the simple shape for the distance.
export const GRANITE = 0xbab7ae, PALE = 0xc0bdb4, DARK = 0x262b2a, SASH = 0x9b9d94;
const glass = (name, cell, panes, lit, blinds, bar = [0.05, 0.05], frame = '#3f4644') => win(name, { cell, open: [0, 0, 1, 1], depth: 0.02, panes, bar, glass: '#20272b', shine: 0.3, frame, blinds, lit, tilt: 0.011, rough: 0.08, kind: 'metal', weather: [0.05, 0.05, 0, 0] }); // one cell is a whole window: it is lit or dark as a whole
glass('plWin', [1.2, 1.9], [1, 1], 0.3, 0.6, [0, 0]); glass('plTall', [1.8, 3], [1, 1], 0.35, 0.55, [0, 0]); glass('plDoor', [2.2, 2.6], [1, 1], 0.96, 0, [0, 0]);
glass('plWinFar', [1.2, 1.9], [2, 2], 0.3, 0.6, [0.13, 0.09], '#9b9d94'); glass('plTallFar', [1.8, 3.8], [2, 3], 0.35, 0.55, [0.12, 0.05], '#9b9d94'); // the same with their frames, for the distance
win('plBal', { cell: [3.3, 0.85], open: [0, 0.14, 1, 0.8], depth: 0.14, panes: [11, 1], bar: [0.17, 0], glass: '#55524b', shine: 0, frame: '#aeaaa0', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'stone', weather: [0.07, 0.12, 0.05, 0] }); // a balustrade as seen from afar
plain('plBlock', 'stone', { weather: [0.08, 0.2, 0.08, 0] }); // single blocks drawn as solids
plain('plCourse', 'stone', { joint: [1.42, 0, 0.012, 0.2], weather: [0.07, 0.2, 0.07, 0] }); // a course between two channels, with the hairlines where its blocks meet
plain('plDrum', 'stone', { joint: [0, 1.9, 0.014, 0.25], weather: [0.08, 0.26, 0.08, 0] }); // shafts of several drums
export const LIT = 17; // a window with this number is lit from dusk to the small hours

// Window in an opening: one pane of glass with stiles, mullions between `leaves` and bars at the heights `bars` in front of it.
export function casement(G, near, x, w, y0, y1, z, { leaves = 2, bars = [], col = SASH, sty = STY.plWin, seed = 0, t = 0.09, d = 0.07, ex = 0, rough = 0.55 } = {}) {
  const a = x - w / 2, b = x + w / 2; if (!near && col === SASH) sty = sty === STY.plTall ? STY.plTallFar : sty === STY.plWin ? STY.plWinFar : sty; G.use(col === SASH ? DARK : col, { sty, seed, ex }); G.quad(a, y0, z, b, y0, z, b, y1, z, a, y1, z, 0, 0, 1, 1); if (!near) return;
  G.use(col, { sty: STY.metal, rough }); for (const e of [a, b - t]) G.box(e, y0, z, e + t, y1, z + d, 'kbt'); for (let i = 1; i < leaves; i++) { const c = a + w * i / leaves; G.box(c - t * 0.65, y0, z, c + t * 0.65, y1, z + d, 'kbt'); } for (const y of [y0, ...bars, y1 - t]) G.box(a, y, z, b, y + t, z + d * 0.9, 'klr');
}

// Hood over a window: slab 2b wide with its underside at y, on two consoles; above it a segment ('round'), a triangle ('gable') or nothing ('flat').
export function hood(G, F, near, x, y, z, { b = 1.72, out = 0.5, rise = 0.62, kind = 'round', cons = 1.12, cw = 0.24, ch = 1.15, col = PALE, slab = 0.17 } = {}) {
  const l = x - b, r = x + b, top = y + slab, zf = z + out; G.use(col, { sty: STY.concrete }); const L = kind === 'gable' ? [[l, top], [x, top + rise], [r, top]] : (() => { const R = (b * b + rise * rise) / 2 / rise, a = Math.asin(b / R) * 180 / Math.PI; return arc(x, top + rise - R, R, R, 90 + a, 90 - a, near ? 10 : 4); })();
  if (!near) { G.box(l, y, z, r, top, zf, 'k'); if (kind !== 'flat') { for (let i = 0; i + 1 < L.length; i++) { const [p, q] = L[i], [s, t] = L[i + 1]; G.quad(p, q, z, p, q, zf, s, t, zf, s, t, z); G.quad8(p, top, zf, s, top, zf, s, t, zf, p, q, zf, p, 0, s, 0, s, 1, p, 1); } } return; }
  G.box(l + 0.1, y, z, r - 0.1, y + slab * 0.45, zf - 0.12, 'k'); G.box(l, y + slab * 0.45, z, r, top, zf, 'k');
  if (kind !== 'flat') { const S = 0.15, D = out * 0.62; G.use(shade(col, 0.92), { sty: STY.concrete }); for (let i = 0; i + 1 < L.length; i++) { const [p, q] = L[i], [s, t] = L[i + 1]; G.quad8(p, top, z + out - D, s, top, z + out - D, s, t - 0.02, z + out - D, p, q - 0.02, z + out - D, p, 0, s, 0, s, 1, p, 1); } G.use(col, { sty: STY.concrete }); const I = L.map(([p, q]) => [p, q - S * 0.1]); ribbon(G, I, S, zf, out); ribbon(G, L.map(([p, q]) => [p, q + S * 0.55]), S * 0.5, zf + 0.06, out + 0.06); }
  if (cons) { const C = F ?? G; C.use(col, { sty: STY.concrete }); for (const s of [-1, 1]) console_(C, x + s * cons, y - ch, y, z + 0.02, out * 0.8, cw, { seg: 6 }); }
}

// Handrail, foot and balusters between two posts, y to y + h. S: the flat stand-in while the balusters are not drawn.
export function rail(G, D, S, near, x0, x1, y, z, { h = 0.95, w = 0.3, dark = false, pitch = 0.3, r = 0.1, col = PALE } = {}) {
  const foot = y + h * 0.14, head = y + h * 0.8, n = Math.max(1, Math.round((x1 - x0) / 3.3 * 11) / 11); if (!near) { G.use(col, { sty: STY.plBal }); G.quad(x0, y, z, x1, y, z, x1, y + h, z, x0, y + h, z, 0, 0, n, 1); return; }
  G.use(col, { sty: STY.concrete }); G.box(x0, y, z - w, x1, foot, z, 'blrk'); G.box(x0, head, z - w, x1, y + h, z + 0.03, 'lrk'); if (dark) { G.use(shade(col, 0.42), { sty: STY.concrete }); G.quad(x0, foot, z - w - 0.01, x1, foot, z - w - 0.01, x1, head, z - w - 0.01, x0, head, z - w - 0.01); }
  D.use(col, { sty: STY.smooth, rough: 0.85 }); balusters(D, [x0, z - w / 2], [x1, z - w / 2], foot, head - foot, { pitch, r }); S.use(col, { sty: STY.plBal }); S.quad(x0, y + 0.02, z - w / 2, x1, y + 0.02, z - w / 2, x1, y + h - 0.02, z - w / 2, x0, y + h - 0.02, z - w / 2, 0, 0, n, 1);
}
// Balcony 2w wide with its floor at y, `out` deep, on two scroll brackets; posts at the ends, balusters between them.
export function balcony(G, F, D, S, near, x, y, z, { w = 2.1, out = 1.15, h = 0.95, bx = 1.42, bw = 0.55, foot = 1.9, post = 0.5, col = PALE } = {}) {
  const a = x - w, b = x + w, zr = z + out - 0.26; G.use(col, { sty: STY.concrete }); if (!near) { G.box(a, y - 0.32, z, b, y, z + out, 'k'); for (const s of [-1, 1]) { const u = x + s * (w - 0.08 - post / 2); G.box(u - post / 2, y, z, u + post / 2, y + h, zr, 'kb'); G.box(x + s * bx - bw / 2, y - 0.32 - foot * 0.7, z, x + s * bx + bw / 2, y - 0.32, z + out * 0.55, 'k'); } rail(G, D, S, false, a + post, b - post, y, zr - 0.03, { h }); return; }
  G.box(a + 0.12, y - 0.34, z, b - 0.12, y - 0.2, z + out - 0.14, 'k'); G.box(a, y - 0.2, z, b, y - 0.05, z + out, 'k'); G.box(a + 0.06, y - 0.05, z, b - 0.06, y, z + out - 0.06, 'kb'); for (const s of [-1, 1]) { const u = x + s * (w - 0.08 - post / 2); G.box(u - post / 2, y, z, u + post / 2, y + h - 0.13, zr, 'kb'); G.box(u - post / 2 - 0.05, y + h - 0.13, z, u + post / 2 + 0.05, y + h, zr + 0.05, 'k'); }
  rail(G, D, S, true, a + 0.08 + post, b - 0.08 - post, y, zr - 0.04, { h: h - 0.02, col }); for (const s of [-1, 1]) { G.use(col, { sty: STY.concrete }); if (F) F.use(col, { sty: STY.flute }); bracket(G, x + s * bx, y - 0.34, z, { w: bw, h: foot, out: out - 0.14, col }); }
}
// Tall bracket, an S in profile, its front cut into three flutes: top at y1, h high, w wide above and narrower below, `out` deep above.
const SIDE = [[0, 0.97], [0.05, 1], [0.13, 0.97], [0.23, 0.84], [0.33, 0.65], [0.44, 0.48], [0.57, 0.36], [0.71, 0.29], [0.85, 0.25], [0.89, 0.31], [0.95, 0.33], [1, 0.22]], ACROSS = [[-0.5, 0], [-0.46, 0.03], [-0.21, 0.03], [-0.165, -0.02], [-0.12, 0.03], [0.12, 0.03], [0.165, -0.02], [0.21, 0.03], [0.46, 0.03], [0.5, 0]];
export function bracket(G, x, y1, z, { w = 0.64, h = 2.2, out = 0.95, taper = 0.74, col = PALE } = {}) {
  const P = SIDE.map(([t, d]) => [y1 - t * h, z + d * out, w * (1 - (1 - taper) * t)]), T = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], u = a[0] - b[0], v = a[1] - b[1], l = Math.hypot(u, v); return [-v / l, u / l]; }), C = [col, shade(col, 0.72)];
  G.use(col, { sty: STY.concrete }); const X = (i, j) => { const [y, zz, ww] = P[i], [ny, nz] = T[i], [a, o] = ACROSS[j]; return [x + a * ww, y + o * ny, zz + o * nz]; };
  for (let j = 0; j + 1 < ACROSS.length; j++) { const da = (ACROSS[j + 1][0] - ACROSS[j][0]) * w, dn = ACROSS[j + 1][1] - ACROSS[j][1], l = Math.hypot(da, dn), nx = -dn / l, k = da / l, o = G.n; for (let i = 0; i < P.length; i++) for (const q of [j, j + 1]) { G.use(C[ACROSS[q][1] < 0 ? 1 : 0], { sty: STY.concrete }); G.v(...X(i, q), nx, T[i][0] * k, T[i][1] * k, ACROSS[q][0] * w, P[i][0]); if (i && q > j) { const n = o + i * 2; G.t(n, n + 1, n - 1); G.t(n, n - 1, n - 2); } } }
  G.use(shade(col, 0.95), { sty: STY.concrete }); for (let i = 0; i + 1 < P.length; i++) { const a = X(i, 0), b = X(i + 1, 0), c = X(i, 9), d = X(i + 1, 9); G.quad(b[0], b[1], z, ...b, ...a, a[0], a[1], z); G.quad(...d, d[0], d[1], z, c[0], c[1], z, ...c); } const e = X(P.length - 1, 0), f = X(P.length - 1, 9); G.quad(e[0], e[1], z, f[0], f[1], z, ...f, ...e);
}

// Triglyphs with drops, and flat blocks (mutules) under the cornice above them, along a straight frieze from x0 to x1 in the plane z. n: how many.
export function doricFrieze(T, x0, x1, y0, y1, z, { n = 0, pitch = 1.27, w = 0.52, d = 0.05, col = PALE, mutule = [0.02, 0.09, 0.56], ends = true, ex = 0 } = {}) {
  const L = x1 - x0, k = n || Math.max(1, Math.round((L - w) / pitch) + 1), s = k > 1 ? (L - w) / (k - 1) : 0; T.use(col, { sty: STY.concrete, ex }); for (let i = 0; i < k; i++) { if (!ends && (i === 0 || i === k - 1)) continue; const x = x0 + w / 2 + i * s; triglyph(T, x, y0, y1, w, z, d, { drops: 0.09 }); const [g, h, o] = mutule; if (h) T.box(x - w * 0.52, y1 + g + 0.1, z, x + w * 0.52, y1 + g + 0.1 + h, z + o, 'kt'); }
}

// Turned urn with a flame, h high, r wide.
export function urn(G, x, y, z, h, r, { near = true, seg = 10 } = {}) { const p = [[0.5, 0], [0.5, 0.06], [0.24, 0.1], [0.2, 0.16], [0.52, 0.24], [0.94, 0.42], [1, 0.52], [0.86, 0.62], [0.48, 0.69], [0.62, 0.72], [0.58, 0.76], [0.3, 0.79], [0.18, 0.84], [0.32, 0.89], [0.2, 0.95], [0, 1]]; G.lathe(x, z, (near ? p : [p[0], p[3], p[6], p[8], p[13], p[15]]).map(([a, b]) => [a * r, y + b * h]), near ? seg : 5, { smooth: near }); }

// Faces along an arched opening, from the outline of radius R at the depth z to the next one: prof [[R, z], …] from the wall inwards; straight jambs down to `foot`.
export function reveal(G, x, spring, foot, prof, seg = 20) {
  const P = R => [[x - R, foot], ...arc(x, spring, R, R, 180, 0, seg), [x + R, foot]]; for (let k = 0; k + 1 < prof.length; k++) { const [R0, z0] = prof[k], [R1, z1] = prof[k + 1], A = P(R0), B = P(R1), w = Math.hypot(R1 - R0, z1 - z0); let u = 0; for (let i = 0; i + 1 < A.length; i++) { const l = Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]); G.quad(A[i][0], A[i][1], z0, B[i][0], B[i][1], z1, B[i + 1][0], B[i + 1][1], z1, A[i + 1][0], A[i + 1][1], z0, 0, u, w, u + l); u += l; } }
}

// Cornice with a wide soffit on a plain frieze: outline P in the plane of the frieze. y: underside of the beam; heights of the parts as on the auditorium and its neighbours.
export const cornice = (y, h = 2.04, o = 0.88, near = true, inner = 0.9) => near
  ? [[-inner, y], [0, y], [0, y + 0.09 * h], [0.03, y + 0.1 * h], [0.03, y + 0.18 * h], [0.09, y + 0.2 * h], [0.09, y + 0.23 * h], [0, y + 0.24 * h], [0, y + 0.64 * h], [0.07, y + 0.66 * h], [0.12, y + 0.7 * h], [o * 0.74, y + 0.72 * h], [o * 0.76, y + 0.73 * h], [o * 0.76, y + 0.84 * h], [o * 0.84, y + 0.865 * h], [o, y + 0.95 * h], [o, y + 0.985 * h], [0, y + h]]
  : [[-inner, y], [0, y], [0.05, y + 0.22 * h], [0, y + 0.24 * h], [0, y + 0.66 * h], [o * 0.75, y + 0.72 * h], [o, y + 0.97 * h], [0, y + h]];

// ---- frames ----
export const HALF = Math.PI / 2, rest = G => G?.at(0, 0, 0, 0), right = G => G?.at(0, 0, 0, HALF), left = G => G?.at(0, 0, 0, -HALF), back = G => G?.at(0, 0, 0, Math.PI);
export const quad = (G, x0, y0, x1, y1, z) => G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, x0, y0, x1, y1);
export { mould };

// Channelled wall in the plane z: n courses of height h from y0 up with a V-shaped channel (g high, d deep) between them; the joints of the blocks are hairlines (style). holes: { x, w, k0, k1 } leave the courses k0 … k1 - 1 open, w wide; `depth` draws their jambs.
export function channel(G, x0, x1, y0, n, h, z, holes = [], { g = 0.085, d = 0.06, tone = 0.05, seed = 0, depth = 0.45, sty = STY.plCourse, col = GRANITE, ex = 0 } = {}) {
  const die = a => { const s = Math.sin(a * 127.1 + seed * 31.7) * 43758.5453; return s - Math.floor(s); };
  for (let k = 0; k < n; k++) { const lo = y0 + k * h, hi = lo + h, a = lo + (k ? g / 2 : 0), b = hi - (k < n - 1 ? g / 2 : 0), L = [], o = (k & 1) * 0.71 + seed * 0.37; let u = x0; for (const q of holes.filter(q => k >= q.k0 && k < q.k1).sort((p, q) => p.x - q.x)) { if (q.x - q.w / 2 > u + 1e-3) L.push([u, q.x - q.w / 2]); u = q.x + q.w / 2; } if (u < x1 - 1e-3) L.push([u, x1]);
    for (const [p, q] of L) { G.use(shade(col, 1 - tone * die(k)), { sty, ex }); G.quad8(p, a, z, q, a, z, q, b, z, p, b, z, p + o, a, q + o, a, q + o, b, p + o, b); if (k) { G.use(shade(col, 0.7), { sty, ex }); G.quad(p, lo, z - d, q, lo, z - d, q, a, z, p, a, z); } if (k < n - 1) { G.use(shade(col, 0.8), { sty, ex }); G.quad(p, b, z, q, b, z, q, hi, z - d, p, hi, z - d); }
      G.use(col, { sty, ex }); if (q < x1 - 1e-3) G.quad(q, lo, z, q, lo, z - depth, q, hi, z - depth, q, hi, z); if (p > x0 + 1e-3) G.quad(p, lo, z - depth, p, lo, z, p, hi, z, p, hi, z - depth); } }
}
