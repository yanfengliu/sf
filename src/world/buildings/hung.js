// What hangs on an old front and stands on its sills, close to the eye only (62 m): cables in a bundle from clip to clip, with a loose end into a window; the iron bracket of a sign that is gone; pots with plants. fitFront() in fixtures.js calls it last, with a chance of its own, so that everything else stays where it was. Shares are estimates from photographs of Grant Avenue, Stockton Street and Ross Alley: in Chinatown nearly every old front carries cables and one window in four has something growing on its sill.
import { MAT, bar, clamp, rng } from './geo.js';
import { shade } from './parts.js';

const CABLE = [[34, 34, 36], [34, 34, 36], [70, 70, 70], [176, 174, 166], [150, 146, 136]], CLAY = [[166, 92, 62], [176, 106, 76], [150, 82, 58], [58, 92, 88], [66, 88, 128], [204, 200, 188], [112, 76, 50]], GREEN = [[66, 92, 42], [92, 110, 56], [58, 84, 60], [112, 122, 64]], PETAL = [[186, 34, 44], [204, 84, 110], [214, 208, 196], [216, 150, 40]];

// Cables side by side along the points [s, y], held by a clip every half metre; between two clips a cable runs straight, but none lies quite true. r: radii of the cables, the uppermost first.
function bundle(F, pts, r, col, sd, R) {
  const g = F.g, high = r.reduce((s, v) => s + 2 * v + 0.003, 0), d = 2 * Math.max(...r) + 0.007; for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / (0.48 + 0.2 * R()))), flat = Math.abs(b[0] - a[0]) > 0.7 * L, at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], P = (k, o, q) => { const [s, y] = at(k); return flat ? F.p(s, y + o, q) : F.p(s + o, y, q); };
    let off = high / 2; for (let q = 0; q < r.length; q++) { off -= r[q]; g.pen(MAT.METAL, col[q], sd); let was = P(0, off, r[q] + 0.004); for (let k = 1; k <= n; k++) { const next = P(k, off + (k < n ? (R() - 0.6) * 0.006 : 0), r[q] + 0.004); bar(g, was, next, r[q], r[q] > 0.005 ? 5 : 4); was = next; } off -= r[q] + 0.003; }
    g.pen(MAT.METAL, [128, 126, 120], sd); for (let k = i ? 1 : 0; k <= n; k++) { const [s, y] = at(k), h = high / 2 + 0.012; if (flat) F.box(s - 0.007, s + 0.007, y - h, y + h, 0, d, 'FLR'); else F.box(s - h, s + h, y - 0.007, y + 0.007, 0, d, 'FTB'); }
  }
}

