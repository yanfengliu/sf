// Facade parts: windows, doors, garage doors, bays, fire escapes, balconies. Every part exists in a near version (lod 0) and a light one (lod 1) with the same layout.
import { MAT, Face, bar, clamp, note, sweep } from './geo.js';
import { BX, BY } from './walls/laid.js';
import { archFrame, frame, moulded, posts } from './casing.js';
import { worn } from './ledges.js';

export const shade = (c, k) => c.map(v => clamp(Math.round(v * k), 0, 255));
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const WHITE = [236, 232, 222];

// ---- glass with a room behind it. uv = position from the window centre, half size; bytes: seed, covering, room, drawn frame
// Coated or tinted glass (op.coat: its colour), as curtain walls and offices since the fifties have it: by day it shows the sky in its own colour and blinds only faintly. Its coverings are 5 bare, 6 roller blind, 7 slats, its colour stands where that of a drawn frame would; a frame is light (bit 7 of the last byte) or dark
const COATED = [5, 5, 5, 6, 7], bright = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 105;
function pane(F, s0, s1, y0, y1, d, op, frame = 0) {
  const g = F.g, cs = (op.s0 + op.s1) / 2, cy = (op.y0 + op.y1) / 2, hw = (op.s1 - op.s0) / 2, hh = (op.y1 - op.y0) / 2;
  if (op.coat) g.pen(MAT.GLASS, op.coat, op.seed, COATED[op.cover], op.room, frame | (op.glass && bright(op.glass) ? 128 : 0)); else g.pen(MAT.GLASS, op.glass || [30, 34, 38], op.seed, op.cover, op.room, frame); F.front(s0, s1, y0, y1, d, (s, y) => [s - cs, y - cy, hw, hh]);
}
// One sash: a frame of width f around glass, with nx by ny lights divided by thin bars.
function sash(F, s0, s1, y0, y1, d, f, nx, ny, col, op, seed) {
  const g = F.g; g.pen(MAT.TRIM, col, seed, 1); F.box(s0, s0 + f, y0, y1, d - 0.035, d, 'FR'); F.box(s1 - f, s1, y0, y1, d - 0.035, d, 'FL'); F.box(s0 + f, s1 - f, y0, y0 + f * 1.25, d - 0.035, d, 'FT'); F.box(s0 + f, s1 - f, y1 - f, y1, d - 0.035, d, 'FB');
  const a0 = s0 + f, a1 = s1 - f, b0 = y0 + f * 1.25, b1 = y1 - f, m = 0.011; for (let i = 1; i < nx; i++) { const s = a0 + (a1 - a0) * i / nx; F.box(s - m, s + m, b0, b1, d - 0.03, d - 0.006, 'FLR'); } for (let j = 1; j < ny; j++) { const y = b0 + (b1 - b0) * j / ny; F.box(a0, a1, y - m, y + m, d - 0.03, d - 0.006, 'FTB'); }
  if (op.putty) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) putty(F, i ? a0 + (a1 - a0) * i / nx + m : a0, i + 1 < nx ? a0 + (a1 - a0) * (i + 1) / nx - m : a1, j ? b0 + (b1 - b0) * j / ny + m : b0, j + 1 < ny ? b0 + (b1 - b0) * (j + 1) / ny - m : b1, d);
  pane(F, a0, a1, b0, b1, d - 0.026, op, kindOf(op) << 3 | (op.putty ? 128 : 0)); // its bars stand there: low bits 0, see glass.js
}
// Panes of old wooden sashes sit in putty: a slope a centimetre wide all round, from the wood down to the glass, painted over with the sash. Where two of them cross in a corner, the one in front shows, which is the mitre.
function putty(F, s0, s1, y0, y1, d) {
  const u = d - 0.008, v = d - 0.0255, w = 0.0105, l = Math.hypot(w, u - v), side = (a, b, c, e, t, y) => F.g.quad(F.p(a[0], a[1], u), F.p(b[0], b[1], u), F.p(c[0], c[1], v), F.p(e[0], e[1], v), [(F.t[0] * t * (u - v) + F.out[0] * w) / l, y * (u - v) / l, (F.t[1] * t * (u - v) + F.out[2] * w) / l]);
  side([s0, y0], [s0, y1], [s0 + w, y1], [s0 + w, y0], 1, 0); side([s1, y0], [s1, y1], [s1 - w, y1], [s1 - w, y0], -1, 0); side([s0, y0], [s1, y0], [s1, y0 + w], [s0, y0 + w], 0, 1); side([s0, y1], [s1, y1], [s1, y1 - w], [s0, y1 - w], 0, -1);
}
const kindOf = op => ({ dh: 1, cas: 2, sl: 3, fx: 4, tri: 5 }[op.k] || 1);
// How a window is divided, and in bit 7 whether its glass is from before the war (glass.js). A slider has been put in later.
const frameId = (op, w) => (w.putty && op.k !== 'sl' && !op.coat ? 128 : 0) | kindOf(op) | (Math.min(7, op.k === 'fx' && w.nx > 1 ? w.nx * Math.max(1, Math.round((op.s1 - op.s0) / (w.mull || 1.5))) : w.nx || 1) << 3) | ((w.ny || 1) > 1 ? 64 : 0);
const pack332 = c => (c[0] >> 5) << 5 | (c[1] >> 5) << 2 | c[2] >> 6;
// ---- arches. An opening is always cut square; the wall then fills its two upper corners down to the arch. how: 'round' or 'seg' (a flat segment of a circle); wall: { mat, col, sd, board }
// Tiles or shingles on the pitched parts of a roof, and their colour. rc: the roof from the air
// What the slopes of a roof are covered with. The colour of a roof was read off its larger part: where that is flat, the slopes in front take the colour their kind of house has.
const level = r => { const eu = [0, ...r.us, 0], ev = [0, ...r.vs, 0]; let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9, flat = 0, all = 0; for (const p of r.ring) { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); } eu[0] = u0; eu[eu.length - 1] = u1; ev[0] = v0; ev[ev.length - 1] = v1; for (let j = 0; j + 1 < ev.length; j++) for (let i = 0; i + 1 < eu.length; i++) { const k = r.cell[j * (eu.length - 1) + i], a = Math.max(0, eu[i + 1] - eu[i]) * Math.max(0, ev[j + 1] - ev[j]); if (k < 0) continue; all += a; if (r.roof[k].h !== undefined) flat += a; } return all ? flat / all : 0; };
export const pitchOf = (rc, st, r) => {
  if (st.type === undefined) return { tiled: st.kind === 'marina' || rc[0] > rc[2] + 30, col: st.roofCol || shade(rc, 0.92) };
  const own = level(r) < 0.5, red = ((rc[0] + 4) / (rc[2] + 4)) ** 2.2, tiled = !!(st.pitchTile || st.pent?.tile) || own && !st.gable && red > 2.3; return { tiled, col: tiled ? mix(st.tileCol, shade(rc, 0.95), !own ? 0 : red > 1.9 ? 0.6 : 0.2) : own ? mix(st.roofCol ?? rc, shade(rc, 0.95), 0.85) : st.roofCol ?? shade(rc, 0.9) };
};
// One colour for a roof of two tones, for the eye far away.
export const wornRoof = (rc, rd) => { if (!rd) return rc; const s = (rd >> 4) / 30, k = 1 - s + s * 2 ** (((rd & 15) - 8) / 2); return rc.map(v => clamp(Math.round(v * k ** (1 / 2.2)), 0, 255)); };
export const riseOf = (how, W, H) => how === 'seg' ? W * 0.16 : Math.min(W / 2, H * 0.42);
const arcOf = (how, c, hw, y0, rise, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; if (how === 'seg') { const x = 2 * u - 1; return [c + hw * x, y0 + rise * (1 - x * x)]; } const a = Math.PI * u; return [c - hw * Math.cos(a), y0 + rise * Math.sin(a)]; });
export function archFill(F, s0, s1, y1, rise, how, wall, lod, { d = 0, back = 0.15 } = {}) {
  const g = F.g, c = (s0 + s1) / 2, y0 = y1 - rise, P = arcOf(how, c, (s1 - s0) / 2, y0, rise, lod > 1 ? 4 : lod ? 8 : 14), uv = (s, y) => [s + F.s0, y, 1.5, 2]; g.pen(wall.mat, wall.col, wall.sd, wall.board || 1);
  for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1]; g.quad(F.p(p[0], p[1], d), F.p(q[0], q[1], d), F.p(q[0], y1 + 0.004, d), F.p(p[0], y1 + 0.004, d), F.out, [uv(...p), uv(...q), uv(q[0], y1), uv(p[0], y1)]); if (lod > 1) continue; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; g.quad(F.p(p[0], p[1], d), F.p(q[0], q[1], d), F.p(q[0], q[1], -back), F.p(p[0], p[1], -back), [F.t[0] * dy / l, -dx / l, F.t[1] * dy / l], [[0, 0, 0, 0], [l, 0, 0, 0], [l, back, 0, 0], [0, back, 0, 0]]); }
}
// A moulding t wide along the arch, with straight legs down to yb.
export function archBand(F, s0, s1, y1, rise, how, yb, t, p, lod) {
  const c = (s0 + s1) / 2, hw = (s1 - s0) / 2, y0 = y1 - rise, n = lod > 1 ? 4 : lod ? 8 : 14, A = arcOf(how, c, hw, y0, rise, n), B = arcOf(how, c, hw + t, y0, rise + t, n), g = F.g, S = lod ? 'F' : 'FLR';
  for (let i = 0; i < n; i++) { const [a, b, q, e] = [A[i], A[i + 1], B[i + 1], B[i]]; g.quad(F.p(a[0], a[1], p), F.p(b[0], b[1], p), F.p(q[0], q[1], p), F.p(e[0], e[1], p), F.out); if (!lod) { const dx = q[0] - e[0], dy = q[1] - e[1], l = Math.hypot(dx, dy) || 1; g.quad(F.p(e[0], e[1], 0), F.p(q[0], q[1], 0), F.p(q[0], q[1], p), F.p(e[0], e[1], p), [-F.t[0] * dy / l, dx / l, -F.t[1] * dy / l]); } }
  if (y0 - yb > 0.05) { F.box(s0 - t, s0, yb, y0, 0, p, S); F.box(s1, s1 + t, yb, y0, 0, p, S); }
}
// How far the bricks over an opening reach beyond it on both sides: ten centimetres, but not into those of the next one, nor beyond the piece of wall a..b.
export const wings = (h, holes, a, b) => holes.reduce(([l, r], q) => q === h || q.y1 < h.y1 - BX || q.y0 > h.y1 + BX ? [l, r] : [q.s1 <= h.s0 + 0.01 ? Math.max(0, Math.min(l, (h.s0 - q.s1) / 2)) : l, q.s0 >= h.s1 - 0.01 ? Math.max(0, Math.min(r, (q.s0 - h.s1) / 2)) : r], [clamp(h.s0 - a, 0, 0.1), clamp(b - h.s1, 0, 0.1)]);
// Bricks on end over a flat opening, as many as fit without cutting one, l and r beyond it. col: the colour of the wall; its seed and kind, for its mortar or its paint.
function soldiers(F, s0, s1, y, [l, r, col], [seed, kind], sd) { const a = s0 - l, W = s1 - s0 + l + r, n = Math.round(W / BY), row = sd % 97; F.g.pen(MAT.BRICK, col, seed, kind, 3, 0); F.front(a, a + W, y, y + BX, 0.004, (s, h) => [h - y, (row + (s - a) / W * n) * BY, 0, 0]); }
/* op: { s0, s1, y0, y1, k, seed, cover, room } with k: dh (double hung), cas (casements), sl (slider), fx (fixed), tri (fixed centre with side sashes), arch
   w: { trim, trimCol, sashCol, depth, nx, ny, head, sill }, head: 0 or 1 a plain board, 2 a hood, 3 a hood on brackets, 4 a pediment, 5 a deep frame all round. op.arch: 'round' or 'seg', then w.wall says what the wall is made of. */
