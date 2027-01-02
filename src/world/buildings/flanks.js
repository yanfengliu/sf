// The sides and the back of tall houses, from six floors on. Behind every column of windows lies the same room on all floors - a parlour, a pair of bedrooms, a kitchen, a bath, or nothing but a flue -, so such a wall has columns of different windows,
// never one window over and over. Old offices show their frame of concrete there, with pairs of windows in each field; towers of flats of the fifties to the eighties their floors, balconies above each other, wide panes that slide.
// The near version (house.js) and the far one (../town/massing.js, ../town/material.js) read the same table and count the same way: whatever a wall gets here follows from its length and its heading as the far version keeps them (1/16 m) and from the seed of the house, and is equal at every distance.
import { Face, MAT, bar, rng } from './geo.js';
import { balcony, shade } from './parts.js';
import { pours } from './pours.js';
import { T } from './types.js';

// What a column can hold: width of its window or its pair of windows, their height, the sill over the floor, how they open, how many stand beside each other, width of a balcony before it.
export const PANES = [
  [0, 0, 0], // nothing: the flues, or the wall of a stair
  [1.90, 1.55, 0.72, 'tri', 1], // parlour: a wide pane between two narrow ones
  [1.69, 1.50, 0.77, 'dh', 2], // bedrooms: a pair
  [0.92, 1.50, 0.77, 'dh', 1],
  [0.52, 0.90, 1.37, 'dh', 1], // bath
  [0.86, 1.10, 1.17, 'dh', 1], // kitchen
  [2.55, 2.05, 0.90, 'dh', 2], // office: a pair between two columns of the frame
  [0.95, 1.45, 1.45, 'dh', 1], // office: washrooms, stairs
  [2.40, 2.10, 0.06, 'sl', 1, 3.1], // tower: the door to a balcony
  [2.25, 1.45, 0.85, 'sl', 1],
  [1.30, 1.35, 0.95, 'sl', 1],
  [0.66, 0.70, 1.60, 'fx', 1], // tower: bath
  [0.62, 1.55, 0.75, 'fx', 1], // tower: a slit from floor to floor
];
export const FLATS = 1, FRAME = 2, SLAB = 3; // the kinds of wall
// Eight columns each, as digits of PANES: four rows for FLATS, four for FRAME, for SLAB two with balconies, two with wide panes, two with slits.
export const ROWS = ['14305243', '23453140', '34205413', '13425340', '66670660', '67660666', '06667666', '66066760', '89ba89a9', '98ab9a89', '99a999b9', 'a99b9a99', 'c0cc0bc0', 'cc0ac0cb'];
const CELL = { [FLATS]: 2.7, [FRAME]: 4.9, [SLAB]: 3.5 };
export const countOf = (mode, L) => mode === FLATS ? Math.max(1, Math.floor((L - 0.5) / CELL[FLATS])) : Math.max(1, Math.floor(L / CELL[mode] + 0.5));
const OLD = new Set([T.APT_BRICK, T.APT_STUCCO, T.HOTEL, T.APT_DECO, T.TOWER_OLD, T.FLATS_SHOPS, T.STUCCO_SHOPS]), OFFICES = new Set([T.OFFICE_EARLY, T.OFFICE_DECO]), TOWERS = new Set([T.APT_SLAB, T.TOWER_60S]);
// Which of them the walls of a house are, 0: none. nf: its floors.
export const flankOf = (st, nf) => nf < 6 || st.type === undefined || st.glazed || st.round ? 0 : TOWERS.has(st.type) ? SLAB : OLD.has(st.type) && !st.late ? FLATS : OFFICES.has(st.type) ? FRAME : 0;
// Two more bits for the far version. SLAB: 0 balconies with solid parapets, 1 with rails, 2 wide panes, 3 slits. Else the belts over the lowest floors and under the highest (st.tiers): 1 one and one, 2 two and two, 3 one below and two above.
export const extraOf = (st, nf) => flankOf(st, nf) === SLAB ? st.slits ? 3 : st.balcony ? st.balcony === 'solid' ? 0 : 1 : 2 : st.tiers && nf > st.tiers.base + st.tiers.cap ? st.tiers.base > 1 ? 2 : st.tiers.cap > 1 ? 3 : 1 : 0;
// The mean of a row: width of its windows by column, their height and their sill.
export const meansOf = row => { const p = [...row].map(c => PANES[parseInt(c, 16)]), w = p.reduce((a, q) => a + q[0], 0), h = p.reduce((a, q) => a + q[0] * q[1], 0) / w, m = p.reduce((a, q) => a + q[0] * (q[2] + q[1] / 2), 0) / w; return [w / 8, h, m - h / 2]; };
const thin = v => Math.max(-4096, Math.min(4095, Math.round(v * 16)));
// A wall from a to b in the axes of its house as the far version knows it: how long it is and which quarter of the compass it faces.
export function wayOf(r, a, b) { const c = Math.cos(r.a), s = Math.sin(r.a), out = ([u, v]) => [thin(u * c + v * s), thin(-u * s + v * c)], p = out(a), q = out(b), dx = q[0] - p[0], dz = q[1] - p[1]; return { L: Math.hypot(dx, dz) / 16, quarter: (dz > 0 ? 1 : 0) + (dx < 0 ? 2 : 0) }; }
// Which row a wall reads, and where it begins in it. S: the seed of the house, 0 to 255.
const rowOf = (mode, S, quarter, extra) => mode === SLAB ? 8 + 2 * Math.max(0, extra - 1) + (S + quarter & 1) : (S + quarter & 3) + (mode === FRAME ? 4 : 0);
// Its columns: [{ s, kind }], each P wide. w: { r, mode, extra, a, b }
export function columnsOf({ r, mode, extra, a, b }, L) { const w = wayOf(r, a, b), c = countOf(mode, w.L), S = r.seed & 255, row = ROWS[rowOf(mode, S, w.quarter, extra)], P = L / c; return { P, list: Array.from({ length: c }, (_, i) => ({ s: (i + 0.5) * P, kind: parseInt(row[i + (S >> 2) + 3 * w.quarter & 7], 16) })) }; }
// Floors a wall has windows on, as the far version counts them: from its foot `low` (which it keeps in 1/8 m) to its top.
export const firstOf = (low, sill, G, fh) => Math.ceil((Math.floor((low + 2) * 8) / 8 - 2 + 1.4 - G - sill) / fh), floorsOf = (top, G, fh) => Math.max(0, Math.floor((Math.round((top + 2) * 16) / 16 - 2 - 0.28 - G) / fh + 0.02));
// The top of a wall as a function of the metres along it. line: roofLine() of levels.js, up: what stands on it where the roof is level.
export const edgeOf = (line, up) => s => { let i = 0; while (i < line.length - 2 && s > line[i + 1][0]) i++; const [a, p, f] = line[i], [b, q, h] = line[i + 1], y0 = p + (f ? up : 0), y1 = q + (h ? up : 0); return b - a < 1e-6 ? Math.min(y0, y1) : y0 + (y1 - y0) * Math.max(0, Math.min(1, (s - a) / (b - a))); };

