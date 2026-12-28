// What the known kinds of house (types.js) wear on their street side beyond walls and windows: outside stairs and porches, crests on the parapet, strips of roof before it, piers and panels, shutters, a hotel's sign.
// Every part exists at the three levels with the same outline, only the small things drop out. K: { g, st, lod, sd }. F: a wall (geo.js) with s along it, y up and d outwards.
import { Face, MAT, bar, clamp, sweep } from './geo.js';
import { archBand, archFill, balcony, riseOf, shade } from './parts.js';
import { column } from './type/text.js';

const xz = (F, s, d) => { const q = F.p(s, 0, d); return [q[0], q[2]]; };
// A flat shape standing across the wall at s, given as [d, y] corners in order; k: 1 if it is seen from larger s, -1 from smaller.
const cheek = (F, s, pts, k) => F.g.poly(pts.map(([d, y]) => F.p(s, y, d)), [F.t[0] * k, 0, F.t[1] * k], (q, i) => [pts[i][0], pts[i][1], 1.5, 2]);

// ---- stairs before the house, from the sidewalk (d1, height y0) up to the porch (d0, height y1). solid: with plastered walls to hold on to, else a rail on posts. free: which sides stand free, 'L' and 'R'
export const RISER = 0.185, TREAD = 0.27;
export function stairs(K, F, s0, s1, d0, d1, y0, y1, { solid = false, free = 'LR' } = {}) {
  const { g, st, lod, sd } = K, n = Math.max(1, Math.ceil((y1 - y0) / RISER - 0.01)), rise = (y1 - y0) / n, run = (d1 - d0) / n, foot = y0 - 0.6, up = solid ? 0.74 : 0.1, w = solid ? 0.17 : 0.09, l = Math.hypot(rise, run);
  g.pen(MAT.STONE, st.stepCol, sd, 9); g.ao = 0.92; if (lod > 1) g.quad(F.p(s0, y0, d1), F.p(s1, y0, d1), F.p(s1, y1, d0), F.p(s0, y1, d0), [F.n[0] * rise / l, run / l, F.n[1] * rise / l]);
  else for (let i = 0; i < n; i++) F.box(s0, s1, i && free ? y0 + rise * i - 0.01 : foot, y0 + rise * (i + 1), d1 - run * (i + 1), d1 - run * i + (lod ? 0 : 0.015), free ? 'FT' : 'FLRT'); if (lod > 1 && !free) for (const [s, k] of [[s0, -1], [s1, 1]]) cheek(F, s, [[d0, foot], [d1, foot], [d1, y0], [d0, y1]], k); g.ao = 1;
  for (const [s, k] of [[s0, -1], [s1, 1]]) { if (!free.includes(k < 0 ? 'L' : 'R')) continue; const e = s + k * w, top = d => y0 + (y1 - y0) * clamp((d1 - d) / (d1 - d0), 0, 1) + rise * 0.6 + up, D = d1 + 0.03, side = [[d0, foot], [D, foot], [D, top(D)], [d0, top(d0)]];
    g.pen(solid ? MAT.STUCCO : st.baseMat === MAT.BRICK ? MAT.BRICK : st.wallMat, st.wallCol, sd, st.board || 1); cheek(F, e, side, k); if (lod < 2 || solid) cheek(F, s, side, -k); g.pen(solid ? MAT.STUCCO : MAT.TRIM, solid ? shade(st.wallCol, 0.97) : st.trimCol, sd, 0); const a = Math.min(s, e) - 0.015, b = Math.max(s, e) + 0.015, n2 = [F.n[0] * rise / l, run / l, F.n[1] * rise / l];
    g.quad(F.p(a, top(d0) + 0.02, d0), F.p(b, top(d0) + 0.02, d0), F.p(b, top(D) + 0.02, D), F.p(a, top(D) + 0.02, D), n2); F.box(a, b, foot, top(D) + 0.02, D - 0.02, D, 'F');
    if (!solid && lod < 2) { const c = (s + e) / 2, h = 0.86, q = top(d1) + h; g.pen(MAT.TRIM, st.railIron ? st.railCol : st.trimCol, sd, 0); if (st.railIron) bar(g, F.p(c, foot, d1 - 0.05), F.p(c, q, d1 - 0.05), 0.02); else { F.box(c - 0.08, c + 0.08, foot, q + 0.1, d1 - 0.13, d1 + 0.05, 'FLR'); F.box(c - 0.105, c + 0.105, q + 0.1, q + 0.15, d1 - 0.155, d1 + 0.075); } bar(g, F.p(c, q, d1 - 0.05), F.p(c, top(d0) + h, d0), st.railIron ? 0.018 : 0.035); if (!lod) for (let i = 1; i < n * 2; i++) { const d = d1 - 0.05 - (d1 - 0.05 - d0) * i / (n * 2); bar(g, F.p(c, top(d) - 0.02, d), F.p(c, top(d) + h, d), st.railIron ? 0.008 : 0.016); } } }
}