export function windowUnit(F, op, w, lod) {
  const { s0, s1, y0, y1 } = op, g = F.g, r = w.depth, W = s1 - s0, H = y1 - y0, sd = op.seed; const col = w.sashCol; if (op.k === 'void') { g.ao = 0.55; if (lod < 2) { g.pen(w.revealMat ?? MAT.CONCRETE, w.revealCol ?? [150, 146, 138], sd); F.reveal(s0, s1, y0, y1, -0.5); } g.pen(MAT.DARK, [24, 24, 25], sd); F.front(s0, s1, y0, y1, lod < 2 ? -0.5 : 0.012); g.ao = 1; return; } if (g.open) note(F, 'window', s0, s1, y0, y1, -r - 0.026, { cover: op.cover, room: Math.min(op.room, 5), seed: sd, frame: frameId(op, w), col, ...(op.ribbed ? { ribbed: 1 } : {}), ...(op.coat ? { coat: op.coat } : {}), ...(op.room > 5 ? { late: op.room === 7 } : {}) });
  const A = op.arch && w.wall ? op.arch : null, rise = A ? riseOf(A, W, H) : 0; if (lod > 1) { if (A) { archFill(F, s0, s1, y1, rise, A, w.wall, 2, { d: 0.021 }); if (w.trim) { g.pen(MAT.TRIM, w.trimCol, sd, 0); archBand(F, s0, s1, y1, rise, A, y0, w.trim, 0.03, 2); } } const t = A ? 0 : w.trim || 0, cs = (s0 + s1) / 2, cy = (y0 + y1) / 2, e = t ? t + 0.04 : 0; g.pen(MAT.WINDOW, op.coat && !t ? op.coat : w.trimCol, sd, (op.coat && !t ? COATED[op.cover] : op.cover) | op.room << 3 | (t ? w.head > 1 ? 2 : 1 : 0) << 6, frameId(op, w), pack332(col)); F.front(s0 - e, s1 + e, y0 - (t || w.sill ? 0.07 : 0), y1 + (t ? t * 1.15 : 0), 0.015, (s, y) => [s - cs, y - cy, W / 2, H / 2]); return; }
  g.pen(w.revealMat ?? MAT.TRIM, w.revealCol || w.trimCol, sd); const ao = g.ao; g.ao = 0.82; F.reveal(s0, s1, y0, y1, -r - 0.05); g.ao = ao;
  if (A) archFill(F, s0, s1, y1, rise, A, w.wall, lod, { back: r + 0.05 });
  if (w.trim && A) { const [l, r] = lod ? [] : posts(F.cut, op, w.trim), t = lod ? w.trim : Math.min(l, r), p = w.proj ?? 0.03; g.pen(MAT.TRIM, w.trimCol, sd, 0); if (!lod && moulded(t)) archFrame(F, [[s0, y0 - 0.02], ...arcOf(A, (s0 + s1) / 2, W / 2, y1 - rise, rise, 14), [s1, y0 - 0.02]], t, p); else archBand(F, s0, s1, y1, rise, A, y0 - 0.02, t, p, lod); F.box(s0 - t - 0.04, s1 + t + 0.04, y0 - 0.07, y0, 0, p + 0.055, lod ? 'FT' : 'FLRTB'); if (!lod && w.head > 1) { const c = (s0 + s1) / 2; F.box(c - 0.06, c + 0.06, y1 - 0.03, y1 + t + 0.06, 0, p + 0.04, 'FLRTB'); archBand(F, s0 - t, s1 + t, y1 + t, rise + t, A, y1 - rise + t, 0.045, p + 0.06, 0); } }
  else if (w.trim) { // casing boards, sill and head
    const t = w.trim, p = w.proj ?? 0.03; g.pen(MAT.TRIM, w.trimCol, sd, 0); const S = lod ? 'F' : 'FLRTB', fine = !lod && w.head !== 5 && moulded(t), [l, r] = fine ? posts(F.cut, op, t) : [t, t], a = s0 - l - (l < t ? 0 : 0.04), b = s1 + r + (r < t ? 0 : 0.04); // a, b: how far the sill reaches, to the middle of a post that two windows share
    if (fine) frame(F, s0, s1, y0 - 0.02, y1, t, t * 1.15, p, l, r, w.head > 1); else { F.box(s0 - t, s0, y0 - 0.02, y1, 0, p, S); F.box(s1, s1 + t, y0 - 0.02, y1, 0, p, S); }
    if (!fine || w.head > 1) F.box(s0 - t - (w.head > 1 ? 0.04 : 0), s1 + t + (w.head > 1 ? 0.04 : 0), y1, y1 + t * 1.15, 0, p + 0.008, S);
    F.box(a, b, y0 - 0.07, y0 - 0.0, 0, p + 0.055, lod ? 'FT' : 'FLRTB'); if (!lod) F.box(s0 - l + (l < t ? 0 : 0.01), s1 + r - (r < t ? 0 : 0.01), y0 - 0.07 - t * 0.7, y0 - 0.07, 0, p - 0.008, 'FLRB');
    if (w.head > 1 && !lod) { F.box(s0 - t - 0.07, s1 + t + 0.07, y1 + t * 1.15, y1 + t * 1.15 + 0.035, 0, p + 0.05); F.box(s0 - t - 0.10, s1 + t + 0.10, y1 + t * 1.15 + 0.035, y1 + t * 1.15 + 0.075, 0, p + 0.085); }
    else if (w.head > 1) F.box(s0 - t - 0.10, s1 + t + 0.10, y1 + t * 1.15, y1 + t * 1.15 + 0.075, 0, p + 0.08, 'FTB');
    const yh = y1 + t * 1.15, cs = (s0 + s1) / 2; if (w.head === 3) for (const s of [s0 - t * 0.5, s1 + t * 0.5]) F.box(s - 0.045, s + 0.045, yh - 0.24, yh, 0, p + 0.07, lod ? 'F' : 'FLRB');
    else if (w.head === 4) { const hw = W / 2 + t + 0.10, h = hw * 0.36, y = yh + 0.07, d = p + 0.03; g.poly([F.p(cs - hw, y, d), F.p(cs + hw, y, d), F.p(cs, y + h, d)], F.out); for (const k of [-1, 1]) { const l = Math.hypot(hw, h), n = [F.t[0] * k * h / l, hw / l, F.t[1] * k * h / l], e = d + 0.06; g.quad(F.p(cs + k * hw, y + 0.045, 0), F.p(cs, y + h + 0.045, 0), F.p(cs, y + h + 0.045, e), F.p(cs + k * hw, y + 0.045, e), n); g.quad(F.p(cs + k * hw, y - 0.01, e), F.p(cs, y + h - 0.01, e), F.p(cs, y + h + 0.045, e), F.p(cs + k * hw, y + 0.045, e), F.out); } }
    else if (w.head === 5) for (const [a, b, c, e] of [[s0 - t, s0 - t + 0.05, y0 - 0.07, yh], [s1 + t - 0.05, s1 + t, y0 - 0.07, yh], [s0 - t, s1 + t, yh - 0.05, yh], [s0 - t, s1 + t, y0 - 0.12, y0 - 0.07]]) F.box(a, b, c, e, p, 0.17, 'FLRTB');
  } else if (w.sill) { g.pen(MAT.TRIM, w.trimCol, sd, 0); F.box(s0 - 0.05, s1 + 0.05, y0 - 0.06, y0 + 0.006, -r - 0.045, 0.05, lod ? 'FT' : 'FLRTB'); /* it reaches under the frame, or bricks show between the two */ }
  if (!A && !w.trim && op.wing && w.lay) soldiers(F, s0, s1, y1, op.wing, w.lay, sd);
  if (lod) { pane(F, s0, s1, y0, y1, -r, { ...op, glass: col }, frameId(op, w)); return; }
  const f = w.stile || 0.045, mid = y0 + H * (w.split || 0.5); op.putty = w.putty && op.k !== 'sl' && !op.coat;
  if (op.k === 'dh') { sash(F, s0, s1, mid - 0.018, y1, -r, f, w.nx || 1, w.ny || 1, col, op, sd); sash(F, s0, s1, y0, mid + 0.018, -r - 0.036, f, w.lx || 1, w.ly || 1, col, op, sd); if (A && rise > 2 * f) { g.pen(MAT.TRIM, col, sd, 1); archBand(F, s0 + f, s1 - f, y1 - f, rise - f, A, y1 - rise, f, 0.004 - r, 0); } } // its upper rail follows the arch
  else if (op.k === 'cas') { const n = Math.max(1, Math.round(W / 0.62)); for (let i = 0; i < n; i++) sash(F, s0 + W * i / n, s0 + W * (i + 1) / n, y0, y1, -r - (i % 2) * 0.004, f, w.nx || 1, w.ny || 1, col, op, sd); }
  else if (op.k === 'sl') { const m = s0 + W * (sd % 3 === 0 ? 0.36 : 0.5), a = (sd & 1) ? 0.03 : 0; sash(F, s0, m + 0.02, y0, y1, -r - a, f * 0.75, 1, 1, col, op, sd); sash(F, m - 0.02, s1, y0, y1, -r - (0.03 - a), f * 0.75, 1, 1, col, op, sd); }
  else if (op.k === 'tri') { const a = Math.min(0.75, W * 0.24), m = 0.07; g.pen(MAT.TRIM, w.trimCol, sd, 1); F.box(s0 + a, s0 + a + m, y0, y1, -r - 0.05, -0.01, 'FLR'); F.box(s1 - a - m, s1 - a, y0, y1, -r - 0.05, -0.01, 'FLR'); for (const [p, q] of [[s0, s0 + a], [s1 - a, s1]]) { sash(F, p, q, mid - 0.018, y1, -r, f, 1, 1, col, op, sd); sash(F, p, q, y0, mid + 0.018, -r - 0.036, f, 1, 1, col, op, sd); } sash(F, s0 + a + m, s1 - a - m, y0, y1, -r, f, w.nx || 1, w.ny || 1, col, op, sd); }
  else { const n = Math.max(1, Math.round(W / (w.mull || 1.5))); for (let i = 0; i < n; i++) sash(F, s0 + W * i / n, s0 + W * (i + 1) / n, y0, y1, -r, f * 0.8, w.nx || 1, op.trans ? 2 : w.ny || 1, col, op, sd); }
}
export const coverFor = (R, res = true) => { const x = R(); return res ? (x < 0.12 ? 0 : x < 0.44 ? 1 : x < 0.64 ? 2 : x < 0.80 ? 3 : 4) : (x < 0.5 ? 0 : x < 0.7 ? 3 : 4); };

