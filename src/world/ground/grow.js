// Grows the streets of one sheet from its facts (facts.js): roadway, curbs with driveways and ramps, sidewalks, lots, walls, then everything that lies flat on them (flat.js) and stairs (stairs.js).
// Pure arithmetic: the same facts give the same ground in the page's helpers and in Node.
import { GROUND as M } from '../heights.js';
import { Lines, Plan, chart } from './plan.js';
import { Lay } from './lay.js';
import { LINE, isCurb, streetBox, MARGIN, PLACE, STEP, FLAG, TRACK, WAY, lines, turnOf } from './facts.js'; import { hemOf, pinsOf, curbEnds } from './hem.js';
import { flat } from './flat.js';
import { lots } from './lots.js';
import { landings } from './sills.js';
import { stairs } from './stairs.js';
import { Made, axisOf, build, clipped, pattern, without } from './made.js';

const { ROAD, WALK, LOT, ISLE, GREEN, APRON, MADE, TOP } = PLACE, LIP = 0.152, THICK = 0.15 /* half of a retaining wall */, LEVEL = 4.5 /* so far from a wall the survey's heights are smeared by it */, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const POURED = 16; // added to the second byte of a road's corner: slabs of concrete, not asphalt
export const chance = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b + 0x7f4a7c15) | 0, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

// Corners and triangles in arrays that grow.
export class Out {
  constructor(n = 1 << 17) { this.P = new Float32Array(n * 3); this.N = new Int8Array(n * 4); this.G = new Float32Array(n * 4); this.T = new Uint8Array(n * 4); this.I = new Uint32Array(n * 4); this.n = 0; this.i = 0; }
  // a corner: place, normal, turn of the street grid, four numbers and four bytes for the material
  v(x, y, z, nx, ny, nz, ax, a, b, c, d, m, s, t, w) {
    if (this.n * 3 + 3 > this.P.length) for (const k of ['P', 'N', 'G', 'T']) { const o = this[k]; this[k] = new o.constructor(o.length * 2); this[k].set(o); }
    const n = this.n++, p = n * 3, q = n * 4, l = 127 / (Math.hypot(nx, ny, nz) || 1), { P, N, G, T } = this; P[p] = x; P[p + 1] = y; P[p + 2] = z; N[q] = Math.round(nx * l); N[q + 1] = Math.round(ny * l); N[q + 2] = Math.round(nz * l); N[q + 3] = ax; G[q] = a; G[q + 1] = b; G[q + 2] = c; G[q + 3] = d; T[q] = m; T[q + 1] = s; T[q + 2] = t; T[q + 3] = w; return n;
  }
  tri(a, b, c) { if (this.i + 3 > this.I.length) { const o = this.I; this.I = new Uint32Array(o.length * 2); this.I.set(o); } this.I[this.i++] = a; this.I[this.i++] = b; this.I[this.i++] = c; }
  // turned so that it faces the way (nx, ny, nz) points
  face(a, b, c, nx, ny, nz) { const P = this.P, A = a * 3, B = b * 3, C = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2]; if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) this.tri(a, b, c); else this.tri(a, c, b); }
}

const smooth = (v, s, loop) => { const n = v.length, r = Math.ceil(s * 2.5), w = [], o = new Float32Array(n); for (let k = -r; k <= r; k++) w.push(Math.exp(-k * k / (2 * s * s))); for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let k = -r; k <= r; k++) { let j = i + k; if (loop) j = (j % n + n) % n; else if (j < 0 || j >= n) continue; a += v[j] * w[k + r]; b += w[k + r]; } o[i] = a / b; } return o; };
const lengths = p => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; };
const GRID = 9.403, turned = (dx, dz) => { let a = (Math.atan2(dx, dz) * 180 / Math.PI - GRID) % 90; if (a > 45) a -= 90; if (a <= -45) a += 90; return a; }; // degrees between a street and the grid of Russian Hill, a quarter turn being the same

