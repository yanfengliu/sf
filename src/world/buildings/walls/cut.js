// Takes a finished house apart: its brick walls, piece by piece, with everything a shader needs to draw each brick by itself. No three.js here, this runs in a helper and in Node.
// The house's own numbers are rough, a step of 4 mm along the wall. Here every corner gets its place on the wall from where it really stands, one sum for each wall, so that joints run through from piece to piece.
// Every piece also learns where its stretch of masonry begins and ends (between two windows, at a corner), for that is where bricks are cut.
import { KEPT } from '../brickwork.js';
import { POT } from '../hung.js';
import { quarter } from '../shops.js';
import { MAT } from '../geo.js';
import { weathered } from '../flash.js';
import { BX, BY, bondOf, isFront } from './laid.js';

const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), LAP = 65.28;
// How far each kind of piece has to stand before what the house draws at the same place, metres. The house's own streaks of rain lie 3 to 4.5 mm before the wall: they are drawn again here, with real bricks under them.
export const OFF = { wall: 0.0050, stain: 0.0052, arch: 0.0055, trim: 0.0012 };

const ROWS = { pos: [Float32Array, 3], nor: [Int8Array, 4], tan: [Int8Array, 4], col: [Uint8Array, 4], tint: [Uint8Array, 4], uv: [Float32Array, 4], run: [Float32Array, 4], sd: [Uint8Array, 4] }, more = a => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
export class Pieces {
  constructor() { this.n = this.m = 0; this.most = 2048; for (const [k, [T, s]] of Object.entries(ROWS)) this[k] = new T(this.most * s); this.idx = new Uint32Array(6144); }
  // n: outwards, t: the way of the first number on the wall, hand: 1 if the second one goes along n x t, else -1. look: { col, worn, even, seed, how, joint, deep }, run: [from, to], off: see OFF.
  // round: a side of something round, whose normals lean apart: how steeply its corners are looked at, at least (touch.js).
  corner(p, n, ao, t, hand, tint, uv, run, off, look, round = 0) {
    if (this.n === this.most) { this.most *= 2; for (const k in ROWS) this[k] = more(this[k]); } const i = this.n * 3, j = this.n * 4;
    for (let k = 0; k < 3; k++) { this.pos[i + k] = p[k]; this.nor[j + k] = Math.round(n[k] * 127); this.tan[j + k] = Math.round(t[k] * 127); this.col[j + k] = look.col[k]; this.tint[j + k] = Math.max(0, Math.min(255, Math.round(tint[k] * 127.5))); } for (let k = 0; k < 4; k++) this.uv[j + k] = uv[k];
    this.nor[j + 3] = Math.round(Math.min(1, ao) * 127); this.tan[j + 3] = hand > 0 ? 127 : -127; this.col[j + 3] = Math.round(look.worn * 255); this.tint[j + 3] = Math.round(look.even * 255); this.run[j] = run[0]; this.run[j + 1] = run[1]; this.run[j + 2] = off; this.run[j + 3] = round; this.sd[j] = look.seed & 255; this.sd[j + 1] = look.how; this.sd[j + 2] = Math.round(look.joint * 1e4); this.sd[j + 3] = Math.round(look.deep * 1e4); return this.n++;
  }
  tri(a, b, c) { if (this.m + 3 > this.idx.length) this.idx = more(this.idx); this.idx[this.m++] = a; this.idx[this.m++] = b; this.idx[this.m++] = c; }
  finish() {
    if (!this.n) return null; const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < this.n * 3; i++) { const k = i % 3, v = this.pos[i]; if (v < box[k]) box[k] = v; if (v > box[k + 3]) box[k + 3] = v; }
    return { ...Object.fromEntries(Object.entries(ROWS).map(([k, [, s]]) => [k, this[k].slice(0, this.n * s)])), idx: this.idx.slice(0, this.m), box };
  }
}
// The part of a polygon between two values of its number k; all other numbers are mixed on the way.
function between(poly, lo, hi, k) {
  for (const [at, s] of [[lo, 1], [hi, -1]]) { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], x = (a[k] - at) * s, y = (b[k] - at) * s; if (x >= 0) out.push(a); if (x * y < 0) { const t = x / (x - y); out.push(a.map((v, i) => v + (b[i] - v) * t)); } } poly = out; } return poly;
}