// The upper tread can end well in front of the wall, even when the
// door has no columns or canopy. Continue to the threshold at floor level.
export function landing(K, F, h, p, foot, columns = false) {
  const { g, st, sd, lod } = K, a = h.s0 - 0.30, b = h.s1 + 0.30, y = h.floor;
  if (foot != null) {
    g.pen(st.baseMat, st.baseCol, sd, st.board || 1);
    F.box(a, b, Math.min(y - 0.24, foot), y - 0.12, 0, p - 0.03, 'FLR');
  }
  g.pen(MAT.STONE, st.stepCol, sd, 9);
  F.box(a - 0.03, b + 0.03, y - 0.12, y, 0, p, 'FLRT');
  if (columns || !h.steps || h.steps.y1 - h.steps.y0 <= 0.7) return;
  // Return the low walls or handrails along the two open sides.
  const solid = st.kind !== 'edwardian';
  for (const [s, k] of [[h.s0 - 0.12, -1], [h.s1 + 0.12, 1]]) {
    const m = s + k * (solid ? 0.085 : 0.045);
    if (solid) {
      g.pen(MAT.STUCCO, st.wallCol, sd, st.board || 1);
      F.box(m - 0.085, m + 0.085, y, y + 0.84, 0, p, 'LR');
      g.pen(MAT.TRIM, shade(st.wallCol, 0.97), sd, 0);
      F.box(m - 0.10, m + 0.10, y + 0.84, y + 0.875, 0, p, 'FLRT');
    } else {
      g.pen(st.railIron ? MAT.METAL : MAT.TRIM, st.railIron ? st.railCol : st.trimCol, sd);
      F.box(m - 0.045, m + 0.045, y, y + 0.22, 0, p, 'LRT');
      if (lod > 1) continue;
      const r = st.railIron ? 0.02 : 0.035;
      bar(g, F.p(m, y + 1.07), F.p(m, y + 1.07, p), r);
      for (let d = p - 0.03; d > 0; d -= lod ? p : 0.14) {
        bar(g, F.p(m, y + 0.22, d), F.p(m, y + 1.07, d), d < p - 0.04 ? r * 0.46 : r);
      }
    }
  }
}