// ---- doors
export function garageDoor(F, op, st, lod) {
  // Keep the original bay, entrance and random draws in house.js. The car
  // is let into the bank below, so the house has a basement wall here.
  if (op.bank) {
    const { s0, s1, y0, y1, seed } = op;
    F.g.pen(st.baseMat, st.baseCol, seed);
    F.front(s0, s1, y0, y1, 0);
    if (!lod) {
      const c = (s0 + s1) / 2;
      F.g.pen(MAT.METAL, [55, 56, 53], seed);
      F.box(c - 0.27, c + 0.27, y1 - 0.58, y1 - 0.31, 0, 0.012, 'FLRTB');
      F.g.pen(MAT.METAL, st.trimCol, seed);
      for (let i = 0; i < 4; i++) {
        const h = y1 - 0.54 + 0.06 * i;
        F.box(c - 0.25, c + 0.25, h, h + 0.024, 0.012, 0.04, 'FLRTB');
      }
    }
    return;
  }
  const { s0, s1, y0, y1 } = op, g = F.g, r = lod > 1 ? -0.015 : op.r ?? 0.22, cs = (s0 + s1) / 2, hw = (s1 - s0) / 2; if (lod < 2) { g.pen(st.baseMat, st.baseCol, op.seed); g.ao = 0.7; F.reveal(s0, s1, y0, y1, -r); g.ao = 1; }
  const ys = op.floor ?? y0; if (g.open) note(F, 'garage', s0, s1, ys, y1, -r, { seed: op.seed, ...(op.slot !== undefined ? { slot: op.slot } : {}) }); const cy = (ys + y1) / 2, hh = (y1 - ys) / 2; g.pen(MAT.GARAGE, st.garCol, op.seed, st.garKind); F.front(s0, s1, y0, y1, -r, (s, y) => [s - cs, y - cy, hw, hh]);
  if (!lod) { g.pen(MAT.TRIM, st.trimCol, op.seed); const t = 0.09; if (st.garTrim) { F.box(s0 - t, s0, y0, y1 + t, 0, 0.025, 'FLRT'); F.box(s1, s1 + t, y0, y1 + t, 0, 0.025, 'FLRT'); F.box(s0, s1, y1, y1 + t, 0, 0.025, 'FTB'); } g.pen(MAT.METAL, [70, 68, 64], op.seed); F.box(cs - 0.09, cs + 0.09, ys + 0.62, ys + 0.66, -r, -r + 0.035);
    if ((op.seed ?? 0) % 10 < 7) for (const s of hw > 1.7 ? [s0 + 0.32, s0 + 0.55, s1 - 0.55, s1 - 0.32] : [s0 + 0.32, s1 - 0.32]) { const a = s - 0.085, b = s + 0.085, y = Math.max(ys, y0) + 0.13; g.pen(MAT.METAL, shade(st.garCol, 0.88), op.seed); F.box(a, b, y, y + 0.12, -r, -r + 0.010, 'FLRT'); g.pen(MAT.DARK, [22, 22, 22], op.seed); for (let i = 0; i < 3; i++) F.front(a + 0.012, b - 0.012, y + 0.014 + i * 0.036, y + 0.034 + i * 0.036, -r + 0.012); } } // vents in the lowest panel: a garage with a water heater must have them
}
// Its edges show when it stands open.
function doorLeaf(F, s0, s1, y0, y1, d, col, seed, kind, edges = false) { if (edges) { F.g.pen(MAT.TRIM, col, seed); F.box(s0, s1, y0, y1, d - 0.044, d, 'LRT'); } const cs = (s0 + s1) / 2, cy = (y0 + y1) / 2; F.g.pen(MAT.DOOR, col, seed, kind); F.front(s0, s1, y0, y1, d, (s, y) => [s - cs, y - cy, (s1 - s0) / 2, (y1 - y0) / 2]); }
// A fixed fan of iron recessed into the arch. Keep a full-height way
// through the centre even if the spring is lower there. The bearings
// land on the same polygon that fills the arch at this detail level.
function fanlight(F, op, how, rise, lod) {
  const { s0, s1, y1, floor, r } = op, spring = y1 - rise;
  const y = Math.max(spring, floor + 2.12);
  if (r < 0.5 || y1 - y < 0.18) return;
  const c = (s0 + s1) / 2, arc = arcOf(how, c, (s1 - s0) / 2, spring, rise, lod ? 8 : 14);
  const i = arc.findIndex(p => p[1] >= y), a = arc[i - 1], b = arc[i];
  const x = i ? a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) : s0;
  F.box(x, 2 * c - x, y - 0.015, y + 0.015, -0.19, -0.16, 'FTB');
  const hub = F.p(c, y, -0.175);
  for (const [s, h] of arc) if (h > y + 0.055) bar(F.g, hub, F.p(s, h, -0.175), 0.009);
}