// Whether three corners of a house go round the way their normal says. Where a cornice turns about a very short side of a house, a few do not: nobody sees those, they are left to the house.
const faces = (g, i, j, l) => { const P = g.pos, a = i * 3, b = j * 3, c = l * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], n = i * 4; return (uy * vz - uz * vy) * g.nor[n] + (uz * vx - ux * vz) * g.nor[n + 1] + (ux * vy - uy * vx) * g.nor[n + 2] >= 0; };
// Every connected piece of a house in this material, upright ones measured along the wall. o: the corner that all lengths are taken from, [x, y, z] in the world.
export function sheets(g, want, o) {
  const N = g.pos.length / 3, up = new Int32Array(N).fill(-1), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, T = [];
  for (let k = 0; k < g.idx.length; k += 3) { const i = g.idx[k]; if (!want(g.col[i * 4 + 3], g.nor[i * 4 + 1], i) || !faces(g, i, g.idx[k + 1], g.idx[k + 2])) continue; const v = [i, g.idx[k + 1], g.idx[k + 2]]; T.push(v); for (const q of v) if (up[q] < 0) up[q] = q; const a = root(v[0]); up[root(v[1])] = a; up[root(v[2])] = a; }
  const all = new Map(); for (const v of T) { const a = root(v[0]); let s = all.get(a); if (!s) all.set(a, s = { tris: [], v: new Set() }); s.tris.push(v); for (const q of v) s.v.add(q); }
  const list = []; for (const s of all.values()) {
    const i = s.tris[0][0], n = [0, 1, 2].map(k => g.nor[i * 4 + k] / 127), l = Math.hypot(...n) || 1; s.n = n.map(v => v / l); s.i = i; s.flat = Math.abs(s.n[1]) > 0.5; s.verts = [...s.v];
    s.at = q => [g.pos[q * 3] - o[0], g.pos[q * 3 + 1] - o[1], g.pos[q * 3 + 2] - o[2]]; const U = q => [g.uv[q * 4] / 256, g.uv[q * 4 + 1] / 256];
    if (!s.flat) { const h = Math.hypot(s.n[0], s.n[2]), t = [s.n[2] / h, 0, -s.n[0] / h]; let turn = 0; for (const [a, b, c] of s.tris) for (const [p, q] of [[a, b], [b, c]]) { const A = s.at(p), B = s.at(q); turn += (U(q)[0] - U(p)[0]) * ((B[0] - A[0]) * t[0] + (B[2] - A[2]) * t[2]); } if (turn < 0) { t[0] = -t[0]; t[2] = -t[2]; } s.t = t; s.lean = Math.abs(s.n[1]) > 0.02; const f = s.n[1], m = Math.hypot(s.n[0] * f, 1 - f * f, s.n[2] * f); s.b = s.lean ? [-s.n[0] * f / m, (1 - f * f) / m, -s.n[2] * f / m] : [0, 1, 0]; /* the sides of an arch lean */ }
    else { let best = 0; for (const [a, b, c] of s.tris) { const A = s.at(a), B = s.at(b), C = s.at(c), ua = U(a), ub = U(b), uc = U(c), d = (ub[0] - ua[0]) * (uc[1] - ua[1]) - (uc[0] - ua[0]) * (ub[1] - ua[1]); if (Math.abs(d) <= best) continue; best = Math.abs(d); const e = [0, 1, 2].map(k => B[k] - A[k]), f = [0, 1, 2].map(k => C[k] - A[k]), unit = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); }; s.t = unit(e.map((x, k) => (x * (uc[1] - ua[1]) - f[k] * (ub[1] - ua[1])) / d)); s.b = unit(e.map((x, k) => (f[k] * (ub[0] - ua[0]) - x * (uc[0] - ua[0])) / d)); } if (!best) continue; }
    // one sum for the whole piece: what the rough numbers are on average beyond the true lengths
    const along = q => { const p = s.at(q); return p[0] * s.t[0] + p[1] * s.t[1] + p[2] * s.t[2]; }, over = q => { const p = s.at(q); return p[0] * s.b[0] + p[1] * s.b[1] + p[2] * s.b[2]; }; let ox = 0, oy = 0; for (const q of s.verts) { ox += U(q)[0] - along(q); oy += U(q)[1] - over(q); } s.ox = ox / s.verts.length; s.oy = s.flat || s.lean ? oy / s.verts.length : LAP * Math.round(oy / s.verts.length / LAP); s.xy = q => [along(q) + s.ox, over(q) + s.oy];
    s.hand = (s.n[1] * s.t[2] - s.n[2] * s.t[1]) * s.b[0] + (s.n[2] * s.t[0] - s.n[0] * s.t[2]) * s.b[1] + (s.n[0] * s.t[1] - s.n[1] * s.t[0]) * s.b[2]; s.off = q => { const p = s.at(q); return p[0] * s.n[0] + p[1] * s.n[1] + p[2] * s.n[2]; };
    s.x0 = s.y0 = 1e9; s.x1 = s.y1 = -1e9; for (const q of s.verts) { const [x, y] = s.xy(q); s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.y0 = Math.min(s.y0, y); s.y1 = Math.max(s.y1, y); } s.mat = g.col[i * 4 + 3] & 63; s.sd = [...g.sd.subarray(i * 4, i * 4 + 4)]; s.col = [...g.col.subarray(i * 4, i * 4 + 3)]; list.push(s);
  }
  return list;
}
// Rectangles of a wall in its own measure, and at any height the stretch of masonry that holds a place.
export function stretches(s) { s.rects = s.tris.map(v => { const p = v.map(s.xy); return [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]; }); s.rows = [...new Set(s.rects.flatMap(r => [Math.round(r[2] * 500) / 500, Math.round(r[3] * 500) / 500]))].sort((a, b) => a - b).filter((y, k, l) => !k || y - l[k - 1] > 0.003); return s; }
// Between two rows the stretches are the same at every height, so they are worked out once.
export function runAt(s, x, y) { const R = s.rows; let k = 0, top = R.length - 1; while (top - k > 1) { const m = k + top >> 1; if (R[m] <= y) k = m; else top = m; } if (y < R[0] || y > R.at(-1)) return [x, x]; const list = (s.runs ??= [])[k] ??= joined(s.rects, (R[k] + R[k + 1]) / 2); for (const q of list) if (x >= q[0] && x <= q[1]) return q; return list.at(-1) ?? [x, x]; }
const joined = (rects, y) => { const out = []; for (const r of rects.filter(r => r[2] < y && r[3] > y).sort((p, q) => p[0] - q[0])) { const e = out.at(-1); if (!e || r[0] > e[1] + 0.003) out.push([r[0], r[1]]); else e[1] = Math.max(e[1], r[1]); } return out; };

