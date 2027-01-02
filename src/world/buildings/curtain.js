// Fronts of office towers that are more than a wall with holes in it. Both come from a look in skyline.js and are drawn by the floors and heights of house.js.
// hung:   glass hung before the floors. At every joint of the panes an upright of aluminium: a plate on the glass, a web, a flange in front, open by a finger at every storey; a rail above and below the dark glass that hides the floor. { P: from joint to joint }
// coffer: one folded panel of metal for every bay and storey. Below the window it slopes out to the edge of the panel, at both sides it has narrow cheeks, above it is a flat strip. { P: bay, l: cheek, b: slope below, d: how deep the window lies, m: the smooth wall at the corners }
// From afar both are flat: windows of the same size and number, and the uprights as plain piers.
import { Face, MAT, clamp, rng } from './geo.js';
import { shade, windowUnit } from './parts.js';

const ALU = 199; // third seed byte of a piece of metal: smooth sheet or extruded, nothing the layer of near walls has to draw again (walls/cut.js)
const UP = { plate: 0.055, web: 0.0225, flange: 0.0425, from: 0.03, neck: 0.165, d: 0.19, joint: 0.012 }, RAIL = { h: 0.03, d: 0.05 };
export const PIER = { w: 2 * UP.flange, d: UP.d };
const joints = (L, P) => Math.max(1, Math.round(L / P));
// The panes of a hung front, two and two: what hides the joint between them is the upright.
export function panes(F, a, b, P, { floors, sill, h, fh, top, low, blind, make }) {
  const k = joints(b - a, P), p = (b - a) / k, out = []; if (b - a < 0.7) return out;
  floors.forEach((f, q) => { const y0 = f + sill, y1 = Math.min(y0 + h, f + fh - 0.28); for (let i = 0; i < k; i += 2) { const n = Math.min(2, k - i), s0 = a + p * i + 0.035, s1 = a + p * (i + n) - 0.035, m = (s0 + s1) / 2; if (y0 < low(m) + 0.45 || y1 > top(m) - 0.28 - blind) continue; out.push(make(s0, s1, y0, y1, q - 8)); } }); return out;
}
// The glass before the floors: painted black behind, each pane set a little differently, and now and then one that was replaced.
function spandrel(F, s0, s1, y0, y1, col, R) { const x = R(), e = 0.06; F.g.pen(MAT.METAL, shade(col, x < 0.03 ? 1.35 : 0.94 + 0.12 * R()), Math.floor(R() * 256), 0, 200, 0); F.front(s0, s1, y0, y1, 0.014, (s, y) => [s > s0 ? 1.5 - e : e, y > y0 ? 2 - e : e, 0, 0]); }
export function hang(F, L, y0, top, { P, col, wall, floors, sill, h, fh, lod, seed }) {
  const k = joints(L, P), p = L / k, g = F.g, hi = s => top(clamp(s, 0.05, L - 0.05)) - 0.02, sd = seed & 255, ends = s => [Math.max(0, s - UP.flange), Math.min(L, s + UP.flange)], high = Math.max(hi(0), hi(L)); if (L < 0.5) return;
  const lines = floors.flatMap(f => [f + sill - RAIL.h, f + sill + h - fh + RAIL.h]).filter(y => y > y0 + 0.3 && y < Math.min(hi(0), hi(L)) - 0.1);
  if (lod < 2) { g.pen(MAT.METAL, shade(col, 0.96), sd, 1, ALU); for (const y of lines) F.box(0, L, y - RAIL.h, y + RAIL.h, 0, RAIL.d, 'FTB'); }
  if (lod) { g.pen(MAT.METAL, col, sd, 1, ALU); for (let i = 0; i <= k; i++) { const [a, b] = ends(p * i); F.box(a, b, y0, hi(p * i), 0, UP.d, 'FLR'); } return; }
  const R = rng(seed * 31 + Math.round(L * 17)), cut = [y0, ...floors.map(f => f + sill - 0.2).filter(y => y > y0 + 1 && y < high - 0.6), high];
  for (const f of floors) { const a = f + sill + h - fh + 2 * RAIL.h, b = f + sill - 2 * RAIL.h; if (a > y0 && b < Math.min(hi(0), hi(L))) for (let i = 0; i < k; i++) spandrel(F, p * i, p * (i + 1), a, b, wall, R); }
  for (let i = 0; i <= k; i++) { const s = p * i, [a, b] = ends(s), end = i === 0 || i === k; for (let j = 0; j + 1 < cut.length; j++) { const u = cut[j], v = Math.min(cut[j + 1], hi(s)) - (j + 2 < cut.length ? UP.joint : 0); if (v - u < 0.05) continue;
    g.pen(MAT.METAL, shade(col, 0.97 + 0.05 * R()), sd, 1, ALU); F.box(Math.max(0, s - UP.plate), Math.min(L, s + UP.plate), u, v, 0, UP.from, 'FLR'); F.box(end ? a : s - UP.web, end ? b : s + UP.web, u, v, UP.from, UP.neck, 'LR'); F.box(a, b, u, v, UP.neck, UP.d, 'FLR');
    const P0 = (q, y) => F.p(q, y, UP.neck), n = [-F.n[0], 0, -F.n[1]], t = [[a, u, 0, 0], [b, u, 0, 0], [b, v, 0, 0], [a, v, 0, 0]]; g.ao = 0.8; g.quad(P0(b, u), P0(a, u), P0(a, v), P0(b, v), n, t); g.ao = 1; // the back of the flange: one sees it in the glass
    if (j + 2 < cut.length) { g.pen(MAT.METAL, [34, 36, 36], sd, 1, ALU); F.box(a + 0.012, b - 0.012, v - 0.002, v + UP.joint + 0.002, UP.neck, UP.d - 0.008, 'F'); } } }
}

