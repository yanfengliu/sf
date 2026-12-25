// Triangles of finished ground in buckets of a few metres: how high is it here, what is it made of, and laying flat things (paint, patches, slabs) onto it.
export class Lay {
  // P: x, y, z of every corner. I: three corners a triangle. K: what each triangle is made of.
  constructor(P, I, K, [x0, z0, x1, z1], cell = 4) {
    const W = Math.ceil((x1 - x0) / cell) + 1, H = Math.ceil((z1 - z0) / cell) + 1, n = I.length / 3, first = new Uint32Array(W * H + 1), each = f => { for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, i0 = Math.max(0, Math.floor((Math.min(P[a], P[b], P[c]) - x0) / cell)), i1 = Math.min(W - 1, Math.floor((Math.max(P[a], P[b], P[c]) - x0) / cell)), k0 = Math.max(0, Math.floor((Math.min(P[a + 2], P[b + 2], P[c + 2]) - z0) / cell)), k1 = Math.min(H - 1, Math.floor((Math.max(P[a + 2], P[b + 2], P[c + 2]) - z0) / cell)); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) if (i0 === i1 || k0 === k1 || touches(P, a, b, c, x0 + i * cell, z0 + k * cell, cell)) f(k * W + i, t); } };
    each(q => { first[q + 1]++; }); for (let q = 0; q < W * H; q++) first[q + 1] += first[q]; const list = new Uint32Array(first[W * H]), at = first.slice(0, -1); each((q, t) => { list[at[q]++] = t; });
    Object.assign(this, { P, I, K, x0, z0, cell, W, H, first, list, stamp: new Uint32Array(n), now: 0, y: 0, k: 255 });
  }
  // The triangle over a place, highest first; -1 if there is none. this.y and this.k: height and kind there.
  find(x, z, ok = null) {
    const { P, I, K, x0, z0, cell, W, H, first, list } = this, i = Math.floor((x - x0) / cell), k = Math.floor((z - z0) / cell); if (i < 0 || k < 0 || i >= W || k >= H) return -1; let best = -1, top = -1e9;
    for (let e = first[k * W + i]; e < first[k * W + i + 1]; e++) { const t = list[e]; if (ok && !ok(K[t])) continue; const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, cx = P[c], cz = P[c + 2], w = (P[b + 2] - cz) * (P[a] - cx) + (cx - P[b]) * (P[a + 2] - cz); if (w > -1e-9 && w < 1e-9) continue; const u = ((P[b + 2] - cz) * (x - cx) + (cx - P[b]) * (z - cz)) / w, v = ((cz - P[a + 2]) * (x - cx) + (P[a] - cx) * (z - cz)) / w; if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue; const y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1]; if (y > top) { top = y; best = t; this.u = u; this.v = v; } }
    if (best >= 0) { this.y = top; this.k = K[best]; } return best;
  }
  // How level the ground is there (the y of its smoothed normal), for the triangle find() has just answered; -1 if nobody knows.
  level(t) { const { N, I } = this, c = I[t * 3 + 2]; return !N || c >= N.length ? -1 : (N[I[t * 3]] * this.u + N[I[t * 3 + 1]] * this.v + N[c] * (1 - this.u - this.v)) / 127; }
  at(x, z) { return this.find(x, z) < 0 ? null : this.y; }
  kind(x, z) { return this.find(x, z) < 0 ? 255 : this.k; }
  // poly: convex, [[x, z, u, v], …]. emit(piece as [[x, y, z, u, v], …], nx, nz) for the part over each triangle whose kind `ok` accepts; the normal is (nx, 1, nz).
  over(poly, ok, emit) {
    const { P, I, K, x0, z0, cell, W, H, first, list, stamp } = this, now = ++this.now; let ax = 1e9, bx = -1e9, az = 1e9, bz = -1e9; for (const p of poly) { if (p[0] < ax) ax = p[0]; if (p[0] > bx) bx = p[0]; if (p[1] < az) az = p[1]; if (p[1] > bz) bz = p[1]; }
    const i0 = Math.max(0, Math.floor((ax - x0) / cell)), i1 = Math.min(W - 1, Math.floor((bx - x0) / cell)), k0 = Math.max(0, Math.floor((az - z0) / cell)), k1 = Math.min(H - 1, Math.floor((bz - z0) / cell)); let area = 0;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) for (let e = first[k * W + i]; e < first[k * W + i + 1]; e++) {
      const t = list[e]; if (stamp[t] === now) continue; stamp[t] = now; if (ok && !ok(K[t])) continue; let a = I[t * 3] * 3, b = I[t * 3 + 1] * 3; const c = I[t * 3 + 2] * 3; if (Math.max(P[a], P[b], P[c]) < ax || Math.min(P[a], P[b], P[c]) > bx || Math.max(P[a + 2], P[b + 2], P[c + 2]) < az || Math.min(P[a + 2], P[b + 2], P[c + 2]) > bz) continue;
      let w = (P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a]); if (Math.abs(w) < 1e-8) continue; if (w < 0) { const o = a; a = b; b = o; w = -w; } let q = clip(poly, P[a], P[a + 2], P[b], P[b + 2]); if (q.length < 3) continue; q = clip(q, P[b], P[b + 2], P[c], P[c + 2]); if (q.length < 3) continue; q = clip(q, P[c], P[c + 2], P[a], P[a + 2]); if (q.length < 3) continue;
      let s = 0; for (let j = 1; j < q.length - 1; j++) s += Math.abs((q[j][0] - q[0][0]) * (q[j + 1][1] - q[0][1]) - (q[j][1] - q[0][1]) * (q[j + 1][0] - q[0][0])) / 2; if (s < 1e-4) continue; area += s;
      const gx = ((P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[c + 1] - P[a + 1]) * (P[b + 2] - P[a + 2])) / w, gz = ((P[c + 1] - P[a + 1]) * (P[b] - P[a]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a])) / w, y = P[a + 1] - gx * P[a] - gz * P[a + 2]; emit(q.map(p => [p[0], y + gx * p[0] + gz * p[1], p[1], p[2], p[3]]), -gx, -gz);
    }
    return area;
  }
}
// Does a triangle reach into a square? Only its three edges are asked; the boxes overlap already.
function touches(P, a, b, c, x, z, s) { const w = (P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a]); if (w < 0) { const o = b; b = c; c = o; } return over(P, a, b, x, z, s) && over(P, b, c, x, z, s) && over(P, c, a, x, z, s); }
function over(P, a, b, x, z, s) { const dx = P[b] - P[a], dz = P[b + 2] - P[a + 2]; return dx * ((dx > 0 ? z + s : z) - P[a + 2]) - dz * ((dz > 0 ? x : x + s) - P[a]) >= 0; }
// What of a convex piece lies right of a line (x east, z south).
function clip(q, ax, az, bx, bz) { const o = [], dx = bx - ax, dz = bz - az; let p = q[q.length - 1], sp = dx * (p[1] - az) - dz * (p[0] - ax); for (const r of q) { const sr = dx * (r[1] - az) - dz * (r[0] - ax); if ((sp >= 0) !== (sr >= 0)) { const t = sp / (sp - sr); o.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t, p[2] + (r[2] - p[2]) * t, p[3] + (r[3] - p[3]) * t]); } if (sr >= 0) o.push(r); p = r; sp = sr; } return o; }