// The bricks of a house. What carries a 64 beside its material is left out here and below: it only stands in for a chimney until the real one comes (../house.js), and sinks away then. r: its record, st: its style, g: as build(r, 0) gives it.
export function bricks(g, r, st) {
  return walled(g, r, (m, up) => m === MAT.BRICK && up < 89, s => { const own = bondOf(r, isFront(st, s.col, 0, MAT.BRICK)), paint = s.sd[1] > 5; return { col: s.col, worn: own.worn, even: (s.sd[2] >> 2) / 63, seed: s.sd[0], how: (s.sd[2] & 3) + (paint ? 4 : 0), joint: s.sd[3] * 1e-4, deep: paint ? own.deep * 0.6 : own.deep }; }, true);
}
// Stucco, blocks of cast stone, boards and shingles, painted or bare. how: which of them, see plain.js; the two free bytes are those of the house.
const PLAIN = new Set([MAT.STUCCO, MAT.CONCRETE, MAT.SIDING, MAT.SHINGLE, MAT.STONE]), hows = ([, kind], m) => m === MAT.CONCRETE ? 8 : m === MAT.STUCCO ? (kind === 2 ? 1 : 0) : m === MAT.STONE ? 7 : m === MAT.SHINGLE ? 6 : kind < 2 ? 2 : kind === 2 ? 3 : kind === 3 ? 4 : 5;
export function plain(g, r) { const old = oldOf(r); return walled(g, r, (m, up, i) => PLAIN.has(m) && up < 89 && g.nor[i * 4 + 3] >= 0 && g.sd[i * 4 + 1] !== POT && !(m === MAT.CONCRETE && !g.sd[i * 4 + 1] /* slabs and steps */) && !(m === MAT.SHINGLE && g.sd[i * 4 + 1] > 4) && !(m === MAT.STONE && g.sd[i * 4 + 1] > 8 /* steps */), s => ({ col: s.col, worn: old, even: 0, seed: s.sd[0], how: hows(s.sd, s.mat), joint: s.sd[2] * 1e-4, deep: s.sd[3] * 1e-4 }), false); }
// How old the paint of a house is, 0 to 1: most are kept, some are not; in Chinatown it stands longer than elsewhere.
const oldOf = r => { const x = ((r.seed * 37 + 11) % 97) / 96; return Math.min(1, Math.max(0.15, Math.min(1, (2015 - (r.year || 1910)) / 100)) * (0.22 + 0.78 * x ** 2.5) * (quarter(r.o[0], r.o[1]) === 'china' ? 1.15 : 0.8)); };