// The folded panels: for every window the opening they leave in the plane of the front.
export function coffers(F, L, C, { floors, sill, h, fh, top, low, blind, make }) {
  const k = Math.floor((L - 2 * C.m) / C.P + 0.4), p = (L - 2 * C.m) / k, out = []; if (k < 1) return out; const w = p / 2 - C.l - 0.03, last = m => top(m) - 0.28 - blind;
  floors.forEach((f, q) => { for (let i = 0; i < k; i++) { const m = C.m + p * (i + 0.5); let y0 = f + sill; const y1 = y0 + h, slot = y1 > last(m) && y1 - fh <= last(m); if (y0 - C.b < low(m) + 0.2 || y1 > last(m) + (slot ? 99 : 0)) continue; if (slot) y0 = y1 - 0.75; const o = make(m - w, m + w, y0, y1, q - 8); if (slot) o.k = 'void'; o.cell = { s0: m - w - C.l, s1: m + w + C.l, y0: slot ? y0 - 0.25 : y0 - C.b, y1, d: C.d, slot }; out.push(o); } }); return out;
}
// One panel: slope, cheeks and the soffit above, from the plane of the front back to the window. Rain and soot gather where they meet.
export function coffer(F, h, W, { wall, lod, det }) {
  const g = F.g, c = h.cell, D = c.d, [nx, nz] = F.n, [tx, tz] = F.t, sd = h.seed, tone = shade(wall, 0.965 + 0.06 * ((sd * 37 & 255) / 255)), B = h.y0 - c.y0, l = h.s0 - c.s0, e = Math.hypot(B, D), q = Math.hypot(l, D);
  const face = (pts, n) => { const v = pts.map(([s, y, d, ao]) => { const p = F.p(s, y, d); g.ao = ao; return g.v(p[0], p[1], p[2], n[0], n[1], n[2], s - c.s0 + (sd & 15), y - c.y0 + (sd >> 4), 0, 0); }); for (let i = 1; i + 1 < v.length; i++) g.tri(v[0], v[i + 1], v[i]); g.ao = 1; };
  g.pen(MAT.METAL, tone, sd, 1, ALU); const up = [nx * B / e, D / e, nz * B / e], R = rng(sd * 131 + Math.round(h.y0 * 9)), W0 = h.s1 - h.s0, at = [0, 0.13, 0.26 + 0.1 * R(), 0.42 + 0.1 * R(), 0.6 + 0.1 * R(), 0.78 + 0.06 * R(), 1], top_ = at.map((_, i) => i % 6 ? 0.74 + 0.24 * R() : 0.58), low_ = at.map((_, i) => i % 6 ? 0.92 + 0.08 * R() : 0.94), lo = i => i === 0 ? c.s0 : i === 6 ? c.s1 : h.s0 + W0 * at[i]; // what rain washes off the sill runs down in streaks
  for (let i = 0; i < 6; i++) face([[lo(i), c.y0, 0, low_[i]], [lo(i + 1), c.y0, 0, low_[i + 1]], [h.s0 + W0 * at[i + 1], h.y0, -D, top_[i + 1]], [h.s0 + W0 * at[i], h.y0, -D, top_[i]]], up);
  for (const [S, s, k] of [[c.s0, h.s0, 1], [c.s1, h.s1, -1]]) { const n = [(tx * k * D + nx * l) / q, 0, (tz * k * D + nz * l) / q], a = [S, c.y0, 0, 0.94], b = [s, h.y0, -D, 0.58], u = [s, h.y1, -D, 0.6], v = [S, h.y1, 0, 0.96]; face(k > 0 ? [a, b, u, v] : [a, v, u, b], n); }
  face([[c.s0, h.y1, 0, 0.9], [h.s0, h.y1, -D, 0.5], [h.s1, h.y1, -D, 0.5], [c.s1, h.y1, 0, 0.9]], [0, -1, 0]);
  const E = new Face(g, F.a, [F.a[0] + tx * F.L, F.a[1] + tz * F.L], -D); E.s0 = F.s0; if (c.slot) { g.ao = 0.5; g.pen(MAT.DARK, [30, 31, 32], sd); E.front(h.s0, h.s1, h.y0, h.y1, 0); g.ao = 1; return; } windowUnit(E, h, { ...W, depth: 0.03 }, det);
}
// The high smooth band at the top: one sheet of metal to each bay, every one with its own tone, and the joints between them.
export function band(F, L, C, { top, blind, wall, seed, floors, sill, h, fh }) {
  const k = Math.floor((L - 2 * C.m) / C.P + 0.4), p = (L - 2 * C.m) / k, g = F.g; if (k < 1 || !blind) return; const R = rng(seed * 7 + Math.round(L * 3)), hi = Math.min(top(0.1), top(L - 0.1)) - 0.05, y0 = (floors.findLast(f => f + sill + h <= hi - 0.23 - blind) ?? hi) + fh + sill + h + 0.4; if (hi - y0 < 2) return;
  for (let i = -1; i <= k; i++) { const a = i < 0 ? 0 : C.m + p * i, b = i === k ? L : C.m + p * (i + 1); g.pen(MAT.METAL, shade(wall, 0.95 + 0.07 * R()), seed & 255, 1, ALU); F.front(a + 0.008, b - 0.008, y0, hi, 0.014); } g.pen(MAT.METAL, shade(wall, 0.35), seed & 255, 1, ALU); for (let i = 0; i <= k; i++) F.front(C.m + p * i - 0.011, C.m + p * i + 0.011, y0, hi, 0.016);
}
// The cradle the windows are washed from, held by two ropes from arms on the roof. s: its middle along the front, y: its floor above the foot of the house. Who works in it comes with a film.
export function cradle(F, top, { s, y, w = 6 }, seed) {
  const g = F.g, sd = seed & 255, a = s - w / 2, b = s + w / 2, d0 = 0.28, d1 = 0.98, alu = [168, 172, 172], M = (col, k = 1) => g.pen(MAT.METAL, shade(col, k), sd, 1, ALU), bar = (p, q, u, v, e, f) => F.box(p, q, u, v, e, f), dm = (d0 + d1) / 2;
  M(alu, 0.85); bar(a, b, y - 0.07, y, d0, d1); M(alu); for (const d of [d0, d1 - 0.018]) bar(a, b, y, y + 0.15, d, d + 0.018);
  for (let i = 0; i < 5; i++) { const q = a + 0.02 + (w - 0.08) * i / 4; for (const [d, h] of [[d0, 0.92], [d1 - 0.04, 1.06]]) bar(q, q + 0.04, y, y + h, d, d + 0.04); if (i < 4) { M(i === 2 ? [66, 104, 148] : alu, 0.94 + 0.03 * (i & 1)); bar(q + 0.06, q + w / 4 - 0.04, y + 0.17, y + 0.5, d1 - 0.03, d1 - 0.018); M(alu); } }
  for (const [d, hs] of [[d0, [0.5, 0.9]], [d1 - 0.035, [0.54, 1.04]]]) for (const h of hs) bar(a, b, y + h - 0.018, y + h + 0.018, d, d + 0.035); for (const q of [a, b - 0.035]) for (const h of [0.5, 1.0]) bar(q, q + 0.035, y + h - 0.018, y + h + 0.018, d0, d1);
  const arm = Math.min(top(a), top(b)) + 1.15; for (const q of [a + 0.16, b - 0.16]) { // at both ends: the stirrup, its winch, the rope, the arm on the roof
    M(alu, 0.9); for (const d of [d0 + 0.03, d1 - 0.09]) bar(q - 0.03, q + 0.03, y, y + 1.95, d, d + 0.06); bar(q - 0.04, q + 0.04, y + 1.9, y + 1.98, d0 + 0.03, d1 - 0.03); M([196, 82, 34]); bar(q - 0.15, q + 0.15, y + 0.98, y + 1.42, dm - 0.13, dm + 0.13); M([58, 60, 62]); bar(q - 0.11, q + 0.11, y + 1.42, y + 1.62, dm - 0.09, dm + 0.09); bar(q - 0.2, q + 0.2, y + 0.32, y + 0.48, UP.d + 0.005, d0);
    M([92, 94, 96]); bar(q - 0.008, q + 0.008, y + 1.6, arm, dm - 0.008, dm + 0.008); M([176, 178, 174]); bar(q - 0.06, q + 0.06, arm, arm + 0.14, -2.6, dm + 0.12); bar(q - 0.06, q + 0.06, arm - 2.4, arm, -1.0, -0.86); bar(q - 0.06, q + 0.06, arm - 2.4, arm, -2.6, -2.46); M([58, 60, 62]); bar(q - 0.07, q + 0.07, arm - 0.1, arm, dm - 0.07, dm + 0.07); }
  for (const [q, col] of [[s - 0.95, [206, 112, 40]], [s + 1.25, [52, 86, 140]]]) { M(col); bar(q - 0.007, q + 0.007, y - 21, arm - 1.1, d1 + 0.05, d1 + 0.064); } // the ropes that hold them if the cradle falls
  const tub = (q, d, r, h, col) => { M(col); const n = 10, at = (k, e, v) => F.p(q + Math.cos(k / n * 2 * Math.PI) * e, v, d + Math.sin(k / n * 2 * Math.PI) * e); for (let k = 0; k < n; k++) { const m = (k + 0.5) / n * 2 * Math.PI, c = Math.cos(m), z = Math.sin(m), N = [F.t[0] * c + F.n[0] * z, 0, F.t[1] * c + F.n[1] * z]; g.quad(at(k, r * 0.86, y + 0.01), at(k + 1, r * 0.86, y + 0.01), at(k + 1, r, y + h), at(k, r, y + h), N); } g.poly(Array.from({ length: n }, (_, k) => at(k, r * 0.94, y + h - 0.05)), [0, 1, 0]); };
  tub(s - 1.9, d1 - 0.22, 0.15, 0.32, [214, 216, 210]); tub(s + 2.0, d1 - 0.24, 0.15, 0.32, [44, 92, 160]); M([40, 42, 44]); bar(s + 2.3, s + 2.325, y + 0.02, y + 1.75, d1 - 0.1, d1 - 0.075); bar(s + 2.14, s + 2.48, y + 1.73, y + 1.77, d1 - 0.1, d1 - 0.07);
}