// Recessed porch: steps up, side walls, door with transom, lamp.
// One plain inward leaf. Keep its closed face and latch on the opening
// survey. The pin stands 18 mm in from its edge, on the inside face.
// Allow the closing edge to turn past the jamb on its way off the stop.
const HOME_PIN = { along: 0.018, back: 0.038, gap: 0.004, head: 0.003 };
function weatherstrip(F, a, b, low, high, d) {
  const { gap, head } = HOME_PIN, n = [-F.n[0], 0, -F.n[1]];
  const strip = (x, y, u, v, e, faces) => {
    F.box(x, u, y, v, d + e, d + 0.024, faces);
    const at = (p, h) => F.p(p, h, d + e);
    F.g.quad(at(u, y), at(x, y), at(x, v), at(u, v), n);
  };
  strip(a - gap, low, a + 0.005, high - 0.005, 0.018, 'FR');
  strip(b - 0.005, low, b + gap, high - 0.005, 0.014, 'FL');
  strip(a - gap, high - 0.005, b + gap, high + head, 0.018, 'FB');
}
// A painted recess still needs its steps where they project into the street.
function entrySteps(F, op, st, distant) {
  const { s0, s1, gnd, floor, r } = op;
  const rise = floor - gnd, k = Math.max(1, Math.round(rise / 0.17));
  const outside = rise > 0.2 && (r - 0.55) / k < 0.2;
  if (distant && !outside) return;
  F.g.pen(MAT.STONE, st.stepCol, op.seed, 9);
  F.g.ao = 0.85;
  if (outside) {
    F.box(s0, s1, gnd - 0.4, floor, -r, 0.02, 'FT');
    for (let i = 0; i < k - 1; i++) F.box(s0 - 0.1, s1 + 0.1, gnd - 0.7, gnd + rise * (i + 1) / k, 0, 0.28 * (k - 1 - i) + 0.02, 'FLRT');
  } else if (rise > 0.06) {
    const run = Math.min(0.28, (r - 0.55) / k);
    for (let i = 0; i < k; i++) {
      const y = gnd + rise * (i + 1) / k, d1 = -run * i + 0.02, d0 = i === k - 1 ? -r : -run * (i + 1);
      F.box(s0, s1, y - rise / k - (i ? 0 : 0.6), y, d0, d1, 'FT');
    }
  } else F.box(s0, s1, gnd - 0.4, floor, -r, 0.0, 'FT');
}
export function entry(F, op, st, lod, R) {
  const { s0, s1, y0, y1, gnd, floor } = op, g = F.g, r = op.r, W = s1 - s0, cs = (s0 + s1) / 2, sd = op.seed; if (lod > 1) { g.ao = 0.4; g.pen(MAT.STUCCO, shade(st.porchCol, 0.6), sd); F.front(s0, s1, Math.max(y0, gnd - 0.1), y1, 0.012, (s, y) => [s, y, y - gnd, 2]); g.ao = 0.6; doorLeaf(F, cs - 0.45, cs + 0.45, floor, Math.min(y1 - 0.1, floor + 2.1), 0.018, st.doorCol, sd, st.doorKind); if (op.keepStoop && !op.stair) entrySteps(F, op, st, true); g.ao = 1; return; } const P = (s, y, d) => F.p(s, y, d), n = F.out, t = F.t;
  g.ao = 0.62; g.pen(st.porchMat ?? MAT.STUCCO, st.porchCol, sd); for (const [s, k] of [[s0, 1], [s1, -1]]) g.quad(P(s, y0, 0), P(s, y0, -r), P(s, y1, -r), P(s, y1, 0), [t[0] * k, 0, t[1] * k], [[0, y0, y0 - gnd, 2], [r, y0, y0 - gnd, 2], [r, y1, y1 - gnd, 2], [0, y1, y1 - gnd, 2]]);
  g.quad(P(s0, y1, 0), P(s1, y1, 0), P(s1, y1, -r), P(s0, y1, -r), [0, -1, 0], [[0, 0, 0, 0], [W, 0, 0, 0], [W, r, 0, 0], [0, r, 0, 0]]);
  const nd = st.type === undefined ? 0 : clamp(Math.floor((W - 0.08) / 0.84), 1, op.doors || 1), dw = nd > 1 ? Math.min(0.92, (W - 0.1) / nd - 0.12) : Math.min(0.95, W - 0.16), dbl = op.doors > 1 && W > 1.75, dh = 2.08, top = Math.min(y1 - 0.06, floor + dh + 0.42); 
  const doors = nd > 1 ? Array.from({ length: nd }, (_, i) => s0 + 0.05 + (W - 0.1) * (i + 0.5) / nd) : dbl && !nd ? [cs - dw / 2 - 0.08, cs + dw / 2 + 0.08] : [cs], high = top - floor > dh + 0.18 ? top : Math.min(top, floor + dh), wall = (p, q, v0, v1) => { if (q - p > 0.002 && v1 - v0 > 0.002) F.front(p, q, v0, v1, -r, (s, y) => [s, y, y - gnd, 2]); };
  const hinge = op.rightHinge && doors.length === 1 && !op.gate && !op.outward ? 1 : 0;
  const pin = doors.length === 1 && !op.gate && !op.outward && dw >= 0.9 - 1e-6 && top >= floor + dh ? HOME_PIN : null;
  const gap = pin?.gap ?? 0, lift = pin?.head ?? 0;
  g.pen(st.porchMat ?? MAT.STUCCO, st.porchCol, sd); { let p = s0; for (const c of doors) { const a = c - dw / 2, b = c + dw / 2; wall(p, a - gap, y0, y1); wall(a - gap, b + gap, y0, floor); wall(a - gap, b + gap, high + (high === top && top > floor + dh + 0.18 ? 0 : lift), y1); p = b + gap; } wall(p, s1, y0, y1); } g.ao = 0.75; // the wall at the back of the porch, open behind the doors
  // A rectangular grille must pass below the arch, even at the jamb.
  const shape = W > 1.7 ? 'seg' : 'round';
  const rise = op.gate && (op.porch === 'arch' || op.porch === 'tunnel')
    ? riseOf(shape, W, y1 - Math.max(y0, gnd)) : 0;
  const head = y1 - Math.max(0.06, rise + 0.04);
  const low = Math.max(floor, gnd) + 0.05, gates = W > 1.35 ? [[s0, cs - 0.006], [cs + 0.006, s1]] : [[s0, s1]], bars = op.gate && g.open ? { a: [P(s0, 0, -0.1)[0], P(s0, 0, -0.1)[2]], b: [P(s1, 0, -0.1)[0], P(s1, 0, -0.1)[2]], y0: low, y1: head, leaves: gates.length } : null;
  for (const c of doors) { const a = c - dw / 2, b = c + dw / 2; if (g.open) note(F, 'door', a, b, floor, Math.min(top, floor + dh), -r, { door: 'home', floor, seed: sd + (c > cs ? 7 : 0), swing: 1, hinge, col: st.doorCol, look: st.doorKind, ...(pin ? { pin } : {}), ...(op.outward ? { out: 1 } : {}), ...(bars ? { gate: bars } : {}) }); g.pen(MAT.TRIM, st.trimCol, sd);
    F.box(a - 0.07, a - gap, floor, top + 0.06, -r, -r + 0.05, 'FLR');
    F.box(b + gap, b + 0.07, floor, top + 0.06, -r, -r + 0.05, 'FLR');
    F.box(a - 0.07, b + 0.07, Math.max(top, Math.min(top, floor + dh) + lift), top + 0.07, -r, -r + 0.05, 'FTB');
    if (pin) weatherstrip(F, a, b, floor, floor + dh, -r);
    if (top - floor > dh + 0.18) { if (g.open) note(F, 'window', a, b, floor + dh, top, -r + 0.012, { seed: sd, cover: 1, room: 1, frame: 0, col: st.trimCol, over: 1 }); F.box(a - gap, b + gap, floor + dh + lift, floor + dh + 0.06, -r, -r + 0.045, 'FTB');
      if (pin) {
        F.box(a - gap, a, floor + dh + 0.06, top, -r, -r + 0.05, 'FR');
        F.box(b, b + gap, floor + dh + 0.06, top, -r, -r + 0.05, 'FL');
      } pane(F, a, b, floor + dh + 0.06, top, -r + 0.012, { s0: a, s1: b, y0: floor + dh, y1: top, seed: sd, cover: 1, room: 1 }); } g.moves(() => { doorLeaf(F, a, b, floor, Math.min(top, floor + dh), -r + 0.014, st.doorCol, sd + (c > cs ? 7 : 0), st.doorKind, !lod); if (!lod) { g.pen(MAT.METAL, [150, 128, 80], sd); F.box(hinge ? a + 0.05 : b - 0.09, hinge ? a + 0.09 : b - 0.05, floor + 0.95, floor + 1.13, -r + 0.014, -r + 0.05); } }); }
  if (op.stair) { g.pen(MAT.STONE, st.stepCol, sd, 9); g.ao = 0.85; F.box(s0, s1, floor - 0.4, floor, -r, Math.min(0, op.stair.d0), 'FT'); g.ao = 1; } else entrySteps(F, op, st, false);
  g.ao = 1;
  if (!lod && r > 0.04) {
    // Set the light against the soffit. Keep it above the door and
    // behind the grille, using a shallower lens in a low opening.
    g.pen(MAT.LAMP, [240, 226, 190], sd);
    const inset = op.gate ? Math.min(0.14, r * 0.6) : 0;
    const d = -(r + inset) * 0.5, half = Math.min(0.075, (r - inset) * 0.38);
    const a = cs - 0.075, b = cs + 0.075, lip = y1 - clamp(y1 - floor - (op.outward ? 2.11 : 2.08), 0.012, 0.15);
    F.box(a, b, lip, y1, d - half, d + half, 'FLRB');
    g.quad(P(a, lip, d - half), P(b, lip, d - half), P(b, y1, d - half), P(a, y1, d - half), [-n[0], 0, -n[2]]);
  }
  if (op.gate) {
    g.pen(MAT.METAL, [26, 27, 28], sd);
    if (rise) fanlight(F, op, shape, rise, lod);
    // Keep the pivots 10 cm into the opening. The iron hangs 2 cm
    // behind them so its full thickness clears the hinge jamb as it turns.
    gates.forEach(([p, q], leaf) => g.moves(() => {
      const w = q - p, m = Math.max(3, Math.round(lod ? 5 / gates.length : w / 0.115));
      for (let i = 0; i <= m; i++) {
        const s = p + 0.02 + (w - 0.04) * i / m;
        F.box(s - 0.009, s + 0.009, low, head, -0.129, -0.111, 'FLR');
      }
      for (const y of [floor + 0.12, floor + 1.05, head - 0.04]) F.box(p + 0.008, q - 0.008, y - 0.016, y + 0.016, -0.135, -0.105, 'FTB');
    }, leaf));
  }
  void R;
}
// Shaped frame around an entry: flat pilasters and hood, or an arch filling the top corners.
export function entryFrame(F, op, st, lod) {
  const { s0, s1, y0, y1 } = op, g = F.g; if (lod > 1 && !st.entryTrim) return; if (st.entryArch) { // round top cut from the wall colour
    const W = s1 - s0, cs = (s0 + s1) / 2, rad = W / 2, n = lod ? 6 : 14, yc = y1 - rad; g.pen(st.baseMat, st.baseCol, op.seed); for (const k of [-1, 1]) for (let i = 0; i < n / 2; i++) { const a = Math.PI / 2 * i / (n / 2), b = Math.PI / 2 * (i + 1) / (n / 2), p = [cs + k * rad * Math.sin(a), yc + rad * Math.cos(a)], q = [cs + k * rad * Math.sin(b), yc + rad * Math.cos(b)]; const uv = (s, y) => [s, y, 1.5, 2]; g.quad(F.p(p[0], y1, 0.004), F.p(q[0], y1, 0.004), F.p(q[0], q[1], 0.004), F.p(p[0], p[1], 0.004), F.out, [uv(p[0], y1), uv(q[0], y1), uv(q[0], q[1]), uv(p[0], p[1])]); const m = (a + b) / 2; g.quad(F.p(p[0], p[1], 0.004), F.p(q[0], q[1], 0.004), F.p(q[0], q[1], -0.35), F.p(p[0], p[1], -0.35), [F.t[0] * -k * Math.sin(m), -Math.cos(m), F.t[1] * -k * Math.sin(m)], [[0, 0, 0, 0], [0.1, 0, 0, 0], [0.1, 0.35, 0, 0], [0, 0.35, 0, 0]]); }
    return; }
  if (!st.entryTrim) return; const t = 0.17; g.pen(MAT.TRIM, st.trimCol, op.seed); F.box(s0 - t, s0, y0, y1, 0, 0.06, lod ? 'F' : 'FLR'); F.box(s1, s1 + t, y0, y1, 0, 0.06, lod ? 'F' : 'FLR'); F.box(s0 - t - 0.05, s1 + t + 0.05, y1, y1 + 0.2, 0, 0.09, 'FLRTB'); if (!lod) { F.box(s0 - t - 0.1, s1 + t + 0.1, y1 + 0.2, y1 + 0.27, 0, 0.17); F.box(s0 - t - 0.02, s0 + 0.02, y1 - 0.12, y1, 0, 0.08, 'FLRB'); F.box(s1 - 0.02, s1 + t + 0.02, y1 - 0.12, y1, 0, 0.08, 'FLRB'); }
}

