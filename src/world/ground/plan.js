// Cuts a sheet along lines: triangles between curbs, lot lines and the sheet's edge, each knowing what it belongs to. Works in plan (x east, z south); heights come later.
import Delaunator from 'delaunator';
import C from '@kninnug/constrainautor';

const Constrain = C.default?.default || C.default || C;

// Line segments in square buckets, for "what is nearest" and "how far to the next line". add() returns 0, 1, 2 …
export class Lines {
  constructor([x0, z0, x1, z1], cell = 4) { Object.assign(this, { x0, z0, cell, W: Math.ceil((x1 - x0) / cell) + 1, H: Math.ceil((z1 - z0) / cell) + 1 }); this.head = new Int32Array(this.W * this.H).fill(-1); this.next = []; this.of = []; this.s = []; this.d = 0; this.t = 0; this.stamp = []; this.now = 0; }
  add(ax, az, bx, bz) {
    const { x0, z0, cell: c, W, H, head, next, of } = this, id = this.s.length / 4; this.s.push(ax, az, bx, bz); this.stamp.push(0);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - x0) / c)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx) - x0) / c)), k0 = Math.max(0, Math.floor((Math.min(az, bz) - z0) / c)), k1 = Math.min(H - 1, Math.floor((Math.max(az, bz) - z0) / c)), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, r = c * 0.7072;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { if (i1 > i0 && k1 > k0 && Math.abs((x0 + (i + 0.5) * c - ax) * dz - (z0 + (k + 0.5) * c - az) * dx) > r * l) continue; next.push(head[k * W + i]); of.push(id); head[k * W + i] = next.length - 1; }
    return id;
  }
  // Number of the nearest segment within max metres that `ok` accepts, or -1. this.d: how far, this.t: where along it (0 to 1).
  near(x, z, max, ok = null) {
    const { x0, z0, cell: c, W, H, head, next, of, s, stamp } = this, ci = Math.floor((x - x0) / c), ck = Math.floor((z - z0) / c), now = ++this.now; let bd = max * max, best = -1, bt = 0;
    for (let r = 0, R = Math.ceil(max / c); r <= R; r++) {
      if (r > 1 && bd <= ((r - 1) * c) ** 2) break;
      for (let k = Math.max(0, ck - r); k <= Math.min(H - 1, ck + r); k++) for (let i = ci - r; i <= ci + r; i += k === ck - r || k === ck + r ? 1 : 2 * r || 1) { if (i < 0 || i >= W) continue; for (let e = head[k * W + i]; e >= 0; e = next[e]) { const q = of[e]; if (stamp[q] === now) continue; stamp[q] = now; if (ok && !ok(q)) continue; const o = q * 4, ax = s[o], az = s[o + 1], dx = s[o + 2] - ax, dz = s[o + 3] - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0, d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (d < bd) { bd = d; best = q; bt = t; } } }
    }
    this.d = best < 0 ? max : Math.sqrt(bd); this.t = bt; return best;
  }
  // Is the place on the right of segment q (x east, z south)?
  right(q, x, z) { const s = this.s, o = q * 4; return (s[o + 2] - s[o]) * (z - s[o + 1]) - (s[o + 3] - s[o + 1]) * (x - s[o]) > 0; }
  // How far a ray runs until it meets a segment, 0 if none within max.
  ray(x, z, dx, dz, max, ok = null) {
    const { x0, z0, cell: c, W, H, head, next, of, s } = this; let best = max, hit = false, last = -1;
    for (let r = 0; r <= best + c; r += c * 0.5) { const ci = Math.floor((x + dx * r - x0) / c), ck = Math.floor((z + dz * r - z0) / c), key = ck * W + ci; if (key === last) continue; last = key;
      for (let k = Math.max(0, ck - 1); k <= Math.min(H - 1, ck + 1); k++) for (let i = Math.max(0, ci - 1); i <= Math.min(W - 1, ci + 1); i++) for (let e = head[k * W + i]; e >= 0; e = next[e]) { const q = of[e], o = q * 4, ex = s[o + 2] - s[o], ez = s[o + 3] - s[o + 1], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) continue; const px = s[o] - x, pz = s[o + 1] - z, t = (px * ez - pz * ex) / det; if (t < 0.01 || t >= best) continue; const u = (px * dz - pz * dx) / det; if (u >= -1e-6 && u <= 1.000001 && (!ok || ok(q))) { best = t; hit = true; } } }
    return hit ? best : 0;
  }
}

