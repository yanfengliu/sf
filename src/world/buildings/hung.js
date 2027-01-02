// What hangs on an old front and stands on its sills, close to the eye only (62 m): the downpipe beside a pier; cables in a bundle from clip to clip, with a loose end into a window; the iron bracket of a sign that is gone; pots with plants; washing on a rod before a window. fitFront() in fixtures.js calls it last, with a chance of its own, so that everything else stays where it was. Shares are estimates from photographs of Grant Avenue, Stockton Street and Ross Alley: in Chinatown nearly every old front carries cables and one window in four has something growing on its sill, one in fifteen something drying before it.
import { MAT, bar, clamp, rng } from './geo.js';
import { shade } from './parts.js';

export const POT = 9; // second byte of the clay of a pot: no wall, so walls/cut.js leaves it alone
const CABLE = [[34, 34, 36], [34, 34, 36], [70, 70, 70], [176, 174, 166], [150, 146, 136]], CLAY = [[166, 92, 62], [176, 106, 76], [150, 82, 58], [58, 92, 88], [66, 88, 128], [204, 200, 188], [112, 76, 50]], GREEN = [[66, 92, 42], [92, 110, 56], [58, 84, 60], [112, 122, 64]], PETAL = [[186, 34, 44], [204, 84, 110], [214, 208, 196], [216, 150, 40]], DYED = [[214, 212, 204], [214, 212, 204], [164, 186, 202], [46, 54, 80], [146, 46, 48], [202, 158, 160], [92, 96, 100], [220, 200, 146], [72, 98, 86], [40, 40, 44]];

// How far a place on the front stands before its wall: piers are thick.
const proud = (piers, s) => piers.find(p => s > p[0] && s < p[1])?.[2] ?? 0;
// Draws a piece that reaches from a to b on the wall, or on the face of the pier it falls on; false where it would lie across the edge of one.
export function stand(F, piers, a, b, draw) { let d = 0; for (const [p, q, k] of piers ?? []) if (b > p && a < q) { if (a < p || b > q) return false; d = k; } F.d0 += d; draw(); F.d0 -= d; return true; }
// Cables side by side along the points [s, y], held by a clip every half metre; between two clips a cable runs straight, but none lies quite true. r: radii of the cables, the uppermost first. piers: [from, to, how thick], a level bundle goes round them.
function bundle(F, pts, r, col, sd, R, piers) {
  const g = F.g, high = r.reduce((s, v) => s + 2 * v + 0.003, 0), d = 2 * Math.max(...r) + 0.007; const legs = []; for (let i = 0; i + 1 < pts.length; i++) { // cut where a pier begins or ends
    const [a, b] = [pts[i], pts[i + 1]]; if (Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1])) { legs.push([a, b, proud(piers, a[0])]); continue; } const way = Math.sign(b[0] - a[0]), cut = piers.flatMap(p => [p[0], p[1]]).filter(s => (s - a[0]) * way > 0.02 && (b[0] - s) * way > 0.02).sort((p, q) => (p - q) * way), S = [a[0], ...cut, b[0]]; for (let k = 0; k + 1 < S.length; k++) legs.push([[S[k], a[1]], [S[k + 1], a[1]], proud(piers, (S[k] + S[k + 1]) / 2)]);
  }
  for (let i = 0; i < legs.length; i++) {
    const [a, b, out] = legs[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / (0.48 + 0.2 * R()))), flat = Math.abs(b[0] - a[0]) > 0.7 * L, turns = flat && legs[i + 1]?.[2] !== undefined && legs[i + 1][2] !== out ? legs[i + 1][2] : null, at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], P = (k, o, q) => { const [s, y] = at(k); return flat ? F.p(s, y + o, out + q) : F.p(s + o, y, out + q); };
    let off = high / 2; for (let q = 0; q < r.length; q++) { off -= r[q]; g.pen(MAT.METAL, col[q], sd); let was = P(0, off, r[q] + 0.004); for (let k = 1; k <= n; k++) { const next = P(k, off + (k < n ? (R() - 0.6) * 0.006 : 0), r[q] + 0.004); bar(g, was, next, r[q], r[q] > 0.005 ? 5 : 4); was = next; } if (turns !== null) bar(g, was, F.p(b[0], b[1] + off, turns + r[q] + 0.004), r[q], r[q] > 0.005 ? 5 : 4); off -= r[q] + 0.003; }
    g.pen(MAT.METAL, [128, 126, 120], sd); for (let k = i ? 1 : 0; k <= n; k++) { if (n > 1 && legs.length > pts.length && (k === n && turns !== null)) continue; const [s, y] = at(k), h = high / 2 + 0.012; if (flat) F.box(s - 0.007, s + 0.007, y - h, y + h, out, out + d, 'FLR'); else F.box(s - h, s + h, y - 0.007, y + 0.007, out, out + d, 'FTB'); }
  }
}