// A pot on a sill at s, y with its middle d before the wall; what grows in it is a tuft of blades or a small bush, now and then in flower.
function pot(F, s, y, d, r, R, sd) {
  const g = F.g, h = r * (1.45 + 0.6 * R()), col = CLAY[Math.floor(R() * CLAY.length)], n = 9, at = (a, q, v) => F.p(s + Math.cos(a) * q, v, d + Math.sin(a) * q), out = (a, up = 0) => [F.t[0] * Math.cos(a) + F.n[0] * Math.sin(a), up, F.t[1] * Math.cos(a) + F.n[1] * Math.sin(a)];
  const band = (q0, q1, y0, y1, up) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; g.quad(at(b, q0, y0), at(a, q0, y0), at(a, q1, y1), at(b, q1, y1), out((a + b) / 2, up)); } };
  g.pen(MAT.STUCCO, col, sd); band(r * 0.70, r * 0.92, y, y + h * 0.80, -0.15); g.c = shade(col, 1.06); band(r * 1.04, r * 1.06, y + h * 0.80, y + h, 0); band(r * 1.06, r * 0.88, y + h, y + h, 6); g.pen(MAT.DARK, [58, 46, 36], sd); g.poly(Array.from({ length: n }, (_, i) => at(-i / n * 6.2832, r * 0.89, y + h - 0.008)), [0, 1, 0]);
  const top = y + h - 0.01, tone = GREEN[Math.floor(R() * GREEN.length)], blades = R() < 0.42, tall = 0.08 + 0.17 * R(), wide = r * (1.1 + 0.7 * R()), bloom = !blades && R() < 0.45 ? PETAL[Math.floor(R() * PETAL.length)] : null;
  for (let i = 0, m = blades ? 14 : 28; i < m; i++) {
    const t = R() * 6.2832, f = 0.72 + 0.56 * R(), c = Math.cos(t), e = Math.sin(t), pet = bloom && i > m - 8; g.pen(MAT.LEAF, (pet ? bloom : tone).map(q => clamp(q * f, 0, 255)), sd);
    if (blades) { const l = tall * (0.8 + 0.9 * R()), lift = 0.45 + 0.95 * R(), a = Math.cos(lift) * l, b = Math.sin(lift) * l, w = 0.005 + 0.004 * R(), p = (k, q) => F.p(s + c * a * k - e * w * q, top + b * k - 0.22 * l * k * k, d + e * a * k + c * w * q), N = [-c * Math.sin(lift), Math.cos(lift) + 0.2, -e * Math.sin(lift)], nn = [F.t[0] * N[0] + F.n[0] * N[2], N[1], F.t[1] * N[0] + F.n[1] * N[2]]; g.quad(p(0, -1), p(0, 1), p(0.6, 0.85), p(0.6, -0.85), nn); g.quad(p(0.6, -0.85), p(0.6, 0.85), p(1, 0.08), p(1, -0.08), nn); continue; }
    const up = pet ? 0.5 + 0.9 * R() : Math.asin(R() * 1.15 - 0.15), k = pet ? 1.05 : 0.55 + 0.5 * Math.cbrt(R()), q = [s + c * Math.cos(up) * wide * k, top + tall * 0.42 + Math.sin(up) * tall * 0.6 * k, d + e * Math.cos(up) * wide * k], a = R() * 6.2832, b = (R() - 0.5) * 1.3, l = pet ? 0.011 : 0.014 + 0.016 * R(), v = [Math.cos(a) * Math.cos(b) * l, Math.sin(b) * l, Math.sin(a) * Math.cos(b) * l], w = [-Math.sin(a) * l * 0.55, (R() - 0.5) * l * 0.6, Math.cos(a) * l * 0.55], P = (x, z) => F.p(q[0] + v[0] * x + w[0] * z, q[1] + v[1] * x + w[1] * z, q[2] + v[2] * x + w[2] * z); g.quad(P(-1, 0), P(0, 1), P(1, 0), P(0, -1), [out(t)[0] * 0.8, 0.6 + up * 0.5, out(t)[2] * 0.8]);
  }
  if (!blades) { g.pen(MAT.LEAF, shade(tone, 0.6), sd); bar(g, F.p(s, top - 0.01, d), F.p(s + 0.01, top + tall * 0.6, d + 0.005), 0.004, 3); }
}

