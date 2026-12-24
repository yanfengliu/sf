// The streets as the simulation asks about them: how long from door to door, on foot or by car, and which way exactly. Prepared by tools/bake/life/walk.mjs and drive.mjs.
// A place on the walking net is a spot: edge * 256 + how far along the edge (0 to 255). Times are seconds at an easy pace (SPEED); who is slower takes longer.
import { WAY, UNIT, SPEED, CROSSING } from './way.js';
export const spot = (edge, t) => edge * 256 + Math.max(0, Math.min(255, Math.round(t * 255))), edgeOf = s => Math.floor(s / 256), partOf = s => (s % 256) / 255;

class Net {
  constructor([nodes, edges]) {
    const e = edges.data; this.xz = nodes.data.xz.array; this.y = nodes.data.y.array; this.n = this.y.length; this.names = edges.names; this.m = e.a.array.length;
    for (const k of Object.keys(e)) this[k] = e[k].array;
    const first = this.first = new Uint32Array(this.n + 1), { a, b } = this; for (let i = 0; i < this.m; i++) { first[a[i] + 1]++; first[b[i] + 1]++; } for (let i = 0; i < this.n; i++) first[i + 1] += first[i];
    const p = first.slice(), next = this.next = new Uint32Array(this.m * 2); for (let i = 0; i < this.m; i++) { next[p[a[i]]++] = i; next[p[b[i]]++] = i; }
    this.grid = null;
  }
  // The points of an edge from a to b, or a part of it.
  points(i, t0 = 0, t1 = 1, out = []) {
    const { shape, from, len } = this, s = from[i], n = from[i + 1] - s, L = len[i], turn = t1 < t0, lo = Math.min(t0, t1) * L, hi = Math.max(t0, t1) * L, got = []; let d = 0;
    for (let k = 1; k < n; k++) { const ax = shape[(s + k - 1) * 2], az = shape[(s + k - 1) * 2 + 1], bx = shape[(s + k) * 2], bz = shape[(s + k) * 2 + 1], l = Math.hypot(bx - ax, bz - az); if (!l) continue; const u0 = (lo - d) / l, u1 = (hi - d) / l; if (u1 >= 0 && u0 <= 1) { if (!got.length) { const u = Math.max(0, u0); got.push([ax + (bx - ax) * u, az + (bz - az) * u]); } const v = Math.min(1, u1); got.push([ax + (bx - ax) * v, az + (bz - az) * v]); } d += l; }
    if (turn) got.reverse(); for (const p of got) { const q = out[out.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05) out.push(p); } return out;
  }
  at(s) { const i = edgeOf(s), t = partOf(s), q = this.points(i, Math.min(t, 0.999), Math.min(1, t + 0.001)); if (q[0]) return q[0]; const k = t > 0.5 ? this.from[i + 1] - 1 : this.from[i]; return [this.shape[k * 2], this.shape[k * 2 + 1]]; /* lengths are rounded: the very end may lie past the last point */ }
  // The nearest edge to a point: ok(edge) says which count. → { edge, t, d } or null
  near(x, z, ok = null, reach = 60) {
    const C = 40; if (!this.grid) { const g = this.grid = new Map(), { shape, from } = this; for (let i = 0; i < this.m; i++) for (let k = from[i] + 1; k < from[i + 1]; k++) { const ax = shape[k * 2 - 2], az = shape[k * 2 - 1], bx = shape[k * 2], bz = shape[k * 2 + 1], i0 = Math.floor(Math.min(ax, bx) / C), i1 = Math.floor(Math.max(ax, bx) / C), j0 = Math.floor(Math.min(az, bz) / C), j1 = Math.floor(Math.max(az, bz) / C); for (let u = i0; u <= i1; u++) for (let v = j0; v <= j1; v++) { const q = u * 65536 + v, l = g.get(q); if (l) l.push(i, k); else g.set(q, [i, k]); } } }
    const { shape, from, len } = this; let best = reach, edge = -1, piece = 0, u = 0; const R = Math.ceil(reach / C), i = Math.floor(x / C), j = Math.floor(z / C);
    for (let r = 0; r <= R; r++) { if (best < (r - 1) * C) break; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const l = this.grid.get((i + a) * 65536 + j + b); if (!l) continue; for (let q = 0; q < l.length; q += 2) { const e = l[q], k = l[q + 1], ax = shape[k * 2 - 2], az = shape[k * 2 - 1], ex = shape[k * 2] - ax, ez = shape[k * 2 + 1] - az, w = ex * ex + ez * ez, t = w ? Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / w)) : 0, d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < best && (!ok || ok(e))) { best = d; edge = e; piece = k; u = t; } } } }
    if (edge < 0) return null; let d = 0; for (let k = from[edge] + 1; k <= piece; k++) d += Math.hypot(shape[k * 2] - shape[k * 2 - 2], shape[k * 2 + 1] - shape[k * 2 - 1]) * (k === piece ? u : 1); return { edge, t: len[edge] ? Math.min(1, d / len[edge]) : 0, d: best };
  }
}