// ---- the porch around a door. h: the opening { s0, s1, y1, floor, gnd }; p: how far it stands before the wall
export function portico(K, F, h, p, { pediment = false, foot = null } = {}) {
  const { g, st, lod, sd } = K, a = h.s0 - 0.3, b = h.s1 + 0.3, top = h.y1 + 0.02, S = lod > 1 ? 'FLR' : 'FLRTB', T = st.trimCol;
  if (p > 0.3) landing(K, F, h, p, foot, true);
  const base = Math.min(h.y0, h.gnd - 0.3), high = h.floor - h.gnd > 0.7 || !!h.stair; if (p <= 0.3 && high) { g.pen(st.baseMat, st.baseCol, sd, st.board || 1); for (const s of [h.s0 - 0.15, h.s1 + 0.15]) F.box(s - 0.12, s + 0.12, base, h.floor, 0, 0.07, lod ? 'FT' : 'FLRT'); }
  g.pen(MAT.TRIM, T, sd, 0); for (const s of [h.s0 - 0.15, h.s1 + 0.15]) { F.box(s - 0.09, s + 0.09, p <= 0.3 && !high ? base : h.floor, top, 0, 0.05, lod ? 'F' : 'FLR'); if (p < 0.5) continue; const d = p - 0.15; if (st.square || lod > 1) F.box(s - 0.085, s + 0.085, h.floor, top, d - 0.085, d + 0.085, 'FLR'); else bar(g, F.p(s, h.floor, d), F.p(s, top, d), 0.08, lod ? 6 : 12); if (!lod) for (const [y0, y1, e] of [[h.floor, h.floor + 0.14, 0.115], [top - 0.2, top - 0.14, 0.1], [top - 0.1, top, 0.125]]) F.box(s - e, s + e, y0, y1, d - e, d + e); }
  const d = Math.max(p, 0.1), y1 = top + 0.27; F.box(a, b, top, y1, 0, d, lod > 1 ? 'FLRB' : 'FLRB'); F.box(a - 0.09, b + 0.09, y1, y1 + 0.09, 0, d + 0.1, 'FLRTB'); if (!lod) { F.box(a - 0.03, b + 0.03, top + 0.1, top + 0.125, 0, d + 0.02); for (let s = a + 0.08; s < b - 0.04; s += 0.13) F.box(s, s + 0.065, y1 - 0.075, y1, 0, d + 0.055, 'FLRB'); }
  if (pediment && p > 0.5) { const c = (a + b) / 2, w = (b - a) / 2 + 0.09, r = w * 0.52, y = y1 + 0.09, l = Math.hypot(w, r), e = d + 0.1; g.pen(st.fish ? MAT.SHINGLE : MAT.TRIM, st.fish ? st.accent : T, sd, st.fish ? 5 : 0); g.poly([F.p(c - w, y, d), F.p(c + w, y, d), F.p(c, y + r, d)], F.out, q => [q[0], q[1], 1.5, 2]); for (const k of [-1, 1]) { const n = [F.t[0] * k * r / l, w / l, F.t[1] * k * r / l]; g.pen(MAT.ROOF_SHINGLE, st.roofCol ?? [92, 88, 84], sd, 2); g.quad(F.p(c + k * w, y + 0.07, 0), F.p(c, y + r + 0.07, 0), F.p(c, y + r + 0.07, e), F.p(c + k * w, y + 0.07, e), n); g.pen(MAT.TRIM, T, sd, 0); g.quad(F.p(c + k * w, y - 0.03, e), F.p(c, y + r - 0.04, e), F.p(c, y + r + 0.07, e), F.p(c + k * w, y + 0.07, e), F.out); } }
}
// A small roof on two brackets.
export function hood(K, F, h, flat) {
  const { g, st, lod, sd } = K, a = h.s0 - 0.28, b = h.s1 + 0.28, c = (a + b) / 2, y = h.y1 + 0.12, d = 0.78; g.pen(MAT.TRIM, st.trimCol, sd, 0); if (lod < 2) for (const s of [h.s0 - 0.14, h.s1 + 0.14]) { bar(g, F.p(s, y - 0.55, 0.03), F.p(s, y, d - 0.16), 0.03); F.box(s - 0.035, s + 0.035, y - 0.62, y, 0, 0.05, 'FLR'); }
  if (flat) { F.box(a, b, y, y + 0.12, 0, d, 'FLRTB'); return; } const w = (b - a) / 2, r = w * 0.55, l = Math.hypot(w, r); g.poly([F.p(a, y, d - 0.08), F.p(b, y, d - 0.08), F.p(c, y + r, d - 0.08)], F.out); g.quad(F.p(a, y, 0), F.p(b, y, 0), F.p(b, y, d), F.p(a, y, d), [0, -1, 0]);
  for (const k of [-1, 1]) { const n = [F.t[0] * k * r / l, w / l, F.t[1] * k * r / l], e = c + k * w; g.pen(MAT.ROOF_SHINGLE, st.roofCol ?? [92, 88, 84], sd, 2); g.quad(F.p(e, y + 0.06, 0), F.p(c, y + r + 0.06, 0), F.p(c, y + r + 0.06, d), F.p(e, y + 0.06, d), n); g.pen(MAT.TRIM, st.trimCol, sd, 0); g.quad(F.p(e, y - 0.06, d), F.p(c, y + r - 0.06, d), F.p(c, y + r + 0.06, d), F.p(e, y + 0.06, d), F.out); }
}
// The stone or plaster frame around the door of an apartment house.
export function portal(K, F, h) {
  const { g, st, lod, sd } = K, col = st.baseMat === MAT.STONE ? shade(st.baseCol, 1.04) : st.trimCol, S = lod ? 'FLR' : 'FLRT', w = 0.34, y0 = h.gnd - 0.4, y1 = h.y1; g.pen(st.baseMat === MAT.STONE ? MAT.STONE : MAT.STUCCO, col, sd, 1); for (const [a, b] of [[h.s0 - w, h.s0], [h.s1, h.s1 + w]]) { F.box(a, b, y0, y1, 0, 0.13, S); if (!lod) { F.box(a + 0.07, b - 0.07, h.gnd + 0.45, y1 - 0.2, 0.13, 0.15, 'FLRTB'); F.box(a - 0.03, b + 0.03, y0, h.gnd + 0.24, 0, 0.17); F.box(a - 0.03, b + 0.03, y1 - 0.12, y1, 0, 0.17); } }
  F.box(h.s0 - w - 0.04, h.s1 + w + 0.04, y1, y1 + 0.42, 0, 0.16, 'FLRB'); F.box(h.s0 - w - 0.16, h.s1 + w + 0.16, y1 + 0.42, y1 + 0.54, 0, 0.32); if (!lod) for (let s = h.s0 - w; s < h.s1 + w - 0.05; s += 0.16) F.box(s, s + 0.08, y1 + 0.33, y1 + 0.42, 0.16, 0.24, 'FLRB');
}
// A round or flat arch cut into the top of an opening that is there already, with a moulding round it.
export function archway(K, F, h, how, trim) {
  const { st, lod, sd } = K, up = h.up, wall = { mat: up ? st.wallMat : st.baseMat, col: up ? st.wallCol : st.baseCol, sd, board: st.board }, rise = riseOf(how, h.s1 - h.s0, h.y1 - Math.max(h.y0, h.gnd)); archFill(F, h.s0, h.s1, h.y1, rise, how, wall, lod, { d: lod > 1 ? 0.024 : 0.003, back: 0.34 }); if (trim && lod < 2) { K.g.pen(MAT.TRIM, st.trimCol, sd, 0); archBand(F, h.s0, h.s1, h.y1, rise, how, h.gnd + 0.02, 0.1, 0.035, lod); }
}
// A thin metal roof held by two rods.
export function canopy(K, F, h) { const { g, st, lod, sd } = K, y = h.y1 + 0.1, a = h.s0 - 0.35, b = h.s1 + 0.35, d = 1.0; g.pen(MAT.METAL, st.sash, sd); F.box(a, b, y, y + 0.09, 0, d); if (!lod) for (const s of [a + 0.12, b - 0.12]) bar(g, F.p(s, y + 0.09, d - 0.08), F.p(s, y + 0.72, 0), 0.008); }