// The windows of such a wall. w: { r, a, b, mode, extra, G, fh, low: its foot for the far version, lo(s): the ground before it, top(s): its top with an edge of 0.2 m, win(s0, s1, y0, y1, op): a window }
export function flank(F, w) {
  const { mode, G, fh, lo, top, win } = w, L = F.L, { P, list } = columnsOf(w, L), out = [];
  for (const { s, kind } of list) { const [wide, tall, sill, op, n] = PANES[kind], o = Math.min(wide, P - 0.6) / 2, h = Math.min(tall, fh - 0.5 - sill); if (!kind || o < 0.2) continue; const end = Math.min(floorsOf(top(s - o), G, fh), floorsOf(top(s + o), G, fh));
    for (let k = firstOf(w.low, sill, G, fh); k < end; k++) { const y0 = G + k * fh + sill; if (y0 < lo(s) + (mode === SLAB ? 0.02 : 0.45)) continue; const first = { ...win(s - o, s + o, y0, y0 + h, op, k), f: k }; if (n < 2 || o < 0.6) { out.push(first); continue; } const e = o - 0.065; out.push({ ...first, s1: s - o + e }, { ...first, s0: s + o - e }); } }
  return out;
}

// What stands on the blank columns. Plain numbers, since the far version builds the flues too: { s, w, d, y0, y1 } from the wall's foot to over its edge.
export function fluesOf(w, L, foot, top) { if (w.mode !== FLATS) return []; const { P, list } = columnsOf(w, L), S = w.r.seed & 255, out = []; list.forEach(({ s, kind }, i) => { if (kind || P < 2 || L < 5) return; const w = 0.72 + 0.12 * ((S >> 3) + i & 3), y1 = Math.min(top(s - w / 2), top(s + w / 2)) + 1.1 + 0.3 * ((S >> 5) + i & 3); if (y1 - foot > 8) out.push({ s, w, d: 0.38, y0: foot, y1 }); }); return out; }
// Everything that stands before such a wall. w as for flank(), and: lod, det(y): the level of what is y metres up, holes: its windows, mat, col, board: the wall, trim: the colour of belts, st, foot: where it begins, from: the roof of the neighbour before it, skin: { gnd, hi, pen } of the wall (house.js)
export function dressFlank(F, w) {
  const mouths = []; dress(F, w, mouths); const L = F.L, from = Math.max(w.from ?? -99, Math.min(w.lo(0.1), w.lo(L / 2), w.lo(L - 0.1))); if (w.skin) pours(F, { ...w.skin, seed: w.r.seed, lod: w.lod, mat: w.mat, col: w.col, holes: w.holes, top: w.top, foot: from, G: w.G, fh: w.fh, mouths });
}
function dress(F, w, mouths) {
  const { r, mode, lod, lo, top, holes, mat, col, board } = w, g = F.g, L = F.L, sd = r.seed & 255, R = rng(r.seed * 131 + Math.round(F.L * 7) + 5), { P, list } = columnsOf(w, L), foot = s => Math.max(lo(s) - 0.3, w.from ?? -99);
  if (mode === FRAME) frame(F, w, P, list.length); if (w.blank) return; if (mode === SLAB) { slab(F, w, P, list); return; } if (sd & 64) belts(F, w); if (mode === FRAME) return;
  for (const q of fluesOf(w, L, w.foot, top)) {
    g.pen(mat, shade(col, 0.97), sd, board); F.box(q.s - q.w / 2, q.s + q.w / 2, q.y0, q.y1, 0, q.d, 'FLR'); const B = new Face(g, at(F, q.s + q.w / 2, -0.2), at(F, q.s - q.w / 2, -0.2)), t = top(q.s) - 0.1; B.front(0, B.L, t, q.y1, 0); for (const e of [-1, 1]) { const s = q.s + e * q.w / 2; g.quad(F.p(s, t, -0.2), F.p(s, t, 0), F.p(s, q.y1, 0), F.p(s, q.y1, -0.2), [F.t[0] * e, 0, F.t[1] * e]); }
    g.pen(MAT.CONCRETE, [150, 145, 136], sd); F.box(q.s - q.w / 2 - 0.05, q.s + q.w / 2 + 0.05, q.y1, q.y1 + 0.1, -0.25, q.d + 0.05, lod > 1 ? 'FLRT' : 'FLRTB'); if (lod < 2) { g.pen(MAT.METAL, [112, 78, 60], sd); for (const e of [-0.2, 0.2]) bar(g, F.p(q.s + e * q.w, q.y1 + 0.1, 0.1), F.p(q.s + e * q.w, q.y1 + 0.38, 0.1), 0.09, lod ? 5 : 8); }
  }
  // Pipes of the baths: one beside every second column of small windows, through the edge of the roof and a little further.
  const tone = R() < 0.62 ? shade(col, 0.9) : R() < 0.5 ? [148, 148, 144] : [112, 84, 66]; let n = R() < 0.5 ? 1 : 0;
  for (const { s, kind } of list) { if (kind !== 4 && kind !== 5 || P < 2) continue; if (n++ & 1) continue; const e = (R() < 0.5 ? -1 : 1) * (PANES[kind][0] / 2 + 0.34), x = s + e, y0 = foot(x), y1 = top(x) + 0.45; if (x < 0.15 || x > L - 0.15 || y1 - y0 < 6) continue; g.pen(MAT.METAL, tone, sd, 1); if (!lod) bar(g, F.p(x, y0, 0.085), F.p(x, y1, 0.085), 0.055, 7); else F.box(x - 0.05, x + 0.05, y0, y1, 0.02, 0.13, lod > 1 ? 'F' : 'FLR');
    if (!lod) for (let y = y0 + 1.5; y < y1 - 0.6; y += w.fh) { F.box(x - 0.085, x + 0.085, y, y + 0.05, 0, 0.15, 'FLRTB'); } }
  if (lod > 1) return;
  // The small mouths of fans beside the baths, and of ovens beside the kitchens.
  for (const h of holes) { if (h.s1 - h.s0 > 0.9 || h.y1 - h.y0 > 1.2 || h.s0 < 0.6 || h.s1 > L - 0.6) continue; const x = h.s0 - 0.28, y = h.y1 - 0.12, pipe = 0.11; mouths.push([x, y - pipe]); g.pen(MAT.METAL, shade(col, 0.72), sd, 1); if (lod) F.front(x - pipe, x + pipe, y - pipe, y + pipe, 0.03); else { F.box(x - pipe, x + pipe, y - pipe, y + pipe, 0, 0.07, 'FLRTB'); g.pen(MAT.DARK, [26, 26, 26], sd); F.front(x - pipe + 0.02, x + pipe - 0.02, y - pipe + 0.015, y - 0.02, 0.073); } }
}
const at = (F, s, d) => { const p = F.p(s, 0, d); return [p[0], p[2]]; };
// Belts at the heights of those on the front, flat and narrow.
function belts(F, w) { const { st, nf, G, fh, top, lod } = w, L = F.L; if (!st.tiers || nf <= st.tiers.base + st.tiers.cap) return; F.g.pen(MAT.TRIM, w.trim, w.r.seed & 255, 1); for (const k of [st.tiers.base, nf - st.tiers.cap]) { const y = G + k * fh + 0.08; if (y < Math.max(w.foot + 1, w.from ?? -99) || y > Math.min(top(0.05), top(L - 0.05)) - 0.6) continue; F.box(0, L, y - 0.06, y + 0.06, 0, 0.06, lod > 1 ? 'F' : 'FTB'); } }

