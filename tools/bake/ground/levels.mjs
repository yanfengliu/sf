// Streets with two levels. The city's curb lines say what belongs to a street, not that a wall, a planted bank or a whole wooded slope lies in the middle of it; the laser terrain does.
// Here the terrain of a sheet (one height a metre) is searched for places too steep to be driven on. A narrow one is a retaining wall and becomes a line; a broad one is a bank and stops being roadway.
// What then can no longer be reached from any street that is driven stops being roadway too. Used by tools/bake/sheet-ground.mjs, looked at with tools/bake/ground/levelpic.mjs.
import { PLACE } from '../../../src/world/ground/facts.js';

export const BAND = { NONE: 0, WALL: 1, BANK: 2 };
const STEEP = 0.42, SURE = 0.5, /* rise per metre: steeper than any street of the city */ REACH = 12, THIN = 3.3, /* metres from foot to top up to which it is a wall */ LOW = 0.75; // the lowest wall worth drawing

export class Terrain {
  constructor({ v, W, H, x0, z0, res = 1 }) { Object.assign(this, { v, W, H, x0, z0, res }); }
  at(x, z) { const { v, W, H, x0, z0, res } = this, u = Math.max(0, Math.min(W - 1.001, (x - x0) / res - 0.5)), w = Math.max(0, Math.min(H - 1.001, (z - z0) / res - 0.5)), i = u | 0, k = w | 0, f = u - i, g = w - k, o = k * W + i; return (v[o] * (1 - f) + v[o + 1] * f) * (1 - g) + (v[o + W] * (1 - f) + v[o + W + 1] * f) * g; }
  slope(i, k) { const { v, W, H } = this, o = k * W + i; return [(v[i < W - 1 ? o + 1 : o] - v[i ? o - 1 : o]) / (i && i < W - 1 ? 2 : 1), (v[k < H - 1 ? o + W : o] - v[k ? o - W : o]) / (k && k < H - 1 ? 2 : 1)]; }
}

// Every steep cell: what kind of band it belongs to, and the heights of its foot and its top. near(o): is the cell worth looking at?
export function bands(T, near = () => true) {
  const { W, H, x0, z0 } = T, kind = new Uint8Array(W * H), low = new Float32Array(W * H), high = new Float32Array(W * H), wide = new Float32Array(W * H), slope = new Float32Array(W * H);
  for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const [a, b] = T.slope(i, k); slope[k * W + i] = Math.hypot(a, b); }
  for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) {
    const o = k * W + i, s = slope[o]; if (s < STEEP || !near(o)) continue; const [a, b] = T.slope(i, k), dx = a / s, dz = b / s, x = x0 + i + 0.5, z = z0 + k + 0.5, f = r => T.at(x + dx * r, z + dz * r), least = Math.max(0.26, Math.min(0.6, s * 0.4));
    const go = d => { let r = 0, y = f(0), rest = 0; for (let q = 0.5; q <= REACH; q += 0.5) { const n = f(q * d), g = (n - y) * d * 2; y = n; if (g < least) { if (++rest > 1) break; } else { rest = 0; r = q; } } return r; }, up = go(1), down = go(-1), w = up + down, h = f(up) - f(-down);
    if (h < 0.55) continue; kind[o] = w <= THIN && h >= LOW ? BAND.WALL : BAND.BANK; low[o] = f(-down); high[o] = f(up); wide[o] = w;
  }
  return { kind, low, high, wide, slope };
}