// Points and segments of one sheet. What lies left and right of a segment is a number of the caller's; -1 says "not known from here".
export class Plan {
  constructor(box) { this.box = box; this.x = []; this.z = []; this.at = new Map(); this.a = []; this.b = []; this.l = []; this.r = []; this.tag = []; this.lost = 0; }
  // A point, or the one that is already there within `tol` metres.
  point(x, z, tol = 0.03) {
    const c = 0.25, i = Math.floor(x / c), k = Math.floor(z / c); if (tol > 0) for (let a = Math.floor((x - tol) / c); a <= Math.floor((x + tol) / c); a++) for (let b = Math.floor((z - tol) / c); b <= Math.floor((z + tol) / c); b++) { const l = this.at.get(a * 1048576 + b); if (l) for (const q of l) if ((this.x[q] - x) ** 2 + (this.z[q] - z) ** 2 < tol * tol) return q; }
    const q = this.x.length, key = i * 1048576 + k, l = this.at.get(key); this.x.push(x); this.z.push(z); if (l) l.push(q); else this.at.set(key, [q]); return q;
  }
  line(a, b, left, right, tag = -1) { if (a === b) return; this.a.push(a); this.b.push(b); this.l.push(left); this.r.push(right); this.tag.push(tag); }
  // Lines may touch or cross: afterwards they only meet at points. cut(point, segment's tag, a, b, t) is told of every point put into a segment.
  settle(cut = () => {}) {
    const { x, z } = this, [bx, bz, ex, ez] = this.box, c = 4, W = Math.ceil((ex - bx) / c) + 1, H = Math.ceil((ez - bz) / c) + 1;
    for (let pass = 0; pass < 4; pass++) {
      const n = this.a.length, cells = Array.from({ length: W * H }), cuts = new Map(), add = (s, p, t) => { if (p === this.a[s] || p === this.b[s]) return; const l = cuts.get(s); if (!l) cuts.set(s, [[t, p]]); else if (!l.some(q => q[1] === p)) l.push([t, p]); };
      for (let s = 0; s < n; s++) { const ax = x[this.a[s]], az = z[this.a[s]], dx = x[this.b[s]] - ax, dz = z[this.b[s]] - az, m = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.5)); let last = -1; for (let i = 0; i <= m; i++) for (const o of [-0.03, 0.03]) { const k = Math.floor((az + dz * i / m + o - bz) / c) * W + Math.floor((ax + dx * i / m + o - bx) / c); if (k === last || k < 0 || k >= W * H) continue; last = k; const l = cells[k]; if (!l) cells[k] = [s]; else if (l.at(-1) !== s && !l.includes(s)) l.push(s); } }
      for (const l of cells) if (l) for (let i = 0; i < l.length; i++) { const s = l[i], a = this.a[s], b = this.b[s], ax = x[a], az = z[a], dx = x[b] - ax, dz = z[b] - az, L = dx * dx + dz * dz; for (let j = 0; j < l.length; j++) { if (i === j) continue; const q = l[j], p = this.a[q], r = this.b[q]; for (const e of [p, r]) if (e !== a && e !== b) { const t = ((x[e] - ax) * dx + (z[e] - az) * dz) / L; if (t > 0 && t < 1 && (x[e] - ax - dx * t) ** 2 + (z[e] - az - dz * t) ** 2 < 4e-4) add(s, e, t); } if (j < i || p === a || p === b || r === a || r === b) continue; const ux = x[r] - x[p], uz = z[r] - z[p], det = dx * uz - dz * ux; if (Math.abs(det) < 1e-9) continue; const t = ((x[p] - ax) * uz - (z[p] - az) * ux) / det, u = ((x[p] - ax) * dz - (z[p] - az) * dx) / det; if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue; const e = this.point(ax + dx * t, az + dz * t, 0.02); add(s, e, t); add(q, e, u); } }
      if (!cuts.size) break;
      for (const [s, l] of cuts) { l.sort((a, b) => a[0] - b[0]); const a = this.a[s], b = this.b[s], tag = this.tag[s]; for (const [t, p] of l) cut(p, tag, a, b, t); const P = [a, ...l.map(q => q[1]), b]; this.b[s] = P[1]; for (let i = 1; i < P.length - 1; i++) this.line(P[i], P[i + 1], this.l[s], this.r[s], tag); }
    }
    // Two lines on top of each other become one.
    const seen = new Map(), keep = []; for (let s = 0; s < this.a.length; s++) { const a = this.a[s], b = this.b[s]; if (a === b) continue; const f = a * 4194304 + b, g = b * 4194304 + a; if (seen.has(f)) { const o = seen.get(f); if (this.l[o] < 0) this.l[o] = this.l[s]; if (this.r[o] < 0) this.r[o] = this.r[s]; continue; } if (seen.has(g)) { const o = seen.get(g); if (this.l[o] < 0) this.l[o] = this.r[s]; if (this.r[o] < 0) this.r[o] = this.l[s]; continue; } seen.set(f, s); keep.push(s); }
    for (const k of ['a', 'b', 'l', 'r', 'tag']) this[k] = keep.map(s => this[k][s]);
  }
  // Triangles with every segment among their edges. cls: what each belongs to: beside a segment what that says, elsewhere what(x, z) says of its middle.
  cut(what) {
    const n = this.x.length, P = new Float64Array(n * 2); for (let i = 0; i < n; i++) { P[i * 2] = this.x[i]; P[i * 2 + 1] = this.z[i]; }
    const del = new Delaunator(P), con = new Constrain(del), segs = new Map(); let lost = 0; for (let s = 0; s < this.a.length; s++) { const a = this.a[s], b = this.b[s]; try { con.constrainOne(a, b); segs.set(a * 4194304 + b, s); } catch { lost++; } }
    const T = del.triangles, E = del.halfedges, m = T.length / 3, cls = new Int8Array(m).fill(-1), edge = new Int32Array(m * 3).fill(-1); this.lost = lost;
    for (let e = 0; e < m * 3; e++) { const a = T[e], b = T[e % 3 === 2 ? e - 2 : e + 1]; let s = segs.get(a * 4194304 + b), same = true; if (s === undefined) { s = segs.get(b * 4194304 + a); same = false; } if (s === undefined) continue; const c = T[e % 3 === 0 ? e + 2 : e - 1], t = (e / 3) | 0, right = (P[b * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) - (P[b * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]) > 0, k = right === same ? this.r[s] : this.l[s]; edge[e] = s; if (k >= 0 && cls[t] < 0) cls[t] = k; }
    for (let t = 0; t < m; t++) if (cls[t] < 0) { const a = T[t * 3] * 2, b = T[t * 3 + 1] * 2, c = T[t * 3 + 2] * 2; cls[t] = what((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3); }
    // The raster has square corners and the lines do not: a scrap between lines that no line parts from its neighbour belongs to it. The narrow tops of walls (7) keep out of this.
    const patch = new Int32Array(m).fill(-1), all = []; for (let s = 0; s < m; s++) { if (patch[s] >= 0) continue; const q = { part: [s], size: 0, by: null }; patch[s] = all.length; for (let h = 0; h < q.part.length; h++) { const t = q.part[h], a = T[t * 3] * 2, b = T[t * 3 + 1] * 2, c = T[t * 3 + 2] * 2; q.size += Math.abs((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a])) / 2; for (let e = t * 3; e < t * 3 + 3; e++) { const o = E[e]; if (o < 0 || edge[e] >= 0) continue; const u = (o / 3) | 0; if (cls[u] === cls[t]) { if (patch[u] < 0) { patch[u] = all.length; q.part.push(u); } } else { const g = T[e] * 2, j = T[e % 3 === 2 ? e - 2 : e + 1] * 2; (q.by ??= new Float64Array(8))[cls[u]] += Math.hypot(P[g] - P[j], P[g + 1] - P[j + 1]); } } } all.push(q); }
    for (const q of all.filter(q => q.by && q.size < 8 && cls[q.part[0]] !== 7).sort((a, b) => a.size - b.size)) { const c = cls[q.part[0]]; q.by.fill(0); let l = 0; for (const t of q.part) for (let e = t * 3; e < t * 3 + 3; e++) { const o = E[e]; if (o < 0 || edge[e] >= 0) continue; const k = cls[(o / 3) | 0]; if (k !== c) { const g = T[e] * 2, j = T[e % 3 === 2 ? e - 2 : e + 1] * 2; q.by[k] += Math.hypot(P[g] - P[j], P[g + 1] - P[j + 1]); } } let to = -1; for (let k = 0; k < 7; k++) if (q.by[k] > l) { l = q.by[k]; to = k; } if (to >= 0) for (const t of q.part) cls[t] = to; }
    // A triangle surrounded by the cap of a retaining wall is part of
    // the cap. A metre raster may read street or garden between the two
    // rails. No upright faces are drawn on these interior, unmarked edges.
    for (const q of all) if (q.by?.[7] && q.part.length === 1) {
      const t = q.part[0], e = t * 3;
      if (insideCap(e) && insideCap(e + 1) && insideCap(e + 2)) cls[t] = 7;
    }
    function insideCap(e) { return edge[e] < 0 && E[e] >= 0 && cls[(E[e] / 3) | 0] === 7; }
    return { T, E, cls, edge, m };
  }
}