// D: the arrays of ground.bin. box: the sheet in metres. hand: what somebody laid out there (made.js), or null.
export function grow(D, box, hand = null, yard = null) {
  if (hand) D = without(D, hand);
  const t0 = performance.now(), say = {}, big = [box[0] - MARGIN, box[1] - MARGIN, box[2] + MARGIN, box[3] + MARGIN], hW = Math.round((big[2] - big[0]) / STEP), hH = Math.round((big[3] - big[1]) / STEP), h = D.h;
  // Keep the full raster stride and the original seam table. Only the
  // part inside the city contributes triangles, paint and survey samples.
  const full = box;
  box = streetBox(full);
  const H0 = (x, z) => { const fx = clamp((x - big[0]) / STEP - 0.5, 0, hW - 1.001), fz = clamp((z - big[1]) / STEP - 0.5, 0, hH - 1.001), i = fx | 0, k = fz | 0, u = fx - i, v = fz - k, o = k * hW + i; return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + hW] * (1 - u) + h[o + hW + 1] * u) * v; };
  // Where a street has two levels, the ground on either side of the wall keeps its own height up to the wall. stands: the walls, SL: their segments, sa: heights of the foot and of the ground above at both ends of a segment, how far each side reaches before another wall comes, heights of the wall's own top
  const stands = [], SL = new Lines(big, 4), sa = [], CW = Math.ceil((big[2] - big[0]) / 4) + 1, close = new Uint8Array(CW * (Math.ceil((big[3] - big[1]) / 4) + 1));
  // Is a place on the upper side of the wall it is nearest to? Beyond a corner both legs are equally near and may disagree: there the way the wall turns decides.
  const above = (q, x, z) => { const s = SL.s, t = SL.t, a = q * 4, b = t <= 0 ? a - 4 : t >= 1 ? a + 4 : -1, F = t <= 0 ? b : a, G = t <= 0 ? a : b; if (b < 0 || b >= s.length || s[F + 2] !== s[G] || s[F + 3] !== s[G + 1]) return SL.right(q, x, z); const fx = s[F + 2] - s[F], fz = s[F + 3] - s[F + 1], gx = s[G + 2] - s[G], gz = s[G + 3] - s[G + 1], c = fx * gz - fz * gx; return Math.abs(c) < 0.02 * Math.hypot(fx, fz) * Math.hypot(gx, gz) ? SL.right(q, x, z) : c < 0; };
  const H = (x, z) => { if (!stands.length || !close[Math.floor((z - big[1]) / 4) * CW + Math.floor((x - big[0]) / 4)]) return H0(x, z); const q = SL.near(x, z, LEVEL); if (q < 0) return H0(x, z); const a = sa[q], t = SL.t, d = SL.d, up = above(q, x, z), side = up ? a[2] + (a[3] - a[2]) * t : a[0] + (a[1] - a[0]) * t, r = up ? a[5] : a[4]; if (d >= r) return H0(x, z); if (d < THICK + 0.01) return side; const s = SL.s, o = q * 4, wx = s[o] + (s[o + 2] - s[o]) * t, wz = s[o + 1] + (s[o + 3] - s[o + 1]) * t, f = r / d; return side + (H0(wx + (x - wx) * f, wz + (z - wz) * f) - side) * (d - THICK) / (r - THICK); };
  const inside = (x, z, m = 0) => x > box[0] + m && x < box[2] - m && z > box[1] + m && z < box[3] - m;

  // ---- streets: middle lines, which way they run
  const ways = [], WL = new Lines(big, 8), wref = []; lines(D.wp, D.wn, (p, i) => { const a = i * WAY, w = { p, L: lengths(p), lanes: D.wa[a], one: D.wa[a + 1], busy: D.wa[a + 2], hw: [D.wa[a + 3] / 10, D.wa[a + 4] / 10], tone: D.wa[a + 5], concrete: !!(D.wa[a + 6] & FLAG.CONCRETE), bare: !!(D.wa[a + 6] & FLAG.BARE), slim: D.wa[a + 6] & FLAG.SLIM ? (D.wa[a + 1] ? 1 : D.wa[a]) * 1.75 + 0.08 : 0, track: D.wa[a + 7], at: (D.wa[a + 8] - 128) / 20, off: Math.round(chance(i, 5) * 400) / 10 }; ways.push(w); for (let k = 1; k < p.length; k++) wref[WL.add(...p[k - 1], ...p[k])] = [i, k - 1]; });
  // Streets that run nearly alike share one direction, so the joints of their sidewalks go on around corners.
  { const all = []; ways.forEach(w => { w.ax = []; for (let k = 1; k < w.p.length; k++) { const a = turned(w.p[k][0] - w.p[k - 1][0], w.p[k][1] - w.p[k - 1][1]), l = w.L[k] - w.L[k - 1]; all.push([l, a, w, k - 1]); } }); all.sort((a, b) => b[0] - a[0]); const groups = []; const gap = (a, b) => { const d = Math.abs(a - b) % 90; return Math.min(d, 90 - d); }; for (const s of all) { let g = groups.find(q => gap(q.a, s[1]) < 1.6); if (!g) { groups.push(g = { a: Math.abs(s[1]) < 1 ? 0 : s[1], l: 0 }); } g.l += s[0]; s[2].ax[s[3]] = Math.round(clamp(g.a / 45, -1, 1) * 127); } }
  const axis = (x, z) => { const q = WL.near(x, z, 60); if (q < 0) return 0; const [w, k] = wref[q]; return ways[w].ax[k]; };
  // Beside (right +) and along a street, for places near it or beyond its ends.
  const beside = (w, x, z) => { const { p, L } = w, n = p.length - 1; let bd = 1e18, lat = 99, al = 0; for (let i = 0; i < n; i++) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], l = L[i + 1] - L[i] || 1e-6, r = ((x - p[i][0]) * dx + (z - p[i][1]) * dz) / (l * l), t = r < 0 && i ? 0 : r > 1 && i < n - 1 ? 1 : r, ex = x - p[i][0] - dx * t, ez = z - p[i][1] - dz * t, c = clamp(t, 0, 1), d = (x - p[i][0] - dx * c) ** 2 + (z - p[i][1] - dz * c) ** 2; if (d < bd) { bd = d; lat = Math.sign(dx * ez - dz * ex) * Math.hypot(ex, ez); al = L[i] + t * l; } } return [lat, al + w.off]; };

  // ---- curbs and what lowers or paints them
  const curbs = [], edges = [], C0 = new Lines(big), cref = [], LL = new Lines(big), drawn = [], pin = pinsOf(D.pins); { let o = 0, wo = 0; lines(D.lp, D.ln, (p, i) => { const k = D.lk[i], up = Array.from(D.lh.subarray(o, o + p.length), v => v / 20); o += p.length; pin?.(i, p, up); if (k === LINE.WALL) { stands.push({ p, y: D.wy.subarray(wo * 3, (wo + p.length) * 3), made: D.lh.subarray(o - p.length, o) }); wo += p.length; } else if (isCurb(k)) drawn.push([k, p, i]); else { edges.push({ k, p, up }); if (k === LINE.LOT) for (let j = 1; j < p.length; j++) LL.add(...p[j - 1], ...p[j]); } }); }
  for (const w of stands) for (let j = 1; j < w.p.length; j++) { const [a, b] = [w.p[j - 1], w.p[j]], y = w.y; sa[SL.add(...a, ...b)] = [y[j * 3 - 3], y[j * 3], y[j * 3 - 2], y[j * 3 + 1], LEVEL, LEVEL, y[j * 3 - 1], y[j * 3 + 2], w.made[j - 1]]; for (let k = Math.floor((Math.min(a[1], b[1]) - 5 - big[1]) / 4); k <= Math.floor((Math.max(a[1], b[1]) + 5 - big[1]) / 4); k++) for (let i = Math.floor((Math.min(a[0], b[0]) - 5 - big[0]) / 4); i <= Math.floor((Math.max(a[0], b[0]) + 5 - big[0]) / 4); i++) if (i >= 0 && i < CW && k >= 0 && k * CW + i < close.length) close[k * CW + i] = 1; }
  sa.forEach((a, q) => { const s = SL.s, o = q * 4, dx = s[o + 2] - s[o], dz = s[o + 3] - s[o + 1], l = Math.hypot(dx, dz) || 1, mx = (s[o] + s[o + 2]) / 2, mz = (s[o + 1] + s[o + 3]) / 2; for (const e of [-1, 1]) { const r = SL.ray(mx - dz / l * e * 0.1, mz + dx / l * e * 0.1, -dz / l * e, dx / l * e, 2 * LEVEL, i => Math.abs(i - q) > 2); if (r) a[e < 0 ? 4 : 5] = Math.max(0.4, r * 0.45); } });
  // A curb that runs across a wall is two curbs: each ends at the wall, on its own side of it and at its own height.
  const parted = p => { if (!stands.length) return [p]; const out = [], END = 0.07; let q = [p[0]]; const S = SL.s, off = (w, a) => { const o = w * 4, ux = S[o + 2] - S[o], uz = S[o + 3] - S[o + 1]; return (ux * (a[1] - S[o + 1]) - uz * (a[0] - S[o])) / (Math.hypot(ux, uz) || 1); };
    for (let j = 1; j < p.length; j++) { let a = p[j - 1]; const b = p[j]; for (let guard = 0; guard < 6; guard++) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) break; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, r = SL.ray(a[0] + ux * 0.02, a[1] + uz * 0.02, ux, uz, l - 0.02); if (!r) break; const x = a[0] + ux * (r + 0.02), z = a[1] + uz * (r + 0.02), w = SL.near(x, z, 0.1); if (w < 0) break; const A = off(w, p[j - 1]), B = off(w, b), slant = Math.min(0.5, END / Math.max(0.1, Math.abs(B - A) / (Math.hypot(b[0] - p[j - 1][0], b[1] - p[j - 1][1]) || 1))), last = q.at(-1), c = [x - ux * slant, z - uz * slant], d = [x + ux * slant, z + uz * slant]; if ((c[0] - last[0]) * ux + (c[1] - last[1]) * uz > 0.05) q.push(c); if (q.length > 1) out.push(q); q = [d]; a = d; if ((b[0] - d[0]) * ux + (b[1] - d[1]) * uz < 0.05) break; } const e = q.at(-1); if (Math.hypot(b[0] - e[0], b[1] - e[1]) > 0.02 || j === p.length - 1 && q.length === 1 && !out.length) q.push(b); }
    if (!out.length) return [p]; if (q.length > 1) out.push(q); if (out.length > 1 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.03 && out[0][0] === p[0]) out[0] = [...out.pop(), ...out[0].slice(1)]; return out; };
  for (const [k, whole, i] of drawn) for (const p of parted(whole)) { const L = lengths(p), loop = p.length > 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.03, c = curbs.length; curbs.push({ k, p, L, len: L.at(-1), loop, drops: [], paint: [], step: 0.15 + (chance(i, 1) - 0.5) * 0.03 }); for (let j = 1; j < p.length; j++) cref[C0.add(...p[j - 1], ...p[j])] = [c, j - 1]; }
  const topOf = (x, z) => { const q = SL.near(x, z, 1.5); if (q < 0) return H0(x, z); const a = sa[q]; return a[6] + (a[7] - a[6]) * SL.t; };
  const onCurb = (x, z, max) => { const q = C0.near(x, z, max); if (q < 0) return null; const [c, j] = cref[q], b = curbs[c]; return { c: b, s: b.L[j] + (b.L[j + 1] - b.L[j]) * C0.t }; };
  const put = (list, c, o) => { list.push(o); if (c.loop) for (const d of [-c.len, c.len]) list.push({ ...o, s0: o.s0 + d, s1: o.s1 + d }); };
  for (let i = 0; i < D.dw.length; i++) { const q = onCurb(D.dp[i * 2], D.dp[i * 2 + 1], 1), l = D.dw[i] / 20; if (q) put(q.c.drops, q.c, { s0: q.s - l, s1: q.s + l, low: 0.022, fl: 0.7, deep: 1.1, drive: 1 }); }
  const cross = []; for (let i = 0; i < D.ck.length; i++) { const t = turnOf(D.ca[i * 2]), d = turnOf(D.ca[i * 2 + 1]), c = { x: D.cq[i * 2], z: D.cq[i * 2 + 1], t: [Math.cos(t), Math.sin(t)], d: [Math.cos(d), Math.sin(d)], r0: D.cr[i * 2], r1: D.cr[i * 2 + 1], half: D.ch[i] / 50, kind: D.ck[i] & 15, yellow: D.ck[i] >> 4 & 1, ramps: [] }; cross.push(c); for (const s of [1, -1]) { const r = s > 0 ? c.r1 : -c.r0, q = onCurb(c.x + c.t[0] * r, c.z + c.t[1] * r, 1.2); if (!q || q.c.drops.some(e => q.s > e.s0 - 0.8 && q.s < e.s1 + 0.8)) continue; put(q.c.drops, q.c, { s0: q.s - 0.62, s1: q.s + 0.62, low: 0.012, fl: 1.3, deep: 1.5, drive: 0 }); c.ramps.push([q.c, q.s]); } }
  for (let i = 0; i < D.qk.length; i++) { const l = D.ql[i] / 20, q = onCurb(D.qp[i * 2], D.qp[i * 2 + 1], 1); if (q && !(l < 1.2 && chance(i, 3) < 0.45)) put(q.c.paint, q.c, { s0: q.s - l, s1: q.s + l, k: D.qk[i] }); }
  // A line that simply ends runs out into the ground.
  for (const c of curbs) if (!c.loop) for (const s of [0, c.len]) { const p = s ? c.p.at(-1) : c.p[0]; if (p[0] > big[0] + 0.5 && p[0] < big[2] - 0.5 && p[1] > big[1] + 0.5 && p[1] < big[3] - 0.5) c.drops.push({ s0: s - 0.01, s1: s + 0.01, low: 0.004, fl: 0.9, deep: 0, drive: 0 }); }

  // ---- the corners of the curbs: place, way into the block, gutter, top as built (full) and as lowered, how the sidewalk rises behind
  const EDGE = 1e6, PAD = 2e6, STAND = 5e6, plan = new Plan(big), cv = [], cvOf = [], upOf = [];
  const dropped = (c, s) => { let t = c.step; for (const e of c.drops) { const f = s < e.s0 ? 1 - (e.s0 - s) / e.fl : s > e.s1 ? 1 - (s - e.s1) / e.fl : 1; if (f > 0) t = Math.min(t, c.step + (e.low - c.step) * f); } return t; };
  curbs.forEach((c, id) => {
    const { p, L, len, loop } = c, n = Math.max(2, Math.round(len)), g = new Float32Array(loop ? n : n + 1), a = new Float32Array(g.length); let j = 0; const at = s => { while (j < p.length - 2 && L[j + 1] < s) j++; while (j > 0 && L[j] > s) j--; const l = L[j + 1] - L[j] || 1, t = (s - L[j]) / l, dx = (p[j + 1][0] - p[j][0]) / l, dz = (p[j + 1][1] - p[j][1]) / l; return [p[j][0] + dx * l * t, p[j][1] + dz * l * t, dx, dz]; };
    // The gutter is as high as the roadway a step before the curb. Where a wall between two levels runs nearer than that, half way to it counts, and a curb that ends at a wall is asked a little before its end: else it takes the height of the other level, and the roadway climbs up to it.
    const ends = [0, len].map(s => { if (loop || !stands.length) return 0; const [x, z] = at(s); return SL.near(x, z, 0.6) >= 0 ? Math.min(0.7, len * 0.3) : 0; });
    for (let i = 0; i < g.length; i++) { const [x, z, dx, dz] = at(clamp(len * i / n, ends[0], len - ends[1])), nx = -dz, nz = dx, r = stands.length ? SL.ray(x - nx * 0.03, z - nz * 0.03, -nx, -nz, 1.5) : 0, d = r ? r * 0.5 + 0.03 : 1.45; g[i] = H(x - nx * d, z - nz * d) - 0.025; if (c.k === LINE.CURB) { const w = LL.ray(x + nx * 0.2, z + nz * 0.2, nx, nz, 12) || 3, r = 0.55 * w; a[i] = clamp((H(x + nx * r, z + nz * r) - g[i] - c.step) / r, -0.02, 0.08); } }
    const G = smooth(g, 3, loop), A = smooth(a, 4, loop), read = (v, s) => { const f = s / len * n, i = Math.floor(f), u = f - i; return loop ? v[i % n] * (1 - u) + v[(i + 1) % n] * u : v[Math.min(i, n)] * (1 - u) + v[Math.min(i + 1, n)] * u; };
    // Corners stay; so do the ends of ramps, driveways and paint; long stretches are divided.
    const S = L.map(s => [s, 1]); for (const e of c.drops) for (const s of [e.s0 - e.fl, e.s0, e.s1, e.s1 + e.fl]) if (s > 0.05 && s < len - 0.05) S.push([s, 0]); for (const e of c.paint) for (const s of [e.s0, e.s1]) if (s > 0.4 && s < len - 0.4 && !S.some(q => Math.abs(q[0] - s) < 0.45)) S.push([s, 0]); S.sort((q, r) => q[0] - r[0]);
    const T = []; for (const [i, q] of S.entries()) { if (!q[1] && (T.length && q[0] - T.at(-1)[0] < 0.12 || S.slice(i + 1, i + 5).some(r => r[1] && r[0] - q[0] < 0.12))) continue; if (T.length) { const s = T.at(-1)[0], m = Math.ceil((q[0] - s) / 4); for (let k = 1; k < m; k++) T.push([s + (q[0] - s) * k / m, 0]); } T.push(q); }
    const seat = []; for (const [s, hard] of T) {
      const [x, z, dx, dz] = at(Math.min(len, Math.max(0, s))); let nx = -dz, nz = dx; if (hard) { const k = L.indexOf(s), q = k > 0 ? k - 1 : loop ? p.length - 2 : 0, r = k < p.length - 1 ? k : loop ? 0 : p.length - 2, l0 = L[q + 1] - L[q] || 1, l1 = L[r + 1] - L[r] || 1, ax = -(p[q + 1][1] - p[q][1]) / l0, az = (p[q + 1][0] - p[q][0]) / l0, bx = -(p[r + 1][1] - p[r][1]) / l1, bz = (p[r + 1][0] - p[r][0]) / l1, m = Math.hypot(ax + bx, az + bz) || 1, f = 1 / Math.max(0.55, (ax * (ax + bx) + az * (az + bz)) / m); nx = (ax + bx) / m * f; nz = (az + bz) / m * f; }
      const q = plan.point(x, z), gy = read(G, s), st = dropped(c, s); if (cvOf[q] === undefined) { cvOf[q] = cv.length; cv.push({ x, z, nx, nz, g: gy, full: gy + c.step, t: gy + st, slope: read(A, s), s, c });  }
      seat.push([s, q]); }
    // Driveways and ramps are poured on their own: a slab of its own kind behind the lowered stretch, as wide as its flares. Close neighbours share one.
    const pads = []; if (c.k === LINE.CURB) { const E = c.drops.filter(e => e.deep && e.s0 + e.s1 >= 0 && e.s0 + e.s1 <= 2 * len).sort((q, r) => q.s0 - r.s0); for (const e of E) { const o = pads.at(-1), a = e.s0 - e.fl, b = e.s1 + e.fl; if (o && a < o.b + 0.35) { o.b = Math.max(o.b, b); o.deep = Math.max(o.deep, e.deep); o.at.push(e.s0, e.s1); } else pads.push({ a, b, deep: e.deep, at: [e.s0, e.s1] }); } }
    const good = pads.filter(e => { if (!loop && (e.a < 0.2 || e.b > len - 0.2) || e.b - e.a > len * 0.6) return false; const D = e.deep + LIP, S = [e.a, ...e.at.sort((q, r) => q - r), e.b], P = []; for (const q of S) { const s = loop ? (q % len + len) % len : q, [x, z, dx, dz] = at(s), w = LL.ray(x - dz * 0.05, z + dx * 0.05, -dz, dx, 9); if (w && w < D + 0.4 || C0.ray(x - dz * 0.1, z + dx * 0.1, -dz, dx, D + 0.4)) return false; P.push([x - dz * D, z + dx * D]); } const near = q => { let b = null, bd = 0.4; for (const t of seat) for (const d of loop ? [-len, 0, len] : [0]) { const g = Math.abs(t[0] + d - q); if (g < bd) { bd = g; b = t[1]; } } return b; }, A = near(e.a), B = near(e.b); if (A === null || B === null || A === B) return false; let last = A; for (const [x, z] of P) { const q = plan.point(x, z, 0.12); plan.line(last, q, APRON, WALK, PAD); last = q; } plan.line(last, B, APRON, WALK, PAD); return true; });
    for (let i = 1; i < seat.length; i++) { const s = (seat[i - 1][0] + seat[i][0]) / 2, pad = good.some(e => [-len, 0, len].some(d => s + d > e.a - 0.01 && s + d < e.b + 0.01)); plan.line(seat[i - 1][1], seat[i][1], ROAD, c.k === LINE.CURB ? pad ? APRON : WALK : c.k === LINE.ISLAND ? ISLE : c.k === LINE.PARK ? LOT : GREEN, id); }
  });
  // Squares and terraces laid out by hand. A ring that nearly follows a lot line follows it exactly.
  let made = null; if (hand?.areas.length) made = new Made(hand.areas.map(a => { const cut = r => clipped(r, [big[0] + 0.5, big[1] + 0.5, big[2] - 0.5, big[3] - 0.5]), ring = (a.only || a.clip ? cut(a.ring) : a.ring).map(([x, z]) => { const q = a.clip || a.only > 1 ? -1 : LL.near(x, z, 0.3); if (q < 0) return [x, z]; const s = LL.s, o = q * 4, t = LL.t; return [s[o] + (s[o + 2] - s[o]) * t, s[o + 1] + (s[o + 3] - s[o + 1]) * t]; }); return { ...a, ring, ...(a.holes ? { holes: a.holes.map(cut).filter(r => r.length > 2) } : {}), box: [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))] }; }));
  // Lanes side by side with no island between them are one street and of one stuff, whichever covers more of it. (The aerial photo tells concrete from asphalt middle line by middle line and is mistaken now and then; the border between two middle lines would be a row of teeth.)
  { const up = ways.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, along = new Map(), step = 8;
    ways.forEach((w, i) => { if (w.slim) return; const L = w.L.at(-1); let j = 0; for (let at = Math.min(step / 2, L / 2); at < L; at += step) { while (j < w.p.length - 2 && w.L[j + 1] < at) j++; const l = w.L[j + 1] - w.L[j] || 1, ux = (w.p[j + 1][0] - w.p[j][0]) / l, uz = (w.p[j + 1][1] - w.p[j][1]) / l, t = at - w.L[j], x = w.p[j][0] + ux * t, z = w.p[j][1] + uz * t, q = WL.near(x, z, 15, r => { const o = wref[r][0]; if (o === i || ways[o].slim) return false; const [, k] = wref[r], a = ways[o].p[k], b = ways[o].p[k + 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * ux + (b[1] - a[1]) * uz) / m > 0.96; });
      if (q < 0 || WL.d < 1.5) continue; const S = WL.s, o = q * 4, X = S[o] + (S[o + 2] - S[o]) * WL.t, Z = S[o + 1] + (S[o + 3] - S[o + 1]) * WL.t, d = Math.hypot(X - x, Z - z), n = wref[q][0]; if (Math.abs((X - x) * ux + (Z - z) * uz) > d * 0.35 || C0.ray(x, z, (X - x) / d, (Z - z) / d, d - 0.1)) continue; const key = Math.min(i, n) * 65536 + Math.max(i, n); along.set(key, (along.get(key) ?? 0) + step); } });
    for (const [key, l] of along) { const a = Math.floor(key / 65536), b = key % 65536; if (l > 0.35 * Math.min(ways[a].L.at(-1), ways[b].L.at(-1))) up[root(a)] = root(b); }
    const sum = new Map(); ways.forEach((w, i) => { const r = root(i), o = sum.get(r) ?? [0, 0]; o[w.concrete ? 1 : 0] += w.L.at(-1) * (w.hw[0] + w.hw[1]); sum.set(r, o); }); ways.forEach((w, i) => { const o = sum.get(root(i)); if (o[0] && o[1] && !w.slim) w.concrete = o[1] > o[0]; });
    /* A short piece between two junctions is of the same stuff as the street it carries on. */
    ways.forEach((w, i) => { if (w.slim || w.L.at(-1) > 32) return; const n = w.p.length - 1; let best = null; for (const end of [0, n]) { const [x, z] = w.p[end], f = w.p[end ? n - 1 : 1], l = Math.hypot(x - f[0], z - f[1]) || 1, u = [(x - f[0]) / l, (z - f[1]) / l], tried = new Set([i]); for (let k = 0; k < 5; k++) { const q = WL.near(x, z, 1.5, r => !tried.has(wref[r][0])); if (q < 0) break; const o = wref[q][0], W = ways[o], S = WL.s, c = q * 4, m = Math.hypot(S[c + 2] - S[c], S[c + 3] - S[c + 1]) || 1; tried.add(o); if (W.slim || W.L.at(-1) <= 32 || Math.abs((S[c + 2] - S[c]) * u[0] + (S[c + 3] - S[c + 1]) * u[1]) / m < 0.86) continue; if (!best || W.L.at(-1) > best.L.at(-1)) best = W; } } if (best) w.concrete = best.concrete; }); }
  // Junctions: a surface of their own, cut off from each street by a straight seam behind its crosswalk.
  const J = []; for (let i = 0; i < D.jr.length; i++) J.push({ x: D.jp[i * 2], z: D.jp[i * 2 + 1], r: D.jr[i] / 10, tone: D.jt[i], concrete: !!(D.jf[i] & FLAG.CONCRETE), arms: [], main: -1 });
  for (const j of J) {
    ways.forEach((w, i) => { const n = w.p.length - 1; for (const end of [0, n]) { const e = w.p[end]; if (Math.hypot(e[0] - j.x, e[1] - j.z) > 4 || w.L[n] < j.r + 2) continue; const [q, , ] = [Math.min(w.L[n], j.r + 6)]; let k = 0; const s = end ? w.L[n] - q : q; while (k < n - 1 && w.L[k + 1] < s) k++; const t = (s - w.L[k]) / (w.L[k + 1] - w.L[k] || 1), x = w.p[k][0] + (w.p[k + 1][0] - w.p[k][0]) * t, z = w.p[k][1] + (w.p[k + 1][1] - w.p[k][1]) * t, l = Math.hypot(x - j.x, z - j.z) || 1; j.arms.push({ i, w, v: [(x - j.x) / l, (z - j.z) / l] }); } });
    if (j.arms.length < 3) { j.arms = []; continue; } const M0 = j.arms.reduce((a, b) => (b.w.track ? 100 : 0) + b.w.hw[0] > (a.w.track ? 100 : 0) + a.w.hw[0] ? b : a); j.main = M0.i;
    for (const a of j.arms) { let best = null, bd = 1e9; for (const c of cross) { const dx = c.x - j.x, dz = c.z - j.z, al = dx * a.v[0] + dz * a.v[1], la = Math.abs(dx * -a.v[1] + dz * a.v[0]); if (al > 2 && al < j.r + 16 && la < 4 && al < bd && Math.abs(c.d[0] * a.v[0] + c.d[1] * a.v[1]) > 0.7) { bd = al; best = c; } }
      const out = best && best.d[0] * a.v[0] + best.d[1] * a.v[1] < 0 ? -1 : 1; if (best) { const e = best.half + 0.35; a.at = [best.x + best.d[0] * out * e, best.z + best.d[1] * out * e]; a.t = best.t; } else { const r = j.arms.reduce((m, b) => Math.abs(b.v[0] * a.v[0] + b.v[1] * a.v[1]) < 0.8 ? Math.max(m, b.w.hw[0]) : m, 3) + 1.5; a.at = [j.x + a.v[0] * r, j.z + a.v[1] * r]; a.t = [-a.v[1], a.v[0]]; }
      let nx = -a.t[1], nz = a.t[0]; if (nx * a.v[0] + nz * a.v[1] < 0) { nx = -nx; nz = -nz; } a.n = [nx, nz]; a.e = a.at[0] * nx + a.at[1] * nz; if (a.w.concrete === j.concrete && Math.abs(a.w.tone - j.tone) < 5) continue;
      const P = [-1, 1].map(s => { const r = C0.ray(a.at[0], a.at[1], a.t[0] * s, a.t[1] * s, 20) || (a.w.concrete !== j.concrete ? Math.max(...a.w.hw) + 1.5 : 0); return r ? [a.at[0] + a.t[0] * s * r, a.at[1] + a.t[1] * s * r] : null; }); if (!P[0] || !P[1]) continue; const L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), n = Math.max(1, Math.round(L / 3)); let last = -1; for (let k = 0; k <= n; k++) { const q = plan.point(P[0][0] + (P[1][0] - P[0][0]) * k / n, P[0][1] + (P[1][1] - P[0][1]) * k / n); if (last >= 0) plan.line(last, q, -1, -1, -3); last = q; } }
  }
  // A side street ends at the edge of the street it runs into, not at that street's middle line; and where one street's concrete goes on as asphalt there is a joint straight across.
  { const joint = (x, z, tx, tz, far) => { const P = [-1, 1].map(s => C0.ray(x, z, tx * s, tz * s, far + 8) || far), n = Math.max(1, Math.round((P[0] + P[1]) / 3)); let last = -1; for (let k = 0; k <= n; k++) { const d = -P[0] + (P[0] + P[1]) * k / n, q = plan.point(x + tx * d, z + tz * d); if (last >= 0) plan.line(last, q, -1, -1, -3); last = q; } }, seen = new Set(), wide = w => Math.max(...w.hw), unlike = (a, b) => a.concrete !== b.concrete || Math.abs(a.tone - b.tone) > 4;
    ways.forEach((w, i) => { const n = w.p.length - 1; for (const end of [0, n]) { const [x, z] = w.p[end]; if (!inside(x, z, -30) || J.some(j => (j.x - x) ** 2 + (j.z - z) ** 2 < 16 && j.arms.some(a => a.i === i))) continue; const f = w.p[end ? n - 1 : 1], l = Math.hypot(f[0] - x, f[1] - z) || 1, v = [(f[0] - x) / l, (f[1] - z) / l], met = new Set([i]), out = [];
      for (let guard = 0; guard < 6; guard++) { const q = WL.near(x, z, 1.5, r => !met.has(wref[r][0])); if (q < 0) break; const o = wref[q][0], W = ways[o], N = W.p.length - 1; met.add(o); if (W.slim) continue; const S = WL.s, k = q * 4, dx = S[k + 2] - S[k], dz = S[k + 3] - S[k + 1], m = Math.hypot(dx, dz) || 1, a = Math.hypot(W.p[0][0] - x, W.p[0][1] - z) < 1.5, b = Math.hypot(W.p[N][0] - x, W.p[N][1] - z) < 1.5; if (!b) out.push({ o, d: [dx / m, dz / m] }); if (!a) out.push({ o, d: [-dx / m, -dz / m] }); if (a && b) out.push({ o, d: [dx / m, dz / m] }); }
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1]; let to = null; for (const a of out) for (const b of out) if (a !== b && dot(a.d, b.d) < -0.9 && Math.abs(dot(a.d, v)) < 0.85 && Math.min(wide(ways[a.o]), wide(ways[b.o])) + 0.3 > (out.some(c => dot(c.d, v) < -0.9) ? wide(w) : 0) && (!to || wide(ways[a.o]) > wide(ways[to[0].o]))) to = [a, b];
      if (to) { const d = to[0].d; let nx = -d[1], nz = d[0]; const c = nx * v[0] + nz * v[1]; if (c < 0) { nx = -nx; nz = -nz; } const r = Math.max(wide(ways[to[0].o]), wide(ways[to[1].o])) + 0.15; (w.stops ??= []).push({ n: [nx, nz], e: x * nx + z * nz + r, x, z, r: (r + wide(w)) / Math.abs(c) + 8, to }); if (unlike(w, ways[to[0].o]) || unlike(w, ways[to[1].o])) { const s = r / Math.abs(c); joint(x + v[0] * s, z + v[1] * s, d[0], d[1], wide(w) / Math.abs(c) + 1.5); } continue; }
      const on = out.find(c => dot(c.d, v) < -0.8 && ways[c.o].concrete !== w.concrete), id = `${Math.round(x)}|${Math.round(z)}`; if (on && !seen.has(id)) { seen.add(id); joint(x, z, -v[1], v[0], Math.max(wide(w), wide(ways[on.o])) + 1.5); } } }); }
  const halted = (w, x, z) => { for (const s of ways[w].stops ?? []) if (x * s.n[0] + z * s.n[1] < s.e && (x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r) return s.to[(x - s.x) * s.to[0].d[0] + (z - s.z) * s.to[0].d[1] > 0 ? 0 : 1].o; return w; };
  // Whose surface this is: a street's number, or that of a junction counted on after the streets, or -1.
  const JG = new Map(); J.forEach((j, i) => { if (j.arms.length) for (let k = Math.floor((j.z - 36) / 24); k <= Math.floor((j.z + 36) / 24); k++) for (let q = Math.floor((j.x - 36) / 24); q <= Math.floor((j.x + 36) / 24); q++) { const key = k * 4096 + q, l = JG.get(key); if (l) l.push(i); else JG.set(key, [i]); } });
  const under = (x, z, max = 26) => { const l = JG.get(Math.floor(z / 24) * 4096 + Math.floor(x / 24)); if (l) for (const i of l) { const j = J[i], d = Math.hypot(x - j.x, z - j.z); if (d < j.r + 14 && j.arms.every(a => x * a.n[0] + z * a.n[1] < a.e) && (j.arms.length > 2 || d < j.r + 3)) return ways.length + i; } const q = WL.near(x, z, max); if (q < 0) return -1; const w = wref[q][0]; if (ways[w].slim && WL.d > ways[w].slim) { const r = WL.near(x, z, max, i => !ways[wref[i][0]].slim); if (r >= 0) return halted(wref[r][0], x, z); } return halted(w, x, z); };
  const surface = w => w < 0 ? null : w < ways.length ? ways[w] : J[w - ways.length];
  // Lot lines, edges without curb, alley mouths; the edge of the sheet with corners at fixed places, so neighbours meet.
  // Where one of them meets a wall it ends at the wall's face, not in the middle of it.
  const shy = l => { while (l.length > 1) { const [a, b] = l; if (SL.near(a[0], a[1], THICK - 0.005) < 0) return l; const at = t => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t), len = Math.hypot(b[0] - a[0], b[1] - a[1]); let lo = 0, hi = -1; for (let s = 0.2; hi < 0 && s < len + 0.2; s += 0.2) { const t = Math.min(1, s / len), q = at(t); if (SL.near(q[0], q[1], THICK) < 0) hi = t; else lo = t; } if (hi < 0) { l.shift(); continue; } /* a straight line may begin and end at a wall */ for (let i = 0; i < 10; i++) { const t = (lo + hi) / 2, q = at(t); if (SL.near(q[0], q[1], THICK) >= 0) lo = t; else hi = t; } l[0] = at(hi); return l; } return l; };
  if (stands.length) for (const e of edges) { const l = shy(shy(e.p.map((q, i) => [q[0], q[1], e.up[i]])).reverse()).reverse(); e.up = l.map(q => q[2]); e.p = l.length > 1 ? l : []; }
  const thresholds = landings(D.sill);
  function spans(a, b, n, refine, put) {
    const dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n;
    for (let i = 1; i <= n; i++) {
      if (refine) {
        const x = a[0] + dx * (i - 1), z = a[1] + dz * (i - 1);
        const m = refine.divisions(x, z, a[0] + dx * i, a[1] + dz * i);
        for (let k = 1; k < m; k++) put((i - 1 + k / m) / n);
      }
      put(i / n);
    }
  }
  edges.forEach((e, id) => {
    let last = -1;
    const lot = e.k === LINE.LOT, mouth = e.k === LINE.MOUTH;
    for (let i = 0; i < e.p.length; i++) {
      const a = e.p[Math.max(0, i - 1)], b = e.p[i];
      const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
      spans(a, b, m, lot && thresholds, t => {
        const q = plan.point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
        if (lot) {
          const u = i ? e.up[i - 1] + (e.up[i] - e.up[i - 1]) * t : e.up[0];
          upOf[q] = upOf[q] ? Math.max(upOf[q], u) : u;
        }
        if (last >= 0) plan.line(last, q, lot ? -1 : mouth ? WALK : ROAD, mouth ? ROAD : LOT, EDGE + id);
        last = q;
      });
    }
  });
  // Where a busway lies beside lanes for cars its slabs end in a straight line.
  for (const w of ways) if (w.slim) for (const side of [-1, 1]) { const len = w.L.at(-1), n = Math.max(1, Math.ceil(len / 3)); let last = -1, j = 0; for (let i = 0; i <= n; i++) { const at = len * i / n; while (j < w.p.length - 2 && w.L[j + 1] < at) j++; const [ax, az] = w.p[j], [bx, bz] = w.p[j + 1], l = w.L[j + 1] - w.L[j] || 1, t = (at - w.L[j]) / l, x = ax + (bx - ax) * t - (bz - az) / l * w.slim * side, z = az + (bz - az) * t + (bx - ax) / l * w.slim * side, C = Math.round(big[2] - big[0]); if (x <= big[0] || x >= big[2] || z <= big[1] || z >= big[3] || D.what[Math.floor(z - big[1]) * C + Math.floor(x - big[0])] !== ROAD || C0.near(x, z, 0.35) >= 0) { last = -1; continue; } const q = plan.point(x, z); if (last >= 0) plan.line(last, q, -1, -1); last = q; } }
  // Retaining walls: a strip as wide as the wall, a class of its own.
  stands.forEach(({ p }, id) => { const n = p.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * THICK, nz = (b[0] - a[0]) / l * THICK; L.push(plan.point(p[i][0] - nx, p[i][1] - nz, 0.02)); R.push(plan.point(p[i][0] + nx, p[i][1] + nz, 0.02)); } for (let i = 1; i < n; i++) { plan.line(L[i - 1], L[i], -1, TOP, STAND + id); plan.line(R[i - 1], R[i], TOP, -1, STAND + id); } if (Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) > 0.1) { plan.line(L[0], R[0], TOP, -1, STAND + id); plan.line(L[n - 1], R[n - 1], -1, TOP, STAND + id); } });
  if (made) made.areas.forEach((a, id) => { for (const ring of [a.ring, ...(a.holes ?? [])]) { const R = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.04; }), n = R.length; if (n < 3) continue; const first = plan.point(...R[0]); let last = first; for (let i = 0; i < n; i++) { const p = R[i], q = R[(i + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4)); for (let k = 1; k <= m; k++) { const e = i === n - 1 && k === m ? first : plan.point(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m); plan.line(last, e, -1, -1, 3e6 + id); last = e; } } } });
  for (const [a, b] of [[[box[0], box[1]], [box[2], box[1]]], [[box[2], box[1]], [box[2], box[3]]], [[box[2], box[3]], [box[0], box[3]]], [[box[0], box[3]], [box[0], box[1]]]]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    let last = plan.point(a[0], a[1], 0.001);
    spans(a, b, n, thresholds, t => {
      const q = plan.point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.001);
      plan.line(last, q, -1, -1, -2);
      last = q;
    });
  }
  for (const [x, z] of [[big[0], big[1]], [big[2], big[1]], [big[2], big[3]], [big[0], big[3]]]) plan.point(x, z, 0.001);
  plan.settle((q, tag, a, b, t) => { if (tag >= 0 && tag < EDGE && cvOf[q] === undefined) { const A = cv[cvOf[a]], B = cv[cvOf[b]]; if (!A || !B) return; const o = {}; for (const k of ['x', 'z', 'nx', 'nz', 'g', 'full', 't', 'slope']) o[k] = A[k] + (B[k] - A[k]) * t; const s1 = B.s < A.s ? B.s + A.c.len : B.s; o.s = A.s + (s1 - A.s) * t; o.c = A.c; cvOf[q] = cv.length; cv.push(o); } else if (tag >= EDGE && tag < PAD && upOf[q] === undefined && (upOf[a] || upOf[b])) upOf[q] = (upOf[a] ?? 0) + ((upOf[b] ?? 0) - (upOf[a] ?? 0)) * t; });
  say.lines = Math.round(performance.now() - t0);

  // ---- first cut: only what is where. Then points in between, as many as the lie of the land asks for.
  const wW = Math.round(big[2] - big[0]), what = (x, z) => D.what[clamp(Math.floor(z - big[1]), 0, D.what.length / wW - 1) * wW + clamp(Math.floor(x - big[0]), 0, wW - 1)], claim = c => { if (!made) return null; const { T, cls, m } = c, X = plan.x, Z = plan.z, of = new Int16Array(m).fill(-1), was = cls.slice(); for (let t = 0; t < m; t++) { const a = T[t * 3], b = T[t * 3 + 1], e = T[t * 3 + 2], s = made.at((X[a] + X[b] + X[e]) / 3, (Z[a] + Z[b] + Z[e]) / 3); if (s < 0) continue; const some = made.stacks[s].only; if (some && !(some & 1 && cls[t] === WALK || some & 2 && cls[t] === LOT)) continue; of[t] = s; if (cls[t] === TOP) was[t] = cls[t] = LOT; /* no measured wall stands on ground that a region has laid */ if (made.stacks[s].own) cls[t] = MADE; } return { of, was }; }, rough = plan.cut(what), mine0 = claim(rough), first = chart(rough, plan.x, plan.z, big), fixed = plan.x.length, all = new Lines(big); for (let s = 0; s < plan.a.length; s++) all.add(plan.x[plan.a[s]], plan.z[plan.a[s]], plan.x[plan.b[s]], plan.z[plan.b[s]]);
  { const c = 2, W = Math.ceil((big[2] - big[0]) / c) + 1, N = Math.ceil((big[3] - big[1]) / c) + 1, head = new Int32Array(W * N).fill(-1), next = [], note = q => { const k = Math.floor((plan.z[q] - big[1]) / c) * W + Math.floor((plan.x[q] - big[0]) / c); next[q] = head[k]; head[k] = q; }; for (let q = 0; q < fixed; q++) note(q);
    const free = (x, z, r) => { const i0 = Math.max(0, Math.floor((x - r - big[0]) / c)), i1 = Math.min(W - 1, Math.floor((x + r - big[0]) / c)), k0 = Math.max(0, Math.floor((z - r - big[1]) / c)), k1 = Math.min(N - 1, Math.floor((z + r - big[1]) / c)); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) for (let q = head[k * W + i]; q >= 0; q = next[q]) if ((plan.x[q] - x) ** 2 + (plan.z[q] - z) ** 2 < r * r) return false; return true; };
    const add = (x, z, k, line, gap) => { if (!inside(x, z, 0.4) || first.at(x, z) !== k || all.near(x, z, line) >= 0 || !free(x, z, gap)) return; note(plan.point(x, z, 0)); };
    thresholds?.corners(first, add);
    for (const v of cv) add(v.x - v.nx * 2.4, v.z - v.nz * 2.4, ROAD, 2.1, 1.7);
    for (const w of ways) { const L = w.L.at(-1), n = Math.max(1, Math.round(L / 5)); let j = 0; for (let i = 0; i <= n; i++) { const s = L * i / n; while (j < w.p.length - 2 && w.L[j + 1] < s) j++; const t = (s - w.L[j]) / (w.L[j + 1] - w.L[j] || 1); add(w.p[j][0] + (w.p[j + 1][0] - w.p[j][0]) * t, w.p[j][1] + (w.p[j + 1][1] - w.p[j][1]) * t, ROAD, 0.9, 2.2); } }
    const G = GRID * Math.PI / 180, cs = Math.cos(G), sn = Math.sin(G), R = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 + 8, mx = (box[0] + box[2]) / 2, mz = (box[1] + box[3]) / 2, um = mx * cs - mz * sn, vm = mx * sn + mz * cs, field = (step, k, line, gap) => { for (let v = Math.floor((vm - R) / step), v1 = (vm + R) / step; v < v1; v++) for (let u = Math.floor((um - R) / step), u1 = (um + R) / step; u < u1; u++) { const a = (u + (v & 1) / 2) * step, b = v * step; add(a * cs + b * sn, b * cs - a * sn, k, line, gap); } };
    field(5, ROAD, 1.4, 3.6); field(4, WALK, 1.9, 3); field(4, GREEN, 1.6, 3);
    const bump = (x, z, s) => { const a = H(x, z), b = H(x + s, z), c = H(x, z + s), d = H(x + s, z + s), m = s / 2; return Math.max(Math.abs(H(x + m, z + m) - (a + b + c + d) / 4), Math.abs(H(x + m, z) - (a + b) / 2), Math.abs(H(x, z + m) - (a + c) / 2), Math.abs(H(x + m, z + s) - (c + d) / 2), Math.abs(H(x + s, z + m) - (b + d) / 2)); }, split = (x, z, s) => { add(x, z, LOT, Math.min(2.4, s * 0.3 + 0.4), s * 0.45); if (s > 2 && (bump(x, z, s) > (s > 8 ? 0.15 : s > 4 ? 0.22 : 0.35) || s > 8 && bump(x, z, s / 2) + bump(x + s / 2, z + s / 2, s / 2) > 0.35)) for (const a of [0, 1]) for (const b of [0, 1]) split(x + a * s / 2, z + b * s / 2, s / 2); };
    for (let z = Math.floor(box[1] / 16) * 16; z < box[3]; z += 16) for (let x = Math.floor(box[0] / 16) * 16; x < box[2]; x += 16) split(x, z, 16);
    if (mine0) for (const a of made.areas) if (a.y ? a.y.p : a.up) for (let z = a.box[1], r = 0; z < a.box[3]; z += 2.2, r++) for (let x = a.box[0] + (r & 1) * 1.25; x < a.box[2]; x += 2.5) add(x, z, MADE, 0.8, 1.5); }
  const done = plan.cut(what);
  curbEnds(done, plan, D, cv, cvOf);
  const mine = claim(done), { T: tri, E: half, cls, edge, m } = done, px = plan.x, pz = plan.z, np = px.length; say.points = np; say.lost = plan.lost; say.cut = Math.round(performance.now() - t0); grow.peek?.({ T: tri, E: half, cls, edge, m, X: px, Z: pz, plan, mine, lost: plan.lost }); // for scripts that check it

  // ---- heights. A curb's corner stands for three places: the gutter, the top, and the sidewalk's edge a hand behind it.
  const CL = new Lines(big), clref = []; for (let s = 0; s < plan.a.length; s++) if (plan.tag[s] >= 0 && plan.tag[s] < EDGE) { const a = cv[cvOf[plan.a[s]]], b = cv[cvOf[plan.b[s]]]; if (a && b) clref[CL.add(a.x, a.z, b.x, b.z)] = [a, b]; }
  const dcOf = new Float32Array(np), wy = new Float32Array(np), ry = new Float32Array(np), ly = new Float32Array(np), used = new Uint8Array(np); for (let t = 0; t < m; t++) for (let e = t * 3; e < t * 3 + 3; e++) used[tri[e]] |= 1 << cls[t];
  /* A place right at a wall belongs to one of its sides, and so does a curb that ends there: to the side on which most of it lies. */
  const other_ = (x, z, i) => { const q = SL.near(x, z, 0.45); if (q < 0) return false; const w = SL.s, a = q * 4, ux = w[a + 2] - w[a], uz = w[a + 3] - w[a + 1], l = Math.hypot(ux, uz) || 1, off = (X, Z) => (ux * (Z - w[a + 1]) - uz * (X - w[a])) / l, s = CL.s, o = i * 4, A = off(s[o], s[o + 1]), B = off(s[o + 2], s[o + 3]), far = Math.abs(A) > Math.abs(B) ? A : B, me = off(x, z); return Math.abs(me) > 0.06 && Math.abs(far) > 0.05 && far > 0 !== me > 0; }; // in line with a wall's end one stands on neither side of it
  const cutOff = (x, z, i) => { if (other_(x, z, i)) return true; const s = CL.s, o = i * 4, dx = s[o + 2] - s[o], dz = s[o + 3] - s[o + 1], t = clamp(((x - s[o]) * dx + (z - s[o + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = s[o] + dx * t - x, ez = s[o + 1] + dz * t - z, l = Math.hypot(ex, ez); return l > 0.02 && SL.ray(x, z, ex / l, ez / l, l - 0.01) > 0; };
  const back = (x, z, any) => { const of = any ? null : i => clref[i][0].c.k === LINE.CURB || clref[i][0].c.k === LINE.PARK; let q = CL.near(x, z, 14, of); if (q < 0) return null; if (stands.length && cutOff(x, z, q)) { q = CL.near(x, z, 14, i => (!of || of(i)) && !cutOff(x, z, i)); if (q < 0) return null; } const [a, b] = clref[q], t = CL.t, d = CL.d; return { d, g: a.g + (b.g - a.g) * t, y: a.full + (b.full - a.full) * t + (a.slope + (b.slope - a.slope) * t) * d }; };
  for (let q = 0; q < np; q++) {
    const x = px[q], z = pz[q], v = cv[cvOf[q]], u = used[q], G = H(x, z); ly[q] = G; if (v) { ry[q] = v.g; wy[q] = v.t; ly[q] = v.t; continue; }
    const c = back(x, z, u & (1 << ROAD | 1 << ISLE | 1 << GREEN)); dcOf[q] = c ? Math.min(9, c.d) : 9; if (!c) { wy[q] = ry[q] = G; if (upOf[q]) ly[q] = G + upOf[q]; continue; }
    ry[q] = c.g + (G - c.g) * ease(0.8, 2.4, c.d); wy[q] = u & (1 << ISLE | 1 << GREEN) ? c.y + Math.min(0.05, c.d * 0.03) : c.y + (G - c.y) * ease(5, 9, c.d); if (upOf[q] !== undefined) ly[q] = wy[q] + upOf[q]; if (u & (1 << WALK | 1 << APRON) && u & 1 << ROAD) ry[q] = wy[q]; }

  // ---- what sews this sheet to its neighbours. Surfaces that were flush stay flush.
  const hem = hemOf(D.hm, full), RAISED = 1 << WALK | 1 << ISLE | 1 << GREEN | 1 << APRON, over = (x, z) => { const q = SL.near(x, z, 1.5), s = SL.s, o = q * 4, dx = q < 0 ? 0 : s[o + 2] - s[o], dz = q < 0 ? 0 : s[o + 3] - s[o + 1], l = Math.hypot(dx, dz) || 1, k = what(x - dz / l * 0.7, z + dx / l * 0.7), d = hem(x, z); return d ? d[k === ROAD ? 0 : k === LOT ? 2 : 1] : 0; }, topAt = q => {
    let y = topOf(px[q], pz[q]) + (hem ? over(px[q], pz[q]) : 0);
    // A bank can rise above the wall top between surveyed corners, or
    // when fitting a driveway. Keep both the cap and its face attached.
    const u = used[q];
    if (u & 1 << LOT) y = Math.max(y, ly[q]);
    if (u & RAISED) y = Math.max(y, wy[q]);
    if (u & 1 << ROAD) y = Math.max(y, cvOf[q] === undefined ? ry[q] : wy[q]);
    return y;
  };
  if (hem) { for (let q = 0; q < np; q++) { const d = hem(px[q], pz[q]); if (!d) continue; const u = used[q]; let [r, w, l] = d; if (u & RAISED && u & 1 << ROAD && Math.abs(ry[q] - wy[q]) < 0.005) r = w; if (u & 1 << LOT) { if (u & RAISED && Math.abs(ly[q] - wy[q]) < 0.012) l = w; else if (u & 1 << ROAD && Math.abs(ly[q] - ry[q]) < 0.012) l = r; } ry[q] += r; wy[q] += w; ly[q] += l; } for (const v of cv) { const d = hem(v.x, v.z); if (d) { v.g += d[0]; v.t += d[1]; v.full += d[1]; } } }

  thresholds?.fit(px, pz, used, ly, wy);
  // ---- corners as the material wants them
  const O = new Out(), acc = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(np * 3)), yOf = [ry, wy, ly, wy, wy, wy], road = new Map(), other = [null, 0, 0, 0, 0, 0].map(q => q === 0 ? new Int32Array(np).fill(-1) : null);
  const inJ = (x, z) => { let k = 0; for (const j of J) { const dx = j.x - x, dz = j.z - z, r = j.r + 24; if (dx * dx + dz * dz < r * r) k = Math.max(k, Math.min(1, (r - Math.hypot(dx, dz)) / 24)); } return k; }; // 1 in a junction, 0 from 24 metres before it
  // A bare road edge can share an endpoint with a curb, for example
  // where a service lane meets the pavement. The lip tapers to nothing
  // at the joint. Insetting just the lot there leaves an unfilled wedge.
  for (let t = 0; t < m; t++) if (cls[t] === ROAD) {
    for (let e = t * 3; e < t * 3 + 3; e++) {
      const o = half[e];
      if (o < 0 || cls[(o / 3) | 0] === ROAD) continue;
      const s = edge[e], tag = s < 0 ? -1 : plan.tag[s];
      if (tag >= 0 && tag < EDGE) continue;
      const a = cvOf[tri[e]], b = cvOf[tri[e % 3 === 2 ? e - 2 : e + 1]];
      if (a !== undefined) cv[a].end = true;
      if (b !== undefined) cv[b].end = true;
    }
  }
  const inset = q => { const v = cv[cvOf[q]]; return v && !v.end ? [v.nx * LIP, v.nz * LIP] : [0, 0]; };
  // Two shades of asphalt meet in one of two ways: at a seam straight across the street (a line of the plan, tag -3), or, where there is none, by fading into each other. So a corner between streets takes the mean of their shades. Concrete keeps its own.
  const owner = new Int32Array(m).fill(-1), seam = new Uint8Array(np), shades = [new Float32Array(np * 2), new Float32Array(np * 2)]; for (let i = 0; i < plan.a.length; i++) if (plan.tag[i] === -3) seam[plan.a[i]] = seam[plan.b[i]] = 1;
  for (let t = 0; t < m; t++) if (cls[t] === ROAD) { const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; owner[t] = under((px[a] + px[b] + px[c]) / 3, (pz[a] + pz[b] + pz[c]) / 3); }
  /* A triangle that sticks out of its street's concrete or asphalt like a tooth goes to its neighbours. */
  for (let round = 0; round < 3; round++) for (let t = 0; t < m; t++) { const own = surface(owner[t]); if (!own) continue; let mine = 0, theirs = 0, to = -1; for (let e = t * 3; e < t * 3 + 3; e++) { const o = half[e], u = o >= 0 ? (o / 3) | 0 : -1, S = u >= 0 && cls[u] === ROAD && !(edge[e] >= 0 && plan.tag[edge[e]] === -3) ? surface(owner[u]) : null; if (!S) continue; const a = tri[e], b = tri[e % 3 === 2 ? e - 2 : e + 1], l = Math.hypot(px[a] - px[b], pz[a] - pz[b]); if (S.concrete === own.concrete) mine += l; else { theirs += l; to = owner[u]; } } if (theirs > mine) owner[t] = to; }
  for (let t = 0; t < m; t++) if (cls[t] === ROAD) { const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], own = surface(owner[t]); if (own) { const F = shades[own.concrete ? 1 : 0]; for (const q of [a, b, c]) { F[q * 2] += own.tone; F[q * 2 + 1]++; } } }
  const shade = (q, own) => { const F = shades[own?.concrete ? 1 : 0], n = F[q * 2 + 1]; return Math.max(1, Math.round(own && (seam[q] || !n) ? own.tone : n ? F[q * 2] / n : 128)); }; grow.owners?.({ owner, ways, J, surface, plan, tri, half, edge, cls, m, px, pz });
  const corner = (q, k, w) => {
    if (k === ROAD) { const key = q * 8192 + w + 1; let v = road.get(key); if (v !== undefined) return v; const x = px[q], z = pz[q], own = surface(w), W = own?.arms ? ways[own.main] : own; let lat = 99, al = z; if (W) { [lat, al] = beside(W, x, z); if (W.track === TRACK.TWO) lat -= W.at; else if (W.track === TRACK.ONE) lat += 1.525 - W.at; } const sub = !W ? 0 : (W.track === TRACK.TWO ? 1 : W.track ? 3 : 0) + (own.concrete ? POURED : 0); v = O.v(x, ry[q], z, 0, 1, 0, W ? axis(x, z) : 0, lat, al, dcOf[q], W ? inJ(x, z) : 1, M.ASPHALT, sub, shade(q, own), W ? Math.min(15, W.lanes) : 0); road.set(key, v); return v; }
    let v = other[k][q]; if (v >= 0) return v; const [dx, dz] = inset(q), x = px[q] + dx, z = pz[q] + dz, mat = k === LOT || k === GREEN ? M.LOT : k === APRON ? M.DRIVE : M.WALK; v = O.v(x, yOf[k][q], z, 0, 1, 0, axis(x, z), 0, 0, cvOf[q] !== undefined ? 0 : dcOf[q], 0, mat, k === APRON ? 1 : 0, 0, 0); return other[k][q] = v; };
  const madeOf = (x, z) => { const q = SL.near(x, z, 0.6); return q < 0 ? 0 : sa[q][8]; }; // what the wall here is made of
  const tops = new Map(), topCorner = (q, t) => { const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], code = madeOf((px[a] + px[b] + px[c]) / 3, (pz[a] + pz[b] + pz[c]) / 3), key = q * 128 + code; let v = tops.get(key); if (v === undefined) { const x = px[q], z = pz[q]; tops.set(key, v = O.v(x, topAt(q), z, 0, 1, 0, 0, x + z, 1, 1, 0, M.KERB, code ? 8 + (code & 7) : 0, code >> 3, 0)); } return v; };
  // The same for what was laid out by hand: a corner of its own for every stack of areas, turned into the pattern of its paving.
  const hands = new Map(), sums = new Map(), later = [], byHand = t => mine !== null && mine.of[t] >= 0, handY = (t, q, x, z) => made.height(mine.of[t], x, z, yOf[mine.was[t]][q]);
  const cornerOf = (t, q, w) => {
    if (cls[t] === TOP) return topCorner(q, t); if (!byHand(t)) return corner(q, cls[t], w); const s = mine.of[t], S = made.stacks[s], k = mine.was[t], key = (q * 4096 + s) * 8 + k; let v = hands.get(key); if (v !== undefined) return v; const [dx, dz] = k === ROAD && !S.own ? [0, 0] : inset(q), x = px[q] + dx, z = pz[q] + dz, y = handY(t, q, x, z), p = S.pave, d = cvOf[q] !== undefined ? 0 : dcOf[q];
    if (p) { S.ax ??= axis(...S.mid); const [a, b] = pattern(p, x, z, S.ax); v = O.v(x, y, z, 0, 1, 0, axisOf(p, S.ax), a, b, S.own ? 9 : d, 0, M.PAVE, k === ROAD ? 1 : 0, p.id & 255, p.id >> 8); } else v = k === ROAD ? O.v(x, y, z, 0, 1, 0, 0, 99, z, 9, 1, M.ASPHALT, 0, 128, 0) : O.v(x, y, z, 0, 1, 0, axis(x, z), 0, 0, d, 0, k === LOT || k === GREEN ? M.LOT : M.WALK, 0, 0, 0);
    hands.set(key, v); if (!S.own) later.push([v, k, q]); return v; };
  const kindOf = t => { const S = made.stacks[mine.of[t]], k = mine.was[t]; return !S.pave || k === ROAD && !S.own ? k : S.pave.soft ? (S.own || k === ROAD ? GREEN : k) : S.own ? MADE : k === LOT || k === GREEN ? WALK : k; };
  const base = new Uint8Array(m); let nb = 0; for (let t = 0; t < m; t++) {
    const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], cx = (px[a] + px[b] + px[c]) / 3, cz = (pz[a] + pz[b] + pz[c]) / 3; if (!inside(cx, cz)) continue; const k = cls[t], w = k === ROAD ? owner[t] : 0;
    const A = cornerOf(t, a, w), B = cornerOf(t, b, w), F = cornerOf(t, c, w), P = O.P, ux = P[B * 3] - P[A * 3], uy = P[B * 3 + 1] - P[A * 3 + 1], uz = P[B * 3 + 2] - P[A * 3 + 2], vx = P[F * 3] - P[A * 3], vy = P[F * 3 + 1] - P[A * 3 + 1], vz = P[F * 3 + 2] - P[A * 3 + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (ny > 0) O.tri(A, B, F); else { O.tri(A, F, B); nx = -nx; ny = -ny; nz = -nz; } base[nb++] = byHand(t) ? kindOf(t) : k; if (k === MADE) { for (const v of [A, B, F]) { const s = sums.get(v); if (s) { s[0] += nx; s[1] += ny; s[2] += nz; } else sums.set(v, [nx, ny, nz]); } continue; } if (k === TOP) continue; const N = acc[k === APRON ? WALK : k]; for (const q of [a, b, c]) { N[q * 3] += nx; N[q * 3 + 1] += ny; N[q * 3 + 2] += nz; } }
  { const turn = (v, x, y, z) => { const l = 127 / (Math.hypot(x, y, z) || 1); O.N[v * 4] = Math.round(x * l); O.N[v * 4 + 1] = Math.round(y * l); O.N[v * 4 + 2] = Math.round(z * l); }; for (const [v, s] of sums) turn(v, ...s); for (const [v, k, q] of later) { const N = acc[k === APRON ? WALK : k]; turn(v, N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); } }
  { const set = (v, k, q) => { const N = acc[k === APRON ? WALK : k], x = N[q * 3], y = N[q * 3 + 1], z = N[q * 3 + 2], l = 127 / (Math.hypot(x, y, z) || 1); O.N[v * 4] = Math.round(x * l); O.N[v * 4 + 1] = Math.round(y * l); O.N[v * 4 + 2] = Math.round(z * l); }; for (const [key, v] of road) set(v, ROAD, Math.floor(key / 8192)); for (let k = 1; k < 6; k++) for (let q = 0; q < np; q++) if (other[k][q] >= 0) set(other[k][q], k, q); }
  const lay = new Lay(O.P.slice(0, O.n * 3), O.I.slice(0, nb * 3), base.slice(0, nb), box); lay.N = new Int8Array(O.n); for (let i = 0; i < O.n; i++) lay.N[i] = O.N[i * 4 + 1]; /* how level it is, as the streets' shader sees it */ say.base = Math.round(performance.now() - t0);

  // ---- upright things along the cuts: curbs, garden walls, the skirt that hides hairline gaps between sheets
  const rows = new Map(), row = (v, sub) => { const key = v * 8 + sub, o = rows.get(key); if (o !== undefined) return o; const { x, z, nx, nz, g, t, s, c } = cv[v], ax = axis(x, z), st = t - g, l = Math.hypot(nx, nz) || 1, ux = nx / l, uz = nz / l, R = [[0, g - 0.05, -1, 0, 0], [0, t - Math.min(0.02, st * 0.5), -1, 0.25, 0.85], [0.018, t + 0.004, -0.45, 0.9, 0.95], [LIP + 0.003, t + 0.005, 0, 1, 1]]; const id = O.n; for (const [d, y, out, up, w] of R) O.v(x + (cv[v].end ? 0 : nx * d), y, z + (cv[v].end ? 0 : nz * d), ux * out, up, uz * out, ax, s, w, st, 0, M.CURB, sub, 0, 0); rows.set(key, id); return id; };
  // An upright face where something laid by hand ends higher or lower than its neighbour. p: its paving, or null for plain concrete.
  const upright = (a, b, c, ya, yb, za, zb, p) => { const dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz) || 1, side = Math.sign((px[c] - px[a]) * -dz + (pz[c] - pz[a]) * dx) || 1, turn = ya + yb < za + zb ? -1 : 1, nx = dz / l * side * turn, nz = -dx / l * side * turn, al = px[a] * dx / l + pz[a] * dz / l, V = (q, y, o, f) => { const hi = Math.max(y, o), hang = p?.hang, lo = hang ? Math.max(Math.min(y, o), hi - hang) : Math.min(y, o) /* a deck hangs free: what is under it, its builder draws */, [ex, ez] = inset(q), at = al + (q === b ? l : 0), Y = f ? hi : hang ? lo : lo - 0.1; return p ? O.v(px[q] + ex + nx * 0.002, Y, pz[q] + ez + nz * 0.002, nx, 0, nz, 0, at, Y, Math.max(0, Y - lo), hi - lo, M.PAVE, 0, p.id & 255, p.id >> 8) : O.v(px[q] + ex + nx * 0.002, Y, pz[q] + ez + nz * 0.002, nx, 0, nz, 0, at, f ? hi - lo : -0.1, hi - lo, 0, M.WALL, 0, 0, 0); }, A = V(a, ya, za, 0), B = V(b, yb, zb, 0), E = V(b, yb, zb, 1), F = V(a, ya, za, 1); O.face(A, B, E, nx, 0, nz); O.face(A, E, F, nx, 0, nz); walls++; };
  const edgeOf = t => t >= 0 && byHand(t) ? made.stacks[mine.of[t]].edge : null, levelAt = (t, q) => { if (cls[t] !== MADE) { const v = cv[cvOf[q]]; return v && cls[t] === ROAD ? v.t : yOf[cls[t]][q]; } const [dx, dz] = inset(q); return handY(t, q, px[q] + dx, pz[q] + dz); };
  const rim = (e, t, u, a, b) => { if (cls[u] === MADE && mine.of[t] === mine.of[u] && mine.was[t] === mine.was[u]) return; const ya = levelAt(t, a), yb = levelAt(t, b), za = levelAt(u, a), zb = levelAt(u, b); if (Math.max(Math.abs(ya - za), Math.abs(yb - zb)) < 0.012) return; const up = ya + yb > za + zb; upright(a, b, tri[e % 3 === 0 ? e + 2 : e - 1], ya, yb, za, zb, up ? edgeOf(t) ?? edgeOf(u) : edgeOf(u) ?? edgeOf(t)); };
  const TINT = [0, 1, 2, 3, 4, 5]; let walls = 0; for (let e = 0; e < m * 3; e++) { const s = edge[e], t = (e / 3) | 0; if (s < 0 && cls[t] !== LOT && cls[t] !== MADE && cls[t] !== TOP) continue; const a = tri[e], b = tri[e % 3 === 2 ? e - 2 : e + 1], tag = s < 0 ? -1 : plan.tag[s], o = half[e], k = cls[t], j = o >= 0 ? cls[(o / 3) | 0] : -1, mx = (px[a] + px[b]) / 2, mz = (pz[a] + pz[b]) / 2;
    if (tag === -2) { const c = tri[e % 3 === 0 ? e + 2 : e - 1]; if (!inside(px[c], pz[c])) continue; const w = k === ROAD ? under((px[a] + px[b] + px[c]) / 3, (pz[a] + pz[b] + pz[c]) / 3) : 0, A = cornerOf(t, a, w), B = cornerOf(t, b, w), low = v => { const i = v * 4, p = v * 3, { P, N, G, T } = O; return O.v(P[p], P[p + 1] - 0.6, P[p + 2], N[i], N[i + 1], N[i + 2], N[i + 3], G[i], G[i + 1], G[i + 2], G[i + 3], T[i], T[i + 1], T[i + 2], T[i + 3]); }, A2 = low(A), B2 = low(B); O.tri(A, B, B2); O.tri(A, B2, A2); continue; }
    if (!inside(mx, mz)) continue;
    if (k === TOP || j === TOP) { if (k !== TOP || o < 0 || j === TOP) continue; const u = (o / 3) | 0, y = [a, b].map(topAt), g = [a, b].map(q => levelAt(u, q)), c = tri[e % 3 === 0 ? e + 2 : e - 1], dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz) || 1, side = Math.sign((px[c] - px[a]) * -dz + (pz[c] - pz[a]) * dx) || 1, nx = dz / l * side, nz = -dx / l * side; if (Math.max(y[0] - g[0], y[1] - g[1]) < 0.012) continue;
      // A short side of the cap can be inferred by the triangulation at
      // a junction. It needs a face even without a surveyed wall segment.
      const w = s < 0 ? null : stands[clamp(tag - STAND, 0, stands.length - 1)];
      if (w) w.al ??= new Map();
      const al = q => { if (!w) return q === a ? 0 : l; let v = w.al.get(q); if (v === undefined) { let best = 1e9, s = 0; v = 0; for (let i = 1; i < w.p.length; i++) { const A = w.p[i - 1], ex = w.p[i][0] - A[0], ez = w.p[i][1] - A[1], L = Math.hypot(ex, ez) || 1, t = clamp(((px[q] - A[0]) * ex + (pz[q] - A[1]) * ez) / (L * L), 0, 1), d = Math.hypot(px[q] - A[0] - ex * t, pz[q] - A[1] - ez * t); if (d < best - 1e-4) { best = d; v = s + L * t; } s += L; } w.al.set(q, v); } return v; };
      const code = madeOf(mx, mz), sub = code ? 8 + (code & 7) : w?.y[0] < -2 ? 4 /* a pier: its foot stands in the bay */ : chance(Math.max(0, tag - STAND), 7) < 0.5 ? 1 : 0;
      const V = (n, up) => {
        const q = n ? b : a;
        // An inferred side can meet the back of a curb. Join its foot
        // to the inset corner of the bank while the cap stays in place.
        const v = !w && !up && j !== ROAD && cv[cvOf[q]], lip = v && !v.end;
        const ex = lip ? v.nx * LIP : 0, ez = lip ? v.nz * LIP : 0, d = lip ? 0 : -0.1;
        return O.v(px[q] + ex, up ? y[n] : g[n] + d, pz[q] + ez, nx, 0, nz, 0, al(q), up ? y[n] - g[n] : d, y[n] - g[n], 0, M.KERB, sub, code >> 3, 0);
      };
      const A = V(0, 0), B = V(1, 0), E = V(1, 1), F = V(0, 1);
      O.face(A, B, E, nx, 0, nz); O.face(A, E, F, nx, 0, nz); walls++; continue;
    }
    if ((k === MADE || j === MADE) && o >= 0 && (k !== j || e > o)) { if (k === MADE) rim(e, t, (o / 3) | 0, a, b); if (!(tag >= 0 && tag < EDGE)) continue; }
    if (tag >= 0 && tag < EDGE) { if (k !== ROAD || j === ROAD || j < 0) continue; const va = cvOf[a], vb = cvOf[b]; if (va === undefined || vb === undefined) continue; const A = cv[va], B = cv[vb], c = curbs[tag]; let sa = A.s, sb = B.s; if (Math.abs(sa - sb) > c.len / 2) { if (sa < sb) sa += c.len; else sb += c.len; } const mid = (sa + sb) / 2, f = c.paint.find(q => mid > q.s0 && mid < q.s1), sub = f ? TINT[f.k] : 0, p = row(va, sub), q = row(vb, sub), nx = -(A.nx + B.nx), nz = -(A.nz + B.nz); for (let i = 0; i < 3; i++) { O.face(p + i, q + i, q + i + 1, nx, 0.6, nz); O.face(p + i, q + i + 1, p + i + 1, nx, 0.6, nz); } }
    else if (k === LOT && j !== LOT && j >= 0) { const Y = yOf[j], up = (ly[a] - Y[a] + ly[b] - Y[b]) / 2; if (Math.max(Math.abs(ly[a] - Y[a]), Math.abs(ly[b] - Y[b])) < 0.012) continue; const own = edgeOf(t) ?? edgeOf((o / 3) | 0); if (own) { upright(a, b, tri[e % 3 === 0 ? e + 2 : e - 1], ly[a], ly[b], Y[a], Y[b], own); continue; } const dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz) || 1, c = tri[e % 3 === 0 ? e + 2 : e - 1], side = Math.sign((px[c] - px[a]) * -dz + (pz[c] - pz[a]) * dx) || 1, nx = dz / l * side * (up < 0 ? -1 : 1), nz = -dx / l * side * (up < 0 ? -1 : 1), al = px[a] * dx / l + pz[a] * dz / l, V = (q, f) => { const lo = Math.min(Y[q], ly[q]), hi = Math.max(Y[q], ly[q]);
        // Keep the small outward bias at the foot. At the head it left
        // daylight between the vertical face and the high side of the lot.
        const v = f && (j !== ROAD || ly[q] >= Y[q]) && cv[cvOf[q]], lip = v && !v.end;
        const ex = f ? lip ? v.nx * LIP : 0 : nx * 0.002, ez = f ? lip ? v.nz * LIP : 0 : nz * 0.002;
        return O.v(px[q] + ex, f ? hi : lo - 0.1, pz[q] + ez, nx, 0, nz, 0, al + (q === b ? l : 0), f ? hi - lo : -0.1, hi - lo, 0, M.WALL, 0, 0, 0); }, A = V(a, 0), B = V(b, 0), E = V(b, 1), F = V(a, 1); O.face(A, B, E, nx, 0, nz); O.face(A, E, F, nx, 0, nz); walls++; } }
  say.stands = stands.length; say.walls = walls; say.upright = Math.round(performance.now() - t0);

  const ctx = { laidAt: (x, z) => { const s = made ? made.at(x, z) : -1; return s >= 0 && made.stacks[s].only !== 1 && !!made.stacks[s].pave; }, yard, D, O, lay, H, box, ways, cross, curbs, cv, axis, under, surface, beside, onCurb, inside, WL, wref, LL, J, PLACE, dropped, LIP, say };
  flat(ctx); if (yard) lots(yard, ctx); say.flat = Math.round(performance.now() - t0); grow.kinds?.(lay.K.slice()); /* for hem.mjs */ if (made || stands.length) for (let i = 0; i < lay.K.length; i++) if (lay.K[i] === MADE) lay.K[i] = WALK; else if (lay.K[i] === TOP) lay.K[i] = LOT; /* until here, so that nothing is strewn over a square */ stairs(ctx); say.stairs = Math.round(performance.now() - t0); if (hand) { build(hand, ctx); say.byHand = made ? made.stacks.length : 0; }
  const out = tiles(O, box); say.ms = Math.round(performance.now() - t0); say.verts = O.n; say.tris = O.i / 3; const softs = made ? made.areas.filter(a => a.pave?.soft).map(a => ({ id: a.pave.id, rings: [a.ring, ...(a.holes ?? [])], x0: a.box[0], z0: a.box[1], x1: a.box[2], z1: a.box[3] })) : [];
  return { ...out, softs, lay: { P: lay.P, I: lay.I, K: lay.K, N: lay.N }, say };
}