const onEnd = s => (s.sd[2] & 3) === 3, sign = s => s.sd[1] === 4 || s.sd[1] === 5; // bricks on end over an opening; the ghost of a painted sign (walls/laid.js, mark)

// All walls of one kind. want: which corners belong to them, lookOf: what a connected piece looks like.
function walled(g, r, want, lookOf, brick) {
  const round = s => s.mat === MAT.STONE && s.verts.some(q => g.nor[q * 4] * s.n[0] + g.nor[q * 4 + 1] * s.n[1] + g.nor[q * 4 + 2] * s.n[2] < 125), o = [r.o[0], r.y, r.o[1]], out = new Pieces(), list = sheets(g, want, o).filter(s => !round(s)) /* the foot of a pillar is left to the house */, walls = [], stains = [];
  const uvw = i => [g.uv[i * 4 + 2] / 256, g.uv[i * 4 + 3] / 256], ao = i => Math.abs(g.nor[i * 4 + 3]) / 127, place = i => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]];
  // a stain lies a few millimetres before a wall that holds it whole
  for (const s of list) if (!s.flat) stretches(s); const big = list.filter(s => !s.flat && !(brick && onEnd(s)) && s.tris.length > 1 && (s.x1 - s.x0) * (s.y1 - s.y0) > 0.3);
  const under = s => { if (s.flat || brick && onEnd(s)) return null; const q = s.verts[0], [x, y] = s.xy(q), d = s.off(q); for (const w of big) { if (w === s || w.mat !== s.mat || w.n[0] * s.n[0] + w.n[2] * s.n[2] < 0.9999 || Math.abs(w.ox - s.ox) > 0.006 || s.x0 < w.x0 - 0.01 || s.x1 > w.x1 + 0.01 || s.y0 < w.y0 - 0.01 || s.y1 > w.y1 + 0.01) continue; for (let k = 0; k < w.tris.length; k++) { const b = w.rects[k]; if (x < b[0] - 0.01 || x > b[1] + 0.01 || y < b[2] - 0.01 || y > b[3] + 0.01) continue; const [A, B, C] = w.tris[k].map(v => [...w.xy(v), w.off(v)]), D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < 1e-6) continue; const u = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / D, v = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / D, at = A[2] + u * (B[2] - A[2]) + v * (C[2] - A[2]); if (d - at > 0.0006 && d - at < 0.009) { s.rise = d - at; return w; } } } return null; };
  for (const s of list) { const w = under(s); if (w) { s.wall = w; stains.push(s); } else walls.push(s); }
  // stains first: what lies in front is drawn first, and the wall behind it is not drawn twice. Of two stains the one that stands out farther comes later: all have the same depth here, so it stays
  stains.sort((a, b) => a.rise - b.rise);
  for (const s of stains) { const w = s.wall, look = lookOf(w), paint = brick && sign(s), base = w.col.map(v => LIN[v]), old = weathered(base), tone = paint ? v => v.map((x, c) => Math.max(0, (x - base[c] * (1 - KEPT)) / KEPT)) : v => weathered(v).map((x, c) => x / old[c]); if (paint) look.how |= s.verts.some(i => [0, 1, 2].some(c => g.col[i * 4 + c] !== g.col[s.verts[0] * 4 + c])) ? 24 : 8; /* what is left of a paint: its own colour goes along; one that fades towards its edges is lime that has run down */ for (const v of s.tris) { const poly = v.map(i => { const [x, y] = s.xy(i), p = place(i), [h, k] = uvw(i); return [y, x + w.ox - s.ox, ...p, h, k, ...tone([0, 1, 2].map(c => LIN[g.col[i * 4 + c]])), ao(i)]; }); const lo = Math.min(...poly.map(p => p[0])), hi = Math.max(...poly.map(p => p[0])), cuts = [lo - 1, ...w.rows.filter(y => y > lo + 0.002 && y < hi - 0.002), hi + 1]; for (let k = 0; k + 1 < cuts.length; k++) { let q = between(poly, cuts[k], cuts[k + 1], 0); if (q.length < 3) continue; const cx = q.reduce((a, p) => a + p[1], 0) / q.length, cy = q.reduce((a, p) => a + p[0], 0) / q.length, run = runAt(w, cx, cy); q = between(q, run[0], run[1], 1); if (q.length < 3) continue; const i = q.map(p => out.corner([p[2], p[3], p[4]], w.n, p[10], w.t, w.hand, [p[7], p[8], p[9]], [p[1], p[0], p[5], p[6]], run, OFF.stain, look)); for (let j = 1; j + 1 < i.length; j++) out.tri(i[0], i[j], i[j + 1]); } } }
  for (const s of walls) {
    const look = lookOf(s), narrow = s.tris.length === 2 && s.x1 - s.x0 < 0.7, inner = brick && s.sd[1] === 0; if (inner) { const w = big.find(q => q.sd[1] > 0); if (w) look.how = lookOf(w).how; }
    if (s.flat && !brick) { const id = new Map(); for (const v of s.tris) out.tri(...v.map(i => { let q = id.get(i); if (q === undefined) id.set(i, q = out.corner(place(i), s.n, ao(i), s.t, s.hand, [1, 1, 1], [...s.xy(i), 0, 0], [s.x0, s.x1], OFF.wall, look)); return q; })); continue; }
    const end = brick && !s.flat && onEnd(s); if (s.flat || end) { // the underside of a lintel, or the row of bricks on end above it: as many as fit without cutting one
      const row = end ? Math.round(Math.min(...s.verts.map(i => g.uv[i * 4 + 1])) / 256 / BY) * BY : 0, across = end || s.y1 - s.y0 < s.x1 - s.x0, w = across ? s.x1 - s.x0 : s.y1 - s.y0, k = Math.max(1, Math.round(w / BY)) * BY / w, id = new Map(); for (const v of s.tris) out.tri(...v.map(i => { let q = id.get(i); if (q === undefined) { const [x, y] = s.xy(i), uv = across ? [y - s.y0, row + (x - s.x0) * k] : [x - s.x0, (y - s.y0) * k]; id.set(i, q = out.corner(place(i), s.n, ao(i), across ? s.b : s.t, across ? -s.hand : s.hand, [1, 1, 1], [...uv, 0, 0], [0, (across ? s.y1 - s.y0 : s.x1 - s.x0) + (end ? 0 : 0.12)], end ? OFF.arch : OFF.wall, look)); } return q; })); continue;
    }
    const id = new Map(), full = weathered(s.col.map(v => LIN[v])); s.tris.forEach((v, k) => { const b = s.rects[k], run = narrow && brick ? inner ? [s.x0, s.x1 + 0.12] : [s.x0 - 0.15, s.x1] : runAt(s, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2), key = run.map(q => q.toFixed(3)).join(); out.tri(...v.map(i => { const w = i + ':' + key; let q = id.get(w); if (q === undefined) { const [x, y] = s.xy(i), tint = weathered([0, 1, 2].map(c => LIN[g.col[i * 4 + c]])).map((x, c) => x / full[c]); id.set(w, q = out.corner(place(i), s.n, ao(i), s.t, s.hand, tint, [x, y, ...uvw(i)], run, OFF.wall, look)); } return q; })); });
  }
  return out.finish();
}
// The painted wood and iron of a house: every flat side of a frame, sill, ledge or pipe by itself, measured in its own plane from one of its corners, the first number along its longer side. A mitred end may be cut aslant. Slivers are left to the house, and what is bent.
export function painted(g, r) {
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], out = new Pieces(), old = oldOf(r), at = i => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]; let no = 0;
  for (let k = 0; k + 5 < g.idx.length; k += 6) { // a rectangle is two triangles side by side with the first corner in common, as Geo.quad() leaves them
    const a = g.idx[k], m = g.col[a * 4 + 3]; if (m !== MAT.TRIM && m !== MAT.METAL) { k -= 3; continue; } if (g.idx[k + 3] !== a || Math.max(g.idx[k + 1], g.idx[k + 2], g.idx[k + 4], g.idx[k + 5]) !== a + 3 || g.nor[a * 4 + 3] < 0 || m === MAT.METAL && g.sd[a * 4 + 2] > 198 || !faces(g, a, g.idx[k + 1], g.idx[k + 2]) || !faces(g, a, g.idx[k + 4], g.idx[k + 5])) { k -= 3; continue; }
    const P = [0, 1, 2, 3].map(q => at(a + q)), D = P.map(p => p.map((v, q) => v - P[0][q])), U = Math.hypot(...D[1]), V = Math.hypot(...D[3]), face = cross(D[1], D[3]), F = Math.hypot(...face); no++; if (U < 0.004 || V < 0.004 || F < 0.0012 || F < 0.3 * U * V || Math.abs(dot(D[2], face)) > 0.002 * F) continue;
    const all = [0, 1, 2, 3].map(q => [0, 1, 2].map(e => g.nor[(a + q) * 4 + e] / 127)), round = [0, 1, 2].some(e => Math.abs(all[0][e] - all[1][e]) + Math.abs(all[0][e] - all[3][e]) > 0.02), n = unit([0, 1, 2].map(e => all[0][e] + all[1][e] + all[2][e] + all[3][e])), long = U >= V, t = unit(D[long ? 1 : 3]), rest = D[long ? 3 : 1], side = unit(rest.map((v, e) => v - dot(rest, t) * t[e])), x = D.map(d => dot(d, t)), y = D.map(d => dot(d, side)), x0 = Math.min(...x), y0 = Math.min(...y), size = [Math.max(...x) - x0, Math.max(...y) - y0];
    const look = { col: [...g.col.subarray(a * 4, a * 4 + 3)], worn: old, even: 0, seed: g.sd[a * 4], how: m === MAT.METAL ? 1 : 0, joint: 0, deep: 0 }, shift = [(no * 7.31) % 61, (no * 3.17) % 47], i = P.map((p, q) => out.corner(p, all[q], Math.abs(g.nor[(a + q) * 4 + 3]) / 127, t, dot(cross(n, t), side), [1, 1, 1], [x[q] - x0, y[q] - y0, ...shift], size, OFF.trim, look, round ? 0.35 : 0)); for (const [q, w, e] of [[0, 1, 2], [3, 4, 5]]) out.tri(i[g.idx[k + q] - a], i[g.idx[k + w] - a], i[g.idx[k + e] - a]);
  }
  return out.finish();
}
export { BX, BY };
