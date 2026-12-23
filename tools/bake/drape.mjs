// Lay flat artwork (paint, patches, covers) onto a triangulated surface: each convex piece is clipped to the triangles under it.
export class Drape {
  constructor(cell = 2) { this.cell = cell; this.map = new Map(); this.tris = []; }
  key(i, k) { return i * 65537 + k; }
  // a, b, c are [x, y, z]
  add(a, b, c, tag) {
    const id = this.tris.push([a, b, c, tag]) - 1, s = this.cell, x0 = Math.floor(Math.min(a[0], b[0], c[0]) / s), x1 = Math.floor(Math.max(a[0], b[0], c[0]) / s), z0 = Math.floor(Math.min(a[2], b[2], c[2]) / s), z1 = Math.floor(Math.max(a[2], b[2], c[2]) / s);
    for (let i = x0; i <= x1; i++) for (let k = z0; k <= z1; k++) { const q = this.key(i, k); let l = this.map.get(q); if (!l) this.map.set(q, l = []); l.push(id); }
  }
  height(x, z, want = null) {
    const l = this.map.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))); if (!l) return null;
    for (const id of l) { const [a, b, c, tag] = this.tris[id]; if (want != null && tag !== want) continue; const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-12) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return a[1] * u + b[1] * v + c[1] * (1 - u - v); }
    return null;
  }
  // poly: convex [[x, z, u, v], ...]. Calls emit([[x, y, z, u, v], ...], normal) for every clipped piece.
  lay(poly, emit, allow = null) {
    const s = this.cell; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const ids = new Set(); for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let k = Math.floor(z0 / s); k <= Math.floor(z1 / s); k++) { const l = this.map.get(this.key(i, k)); if (l) for (const id of l) ids.add(id); }
    let area = 0;
    for (const id of ids) {
      const [a, b, c, tag] = this.tris[id]; if (allow && !allow(tag)) continue;
      const w = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); if (Math.abs(w) < 1e-10) continue; let q = poly; const E = w > 0 ? [[a, b], [b, c], [c, a]] : [[a, c], [c, b], [b, a]];
      for (const [e, f] of E) { const o = [], side = p => (f[0] - e[0]) * (p[1] - e[2]) - (f[2] - e[2]) * (p[0] - e[0]); for (let i = 0; i < q.length; i++) { const p = q[i], r = q[(i + 1) % q.length], sp = side(p), sr = side(r); if (sp >= 0) o.push(p); if ((sp >= 0) !== (sr >= 0)) { const t = sp / (sp - sr); o.push(p.map((v, j) => v + (r[j] - v) * t)); } } q = o; if (q.length < 3) break; }
      if (q.length < 3) continue; let ar = 0; for (let i = 1; i < q.length - 1; i++) ar += Math.abs((q[i][0] - q[0][0]) * (q[i + 1][1] - q[0][1]) - (q[i][1] - q[0][1]) * (q[i + 1][0] - q[0][0])) / 2; if (ar < 2e-5) continue; area += ar;
      const gx = ((b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2])) / w, gz = ((c[1] - a[1]) * (b[0] - a[0]) - (b[1] - a[1]) * (c[0] - a[0])) / w;
      emit(q.map(p => [p[0], a[1] + gx * (p[0] - a[0]) + gz * (p[1] - a[2]), p[1], p[2], p[3]]), [-gx, 1, -gz], tag);
    }
    return area;
  }
}