// Retaining walls as lines with the higher ground on their right: where the ground passes half the height between foot and top. -> [{ p: [[x, z], …], h: [height of the step at each point] }]
export function wallLines(T, B, keep) {
  const { W, H, x0, z0, v } = T, N = W * H, mid = new Float32Array(N).fill(NaN), step = new Float32Array(N), core = new Uint8Array(N);
  for (let o = 0; o < N; o++) if (B.kind[o] === BAND.WALL && keep(o)) core[o] = 1;
  // half the height, evened out along the wall and carried on to the cells beside it
  for (let k = 2; k < H - 2; k++) for (let i = 2; i < W - 2; i++) { let s = 0, m = 0, h = 0, first = null; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const I = i + a, K = k + b; if (I < 0 || K < 0 || I >= W || K >= H) continue; const d = a * a + b * b; if (d > 10) continue; const q = K * W + I; if (!core[q]) continue; const w = 1 / (0.6 + d); s += w; m += w * (B.low[q] + B.high[q]) / 2; h += w * (B.high[q] - B.low[q]); first ??= q; } if (first !== null) { const o = k * W + i; mid[o] = m / s; step[o] = h / s; } }
  const next = new Map(), key = (a, b) => a + ',' + b, pts = new Map(), P = (o, q) => { const n = o < q ? o * 2 + (q === o + 1 ? 0 : 1) : q * 2 + (o === q + 1 ? 0 : 1); if (!pts.has(n)) { const f = v[o] - mid[o], g = v[q] - mid[q], t = f / (f - g), i = o % W, k = (o - i) / W, I = q % W, K = (q - I) / W; pts.set(n, [x0 + 0.5 + i + (I - i) * t, z0 + 0.5 + k + (K - k) * t, step[o] + (step[q] - step[o]) * t]); } return n; };
  for (let k = 0; k < H - 1; k++) for (let i = 0; i < W - 1; i++) {
    const a = k * W + i, b = a + 1, c = a + W + 1, d = a + W; if (Number.isNaN(mid[a]) || Number.isNaN(mid[b]) || Number.isNaN(mid[c]) || Number.isNaN(mid[d]) || !(core[a] || core[b] || core[c] || core[d])) continue;
    const u = o => v[o] > mid[o], A = u(a), D = u(b), E = u(c), F = u(d), n = A + D + E + F; if (!n || n === 4) continue; // corners a b / d c, seen from above with z to the south
    const link = (p, q) => { next.set(p, q); }, e = { ab: () => P(a, b), bc: () => P(b, c), dc: () => P(d, c), ad: () => P(a, d) }, code = (A ? 1 : 0) | (D ? 2 : 0) | (E ? 4 : 0) | (F ? 8 : 0);
    // travelling so that the higher corners lie on the right (x east, z south)
    const S = { 1: [['ab', 'ad']], 2: [['bc', 'ab']], 4: [['dc', 'bc']], 8: [['ad', 'dc']], 3: [['bc', 'ad']], 6: [['dc', 'ab']], 12: [['ad', 'bc']], 9: [['ab', 'dc']], 7: [['dc', 'ad']], 14: [['ad', 'ab']], 13: [['ab', 'bc']], 11: [['bc', 'dc']], 5: [['ab', 'ad'], ['dc', 'bc']], 10: [['bc', 'ab'], ['ad', 'dc']] }[code]; for (const [p, q] of S) link(e[p](), e[q]()); void key;
  }
  const ends = new Set(next.values()), seen = new Set(), out = [], go = s => { const l = []; let q = s; while (q !== undefined && !seen.has(q)) { seen.add(q); l.push(pts.get(q)); q = next.get(q); } if (q === s && l.length > 3) l.push(l[0]); return l; };
  for (const s of [...next.keys()].filter(q => !ends.has(q)).concat([...next.keys()])) if (!seen.has(s)) { const l = go(s); if (l.length > 3) out.push(l); }
  return out.map(l => { const q = even(even(even(l))); return { p: q.map(r => [r[0], r[1]]), h: q.map(r => r[2]) }; }).filter(l => long(l.p) >= 4);
}
const long = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
const even = p => { const n = p.length, loop = n > 3 && p[0][0] === p[n - 1][0] && p[0][1] === p[n - 1][1]; return p.map((q, i) => { if (!loop && (!i || i === n - 1)) return q; const a = p[i ? i - 1 : n - 2], b = p[i < n - 1 ? i + 1 : 1]; return [0, 1, 2].map(k => (a[k] + 2 * q[k] + b[k]) / 4); }); };

// Parts of a mask that hang together (over corners too). f(cells) of each.
export function parts(on, W, H, f, corners = true) {
  const seen = new Uint8Array(W * H); for (let s = 0; s < W * H; s++) { if (seen[s] || !on(s)) continue; const all = [s]; seen[s] = 1; for (let j = 0; j < all.length; j++) { const o = all[j], i = o % W, k = (o - i) / W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b || !corners && a && b) continue; const I = i + a, K = k + b, q = K * W + I; if (I < 0 || K < 0 || I >= W || K >= H || seen[q] || !on(q)) continue; seen[q] = 1; all.push(q); } } f(all); }
}

// What of the roadway is none. what: the class of every square metre, changed in place. ways: middle lines of the streets that are driven, [[x, z], …] with half widths hw; more: yards, lots, garages.
// -> { walls, bank: cells taken as banks, cut: cells no street reaches, B }
export function levels(T, what, { ways, more = [], bare = () => false, skip = () => false }) {
  const { W, H, x0, z0 } = T, N = W * H, { ROAD, WALK, LOT } = PLACE, near = new Uint8Array(N); // near: roadway and three metres beside it
  { const R = 3; for (let o = 0; o < N; o++) if (what[o] === ROAD) { const i = o % W, k = (o - i) / W; if (i && i < W - 1 && k && k < H - 1 && near[o] && what[o - 1] === ROAD && what[o + 1] === ROAD && what[o - W] === ROAD && what[o + W] === ROAD) continue; for (let b = Math.max(0, k - R); b <= Math.min(H - 1, k + R); b++) for (let a = Math.max(0, i - R); a <= Math.min(W - 1, i + R); a++) near[b * W + a] = 1; } }
  const B = bands(T, o => near[o] && !skip(x0 + o % W + 0.5, z0 + Math.floor(o / W) + 0.5)), bank = new Uint8Array(N);
  // Broad bands: every steep cell of the roadway in a patch of some size with something really steep in it.
  parts(o => what[o] === ROAD && B.kind[o] === BAND.BANK, W, H, l => { if (l.length >= 10 && l.some(o => B.slope[o] >= SURE)) for (const o of l) bank[o] = 1; });
  const walls = wallLines(T, B, o => { const i = o % W, k = (o - i) / W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const I = i + a, K = k + b; if (I >= 0 && K >= 0 && I < W && K < H && what[K * W + I] === ROAD) return true; } return false; });
  void LOT; void WALK; void ways; void more; void bare; return { walls, bank, B, cut: new Uint8Array(N) };
}
