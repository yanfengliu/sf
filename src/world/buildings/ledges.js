// Under sills, bands and cornices no rain runs down to wash a wall, so soot and dust stay there, and less of the sky reaches it: a soft dark edge. It is what sets the parts of a pale front off from each other when the sun stands behind the one who looks. Up to 170 m, where a hand's breadth is a pixel.
import { shade } from './parts.js';

// F: a wall, from s0 to s1 along it. y: lower edge of what stands out over it, long: how far down the dark reaches, k: how much darker the wall is right under the edge. w: { gnd, hi: as the wall has them (geo.js, wall), col: its colour, pen(): sets its material, holes: its openings, fine: near the eye }. free: the edge ends in the open, so the dark thins out towards its ends.
export function lee(F, s0, s1, y, long, k, w, free = false) {
  if (s1 + F.s0 > 127 || y > 127 || y - w.gnd < 0.4) return; let list = [[s0, s1]];
  for (const h of w.holes) { if (h.y0 > y - 0.01 || h.y1 < y - long || h.s1 < s0 || h.s0 > s1) continue; const room = y - h.y1 - 0.02; if (room > 0.07) { long = Math.min(long, room); continue; } list = list.flatMap(([a, b]) => h.s1 + 0.02 <= a || h.s0 - 0.02 >= b ? [[a, b]] : [[a, h.s0 - 0.02], [h.s1 + 0.02, b]]); }
  list = list.filter(([a, b]) => b - a > 0.2); if (!list.length) return; w.pen();
  const g = F.g, n = F.out, at = (s, y, c) => { g.c = c; const p = F.p(s, y, 0.0026); return g.v(p[0], p[1], p[2], n[0], n[1], n[2], s + F.s0, y, F.over(s, y, w.gnd), w.hi - y); }, rows = w.fine ? [[y, k], [y - 0.28 * long, 0.55 * k], [y - long, 0]] : [[y, k], [y - long, 0]];
  for (const [a, b] of list) { const S = w.fine && free ? [a, a + 0.05, b - 0.05, b] : [a, b], v = rows.map(([h, q]) => S.map((s, i) => at(s, h, q && !(S.length > 2 && i % 3 === 0) ? shade(w.col, 1 - q) : w.col))); for (let j = 0; j + 1 < v.length; j++) for (let i = 0; i + 1 < S.length; i++) { g.tri(v[j][i], v[j][i + 1], v[j + 1][i + 1]); g.tri(v[j][i], v[j + 1][i + 1], v[j + 1][i]); } }
}
// Under the sills of all windows of a wall. trim: width of the boards round them, 0: a plain sill. How dark: a number of the house, and each window a little different. Windows that share a post share their sill, and so the dark below it.
export function sills(F, s0, s1, w, trim, seed) { for (const q of dusts(s0, s1, w, trim, seed)) lee(F, q.a, q.b, q.y, q.long, q.d, w, true); }
// The same as numbers: { a, b, y, long, d }, and what is left there of the light of the wall. Who draws something else on top, like a run of rain, has to go on from that, or its edges would stand out as light patches.
export const under = (list, s, y) => { let k = 1; for (const q of list) if (s > q.a && s < q.b && y <= q.y + 0.01 && y > q.y - q.long) { const t = Math.max(0, q.y - y) / q.long; k *= 1 - q.d * (t < 0.28 ? 1 - 0.45 * t / 0.28 : 0.55 * (1 - t) / 0.72) * Math.min(1, (s - q.a) / 0.05, (q.b - s) / 0.05); } return k; };
export function dusts(s0, s1, w, trim, seed) {
  const out = []; if (w.holes.length > 80) return out; const d = 0.26 + 0.14 * ((seed * 37 + 11) % 97) / 96, e = trim ? trim + 0.03 : 0.04, all = w.holes.filter(h => !(h.t || h.s0 < s0 || h.s1 > s1 || h.y1 - h.y0 < 0.5)).sort((a, b) => Math.round((a.y0 - b.y0) * 50) || a.s0 - b.s0); for (let i = 0; i < all.length; i++) { const h = all[i]; let end = h.s1; while (i + 1 < all.length && Math.abs(all[i + 1].y0 - h.y0) < 0.012 && all[i + 1].s0 > end - 0.01 && all[i + 1].s0 - end < 2 * e + 0.02) end = all[++i].s1; out.push({ a: Math.max(s0 + 0.01, h.s0 - e), b: Math.min(s1 - 0.01, end + e), y: h.y0 - (trim ? 0.07 + (w.fine ? 0.55 * trim : 0) : 0.06), long: 0.15 + 0.07 * (((h.seed ?? 0) * 29 + 5) % 31) / 30, d }); }
  return out;
}
// How far below the top of a wall each kind of cornice ends, how far down it keeps the wall dark, and how much.
export const CROWN = { bracket: [0.79, 0.34, 0.42], dentil: [0.79, 0.34, 0.42], italian: [1.02, 0.34, 0.42], stick: [0.86, 0.30, 0.40], grand: [1.49, 0.40, 0.42], corbel: [0.61, 0.24, 0.36], tile: [0.61, 0.28, 0.38], plain: [0.35, 0.22, 0.36], mold: [0.35, 0.22, 0.36], eaves: [0.16, 0.46, 0.40], eave: [0.18, 0.46, 0.40], step: [0.09, 0.14, 0.28], coping: [0.10, 0.14, 0.28] };
