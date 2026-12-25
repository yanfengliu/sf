// Rooflines of the builders' houses between the wars and after (types.js, st.roofs): a strip of tiles or slates that climbs over the parapet, a gable or a hip over the half with the living room. Hardly any of these houses shows the street its flat roof, and no two neighbours the same outline.
// Studied from photographs of the Outer Sunset and Parkside: c72965249, c177617814, c68332860 (data/raw/photos/credits.json).
// st.roofs: { strip: { tile, h below the parapet, d out, up above it, over 'all' | 'half' }, gable: { k 'gable' | 'hip', w share of the front, h, tile, timber, fill } }
import { Face, MAT, bar, clamp, sweep } from './geo.js';
import { shade } from './parts.js';
import { beams } from './fronts.js';

// Where they stand; the detailed house, its light version and the one seen from afar (town/massing.js) all ask here.
// segs: the stretches of the front with its bays, at(s, d) a point of the plan, base the building line, top(a, b) the parapet between two points or null where the roof is not level, start: does the living room lie at the start of the wall?
// → { y, gable: { s0, s1, d, h } | null, lines: [[points of the plan]] } or null
export function roofsOf(st, segs, at, base, top, start) {
  const Z = st.roofs; if (!Z || !segs.length || segs.some(x => x.k === 'side')) return null; const P = Z.strip, C = Z.gable, L = [...segs].sort((a, b) => a.s0 - b.s0), s0 = L[0].s0, s1 = L.at(-1).s1, full = L.filter(x => x.k === 'bay' && x.full !== false), half = full.find(x => x.half), y = top(at(s0 + 0.02), at(s1 - 0.02)); if (y === null || s1 - s0 < 3.6) return null;
  let gable = null; if (C && (half || !full.length)) { const w = half ? half.s1 - half.s0 : clamp(C.w * (s1 - s0), 2.4, 4.8), a = half ? half.s0 : start ? s0 : s1 - w; gable = { s0: a, s1: a + w, d: base + (half ? half.d : 0), h: Math.min(C.h, w * 0.52) }; }
  const lines = []; if (P) { let run = []; const add = p => { const q = run.at(-1); if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05) run.push(p); }, cut = () => { if (run.length > 1) lines.push(run); run = []; };
    for (const x of L) { if (gable && x === half || P.over === 'half' && half && x !== half) { cut(); continue; } if (x.k === 'bay') { if (x.full !== false) x.p.forEach(add); else { add(at(x.s0)); add(at(x.s1)); } continue; }
      if (gable && !half) { if (gable.s0 - x.s0 > 0.4) { add(at(x.s0)); add(at(Math.min(x.s1, gable.s0))); } cut(); if (x.s1 - gable.s1 > 0.4) { add(at(Math.max(x.s0, gable.s1))); add(at(x.s1)); } } else { add(at(x.s0)); add(at(x.s1)); } } cut(); }
  return { y, gable, lines };
}
// The strip in profile: how far below the parapet it begins (as low as the windows allow), how far out, how far back its ridge lies and how high.
export const slopeOf = (P, room, par) => { const h = clamp(Math.min(P.h + Math.max(0, par - 0.4), room), 0, 1.7), d = P.d * clamp(h / P.h, 0.5, 1.15), up = Math.max(0.12, Math.min(P.up, 1.15 - par)), m = (h + 0.06) / (d - 0.03); return { h, d, up, m, back: (up - 0.06) / m - 0.03 }; };

const xz = (F, s, d) => { const p = F.p(s, 0, d); return [p[0], p[2]]; };
const side = (F, s, pts, k) => F.g.poly(pts.map(([d, y]) => F.p(s, y, d)), [F.t[0] * k, 0, F.t[1] * k], (q, i) => [pts[i][0], pts[i][1], 1.5, 2]);