export class Walk extends Net {
  constructor(items) { super(items); const h = items[2].data; this.hf = h.first.array; this.hub = h.hub.array; this.there = h.there.array; this.home = h.home.array; }
  // Units of time between two corners, Infinity if there is no way.
  corner(s, t) {
    if (s === t) return 0; const { hf, hub, there, home } = this; let i = hf[s], j = hf[t], best = Infinity, r = Infinity; const I = hf[s + 1], J = hf[t + 1];
    while (i < I && j < J) { const a = hub[i], b = hub[j]; if (a === b) { const o = there[i] + home[j], c = o + home[i] + there[j]; if (c < best) { best = c; r = o; } i++; j++; } else if (a < b) i++; else j++; } return r;
  }
  // Seconds from one spot to another.
  time(p, q) {
    const e = edgeOf(p), f = edgeOf(q), t = partOf(p), u = partOf(q), { a, b, out, back } = this; let best = Infinity;
    if (e === f) best = u >= t ? (u - t) * out[e] : (t - u) * back[e];
    const ea = t * back[e], eb = (1 - t) * out[e], fa = u * out[f], fb = (1 - u) * back[f]; // from p to the ends of its edge, from the ends of the other to q
    best = Math.min(best, ea + this.corner(a[e], a[f]) + fa, ea + this.corner(a[e], b[f]) + fb, eb + this.corner(b[e], a[f]) + fa, eb + this.corner(b[e], b[f]) + fb); return best * UNIT;
  }
  // The same as a list of pieces { edge, t0, t1, s: seconds }, by a search aimed at the goal. Only needed when somebody looks.
  // salt: whose way it is. Streets seem up to an eighth longer to somebody than they are, each street to each another bit, so not everybody takes the same one of two that are equally good.
  path(p, q, salt = 0) {
    const mine = salt ? g => { const n = this.name[g]; if (!n) return 1; let h = Math.imul(n + 1, 0x9E3779B1) ^ Math.imul(salt + 7, 0x85EBCA6B); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h ^= h >>> 13; return 1 + 0.12 * ((h >>> 0) / 4294967296); } : () => 1, e = edgeOf(p), f = edgeOf(q), t = partOf(p), u = partOf(q), { a, b, out, back, first, next, xz } = this, whole = this.time(p, q); if (!(whole < Infinity)) return null;
    const same = e === f ? (u >= t ? (u - t) * out[e] : (t - u) * back[e]) * UNIT : Infinity; if (same <= whole + 0.01) return [{ edge: e, t0: t, t1: u, s: same }];
    const D = new Map(), via = new Map(), heap = [], fa = u * out[f], fb = (1 - u) * back[f], far = v => Math.min(this.corner(v, a[f]) + fa, this.corner(v, b[f]) + fb), push = (v, d, w) => { if (d < (D.get(v) ?? Infinity) - 1e-9) { D.set(v, d); via.set(v, w); const k = d + far(v); let i = heap.length; heap.push([k, v, d]); while (i > 0 && heap[(i - 1) >> 1][0] > k) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; } heap[i] = [k, v, d]; } };
    const pop = () => { const r = heap[0], x = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= x[0]) break; heap[i] = heap[c]; i = c; } heap[i] = x; } return r; };
    push(a[e], t * back[e], -1); push(b[e], (1 - t) * out[e], -2); let end = -1, bestEnd = Infinity;
    while (heap.length) { const [k, v, d] = pop(); if (k >= bestEnd - 1e-9) break; if (d > D.get(v) + 1e-9) continue; if (v === a[f] && d + fa < bestEnd) { bestEnd = d + fa; end = v; } if (v === b[f] && d + fb < bestEnd) { bestEnd = d + fb; end = v; } for (let i = first[v]; i < first[v + 1]; i++) { const g = next[i], to = a[g] === v ? b[g] : a[g]; push(to, d + (a[g] === v ? out[g] : back[g]) * mine(g), g); } }
    if (end < 0) return null; const r = []; let v = end; r.push({ edge: f, t0: v === a[f] ? 0 : 1, t1: u, s: (v === a[f] ? fa : fb) * UNIT });
    for (;;) { const g = via.get(v); if (g < 0) { r.push({ edge: e, t0: t, t1: g === -1 ? 0 : 1, s: (g === -1 ? t * back[e] : (1 - t) * out[e]) * UNIT }); break; } const w = a[g] === v ? b[g] : a[g]; r.push({ edge: g, t0: w === a[g] ? 0 : 1, t1: w === a[g] ? 1 : 0, s: (w === a[g] ? out[g] : back[g]) * UNIT }); v = w; }
    const all = r.reverse().filter(s => s.s > 0 || s.t0 !== s.t1), sum = salt ? all.reduce((s, q) => s + q.s, 0) : 0; if (sum > whole) for (const q of all) q.s *= whole / sum; return all; // the same time for all: who takes the longer way walks a trifle faster
  }
  length(path) { return path.reduce((s, q) => s + this.len[q.edge] * Math.abs(q.t1 - q.t0), 0); }
  // Streets a path follows, in words: ['Hyde Street', 'Lombard Street'].
  streets(path) { const r = []; let run = null; for (const q of path) { if (CROSSING(this.kind[q.edge])) continue; const n = this.name[q.edge], l = this.len[q.edge] * Math.abs(q.t1 - q.t0); if (!n) continue; if (run?.n === n) run.l += l; else { run = r.find(x => x.n === n); if (run) run.l += l; else r.push(run = { n, l }); } } return r.filter(x => x.l > 40).map(x => this.names[x.n]); }
}