// The frame of an office block where the street does not see it: columns and floors of concrete, brick or plaster between them. Its colour lies between that of the wall and that of bare cement; the far version mixes the same.
export const CEMENT = [0.36, 0.335, 0.29], POST = 0.55, BEAM = 0.45, EDGE = 0.2; // linear; how broad a column and how high a beam is, and the edge of a floor on a tower
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, srgb = l => 255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
export const framed = col => col.map((c, i) => srgb(0.45 * lin(c) + 0.55 * CEMENT[i]));
function frame(F, w, P, c) {
  const { lod, lo, top, G, fh, r } = w, g = F.g, L = F.L, sd = r.seed & 255, d = 0.035, y0 = Math.max(Math.min(lo(0.1), lo(L - 0.1)) - 0.3, w.from ?? -99); if (L < 2.5) return; g.pen(MAT.CONCRETE, framed(w.col), sd, 1); const S = lod ? 'F' : 'FLR', edge = s => Math.min(top(Math.max(0.02, s - 0.2)), top(Math.min(L - 0.02, s + 0.2))) - 0.12;
  for (let i = 0; i <= c; i++) { const a = Math.max(0, i * P - POST / 2), b = Math.min(L, i * P + POST / 2), y1 = edge(i * P); if (y1 - y0 > 0.5) F.box(a, b, y0, y1, 0, d, S); }
  for (let i = 0; i < c; i++) { const a = i * P + POST / 2, b = (i + 1) * P - POST / 2, t = Math.min(edge(a), edge(b)); if (b - a < 0.3) continue; for (let k = Math.ceil((y0 - G) / fh); ; k++) { const y = G + k * fh; if (y + 0.02 > t) break; if (y - BEAM < y0) continue; F.box(a, b, y - BEAM, y, 0, d, lod ? 'F' : 'FTB'); } }
}
// A tower of flats: the edge of every floor shows, and balconies stand above each other. Slits between uprights have no such edges.
export const DEEP = 1.3; // metres a balcony stands out
function slab(F, w, P, list) {
  const { extra, G, fh, top, r, st, holes, det } = w, g = F.g, L = F.L, sd = r.seed & 255, low = Math.max(w.foot, w.from ?? -99), hi = Math.min(top(0.05), top(L - 0.05));
  if (extra < 3) { g.pen(MAT.CONCRETE, framed(w.col), sd, 1); for (let k = Math.ceil((low - G) / fh), y; (y = G + k * fh) < hi - 0.3; k++) F.box(0, L, y - EDGE, y, 0, 0.03, w.lod ? 'F' : 'FTB'); }
  else { g.pen(w.mat, shade(w.col, 0.93), sd, w.board); for (let i = 0; i <= list.length; i++) { const s = Math.min(L - 0.2, Math.max(0.2, i * P)); F.box(s - 0.2, s + 0.2, low, Math.min(top(s - 0.19), top(s + 0.19)) - 0.1, 0, 0.14, w.lod > 1 ? 'F' : 'FLR'); } }
  if (extra > 1) return; const wide = PANES[8][5], own = { ...st, wallMat: w.mat, wallCol: shade(w.col, 0.97), slabCol: framed(w.col), railCol: st.railCol ?? [40, 41, 43] };
  for (const h of holes) if (h.f > 0 && h.y1 - h.y0 > 1.9) { const s = (h.s0 + h.s1) / 2, b = Math.min(wide, P - 0.24) / 2, y = G + h.f * fh; balcony(F, s - b, s + b, y, DEEP, extra ? 'bars' : 'solid', own, det(y), sd); }
}