// The triangles sorted into tiles that are drawn or left out as a whole.
export function tiles(O, box) {
  const nx = 10, nz = 12, w = (box[2] - box[0]) / nx, d = (box[3] - box[1]) / nz, n = O.i / 3, { P, I } = O, of = new Uint8Array(n), count = new Uint32Array(nx * nz), start = new Uint32Array(nx * nz);
  for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, k = clamp(Math.floor(((P[a] + P[b] + P[c]) / 3 - box[0]) / w), 0, nx - 1) + nx * clamp(Math.floor(((P[a + 2] + P[b + 2] + P[c + 2]) / 3 - box[1]) / d), 0, nz - 1); of[t] = k; count[k] += 3; }
  for (let k = 1; k < start.length; k++) start[k] = start[k - 1] + count[k - 1]; const at = start.slice(), index = new Uint32Array(n * 3), lim = new Float32Array(nx * nz * 6).map((_, i) => i % 6 < 3 ? 1e9 : -1e9);
  for (let t = 0; t < n; t++) { const k = of[t]; for (let e = 0; e < 3; e++) { const v = I[t * 3 + e]; index[at[k]++] = v; for (let j = 0; j < 3; j++) { const q = P[v * 3 + j]; if (q < lim[k * 6 + j]) lim[k * 6 + j] = q; if (q > lim[k * 6 + 3 + j]) lim[k * 6 + 3 + j] = q; } } }
  const ball = new Float32Array(nx * nz * 4); for (let k = 0; k < nx * nz; k++) if (count[k]) { const l = lim.subarray(k * 6, k * 6 + 6); ball.set([(l[0] + l[3]) / 2, (l[1] + l[4]) / 2, (l[2] + l[5]) / 2, Math.hypot(l[3] - l[0], l[4] - l[1], l[5] - l[2]) / 2], k * 4); }
  return { position: O.P.slice(0, O.n * 3), normal: O.N.slice(0, O.n * 4), aG: O.G.slice(0, O.n * 4), aT: O.T.slice(0, O.n * 4), index, start, count, ball };
}