// ---- iron fire escape: a railed platform at each floor, joined by ladders
export function fireEscape(F, s0, s1, floors, lod, seed, col = [34, 34, 36]) {
  const g = F.g, D = 0.95; g.pen(MAT.METAL, col, seed); if (lod > 1) { floors.forEach((y, i) => { g.pen(MAT.BARS, col, seed, 2); F.box(s0, s1, y - 0.05, y, 0.05, D, 'TB'); g.pen(MAT.BARS, col, seed, 1); const bars = (s, h) => [s, h - y, 0.95, 0]; F.front(s0, s1, y - 0.06, y + 0.95, D, bars); for (const [s, k] of [[s0, -1], [s1, 1]]) g.quad(F.p(s, y - 0.06, 0), F.p(s, y - 0.06, D), F.p(s, y + 0.95, D), F.p(s, y + 0.95, 0), [F.t[0] * k, 0, F.t[1] * k], [[0, -0.06, 0.95, 0], [D, -0.06, 0.95, 0], [D, 0.95, 0.95, 0], [0, 0.95, 0.95, 0]]); if (i + 1 < floors.length) { const y1 = floors[i + 1], f = i % 2, a = f ? s0 + 0.5 : s1 - 0.5, b = f ? Math.min(s1 - 0.3, a + 1.7) : Math.max(s0 + 0.3, a - 1.7); g.pen(MAT.BARS, col, seed, 2); g.quad(F.p(a, y, 0.34), F.p(b, y1, 0.34), F.p(b, y1, 0.74), F.p(a, y, 0.74), [0, 0.8, 0], [[0, 0, 0, 0], [3, 0, 0, 0], [3, 0.4, 0, 0], [0, 0.4, 0, 0]]); } }); return; } const rail = (a, b, y) => { for (const h of [0.08, 0.5, 0.95]) bar(g, [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.014); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / (lod ? 0.6 : 0.16))); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; bar(g, [x, y, z], [x, y + 0.95, z], i % 5 ? 0.007 : 0.013); } };
  const pl = (s, d) => { const q = F.p(s, 0, d); return [q[0], q[2]]; };
  floors.forEach((y, i) => { g.pen(MAT.METAL, col, seed); const m = lod ? 4 : 12; for (let k = 0; k <= m; k++) { const d = 0.05 + (D - 0.05) * k / m; F.box(s0, s1, y - 0.03, y, d - 0.022, d + 0.022, 'FTB'); } F.box(s0, s0 + 0.05, y - 0.07, y, 0, D, 'LRB'); F.box(s1 - 0.05, s1, y - 0.07, y, 0, D, 'LRB'); rail(pl(s0, D), pl(s1, D), y); rail(pl(s0, 0.02), pl(s0, D), y); rail(pl(s1, 0.02), pl(s1, D), y);
    for (const s of [s0 + 0.03, s1 - 0.03]) { const a = F.p(s, y - 0.03, D - 0.05), b = F.p(s, y - 0.75, 0.02); bar(g, a, b, 0.016); }
    if (i + 1 < floors.length) { const y1 = floors[i + 1], f = i % 2, a = f ? s0 + 0.5 : s1 - 0.5, b = f ? Math.min(s1 - 0.3, a + 1.7) : Math.max(s0 + 0.3, a - 1.7); for (const d of [0.34, 0.74]) bar(g, F.p(a, y, d), F.p(b, y1, d), 0.022); const n = lod ? 5 : Math.round((y1 - y) / 0.24); for (let k = 1; k < n; k++) { const s = a + (b - a) * k / n, h = y + (y1 - y) * k / n; F.box(s - 0.06, s + 0.06, h - 0.008, h + 0.008, 0.34, 0.74, 'FTB'); } } });
  // drop ladder
  const y = floors[0]; g.pen(MAT.METAL, col, seed); for (const d of [0.4, 0.75]) bar(g, F.p(s0 + 0.35, y - 1.9, d), F.p(s0 + 0.35, y + 0.9, d), 0.015); for (let k = 0; k < 8; k++) bar(g, F.p(s0 + 0.35, y - 1.8 + k * 0.3, 0.4), F.p(s0 + 0.35, y - 1.8 + k * 0.3, 0.75), 0.009);
}
// Balcony slab with metal, solid or glass guard.
export function balcony(F, s0, s1, y, D, kind, st, lod, seed) {
  const g = F.g; if (lod > 1 && kind === 'solid') { g.pen(st.wallMat, st.wallCol, seed); F.box(s0, s1, y - 0.16, y + 0.95, 0, D); return; } g.pen(MAT.CONCRETE, st.slabCol || shade(st.trimCol, 0.9), seed); F.box(s0, s1, y - 0.16, y, 0, D); const pl = (s, d) => { const q = F.p(s, 0, d); return [q[0], q[2]]; }; if (kind === 'solid') { g.pen(st.wallMat, st.wallCol, seed); F.box(s0, s1, y, y + 0.95, D - 0.1, D); F.box(s0, s0 + 0.1, y, y + 0.95, 0, D - 0.1); F.box(s1 - 0.1, s1, y, y + 0.95, 0, D - 0.1); const top = y + 0.95, tin = st.slabCol || shade(st.trimCol, 0.9); if (!lod) for (const [f, a, b, d] of [[F, s0, s1, D], [new Face(g, pl(s0, 0), pl(s0, D)), 0, D, 0], [new Face(g, pl(s1, D), pl(s1, 0)), 0, D, 0]]) worn(f, a, b, y, top - 0.03, d, { col: st.wallCol, seed: Math.round(s0 * 10 + y * 7) + (f === F ? 0 : 5), pen: () => g.pen(st.wallMat, st.wallCol, seed) }); /* rain on it, below a cap of bent sheet */ g.pen(MAT.METAL, tin, seed); for (const [a, b, c, e, k] of [[s0 - 0.014, s1 + 0.014, D - 0.114, D + 0.014, 'FLRTB'], [s0 - 0.014, s0 + 0.114, 0, D - 0.114, 'LRTB'], [s1 - 0.114, s1 + 0.014, 0, D - 0.114, 'LRTB']]) F.box(a, b, top - 0.035, top + 0.02, c, e, lod ? k.replace('B', '') : k); return; }
  if (lod > 1) { g.pen(kind === 'glass' ? MAT.SCREEN : MAT.BARS, kind === 'glass' ? [150, 168, 168] : st.railCol || [40, 41, 43], seed, 1); F.front(s0, s1, y, y + 1.03, D - 0.03, (s, h) => [s, h - y, 1.03, 0]); for (const [s, k] of [[s0 + 0.03, -1], [s1 - 0.03, 1]]) g.quad(F.p(s, y, 0), F.p(s, y, D - 0.03), F.p(s, y + 1.03, D - 0.03), F.p(s, y + 1.03, 0), [F.t[0] * k, 0, F.t[1] * k], [[0, 0, 1.03, 0], [D, 0, 1.03, 0], [D, 1.03, 1.03, 0], [0, 1.03, 1.03, 0]]); return; }
  const col = st.railCol || [40, 41, 43], sides = [[pl(s0 + 0.03, D - 0.04), pl(s1 - 0.03, D - 0.04)], [pl(s0 + 0.03, 0.02), pl(s0 + 0.03, D - 0.04)], [pl(s1 - 0.03, 0.02), pl(s1 - 0.03, D - 0.04)]]; for (const [a, b] of sides) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); g.pen(MAT.METAL, col, seed); bar(g, [a[0], y + 1.02, a[1]], [b[0], y + 1.02, b[1]], 0.022); if (kind === 'glass') { const f = new Face(g, a, b); g.pen(MAT.SCREEN, [150, 168, 168], seed, 1); f.front(0, L, y + 0.06, y + 0.98, 0); const n = Math.max(1, Math.round(L / 1.2)); g.pen(MAT.METAL, col, seed); for (let i = 0; i <= n; i++) { const t = i / n; bar(g, [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + 1.02, a[1] + (b[1] - a[1]) * t], 0.018); } } else { bar(g, [a[0], y + 0.1, a[1]], [b[0], y + 0.1, b[1]], 0.014); const n = Math.max(1, Math.round(L / (lod ? 0.5 : 0.125))); for (let i = 0; i <= n; i++) { const t = i / n; bar(g, [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + 1.02, a[1] + (b[1] - a[1]) * t], 0.008); } } }
}
// Row of small blocks under a cornice, along a plan line.
export function blocks(g, pts, { every, w, h, d, y, off = 0, col, mat = MAT.TRIM, taper = 0 }) {
  for (let i = 0; i + 1 < pts.length; i++) { const f = new Face(g, pts[i], pts[i + 1]), n = Math.floor((f.L + 0.001) / every); if (n < 1) continue; const e = f.L / n; g.pen(mat, col, 3); for (let k = 0; k < n; k++) { const s = (k + 0.5) * e; f.box(s - w / 2, s + w / 2, y - h, y, off, off + d, 'FLRB'); if (taper) f.box(s - w / 2, s + w / 2, y - h - taper, y - h, off, off + d * 0.45, 'FLRB'); } }
}
export { sweep, WHITE };
