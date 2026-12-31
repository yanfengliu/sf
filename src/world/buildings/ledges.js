// Under sills, bands and cornices no rain runs down to wash a wall, so soot and dust stay there, and less of the sky reaches it: a soft dark edge. It is what sets the parts of a pale front off from each other when the sun stands behind the one who looks. Up to 170 m, where a hand's breadth is a pixel.
import { shade } from './parts.js';

// F: a wall, from s0 to s1 along it. y: lower edge of what stands out over it, long: how far down the dark reaches, k: how much darker the wall is right under the edge. w: { gnd, hi: as the wall has them (geo.js, wall), col: its colour, pen(): sets its material, holes: its openings, fine: near the eye }. free: the edge ends in the open, so the dark thins out towards its ends.
export function lee(F, s0, s1, y, long, k, w, free = false) {
  if (s1 + F.s0 > 127 || y > 127 || y - w.gnd < 0.4) return; let list = [[s0, s1]];
  for (const h of w.holes) { if (h.y0 > y - 0.01 || h.y1 < y - long || h.s1 < s0 || h.s0 > s1) continue; const room = y - h.y1 - 0.02; if (room > 0.07) { long = Math.min(long, room); continue; } list = list.flatMap(([a, b]) => h.s1 + 0.02 <= a || h.s0 - 0.02 >= b ? [[a, b]] : [[a, h.s0 - 0.02], [h.s1 + 0.02, b]]); }
  list = list.filter(([a, b]) => b - a > 0.2); if (!list.length) return; w.pen();
  const g = F.g, n = F.out, at = (s, y, c) => { g.c = c; const p = F.p(s, y, 0.0026); return g.v(p[0], p[1], p[2], n[0], n[1], n[2], s + F.s0, y, y - w.gnd, w.hi - y); }, rows = w.fine ? [[y, k], [y - 0.28 * long, 0.55 * k], [y - long, 0]] : [[y, k], [y - long, 0]];
  for (const [a, b] of list) { const S = w.fine && free ? [a, a + 0.05, b - 0.05, b] : [a, b], v = rows.map(([h, q]) => S.map((s, i) => at(s, h, q && !(S.length > 2 && i % 3 === 0) ? shade(w.col, 1 - q) : w.col))); for (let j = 0; j + 1 < v.length; j++) for (let i = 0; i + 1 < S.length; i++) { g.tri(v[j][i], v[j][i + 1], v[j + 1][i + 1]); g.tri(v[j][i], v[j + 1][i + 1], v[j + 1][i]); } }
}
// Under the sills of all windows of a wall. trim: width of the boards round them, 0: a plain sill. How dark: a number of the house, and each window a little different.
export function sills(F, s0, s1, w, trim, seed) {
  if (w.holes.length > 80) return; const d = 0.26 + 0.14 * ((seed * 37 + 11) % 97) / 96; for (const h of w.holes) { if (h.t || h.s0 < s0 || h.s1 > s1 || h.y1 - h.y0 < 0.5) continue; const e = trim ? trim + 0.03 : 0.04; lee(F, Math.max(s0 + 0.01, h.s0 - e), Math.min(s1 - 0.01, h.s1 + e), h.y0 - (trim ? 0.07 + (w.fine ? 0.55 * trim : 0) : 0.06), 0.15 + 0.07 * (((h.seed ?? 0) * 29 + 5) % 31) / 30, d, w, true); }
}
// How far below the top of a wall each kind of cornice ends, how far down it keeps the wall dark, and how much.
export const CROWN = { bracket: [0.79, 0.34, 0.42], dentil: [0.79, 0.34, 0.42], italian: [1.02, 0.34, 0.42], stick: [0.86, 0.30, 0.40], grand: [1.49, 0.40, 0.42], corbel: [0.61, 0.24, 0.36], tile: [0.61, 0.28, 0.38], plain: [0.35, 0.22, 0.36], mold: [0.35, 0.22, 0.36], eaves: [0.16, 0.46, 0.40], eave: [0.18, 0.46, 0.40], step: [0.09, 0.14, 0.28], coping: [0.10, 0.14, 0.28] };