// A pot on a sill at s, y with its middle d before the wall; what grows in it is a tuft of blades or a small bush, now and then in flower.
function pot(F, s, y, d, r, R, sd) {
  const g = F.g, h = r * (1.45 + 0.6 * R()), col = CLAY[Math.floor(R() * CLAY.length)], n = 12, at = (a, q, v) => F.p(s + Math.cos(a) * q, v, d + Math.sin(a) * q), unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, out = (a, up = 0) => unit([F.t[0] * Math.cos(a) + F.n[0] * Math.sin(a), up, F.t[1] * Math.cos(a) + F.n[1] * Math.sin(a)]);
  const band = (q0, q1, y0, y1, up) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; g.quad(at(b, q0, y0), at(a, q0, y0), at(a, q1, y1), at(b, q1, y1), out((a + b) / 2, up)); const [m, o] = [out(b, up), out(a, up)]; g.bend(m, o, o, m); } };
  g.pen(MAT.STUCCO, col, sd, POT); band(r * 0.70, r * 0.92, y, y + h * 0.80, -0.15); g.c = shade(col, 1.06); band(r * 1.04, r * 1.06, y + h * 0.80, y + h, 0); band(r * 1.06, r * 0.88, y + h, y + h, 6); g.pen(MAT.DARK, [58, 46, 36], sd); g.poly(Array.from({ length: n }, (_, i) => at(-i / n * 6.2832, r * 0.89, y + h - 0.008)), [0, 1, 0]);
  const top = y + h - 0.01, tone = GREEN[Math.floor(R() * GREEN.length)], blades = R() < 0.42, tall = 0.08 + 0.17 * R(), wide = r * (1.1 + 0.7 * R()), bloom = !blades && R() < 0.45 ? PETAL[Math.floor(R() * PETAL.length)] : null;
  if (blades) for (let i = 0; i < 14; i++) {
    const t = R() * 6.2832, f = 0.72 + 0.56 * R(), c = Math.cos(t), e = Math.sin(t); g.pen(MAT.LEAF, tone.map(q => clamp(q * f, 0, 255)), sd);
    const l = tall * (0.8 + 0.9 * R()), lift = 0.45 + 0.95 * R(), a = Math.cos(lift) * l, b = Math.sin(lift) * l, w = 0.005 + 0.004 * R(), p = (k, q) => F.p(s + c * a * k - e * w * q, top + b * k - 0.22 * l * k * k, d + e * a * k + c * w * q), N = [-c * Math.sin(lift), Math.cos(lift) + 0.2, -e * Math.sin(lift)], nn = unit([F.t[0] * N[0] + F.n[0] * N[2], N[1], F.t[1] * N[0] + F.n[1] * N[2]]), back = nn.map(v => -v); for (const m of [nn, back]) { g.quad(p(0, -1), p(0, 1), p(0.6, 0.85), p(0.6, -0.85), m); g.quad(p(0.6, -0.85), p(0.6, 0.85), p(1, 0.08), p(1, -0.08), m); }
  } else for (let i = 0, n = 4 + Math.floor(R() * 2); i < n; i++) { // stems, the first one upright, with leaves in turn along them; both sides of a leaf, for one looks up at most of them
    const t = (i + 0.7 * R()) / n * 6.2832, far = (i ? 0.5 + 0.5 * R() : 0.12) * wide, high = tall * (i ? 0.55 + 0.35 * R() : 1), c = Math.cos(t), e = Math.sin(t), P = k => [s + c * far * k ** 1.5, top + high * k, d + e * far * k ** 1.5], leaf = (q, a, b, l, w, col, sag = 0.12) => { // from q on, a: which way, b: how steep, l long, w wide
      const u = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], v = [-Math.sin(a), 0, Math.cos(a)], n = [-Math.cos(a) * Math.sin(b), Math.cos(b), -Math.sin(a) * Math.sin(b)], C = (x, y, z) => F.p(q[0] + u[0] * x + v[0] * y + n[0] * z, q[1] + u[1] * x + v[1] * y + n[1] * z, q[2] + u[2] * x + v[2] * y + n[2] * z), to = m => unit([F.t[0] * m[0] + F.n[0] * m[2], m[1], F.t[1] * m[0] + F.n[1] * m[2]]), N = to(n), A = to(n.map((x, i) => x + 0.55 * v[i])), B = to(n.map((x, i) => x - 0.55 * v[i])), K = [C(0, 0, 0), C(l * 0.45, w, -l * 0.04), C(l, 0, -l * sag), C(l * 0.45, -w, -l * 0.04)]; g.pen(MAT.LEAF, col, sd); g.quad(...K, N); g.bend(N, A, N, B); g.quad(K[0], K[3], K[2], K[1], N.map(x => -x)); }; // one hue, lighter and darker
    g.pen(MAT.LEAF, shade(tone, 0.62), sd); bar(g, F.p(...P(0)), F.p(...P(0.55)), 0.0024, 3); bar(g, F.p(...P(0.55)), F.p(...P(1)), 0.0018, 3); const m = i ? 4 : 6; for (let j = 0; j < m; j++) { const k = 0.3 + 0.7 * (j + 0.5 * R()) / m, f = 0.68 + 0.52 * R(), l = (0.024 + 0.020 * R()) * (1.15 - 0.35 * k); leaf(P(k), t + j * 2.4 + 0.8 * R(), 0.75 - 0.9 * R(), l, l * 0.30, tone.map(q => clamp(q * f, 0, 255))); }
    if (bloom && R() < 0.75) { const q = P(1.03), a0 = R() * 6.2832; for (let j = 0; j < 5; j++) leaf(q, a0 + j * 1.2566, 0.35 + 0.3 * R(), 0.017, 0.0062, shade(bloom, 0.86 + 0.2 * R()), -0.1); leaf([q[0], q[1] + 0.005, q[2]], a0, 0.2, 0.006, 0.003, [196, 150, 40]); }
  }
}

