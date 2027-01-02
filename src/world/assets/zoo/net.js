// The skin of an animal as a net of triangles, drawn over its bodies (form.js): close where there is much to see, wide where there is little. No three.js.
// The space round the animal is cut into cubes, each halved as often as the place asks for; every cube the skin passes through gets one corner of the net, every edge of a cube that it cuts one patch. So there is no seam between fine and coarse.
const { abs, sqrt, max, min, hypot } = Math;
const wider = (a, n) => { const b = new a.constructor(n); b.set(a); return b; };

// at: lowest corner of the space, h: the smallest cube (m), depth: how often the whole is halved to get there, fine: (x, y, z) -> the cube wanted there (m), smooth: how often the corners are evened out
export function net(field, { at: [ox, oy, oz], h, depth, fine, smooth = 3 }) {
  const N = 1 << depth; let cap = 1 << 17, n = 1, kid = new Int32Array(cap), pos = new Uint16Array(cap * 3), span = new Uint16Array(cap), mask = new Uint8Array(cap); const leaves = [], lists = [];
  // What the field says at the corners of the cubes, every corner asked once
  let size = 1 << 20, used = 0, key = new Float64Array(size).fill(-1), val = new Float32Array(size); const M = N + 1;
  const slot = k => { let i = (k * 0.6180339887498949 % 1) * size | 0; while (key[i] !== k && key[i] !== -1) i = i + 1 & size - 1; return i; };
  const corner = (x, y, z, list) => { const k = x + M * (y + M * z); let i = slot(k); if (key[i] === k) return val[i]; const f = field.at(ox + x * h, oy + y * h, oz + z * h, list); if (++used > size * 0.6) { const a = key, b = val, old = size; size *= 2; key = new Float64Array(size).fill(-1); val = new Float32Array(size); for (let j = 0; j < old; j++) if (a[j] !== -1) { const s = slot(a[j]); key[s] = a[j]; val[s] = b[j]; } i = slot(k); } key[i] = k; val[i] = f; return f; };
  const rec = (i, x, y, z, s, list) => {
    const c = s * h / 2, px = ox + x * h + c, py = oy + y * h + c, pz = oz + z * h + c, r = c * 1.7320508; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; span[i] = s;
    const f = field.at(px, py, pz, list); if (abs(f) > r * 1.5 + 0.002) { mask[i] = f < 0 ? 255 : 0; return; } const sub = field.near(px, py, pz, r * 1.02, list);
    if (s > 1 && s * h > fine(px, py, pz) * 1.001) { const k = n; n += 8; if (n > cap) { cap *= 2; kid = wider(kid, cap); pos = wider(pos, cap * 3); span = wider(span, cap); mask = wider(mask, cap); } kid[i] = k; const q = s >> 1; for (let j = 0; j < 8; j++) rec(k + j, x + (j & 1) * q, y + (j >> 1 & 1) * q, z + (j >> 2) * q, q, sub); return; }
    let m = 0; for (let j = 0; j < 8; j++) if (corner(x + (j & 1) * s, y + (j >> 1 & 1) * s, z + (j >> 2) * s, sub) < 0) m |= 1 << j; mask[i] = m; leaves.push(i); lists.push(sub);
  }; rec(0, 0, 0, 0, N, field.all);
  const find = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= N) return -1; let i = 0, s = N; while (kid[i]) { s >>= 1; i = kid[i] + ((x & s ? 1 : 0) | (y & s ? 2 : 0) | (z & s ? 4 : 0)); } return i; };
  // One patch for every edge the skin cuts, by the smallest cube that has it
  const who = new Int32Array(n).fill(-1), P = [], count = [], cell = [], tri = [], quad = [], QB = [-1, 0, 0, -1], QC = [-1, -1, 0, 0], around = [0, 0, 0, 0], q = [0, 0, 0], listOf = new Map(); leaves.forEach((i, j) => listOf.set(i, lists[j]));
  for (const i of leaves) { const m = mask[i]; if (m === 0 || m === 255) continue; const s = span[i], o = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (let e = 0; e < 4; e++) { const ob = e & 1, oc = e >> 1, j0 = ob << b | oc << c, j1 = j0 | 1 << a, in0 = m >> j0 & 1; if (in0 === (m >> j1 & 1)) continue;
      let ok = true, first = -1; for (let k = 0; k < 4 && ok; k++) { q[a] = o[a] + (s >> 1); q[b] = o[b] + ob * s + QB[k]; q[c] = o[c] + oc * s + QC[k]; const w = around[k] = find(q[0], q[1], q[2]); if (w < 0 || span[w] < s) ok = false; else if (first < 0 && span[w] === s) first = w; } if (!ok || first !== i) continue;
      q[a] = o[a]; q[b] = o[b] + ob * s; q[c] = o[c] + oc * s; const f0 = corner(q[0], q[1], q[2], field.all); q[a] += s; const f1 = corner(q[0], q[1], q[2], field.all); q[a] += s * (f0 / (f0 - f1) - 1); const X = ox + q[0] * h, Y = oy + q[1] * h, Z = oz + q[2] * h, v = [];
      for (let k = 0; k < 4; k++) { const w = around[k]; let c_ = who[w]; if (c_ < 0) { c_ = who[w] = count.length; P.push(0, 0, 0); count.push(0); cell.push(w); } if (!v.includes(c_)) { v.push(c_); P[c_ * 3] += X; P[c_ * 3 + 1] += Y; P[c_ * 3 + 2] += Z; count[c_]++; } }
      if (v.length < 3) continue; if (!in0) v.reverse(); if (v.length === 3) tri.push(...v); else quad.push(...v); } } }
  const V = count.length, p = new Float64Array(V * 3), nor = new Float32Array(V * 3), edge = new Float32Array(V); for (let v = 0; v < V; v++) { for (let k = 0; k < 3; k++) p[v * 3 + k] = P[v * 3 + k] / count[v]; edge[v] = span[cell[v]] * h; }
  const near = cell.map(w => listOf.get(w)), far = v => near[v] ??= field.near(p[v * 3], p[v * 3 + 1], p[v * 3 + 2], edge[v] * 2);
  // On to the skin itself, and evenly spread over it
  const g = new Float64Array(4), slope = (v, e) => { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], l = far(v), a = field.at(x + e, y - e, z - e, l), b = field.at(x - e, y - e, z + e, l), c = field.at(x - e, y + e, z - e, l), d = field.at(x + e, y + e, z + e, l), gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, L = hypot(gx, gy, gz) || 1; g[0] = gx / L; g[1] = gy / L; g[2] = gz / L; g[3] = L / (4 * e); };
  const steep = new Float32Array(V), keepNormal = v => { for (let k = 0; k < 3; k++) nor[v * 3 + k] = g[k]; steep[v] = max(0.3, g[3]); }, settle = v => { const f = field.at(p[v * 3], p[v * 3 + 1], p[v * 3 + 2], far(v)), d = max(-edge[v], min(edge[v], f / steep[v])); for (let k = 0; k < 3; k++) p[v * 3 + k] -= nor[v * 3 + k] * d; };
  for (let v = 0; v < V; v++) { slope(v, max(edge[v] * 0.3, 2e-4)); keepNormal(v); settle(v); }
  const sum = new Float64Array(V * 3), deg = new Uint16Array(V), link = (a, b) => { for (let k = 0; k < 3; k++) { sum[a * 3 + k] += p[b * 3 + k]; sum[b * 3 + k] += p[a * 3 + k]; } deg[a]++; deg[b]++; };
  for (let t = 0; t < smooth; t++) { sum.fill(0); deg.fill(0); for (let i = 0; i < quad.length; i += 4) { link(quad[i], quad[i + 1]); link(quad[i + 1], quad[i + 2]); link(quad[i + 2], quad[i + 3]); link(quad[i + 3], quad[i]); } for (let i = 0; i < tri.length; i += 3) { link(tri[i], tri[i + 1]); link(tri[i + 1], tri[i + 2]); link(tri[i + 2], tri[i]); }
    for (let v = 0; v < V; v++) { if (!deg[v]) continue; const o = v * 3, x = sum[o] / deg[v] - p[o], y = sum[o + 1] / deg[v] - p[o + 1], z = sum[o + 2] / deg[v] - p[o + 2], c = x * nor[o] + y * nor[o + 1] + z * nor[o + 2]; p[o] += (x - c * nor[o]) * 0.6; p[o + 1] += (y - c * nor[o + 1]) * 0.6; p[o + 2] += (z - c * nor[o + 2]) * 0.6; }
    for (let v = 0; v < V; v++) { settle(v); if (t === smooth - 1) { slope(v, max(edge[v] * 0.3, 3e-4)); keepNormal(v); settle(v); } } }
  // Each patch is folded along the way on which the skin bends less
  for (let i = 0; i < quad.length; i += 4) { const [a, b, c, d] = [quad[i], quad[i + 1], quad[i + 2], quad[i + 3]], w = (u, v) => (1.2 - (nor[u * 3] * nor[v * 3] + nor[u * 3 + 1] * nor[v * 3 + 1] + nor[u * 3 + 2] * nor[v * 3 + 2])) * hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]); if (w(a, c) <= w(b, d)) tri.push(a, b, c, a, c, d); else tri.push(a, b, d, b, c, d); }
  return { n: V, p: Float32Array.from(p), nor, i: Uint32Array.from(tri), edge, near: v => far(v) };
}
void sqrt;