// ---- crests: what rises over the line of a parapet, from plan point a to b at height y. back: how far the thing reaches over the roof
const SHAPES = { step: [[0, 0.5], [0.18, 0.5], [0.18, 1], [0.82, 1], [0.82, 0.5], [1, 0.5]], mission: [[0, 0.28], [0.15, 0.28], [0.15, 0.42], [0.27, 0.52], [0.33, 0.7], [0.39, 0.88], [0.5, 1], [0.61, 0.88], [0.67, 0.7], [0.73, 0.52], [0.85, 0.42], [0.85, 0.28], [1, 0.28]] };
const bow = n => [[0, 0.18], [0.07, 0.18], ...Array.from({ length: n + 1 }, (_, i) => [0.07 + 0.86 * i / n, 0.18 + 0.82 * (1 - (2 * i / n - 1) ** 2)]), [0.93, 0.18], [1, 0.18]];
export function crest(K, a, b, y, C, wall) {
  const { g, st, lod, sd } = K, F = new Face(g, a, b), L = F.L, h = C.h, T = st.trimCol; if (C.k === 'gablet') return gablet(K, F, y, C, wall);
  if (C.k === 'baluster') { g.pen(wall.mat === MAT.STONE ? MAT.STONE : MAT.STUCCO, T, sd, 1); const n = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i <= n; i++) { const s = clamp(L * i / n, 0.13, L - 0.13); F.box(s - 0.13, s + 0.13, y, y + h, -0.28, -0.02, lod > 1 ? 'FLR' : 'FLRT'); if (i === n || lod > 1) continue; const e = clamp(L * (i + 1) / n, 0.13, L - 0.13), m = Math.max(2, Math.round((e - s - 0.26) / (lod ? 0.42 : 0.2))); for (let k = 0; k < m; k++) { const x = s + 0.13 + (e - s - 0.26) * (k + 0.5) / m; if (lod) F.box(x - 0.09, x + 0.09, y + 0.1, y + h - 0.12, -0.19, -0.11, 'F'); else { bar(g, F.p(x, y + 0.08, -0.15), F.p(x, y + h * 0.45, -0.15), 0.06, 6); bar(g, F.p(x, y + h * 0.45, -0.15), F.p(x, y + h - 0.12, -0.15), 0.038, 6); } } } if (lod > 1) { g.pen(MAT.BARS, T, sd, 2); F.front(0, L, y + 0.08, y + h - 0.1, -0.15, (s, q) => [s, q - y, h, 0]); g.pen(wall.mat === MAT.STONE ? MAT.STONE : MAT.STUCCO, T, sd, 1); } F.box(0, L, y, y + 0.09, -0.26, -0.03); F.box(0, L, y + h - 0.12, y + h, -0.27, -0.01); return; }
  if (C.k === 'fin') { g.pen(wall.mat, wall.col, sd, wall.board || 1); const c = L / 2, w = Math.min(0.3, L * 0.1); for (const [q, e, d] of [[0, 1, 0.12], [-1.7, 0.72, 0.07], [1.7, 0.72, 0.07], [-3.2, 0.46, 0.04], [3.2, 0.46, 0.04]]) { const s = c + q * w; if (s - w / 2 < 0 || s + w / 2 > L) continue; F.box(s - w / 2, s + w / 2, y - h * 1.6 * e, y + h * e, -0.2, d, lod > 1 ? 'FLR' : 'FLRTB'); } return; }
  const pts = (C.k === 'curve' ? bow(lod > 1 ? 4 : lod ? 8 : 14) : SHAPES[C.k] ?? SHAPES.step).map(([s, e]) => [s * L, y + e * h]), t = 0.22, o = { gnd: y - 4, cap: y + h * 0.5 }; g.pen(wall.mat, wall.col, sd, wall.board || 1); F.wall(0, L, y - 0.06, pts, [], o); const B = new Face(g, xz(F, L, -t), xz(F, 0, -t)); g.pen(MAT.STUCCO, shade(st.sideCol, 0.95), sd, 1); B.wall(0, L, y - 0.06, pts.map(([s, e]) => [L - s, e]).reverse(), [], o);
  g.pen(MAT.TRIM, st.crestTrim ?? T, sd, 0); const lip = lod > 1 ? 0 : 0.05; for (let i = 0; i + 1 < pts.length; i++) { const [p, e] = pts[i], [q, f] = pts[i + 1], dx = q - p, dy = f - e, l = Math.hypot(dx, dy); if (l < 0.01) continue; const n = [-F.t[0] * dy / l, dx / l, -F.t[1] * dy / l]; g.quad(F.p(p, e, lip), F.p(q, f, lip), F.p(q, f, -t - lip * 0.5), F.p(p, e, -t - lip * 0.5), n); if (lip && dx > 0.02) g.quad(F.p(p, e - 0.09, lip), F.p(q, f - 0.09, lip), F.p(q, f, lip), F.p(p, e, lip), F.out); }
}
// A little gable with a roof of its own. C.fill: shingles or timbers in it, C.tile: tiles on it
function gablet(K, F, y, C, wall) {
  const { g, st, lod, sd } = K, L = F.L, c = L / 2, h = Math.min(C.h, L * 0.6), w = c + 0.1, l = Math.hypot(w, h), e = 0.16, z = -Math.min(1.5, 0.5 + h * 0.7), mat = C.fill && !C.timber ? MAT.SHINGLE : wall.mat, col = C.fill && !C.timber ? st.gable?.col ?? shade(wall.col, 0.9) : wall.col;
  g.pen(mat, col, sd, C.fill && !C.timber && st.fish ? 5 : wall.board || 1); const tri = [[0, y - 0.05], [L, y - 0.05], [L, y], [c, y + h], [0, y]]; g.poly(tri.map(([s, q]) => F.p(s, q, 0.012)), F.out, (q, i) => [tri[i][0] + F.s0, tri[i][1], 1.5, 1]);
  g.pen(MAT.STUCCO, shade(st.sideCol, 0.95), sd, 1); g.poly([F.p(0, y, z), F.p(L, y, z), F.p(c, y + h, z)], [-F.n[0], 0, -F.n[1]]);
  for (const k of [-1, 1]) { const n = [F.t[0] * k * h / l, w / l, F.t[1] * k * h / l], s = c + k * w, y0 = y - h * 0.1 / c; g.pen(C.tile ? MAT.ROOF_TILE : MAT.ROOF_SHINGLE, C.tile ? st.tileCol : st.roofCol ?? [92, 88, 84], sd, C.tile ? 4 : 2); g.quad(F.p(s, y0 + 0.07, z), F.p(c, y + h + 0.07, z), F.p(c, y + h + 0.07, e), F.p(s, y0 + 0.07, e), n, [[0, 0, 0, 0], [0, l, 0, 0], [e - z, l, 0, 0], [e - z, 0, 0, 0]]); g.pen(MAT.TRIM, st.trimCol, sd, 0); g.quad(F.p(s, y0 - 0.12, e), F.p(c, y + h - 0.13, e), F.p(c, y + h + 0.07, e), F.p(s, y0 + 0.07, e), F.out); if (lod < 2) g.quad(F.p(s, y0 - 0.1, 0), F.p(c, y + h - 0.11, 0), F.p(c, y + h - 0.13, e), F.p(s, y0 - 0.12, e), [-n[0], -n[1], -n[2]]); }
  if (lod < 2) { if (C.timber) beams(K, F, [[0, y], [c, y + h], [L, y]], y, 0.012); else F.box(-0.04, L + 0.04, y - 0.06, y + 0.08, 0, 0.07, lod ? 'FT' : 'FLRTB'); if (!lod && !C.timber && h > 0.7) sunburst(K, F, c, y + 0.1, Math.min(h * 0.62, L * 0.3)); }
}
// Rays from a half disc, the favourite ornament of the eighteen nineties.
export function sunburst(K, F, c, y, r) { const { g, st, sd } = K; g.pen(MAT.TRIM, st.accent, sd, 0); for (let i = 0; i <= 8; i++) { const a = Math.PI * (i + 0.5) / 9; bar(g, F.p(c + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34, 0.03), F.p(c + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, 0.03), 0.018); } g.pen(MAT.TRIM, st.trimCol, sd, 0); const n = 8; g.poly([F.p(c - r * 0.28, y, 0.045), F.p(c + r * 0.28, y, 0.045), ...Array.from({ length: n - 1 }, (_, i) => { const a = Math.PI * (i + 1) / n; return F.p(c + Math.cos(a) * r * 0.28, y + Math.sin(a) * r * 0.28, 0.045); })], F.out); }
// Dark boards in a gable: uprights under its slopes and a beam along its foot. line: its outline [s, y]
export function beams(K, F, line, y, d) {
  const { g, st, lod, sd } = K, a = line[0][0], b = line.at(-1)[0], top = s => { let i = 0; while (i < line.length - 2 && s > line[i + 1][0]) i++; const [p, e] = line[i], [q, f] = line[i + 1]; return e + (f - e) * clamp((s - p) / Math.max(1e-6, q - p), 0, 1); }, n = Math.max(2, Math.round((b - a) / 0.62)); g.pen(MAT.TRIM, st.timber ?? st.trimCol, sd, 0);
  F.box(a, b, y, y + 0.15, d, d + 0.035, lod ? 'F' : 'FTB'); for (let i = 1; i < n; i++) { const s = a + (b - a) * i / n, e = Math.min(top(s - 0.05), top(s + 0.05)) - 0.04; if (e - y > 0.3) F.box(s - 0.055, s + 0.055, y + 0.15, e, d, d + 0.03, lod ? 'F' : 'FLR'); } const h = Math.max(...line.map(p => p[1])) - y; if (h > 1.3) { const q = y + h * 0.52, w = (b - a) * 0.2; F.box((a + b) / 2 - w, (a + b) / 2 + w, q, q + 0.13, d, d + 0.036, lod ? 'F' : 'FTB'); }
}