// Washing on a rod before a window: shirts on their hangers with an open neck, towels, trousers, each with folds that grow towards the hem.
function washing(F, h, R, sd) {
  const g = F.g, y = h.y1 - 0.10 - 0.12 * R(), d = 0.15; g.pen(MAT.METAL, R() < 0.6 ? [152, 134, 98] : [132, 134, 134], sd); bar(g, F.p(h.s0 - 0.07, y, d), F.p(h.s1 + 0.07, y, d), 0.009, 5); for (const s of [h.s0 - 0.05, h.s1 + 0.05]) bar(g, F.p(s, y - 0.013, 0), F.p(s, y - 0.013, d + 0.02), 0.006, 4);
  // a cloth w wide and l long, its middle at s, its upper edge edge(-0.5..0.5) below y0; lean: how far its foot swings aside
  const sheet = (s, w, y0, l, col, edge = () => 0, lean = 0, back = 0) => {
    const beat = R() * 6, n = w < 0.2 ? 3 : edge.length ? 9 : 7, m = 4, waves = 5 + 26 * w, I = []; g.pen(MAT.CLOTH, col, sd, 0); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const u = i / n - 0.5, v = j / m, a = beat + u * waves, fold = 0.002 + 0.017 * v, slope = Math.cos(a) * fold * waves / w, k = Math.hypot(1, slope), p = F.p(s + u * w * (1 - 0.05 * v) + lean * v * v * l, y0 - edge(u) * (1 - v) - l * v + 0.012 * Math.sin(u * 7 + beat) * v, d + 0.012 + Math.sin(a) * fold - back);
      I.push(g.v(p[0], p[1], p[2], (F.n[0] - F.t[0] * slope) / k, 0, (F.n[1] - F.t[1] * slope) / k, u * w + 0.26, v * l, 0, 0)); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = I[j * (n + 1) + i], b = I[j * (n + 1) + i + 1], c = I[(j + 1) * (n + 1) + i + 1], e = I[(j + 1) * (n + 1) + i]; g.tri(a, b, c); g.tri(a, c, e); }
  };
  for (let s = h.s0 + 0.03 + 0.12 * R(); ;) {
    const k = R(), col = DYED[Math.floor(R() * DYED.length)], w = k < 0.5 ? 0.38 + 0.10 * R() : k < 0.8 ? 0.26 + 0.22 * R() : 0.33, arm = k < 0.5 ? 0.09 : 0; if (s + w + 2 * arm > h.s1 + 0.02) return; const at = s + arm + w / 2;
    if (k < 0.5) { for (const q of [-1, 1]) sheet(at + q * (w / 2 + 0.005), 0.13, y - 0.125, 0.24 + 0.22 * R(), shade(col, 0.94), u => 0.10 * (0.5 + u * q), q * 0.10); sheet(at, w, y - 0.030, 0.54 + 0.12 * R(), col, u => Math.abs(u) < 0.18 ? 0.02 + 0.062 * (1 - (u / 0.18) ** 2) : 0.02 + 0.26 * (Math.abs(u) - 0.18)); sheet(at, w * 0.34, y - 0.052, 0.09, shade(col, 0.52), () => 0, 0, 0.02); g.pen(MAT.METAL, [96, 98, 100], sd); bar(g, F.p(at, y - 0.05, d + 0.006), F.p(at, y + 0.012, d + 0.006), 0.002, 3); }
    else if (k < 0.8) sheet(at, w, y + 0.010, 0.40 + 0.30 * R(), col); else for (const q of [-1, 1]) sheet(at + q * 0.082, 0.17, y + 0.010, 0.78 + 0.04 * q, shade(col, q > 0 ? 1 : 0.95));
    s += w + 2 * arm + 0.03 + 0.10 * R();
  }
}