export function strip(K, line, y, P, S) {
  const { g, st, lod, sd } = K, { h, d, up, back } = S, col = P.tile ? st.tileCol : st.roofCol ?? [88, 84, 80], o = { y, ends: false }; if (h < 0.22) return;
  g.pen(P.tile ? MAT.ROOF_TILE : MAT.ROOF_SHINGLE, col, sd, P.tile && !lod ? 0 : 2, 0); sweep(g, line, [[d, -h], [-back, up]], o);
  g.pen(MAT.TRIM, shade(st.trimCol, 0.88), sd, 0); sweep(g, line, lod > 1 ? [[0, -h - 0.05], [d, -h - 0.07], [d, -h + 0.02]] : [[0, -h - 0.05], [d - 0.03, -h - 0.07], [d + 0.01, -h - 0.07], [d + 0.01, -h + 0.03]], o);
  if (P.tile) { g.pen(MAT.ROOF_TILE, col, 4, 1); sweep(g, line, lod ? [[-back + 0.04, up - 0.02], [-back - 0.05, up + 0.09], [-back - 0.14, up - 0.02]] : [[-back + 0.07, up - 0.05], [-back + 0.03, up + 0.06], [-back - 0.05, up + 0.1], [-back - 0.13, up + 0.06], [-back - 0.17, up - 0.05]], o); }
  g.pen(MAT.STUCCO, shade(st.sideCol, 0.95), sd, 1); sweep(g, line, [[-back, up], [-back - 0.12, up], [-back - 0.12, -0.45]], o);
  for (const [i, j, k] of [[0, 1, -1], [line.length - 1, line.length - 2, 1]]) { const f = k < 0 ? new Face(g, line[i], line[j]) : new Face(g, line[j], line[i]), s = k < 0 ? 0 : f.L; g.pen(st.wallMat, st.wallCol, sd, st.board || 1); side(f, s, [[0, y - h - 0.05], [d, y - h - 0.05], [0, y + 0.01]], k); side(f, s, [[0, y - 0.45], [0, y + 0.01], [-back, y + up - 0.02], [-back - 0.12, y + up - 0.02], [-back - 0.12, y - 0.45]], k); }
  if (!lod && P.tile) for (let i = 0; i + 1 < line.length; i++) { const f = new Face(g, line[i], line[i + 1]), n = Math.floor(f.L / 0.21); for (let q = 0; q < n; q++) { const s = (q + 0.5) * f.L / n; g.pen(MAT.ROOF_TILE, shade(col, 0.86 + ((q * 37 + sd) % 17) / 17 * 0.26), 4, 1); bar(g, f.p(s, y - h + 0.01, d + 0.02), f.p(s, y + up + 0.03, -back + 0.01), 0.06, 6); } }
}