// The class of every square metre, drawn from the triangles.
export function chart({ T, cls, m }, X, Z, [x0, z0, x1, z1], res = 1) {
  const W = Math.round((x1 - x0) / res), H = Math.round((z1 - z0) / res), v = new Uint8Array(W * H).fill(255);
  for (let t = 0; t < m; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], ax = X[a], az = Z[a], bx = X[b], bz = Z[b], cx = X[c], cz = Z[c], lo = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0) / res - 0.5)), hi = Math.min(H - 1, Math.floor((Math.max(az, bz, cz) - z0) / res - 0.5));
    for (let k = lo; k <= hi; k++) { const z = z0 + (k + 0.5) * res; let l = 1e9, r = -1e9; if ((az > z) !== (bz > z)) { const q = ax + (z - az) / (bz - az) * (bx - ax); if (q < l) l = q; if (q > r) r = q; } if ((bz > z) !== (cz > z)) { const q = bx + (z - bz) / (cz - bz) * (cx - bx); if (q < l) l = q; if (q > r) r = q; } if ((cz > z) !== (az > z)) { const q = cx + (z - cz) / (az - cz) * (ax - cx); if (q < l) l = q; if (q > r) r = q; } for (let i = Math.max(0, Math.ceil((l - x0) / res - 0.5)); i <= Math.min(W - 1, Math.floor((r - x0) / res - 0.5)); i++) v[k * W + i] = cls[t]; } }
  return { v, W, H, x0, z0, res, at(x, z) { const i = Math.floor((x - x0) / res), k = Math.floor((z - z0) / res); return i < 0 || k < 0 || i >= W || k >= H ? 255 : v[k * W + i]; } };
}