export class Drive extends Net {
  constructor(items) { super(items); const o = items[2].data, r = items[3].data; this.of = o.tofirst.array; this.oh = o.tohub.array; this.ot = o.totime.array; this.rf = r.fromfirst.array; this.rh = r.fromhub.array; this.rt = r.fromtime.array; }
  // Seconds between two junctions on a quiet morning.
  time(s, t) { if (s === t) return 0; const { of, oh, ot, rf, rh, rt } = this; let i = of[s], j = rf[t], best = Infinity; const I = of[s + 1], J = rf[t + 1]; while (i < I && j < J) { const a = oh[i], b = rh[j]; if (a === b) { const c = ot[i++] + rt[j++]; if (c < best) best = c; } else if (a < b) i++; else j++; } return best * UNIT; }
  path(s, t) { // edges with their direction: [{ edge, on: from a to b }]
    if (s === t) return []; const r = []; let v = s, left = this.time(s, t); if (!(left < Infinity)) return null; const { a, b, out, back, first, next } = this;
    while (v !== t) { let go = -1, on = true, to = -1, bestGap = 1e9; for (let i = first[v]; i < first[v + 1]; i++) { const g = next[i], ahead = a[g] === v, c = ahead ? out[g] : back[g]; if (c === 65535) continue; const w = ahead ? b[g] : a[g], gap = Math.abs(c * UNIT + this.time(w, t) - left); if (gap < bestGap) { bestGap = gap; go = g; on = ahead; to = w; } } if (go < 0 || r.length > 2000) return null; r.push({ edge: go, on }); v = to; left = this.time(v, t); } return r;
  }
}
export { WAY, SPEED };