// A gable or a hip from a to b, its foot at height y. How far it runs back over the flat roof grows with its height.
export function gable(K, a, b, y, C, h) {
  const { g, st, lod, sd } = K, F = new Face(g, a, b), L = F.L, c = L / 2, e = 0.24, mat = C.tile ? MAT.ROOF_TILE : MAT.ROOF_SHINGLE, col = C.tile ? st.tileCol : st.roofCol ?? [88, 84, 80], roof = () => g.pen(mat, col, sd, 2, 0), P = (s, v, d) => F.p(s, y + v, d);
  if (C.k === 'hip') { // three slopes to one point, closed behind
    const w = c + e, m = h / w, z = e - w; roof(); for (const [p, q, n] of [[[-e, e], [L + e, e], [F.n[0] * m, 1, F.n[1] * m]], [[-e, z], [-e, e], [-F.t[0] * m, 1, -F.t[1] * m]], [[L + e, e], [L + e, z], [F.t[0] * m, 1, F.t[1] * m]]]) { const l = Math.hypot(1, m), l2 = Math.hypot(q[0] - p[0], q[1] - p[1]), t = p[0] === q[0] ? Math.abs((p[1] === e ? 0 : w)) : w; g.poly([P(p[0], 0.05, p[1]), P(q[0], 0.05, q[1]), P(c, h + 0.05, z)], n.map(v => v / l), (_, i) => [i === 2 ? t : i * l2, i === 2 ? w * l : 0, 0, 0]); }
    g.pen(MAT.STUCCO, shade(st.sideCol, 0.95), sd, 1); g.poly([P(-e, 0, z), P(L + e, 0, z), P(c, h, z)], [-F.n[0], 0, -F.n[1]]); g.pen(MAT.TRIM, st.trimCol, sd, 0); F.box(-e, L + e, y - 0.13, y + 0.05, -0.02, e, lod > 1 ? 'FB' : 'FLRB'); return;
  }
  const w = c + 0.14, l = Math.hypot(w, h), z = -Math.min(2.2, 0.7 + h * 0.8), fill = C.fill && !C.timber, wall = fill ? MAT.SIDING : st.wallMat; g.pen(wall, st.wallCol, sd, fill ? 1 : st.board || 1);
  const tri = [[0, y - 0.05], [L, y - 0.05], [L, y], [c, y + h], [0, y]]; g.poly(tri.map(([s, q]) => F.p(s, q, 0.012)), F.out, (q, i) => [tri[i][0] + F.s0, tri[i][1], 1.5, 1]);
  g.pen(MAT.STUCCO, shade(st.sideCol, 0.95), sd, 1); g.poly([P(0, 0, z), P(L, 0, z), P(c, h, z)], [-F.n[0], 0, -F.n[1]]); for (const [s, k] of [[0, -1], [L, 1]]) g.quad(P(s, -0.4, z), P(s, -0.4, 0), P(s, 0.02, 0), P(s, 0.02, z), [F.t[0] * k, 0, F.t[1] * k]);
  for (const k of [-1, 1]) { const n = [F.t[0] * k * h / l, w / l, F.t[1] * k * h / l], s = c + k * w, v = -h * 0.14 / c; roof(); g.quad(P(s, v + 0.08, z), P(c, h + 0.08, z), P(c, h + 0.08, e), P(s, v + 0.08, e), n, [[0, 0, 0, 0], [0, l, 0, 0], [e - z, l, 0, 0], [e - z, 0, 0, 0]]); g.pen(MAT.TRIM, C.timber ? st.timber : st.trimCol, sd, 0); g.quad(P(s, v - 0.12, e), P(c, h - 0.13, e), P(c, h + 0.08, e), P(s, v + 0.08, e), F.out); if (lod < 2) g.quad(P(s, v - 0.1, 0), P(c, h - 0.11, 0), P(c, h - 0.13, e), P(s, v - 0.12, e), [-n[0], -n[1], -n[2]]); g.quad(P(s, v - 0.12, z), P(s, v - 0.12, e), P(s, v + 0.08, e), P(s, v + 0.08, z), [F.t[0] * k, 0, F.t[1] * k]);
    if (!lod && C.tile) { const N = Math.floor((e - z) / 0.21); for (let q = 0; q < N; q++) { const d = z + (q + 0.5) * (e - z) / N; g.pen(MAT.ROOF_TILE, shade(col, 0.86 + ((q * 37 + sd * (k + 2)) % 17) / 17 * 0.26), 4, 1); bar(g, P(s, v + 0.1, d), P(c, h + 0.1, d), 0.06, 6); } } }
  if (C.tile) { g.pen(MAT.ROOF_TILE, col, 4, 1); bar(g, P(c, h + 0.12, z), P(c, h + 0.12, e + 0.02), 0.085, lod ? 4 : 6); }
  if (lod > 1) return; if (C.timber) { beams(K, F, [[0, y], [c, y + h], [L, y]], y, 0.012); return; } if (h < 0.85) return;
  // what airs the attic: three clay pipes or a small louvre
  if (C.tile && C.vent) { for (const [q, v] of [[-0.17, 0], [0.17, 0], [0, 0.27]]) { const s = c + q, t = y + h * 0.36 + v, ring = (r, d) => Array.from({ length: 8 }, (_, i) => F.p(s + Math.cos(i * Math.PI / 4) * r, t + Math.sin(i * Math.PI / 4) * r, d)); g.pen(MAT.ROOF_TILE, st.tileCol, 4, 1); g.poly(ring(0.105, 0.02), F.out); g.pen(MAT.DARK, [22, 20, 18], sd); g.poly(ring(0.075, 0.026), F.out); } }
  else { const s = 0.2, t = y + h * 0.3; g.pen(MAT.GARAGE, st.trimCol, sd, 1); F.front(c - s, c + s, t, t + h * 0.32, 0.02, (q, v) => [q - c, v - t - h * 0.16, s, h * 0.16]); g.pen(MAT.TRIM, st.trimCol, sd); for (const [p, q, v, r] of [[c - s - 0.07, c - s, t, t + h * 0.32], [c + s, c + s + 0.07, t, t + h * 0.32], [c - s - 0.07, c + s + 0.07, t + h * 0.32, t + h * 0.32 + 0.08], [c - s - 0.1, c + s + 0.1, t - 0.07, t]]) F.box(p, q, v, r, 0, 0.035, lod ? 'F' : 'FLRTB'); }
}