// w: as for fitFront() in fixtures.js, with china: a house in Chinatown, depth: how deep its panes lie in the wall. solid: openings and bays, free(s0, s1, y0, y1): nothing is there.
export function hang(F, w, solid, free) {
  if (w.lod) return; const { L, lo, top, belt, holes, seed, piers = [] } = w, R = rng(seed * 2035 + Math.round(L * 13)), sd = seed & 255, old = w.kind !== 'modern' && w.year < 1975, wins = holes.filter(h => !h.t && h.y0 > belt - 0.05 && h.y0 > Math.max(lo(h.s0), lo(h.s1)) + 2.2 && h.s1 - h.s0 > 0.55 && h.s1 - h.s0 < 2.6); if (!old || L < 3) return;
  // on a wide front with piers the rain of the roof comes down in the corner beside one of them: a box at the top that takes it from the gutter behind the parapet, straps, and a bend into the wall above the shop
  if (piers.length > 2 && wins.length) { const D = rng(seed * 1448 + 7), inner = piers.slice(1, -1), g = F.g; if (D() < 0.72) { const p = inner[Math.floor(D() * inner.length)], right = D() < 0.7, r = 0.041, s = right ? p[1] + r + 0.03 : p[0] - r - 0.03, y1 = Math.min(top(s) - 0.45, Math.max(...wins.map(h => h.y1)) + 0.34), y0 = belt + 0.16, col = D() < 0.4 ? shade(w.trim, 0.96) : D() < 0.5 ? [132, 136, 134] : shade(w.wall, 0.86), d = r + 0.022; if (y1 - y0 > 3 && free(s - r - 0.012, s + r + 0.012, y0, y1 + 0.2)) {
    g.pen(MAT.METAL, col, sd); bar(g, F.p(s, y0, d), F.p(s, y1, d), r, 8); bar(g, F.p(s, y0 + 0.02, d), F.p(s, y0 - 0.05, -0.02), r, 8); for (let y = y0 + 0.7; y < y1 - 0.3; y += 1.72) { F.box(s - r - 0.004, s + r + 0.004, y, y + 0.032, 0, d + r + 0.004, 'FLRTB'); F.box(s - r - 0.034, s + r + 0.034, y + 0.002, y + 0.030, 0, 0.006, 'FLRTB'); }
    F.box(s - r - 0.028, s + r + 0.028, y1 - 0.02, y1 + 0.17, 0, d + r + 0.035); F.box(s - r - 0.042, s + r + 0.042, y1 + 0.15, y1 + 0.18, 0, d + r + 0.05); } } }
  // cables: along the front over the heads of one row of windows, from one end; the last piece goes down beside a window and in
  const rows = [...new Set(wins.map(h => Math.round(h.y1 * 20) / 20))].sort((a, b) => a - b); if (rows.length && R() < (w.china ? 0.88 : 0.30)) {
    const west = R() < 0.5, k = 1 + (R() < (w.china ? 0.8 : 0.35)) + (R() < (w.china ? 0.45 : 0.1)), r = Array.from({ length: k }, () => [0.0045, 0.006, 0.0085][Math.floor(R() * 3)]), col = r.map(() => CABLE[Math.floor(R() * CABLE.length)]), all = R(); for (const row of rows.slice(0, w.china ? 2 : 1)) for (const over of [0.24, 0.33, 0.45]) {
      const y = row + over + 0.05 * R(), a = west ? 0.12 : L - 0.12, way = west ? 1 : -1, reach = Math.min(L - 0.24, (0.45 + 0.75 * all) * L); let e = a; while (Math.abs(e + way * 0.15 - a) <= reach && free(Math.min(e, e + way * 0.15), Math.max(e, e + way * 0.15), y - 0.05, y + 0.05)) e += way * 0.15; if (Math.abs(e - a) < 1.6 || y > top(e) - 0.35) continue;
      const near = wins.filter(h => Math.abs(h.y1 - row) < 0.06 && (way > 0 ? h.s1 < e : h.s0 > e)).sort((p, q) => way * (q.s0 - p.s0))[0], pts = [[a, y]]; if (near && !proud(piers, way > 0 ? near.s1 + 0.17 : near.s0 - 0.17)) { const s = way > 0 ? near.s1 + 0.17 : near.s0 - 0.17, foot = near.y1 - 0.3 - 0.4 * R(); if (free(s - 0.04, s + 0.04, foot - 0.05, y - 0.03)) { pts.push([s, y], [s, foot]); } else pts.push([e, y]); } else pts.push([e, y]);
      bundle(F, pts, r, col, sd, R, piers); if (pts.length > 2) { const [s, yy] = pts[2], into = (way > 0 ? near.s1 : near.s0) - way * 0.02; F.g.pen(MAT.METAL, col[0], sd); let p = F.p(s, yy, 0.012); for (const q of [F.p(s, yy - 0.05, 0.02), F.p(s - way * 0.05, yy - 0.075, 0.03), F.p(s - way * 0.10, yy - 0.05, 0.028), F.p(into, yy - 0.02, -0.03)]) { bar(F.g, p, q, r[0], 5); p = q; } } break;
    }
  }
  // the bracket of a sign that is gone: a plate with four bolts, an arm, a strut under it and a rusty wire
  if (w.sells && belt - lo(L / 2) > 2.6 && R() < (w.china ? 0.42 : 0.14)) { const s = clamp(L * (0.12 + 0.76 * R()), 0.4, L - 0.4), y = belt + 0.35 + 0.5 * R(), g = F.g, l = 0.55 + 0.5 * R(), rust = [[92, 62, 46], [70, 66, 62], [52, 60, 56]][Math.floor(R() * 3)]; if (free(s - 0.12, s + 0.12, y - 0.4, y + 0.5) && y + 0.6 < top(s)) stand(F, piers, s - 0.05, s + 0.05, () => {
    g.pen(MAT.METAL, rust, sd); F.box(s - 0.045, s + 0.045, y - 0.26, y + 0.08, 0, 0.008); bar(g, F.p(s, y, 0.008), F.p(s, y, l), 0.014, 6); bar(g, F.p(s, y - 0.22, 0.008), F.p(s, y - 0.01, l * 0.55), 0.010, 5); for (const q of [0.45, 0.92]) { bar(g, F.p(s, y - 0.012, l * q), F.p(s, y - 0.075, l * q), 0.006, 4); } bar(g, F.p(s, y, l * 0.96), F.p(s, y + 0.42, 0.006), 0.0025, 3); g.c = shade(rust, 0.7); for (const [i, j] of [[-0.028, 0.055], [0.028, 0.055], [-0.028, -0.235], [0.028, -0.235]]) F.box(s + i - 0.009, s + i + 0.009, y + j - 0.009, y + j + 0.009, 0.008, 0.017, 'FLRTB');
  }); }
  // pots on the sills
  const share = w.china ? 0.24 : w.kind === 'marina' ? 0.06 : 0.09, deep = Math.min(w.depth ?? 0.08, 0.14); for (const h of wins) { if (R() > share) { R(); continue; } let s = h.s0 + 0.10 + 0.25 * R() * (h.s1 - h.s0); for (let i = 0, n = 1 + Math.floor(R() * 3.2); i < n; i++) { const r = Math.min(0.044 + 0.026 * R(), (deep + 0.045) / 2); if (s + r > h.s1 - 0.05) break; pot(F, s, h.y0 + 0.007, 0.046 - r * 0.96 + 0.01 * R(), r, R, sd); s += 2 * r + 0.03 + 0.22 * R(); } }
  // washing: over the shops of Chinatown, here and there elsewhere
  { const D = rng(seed * 2008 + 5), part = D() < (w.china ? 0.62 : 0.04) ? 0.05 + 0.12 * D() : 0; let most = 4; for (const h of wins) if (D() < part && most && !h.arch && h.s1 - h.s0 > 0.7 && h.y1 - h.y0 > 1.1) { washing(F, h, D, sd); most--; } }
}