// ---- a strip of roof before the top of a wall, along a line of the plan. P: { tile, h, d }
export function pent(K, line, y, P) {
  const { g, st, lod, sd } = K, { h, d } = P, mat = P.tile ? MAT.ROOF_TILE : MAT.ROOF_SHINGLE, col = P.tile ? st.tileCol : st.roofCol ?? [88, 84, 80], o = { y, ends: false }; g.pen(mat, col, sd, P.tile && !lod ? 0 : 2, 0); sweep(g, line, [[d, -h], [0.03, -0.02]], o);
  g.pen(MAT.TRIM, shade(st.trimCol, 0.88), sd, 0); sweep(g, line, [[0, -h - 0.05], [d - 0.03, -h - 0.07], [d + 0.01, -h - 0.07], [d + 0.01, -h + 0.03]], o); for (const [i, j, k] of [[0, 1, -1], [line.length - 1, line.length - 2, 1]]) { const f = k < 0 ? new Face(g, line[i], line[j]) : new Face(g, line[j], line[i]), s = k < 0 ? 0 : f.L; g.pen(st.wallMat, st.wallCol, sd, st.board || 1); cheek(f, s, [[0, y - h - 0.05], [d, y - h - 0.05], [0.03, y - 0.02], [0, y - 0.02]], k); }
  if (!lod && P.tile) for (let i = 0; i + 1 < line.length; i++) { const f = new Face(g, line[i], line[i + 1]), n = Math.floor(f.L / 0.21); for (let q = 0; q < n; q++) { const s = (q + 0.5) * f.L / n; g.pen(MAT.ROOF_TILE, shade(col, 0.86 + ((q * 37 + sd) % 17) / 17 * 0.26), 4, 1); bar(g, f.p(s, y - h + 0.01, d + 0.02), f.p(s, y + 0.02, 0.04), 0.06, 6); } }
}
// Three thin bands under the top, the mark of the streamlined thirties.
export function bands(K, line, y) { const { g, st, lod, sd } = K; g.pen(MAT.TRIM, st.accent, sd, 0); for (const q of [0.34, 0.5, 0.66]) sweep(g, line, lod > 1 ? [[0.02, 0], [0.02, 0.055]] : [[0, 0], [0.03, 0.005], [0.03, 0.05], [0, 0.055]], { y: y - q, ends: lod < 2 }); }
// Garlands or panels under a cornice.
export function frieze(K, line, y, kind) {
  const { g, st, lod, sd } = K; if (lod > 1) return; g.pen(MAT.TRIM, st.trimCol, sd, 0); for (let i = 0; i + 1 < line.length; i++) { const f = new Face(g, line[i], line[i + 1]), n = Math.floor(f.L / (kind === 'swag' ? 1.15 : 0.95)); if (n < 1) continue; const e = f.L / n; for (let k = 0; k < n; k++) { const c = e * (k + 0.5);
    if (kind === 'swag') { if (lod) { f.box(c - 0.3, c + 0.3, y - 0.2, y - 0.1, 0, 0.03, 'F'); continue; } const m = 6; for (let q = 0; q < m; q++) { const u = q / m * 2 - 1, v = (q + 1) / m * 2 - 1; bar(g, f.p(c + u * 0.36, y - 0.08 - 0.17 * (1 - u * u), 0.02), f.p(c + v * 0.36, y - 0.08 - 0.17 * (1 - v * v), 0.02), 0.022 + 0.012 * (1 - Math.abs((u + v) / 2))); } for (const s of [-1, 1]) f.box(c + s * 0.38 - 0.03, c + s * 0.38 + 0.03, y - 0.27, y - 0.04, 0, 0.035, 'FLRTB'); }
    else { const w = e / 2 - 0.09, a = y - 0.36, b = y - 0.06; for (const [p, q, u, v] of [[c - w, c + w, b - 0.035, b], [c - w, c + w, a, a + 0.035], [c - w, c - w + 0.035, a, b], [c + w - 0.035, c + w, a, b]]) f.box(p, q, u, v, 0, 0.022, lod ? 'F' : 'FLRTB'); if (!lod) f.box(c - 0.07, c + 0.07, (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 0, 0.03); } } }
}

// ---- things on the wall between a and b, windows hs
export function shutters(K, F, hs) { const { g, st, lod, sd } = K; for (const h of hs) { const W = h.s1 - h.s0, w = Math.min(0.42, W * 0.36), t = (st.win.trim || 0) + 0.02; if (W > 2.1) continue; g.pen(MAT.TRIM, st.shut, sd, 0); for (const [a, b] of [[h.s0 - t - w, h.s0 - t], [h.s1 + t, h.s1 + t + w]]) { F.box(a, b, h.y0 - 0.04, h.y1 + 0.04, 0, 0.035, lod ? 'F' : 'FLRTB'); if (!lod) for (let y = h.y0 + 0.05; y < h.y1 - 0.06; y += 0.075) F.box(a + 0.05, b - 0.05, y, y + 0.05, 0.035, 0.045, 'FB'); } } }
// The panel between the windows of one storey and the next.
export function spandrels(K, F, hs, floors, winH) { const { g, st, sd } = K; g.pen(MAT.METAL, st.spandrel.col, sd); const low = hs.length ? Math.min(...hs.map(h => h.f)) : 0; for (const h of hs) { if (h.f === low || h.big) continue; const y0 = floors[h.f + 7] + st.sillH + winH + 0.06, y1 = h.y0 - 0.07; if (y1 - y0 > 0.15) F.front(h.s0, h.s1, y0, y1, 0.014); } }
// Blocks up both corners of a front.
export function quoins(K, F, a, b, y0, y1) { const { g, st, lod, sd } = K, H = 0.32, n = Math.floor((y1 - y0) / H); g.pen(MAT.TRIM, shade(st.trimCol, 0.97), sd, 0); if (lod > 1) { for (const [p, q] of [[a, a + 0.26], [b - 0.26, b]]) F.front(p, q, y0, y0 + n * H, 0.02); return; } for (let i = 0; i < n; i++) { const w = i % 2 ? 0.22 : 0.36; for (const [p, q] of [[a, a + w], [b - w, b]]) F.box(p, q, y0 + i * H + 0.012, y0 + (i + 1) * H - 0.012, 0, 0.028, lod ? 'F' : 'FLRTB'); } }
// Piers from storey to storey. xs: where they stand; up: how far they rise over the top
export function piers(K, F, xs, y0, top, G, col, mat) { const { g, sd, lod } = K; g.pen(mat, col, sd, 1); for (const s of xs) { const a = Math.max(0, s - G.w / 2), b = Math.min(F.L, s + G.w / 2); if (b - a < 0.05) continue; F.box(a, b, y0, top(s) + (G.up ?? 0) - (G.up ? 0 : 0.02), 0, G.d, G.up ? 'FLRT' : 'FLR'); if (G.up) { const B = new Face(g, xz(F, b, -0.22), xz(F, a, -0.22)); B.front(0, B.L, top(s) - 0.1, top(s) + G.up, 0); if (lod < 2) for (const [q, k] of [[a, -1], [b, 1]]) cheek(F, q, [[-0.22, top(s)], [0, top(s)], [0, top(s) + G.up], [-0.22, top(s) + G.up]], k); } } }
// On a tower: balconies above each other in columns, and a broad light line every so many storeys. ../town/material.js draws the same from afar.
export function decked(K, F, y0, top, floors, nf, det) {
  const { g, st, sd } = K, L = F.L, hi = Math.min(top(0.05), top(L - 0.05)), at = k => floors[8 + k]; if (hi - y0 < 20) return;
  if (st.belts) { g.pen(MAT.TRIM, st.sash, sd, 0); for (let k = st.belts; k < nf; k += st.belts) if (at(k) > y0 + 0.5 && at(k) < hi - 1) F.box(0, L, at(k) - 0.3, at(k) + 0.3, 0, 0.3, 'FTB'); }
  if (!st.decks || L < st.decks.w + 2.4) return; const { P, w } = st.decks, n = Math.max(1, Math.round(L / P)); for (let i = 0; i < n; i++) for (let k = 1; k < nf; k++) { const s = (i + 0.5) * L / n, y = at(k); if (y > y0 + 2.4 && y + 2.2 < hi) balcony(F, s - w / 2, s + w / 2, y + 0.02, 1.25, 'glass', st, det(y), 5); }
}
// Crossed braces before the glass (One Maritime Plaza): fields about B.w metres wide and H high, counted from y = G, each with both diagonals; B.t: how wide a brace is, B.d: how far it stands out.
export function braces(K, F, y0, y1, G, H, B) {
  const { g, sd, lod } = K, k = Math.max(1, Math.round(F.L / B.w)), w = F.L / k, l = Math.hypot(w, H), hw = B.t / 2; g.pen(MAT.METAL, B.col, sd, 1);
  for (let y = G + Math.floor((y0 - G) / H) * H; y < y1 - 0.5; y += H) { const a = Math.max(0, (y0 - y) / H), b = Math.min(1, (y1 - y) / H); if (b - a < 0.03) continue; for (let i = 0; i < k; i++) for (const s of [1, -1]) {
    const q = t => [w * (s > 0 ? i + t : i + 1 - t), y + H * t], [p0, p1] = [q(a), q(b)], n = [-H / l * hw, s * w / l * hw], at = (p, e, d) => F.p(Math.max(0, Math.min(F.L, p[0] + n[0] * e)), p[1] + n[1] * e, d);
    g.quad(at(p0, -1, B.d), at(p1, -1, B.d), at(p1, 1, B.d), at(p0, 1, B.d), [F.n[0], 0, F.n[1]]); if (lod < 2) for (const e of [-1, 1]) g.quad(at(p0, e, 0), at(p1, e, 0), at(p1, e, B.d), at(p0, e, B.d), [F.t[0] * n[0] * e, n[1] * e, F.t[1] * n[0] * e]); } }
}
// A chimney on the front, plastered like the wall.
export function chimney(K, F, s, y0, y1) { const { g, st, lod, sd } = K, w = 0.46; g.pen(st.baseMat === MAT.BRICK ? MAT.BRICK : MAT.STUCCO, st.baseMat === MAT.BRICK ? st.baseCol : shade(st.wallCol, 0.985), sd, 1); F.box(s - w, s + w, y0, y0 + (y1 - y0) * 0.52, 0, 0.3, 'FLR'); const m = y0 + (y1 - y0) * 0.52; for (const k of [-1, 1]) g.quad(F.p(s + k * w, m, 0), F.p(s + k * w, m, 0.3), F.p(s + k * w * 0.62, m + 0.32, 0.3), F.p(s + k * w * 0.62, m + 0.32, 0), [F.t[0] * k * 0.8, 0.6, F.t[1] * k * 0.8]); F.box(s - w * 0.62, s + w * 0.62, m, y1 + 0.75, -0.24, 0.3, 'FLR'); { const B = new Face(g, xz(F, s + w * 0.62, -0.24), xz(F, s - w * 0.62, -0.24)); B.front(0, B.L, y1 - 0.4, y1 + 0.75, 0); } g.pen(MAT.CONCRETE, shade(st.wallCol, 0.8), sd); F.box(s - w * 0.72, s + w * 0.72, y1 + 0.75, y1 + 0.86, -0.29, 0.35); if (!lod) { g.pen(MAT.METAL, [120, 74, 56], sd); bar(g, F.p(s, y1 + 0.86, 0.03), F.p(s, y1 + 1.1, 0.03), 0.09, 8); } }
// The upright sign of a hotel, at right angles to the front.
export function hotel(K, F, s, y0, y1, seed) {
  const { g, lod, sd } = K, word = 'HOTEL', w = 0.86, h = Math.min(y1 - y0, 4.6), size = (h - 0.5) / word.length / 1.04, z0 = 0.28, z1 = z0 + w, t = 0.12, look = [[[142, 32, 30], [250, 236, 200]], [[28, 40, 66], [255, 120, 80]], [[30, 74, 60], [250, 240, 214]], [[36, 36, 40], [255, 90, 70]], [[226, 218, 198], [150, 30, 30]]][seed % 5]; if (h < 2.4) return; g.pen(MAT.METAL, [62, 62, 64], sd); if (lod < 2) for (const y of [y0 + h * 0.15, y0 + h * 0.85]) bar(g, F.p(s, y, 0), F.p(s, y, z0), 0.025);
  g.pen(MAT.METAL, look[0], sd); { const f = new Face(g, xz(F, s - t, z1), xz(F, s + t, z1)); f.front(0, f.L, y0, y0 + h, 0); const b = new Face(g, xz(F, s + t, z0), xz(F, s - t, z0)); b.front(0, b.L, y0, y0 + h, 0); for (const [y, k] of [[y0, -1], [y0 + h, 1]]) g.quad(F.p(s - t, y, z0), F.p(s + t, y, z0), F.p(s + t, y, z1), F.p(s - t, y, z1), [0, k, 0]); }
  for (const f of [new Face(g, xz(F, s - t, z0), xz(F, s - t, z1)), new Face(g, xz(F, s + t, z1), xz(F, s + t, z0))]) { g.pen(MAT.SIGN, look[0], sd, 60); f.front(0, w, y0, y0 + h, 0); if (lod < 2) column(f, word, { face: 'heavy', s: w / 2, y1: y0 + h - 0.24, size, d: 0.008, col: look[1], on: look[0], how: seed % 5 === 1 || seed % 5 === 3 ? 'neon' : 'paint', light: 0.5 }); }
}
// Which way a shape's side faces decides whether it is seen: exported for the parts that house.js builds itself.
export { cheek, xz };