// w: as for fitFront() in fixtures.js, with china: a house in Chinatown, depth: how deep its panes lie in the wall. solid: openings and bays, free(s0, s1, y0, y1): nothing is there.
export function hang(F, w, solid, free) {
  if (w.lod) return; const { L, lo, top, belt, holes, seed } = w, R = rng(seed * 1931 + Math.round(L * 13)), sd = seed & 255, old = w.kind !== 'modern' && w.year < 1975, wins = holes.filter(h => !h.t && h.y0 > belt - 0.05 && h.y0 > Math.max(lo(h.s0), lo(h.s1)) + 2.2 && h.s1 - h.s0 > 0.55 && h.s1 - h.s0 < 2.6); if (!old || L < 3) return;
  // cables: along the front over the heads of one row of windows, from one end; the last piece goes down beside a window and in
  const rows = [...new Set(wins.map(h => Math.round(h.y1 * 20) / 20))].sort((a, b) => a - b); if (rows.length && R() < (w.china ? 0.88 : 0.30)) {
    const west = R() < 0.5, k = 1 + (R() < (w.china ? 0.8 : 0.35)) + (R() < (w.china ? 0.45 : 0.1)), r = Array.from({ length: k }, () => [0.0045, 0.006, 0.0085][Math.floor(R() * 3)]), col = r.map(() => CABLE[Math.floor(R() * CABLE.length)]), all = R(); for (const row of rows.slice(0, w.china ? 2 : 1)) for (const over of [0.24, 0.33, 0.45]) {
      const y = row + over + 0.05 * R(), a = west ? 0.12 : L - 0.12, way = west ? 1 : -1, reach = Math.min(L - 0.24, (0.45 + 0.75 * all) * L); let e = a; while (Math.abs(e + way * 0.15 - a) <= reach && free(Math.min(e, e + way * 0.15), Math.max(e, e + way * 0.15), y - 0.05, y + 0.05)) e += way * 0.15; if (Math.abs(e - a) < 1.6 || y > top(e) - 0.35) continue;
      const near = wins.filter(h => Math.abs(h.y1 - row) < 0.06 && (way > 0 ? h.s1 < e : h.s0 > e)).sort((p, q) => way * (q.s0 - p.s0))[0], pts = [[a, y]]; if (near) { const s = way > 0 ? near.s1 + 0.17 : near.s0 - 0.17, foot = near.y1 - 0.3 - 0.4 * R(); if (free(s - 0.04, s + 0.04, foot - 0.05, y - 0.03)) { pts.push([s, y], [s, foot]); } else pts.push([e, y]); } else pts.push([e, y]);
      bundle(F, pts, r, col, sd, R); if (pts.length > 2) { const [s, yy] = pts[2], into = (way > 0 ? near.s1 : near.s0) - way * 0.02; F.g.pen(MAT.METAL, col[0], sd); let p = F.p(s, yy, 0.012); for (const q of [F.p(s, yy - 0.05, 0.02), F.p(s - way * 0.05, yy - 0.075, 0.03), F.p(s - way * 0.10, yy - 0.05, 0.028), F.p(into, yy - 0.02, -0.03)]) { bar(F.g, p, q, r[0], 5); p = q; } } break;
    }
  }
  // the bracket of a sign that is gone: a plate with four bolts, an arm, a strut under it and a rusty wire
  if (w.sells && belt - lo(L / 2) > 2.6 && R() < (w.china ? 0.42 : 0.14)) { const s = clamp(L * (0.12 + 0.76 * R()), 0.4, L - 0.4), y = belt + 0.35 + 0.5 * R(), g = F.g, l = 0.55 + 0.5 * R(), rust = [[92, 62, 46], [70, 66, 62], [52, 60, 56]][Math.floor(R() * 3)]; if (free(s - 0.12, s + 0.12, y - 0.4, y + 0.5) && y + 0.6 < top(s)) {
    g.pen(MAT.METAL, rust, sd); F.box(s - 0.045, s + 0.045, y - 0.26, y + 0.08, 0, 0.008); bar(g, F.p(s, y, 0.008), F.p(s, y, l), 0.014, 6); bar(g, F.p(s, y - 0.22, 0.008), F.p(s, y - 0.01, l * 0.55), 0.010, 5); for (const q of [0.45, 0.92]) { bar(g, F.p(s, y - 0.012, l * q), F.p(s, y - 0.075, l * q), 0.006, 4); } bar(g, F.p(s, y, l * 0.96), F.p(s, y + 0.42, 0.006), 0.0025, 3); g.c = shade(rust, 0.7); for (const [i, j] of [[-0.028, 0.055], [0.028, 0.055], [-0.028, -0.235], [0.028, -0.235]]) F.box(s + i - 0.009, s + i + 0.009, y + j - 0.009, y + j + 0.009, 0.008, 0.017, 'FLRTB');
  } }
  // pots on the sills
  const share = w.china ? 0.24 : w.kind === 'marina' ? 0.06 : 0.09, deep = Math.min(w.depth ?? 0.08, 0.14); for (const h of wins) { if (R() > share) { R(); continue; } let s = h.s0 + 0.10 + 0.25 * R() * (h.s1 - h.s0); for (let i = 0, n = 1 + Math.floor(R() * 3.2); i < n; i++) { const r = Math.min(0.044 + 0.026 * R(), (deep + 0.045) / 2); if (s + r > h.s1 - 0.05) break; pot(F, s, h.y0 + 0.007, 0.046 - r * 0.96 + 0.01 * R(), r, R, sd); s += 2 * r + 0.03 + 0.22 * R(); } }
}
