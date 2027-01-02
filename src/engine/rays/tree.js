// The tree of boxes a ray runs down: eight children to a node, their boxes rounded outwards to 255 steps of the parent's (after Ylitie, Karras and Laine 2017). Plain numbers in, plain numbers out: it runs on the page, in a worker and in Node. How a ray reads it: trace.js.
//   tree(B, n, { level })   B: Float32Array, six numbers a triangle (least x y z, greatest x y z); it gets sorted along with the triangles.
//   -> nodes: Uint32Array, 20 numbers a node. order: Uint32Array, which triangle stands at each place. n: how many nodes. levels: where each level of the tree begins, and the end.
//      level: true puts the nodes in order of their depth, for a tree whose boxes follow what moves: the card works them out again from the deepest level up. Otherwise a node's children lie close behind it, which a ray reads faster.
// A node: least corner x y z, three exponents and which children are nodes | first child, first triangle, 8 bytes of what each child is | 48 bytes of boxes (least x, y, z, greatest x, y, z of all eight).
// What a child is: 0 nothing; 001 and 24 + its place: a node; 001, 011, 111 and the number of its first triangle: one to three triangles.
export const LEAF = 3, WORDS = 20;
const half = (a, i) => { const x = a[i + 3] - a[i], y = a[i + 4] - a[i + 1], z = a[i + 5] - a[i + 2]; return x * (y + z) + y * z; };

// First a tree of pairs, cut where the chance that a ray has to look into both halves is smallest (surface area heuristic, 16 bins on each axis).
function halve(B, order, n) {
  const most = Math.max(2 * n, 2), box = new Float32Array(most * 6), kid = new Uint32Array(most), num = new Uint8Array(most), stack = new Uint32Array(3 * 4096), K = 16, bb = new Float32Array(3 * K * 6), bn = new Uint32Array(3 * K), ra = new Float64Array(K), rn = new Uint32Array(K); let top = 0, used = 1;
  { const r = box; r.fill(Infinity, 0, 3); r.fill(-Infinity, 3, 6); for (let i = 0; i < n * 6; i += 6) for (let k = 0; k < 3; k++) { if (B[i + k] < r[k]) r[k] = B[i + k]; if (B[i + 3 + k] > r[3 + k]) r[3 + k] = B[i + 3 + k]; } }
  const swap = (a, b) => { const t = order[a]; order[a] = order[b]; order[b] = t; a *= 6; b *= 6; for (let k = 0; k < 6; k++) { const v = B[a + k]; B[a + k] = B[b + k]; B[b + k] = v; } };
  const bounds = (o, first, count) => { let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity; for (let i = first * 6, z = i + count * 6; i < z; i += 6) { if (B[i] < a) a = B[i]; if (B[i + 1] < b) b = B[i + 1]; if (B[i + 2] < c) c = B[i + 2]; if (B[i + 3] > d) d = B[i + 3]; if (B[i + 4] > e) e = B[i + 4]; if (B[i + 5] > f) f = B[i + 5]; } o *= 6; box[o] = a; box[o + 1] = b; box[o + 2] = c; box[o + 3] = d; box[o + 4] = e; box[o + 5] = f; };
  stack[0] = 0; stack[1] = 0; stack[2] = n; top = 3;
  while (top) {
    top -= 3; const node = stack[top], first = stack[top + 1], count = stack[top + 2]; if (count <= LEAF) { kid[node] = first; num[node] = count; continue; }
    let lx = Infinity, ly = Infinity, lz = Infinity, hx = -Infinity, hy = -Infinity, hz = -Infinity; const from = first * 6, to = from + count * 6;
    for (let i = from; i < to; i += 6) { const x = B[i] + B[i + 3], y = B[i + 1] + B[i + 4], z = B[i + 2] + B[i + 5]; if (x < lx) lx = x; if (x > hx) hx = x; if (y < ly) ly = y; if (y > hy) hy = y; if (z < lz) lz = z; if (z > hz) hz = z; }
    const nb = count > 48 ? K : count > 12 ? 8 : 5, kx = hx > lx ? nb * 0.999999 / (hx - lx) : 0, ky = hy > ly ? nb * 0.999999 / (hy - ly) : 0, kz = hz > lz ? nb * 0.999999 / (hz - lz) : 0; let cut = -1, axis = 0, best = Infinity;
    if (kx || ky || kz) {
      for (let k = 0; k < 3 * K; k += K) for (let b = k; b < k + nb; b++) { bn[b] = 0; const o = b * 6; bb[o] = bb[o + 1] = bb[o + 2] = Infinity; bb[o + 3] = bb[o + 4] = bb[o + 5] = -Infinity; }
      for (let i = from; i < to; i += 6) {
        const a = B[i], b = B[i + 1], c = B[i + 2], d = B[i + 3], e = B[i + 4], f = B[i + 5];
        { const s = ((a + d - lx) * kx | 0), o = s * 6; bn[s]++; if (a < bb[o]) bb[o] = a; if (b < bb[o + 1]) bb[o + 1] = b; if (c < bb[o + 2]) bb[o + 2] = c; if (d > bb[o + 3]) bb[o + 3] = d; if (e > bb[o + 4]) bb[o + 4] = e; if (f > bb[o + 5]) bb[o + 5] = f; }
        { const s = 16 + ((b + e - ly) * ky | 0), o = s * 6; bn[s]++; if (a < bb[o]) bb[o] = a; if (b < bb[o + 1]) bb[o + 1] = b; if (c < bb[o + 2]) bb[o + 2] = c; if (d > bb[o + 3]) bb[o + 3] = d; if (e > bb[o + 4]) bb[o + 4] = e; if (f > bb[o + 5]) bb[o + 5] = f; }
        { const s = 32 + ((c + f - lz) * kz | 0), o = s * 6; bn[s]++; if (a < bb[o]) bb[o] = a; if (b < bb[o + 1]) bb[o + 1] = b; if (c < bb[o + 2]) bb[o + 2] = c; if (d > bb[o + 3]) bb[o + 3] = d; if (e > bb[o + 4]) bb[o + 4] = e; if (f > bb[o + 5]) bb[o + 5] = f; }
      }
      for (let k = 0; k < 3; k++) {
        if (!(k === 0 ? kx : k === 1 ? ky : kz)) continue; let u = Infinity, v = Infinity, w = Infinity, x = -Infinity, y = -Infinity, z = -Infinity, c = 0;
        for (let b = nb - 1; b > 0; b--) { const s = k * K + b, o = s * 6; if (bn[s]) { c += bn[s]; if (bb[o] < u) u = bb[o]; if (bb[o + 1] < v) v = bb[o + 1]; if (bb[o + 2] < w) w = bb[o + 2]; if (bb[o + 3] > x) x = bb[o + 3]; if (bb[o + 4] > y) y = bb[o + 4]; if (bb[o + 5] > z) z = bb[o + 5]; } rn[b] = c; ra[b] = c ? (x - u) * (y - v + z - w) + (y - v) * (z - w) : 0; }
        u = v = w = Infinity; x = y = z = -Infinity; c = 0;
        for (let b = 0; b < nb - 1; b++) { const s = k * K + b, o = s * 6; if (bn[s]) { c += bn[s]; if (bb[o] < u) u = bb[o]; if (bb[o + 1] < v) v = bb[o + 1]; if (bb[o + 2] < w) w = bb[o + 2]; if (bb[o + 3] > x) x = bb[o + 3]; if (bb[o + 4] > y) y = bb[o + 4]; if (bb[o + 5] > z) z = bb[o + 5]; } if (!c || !rn[b + 1]) continue; const g = ((x - u) * (y - v + z - w) + (y - v) * (z - w)) * c + ra[b + 1] * rn[b + 1]; if (g < best) { best = g; cut = b; axis = k; } }
      }
    }
    let mid; if (cut < 0) mid = first + (count >> 1); else { const k0 = axis === 0 ? kx : axis === 1 ? ky : kz, l0 = axis === 0 ? lx : axis === 1 ? ly : lz; let i = first, j = first + count - 1; while (i <= j) { const o = i * 6; if (((B[o + axis] + B[o + 3 + axis] - l0) * k0 | 0) <= cut) i++; else swap(i, j--); } mid = i; }
    const a = used; used += 2; kid[node] = a; num[node] = 0; bounds(a, first, mid - first); bounds(a + 1, mid, first + count - mid); if (top + 6 > stack.length) throw new Error('the tree is too deep');
    // the larger half waits: so the list of what is still to do stays short
    const big = mid - first > first + count - mid; stack[top++] = a + (big ? 0 : 1); stack[top++] = big ? first : mid; stack[top++] = big ? mid - first : first + count - mid; stack[top++] = a + (big ? 1 : 0); stack[top++] = big ? mid : first; stack[top++] = big ? first + count - mid : mid - first;
  }
  return { box, kid, num };
}

const F = new Float32Array(1), U = new Uint32Array(F.buffer), bits = v => { F[0] = v; return U[0]; };
export function tree(B, n, { level = false } = {}) {
  const pairs = new Uint32Array(n); for (let i = 0; i < n; i++) pairs[i] = i; if (!n) return { nodes: new Uint32Array(WORDS), order: pairs, n: 1, levels: [0, 1] };
  const { box, kid, num } = halve(B, pairs, n), order = new Uint32Array(n); let nodes = new Uint32Array(Math.ceil(n * 0.5 + 16) * WORDS), made = 1, laid = 0;
  const wait = [0, 0], list = new Int32Array(8), at = new Int32Array(8), worth = new Float64Array(64), levels = [0]; let read = 0, until = 1; // pairs: which two-way node, which place
  while (level ? read < wait.length : wait.length) {
    let two, put; if (level) { two = wait[read++]; put = wait[read++]; if (put === until) { levels.push(until); until = made; } } else { put = wait.pop(); two = wait.pop(); }
    let k = 0; if (num[two]) list[k++] = two; else { list[k++] = kid[two]; list[k++] = kid[two] + 1; }
    while (k < 8) { let w = -1, a = -1; for (let i = 0; i < k; i++) if (!num[list[i]]) { const s = half(box, list[i] * 6); if (s > a) { a = s; w = i; } } if (w < 0) break; const q = list[w]; list[w] = kid[q]; list[k++] = kid[q] + 1; }
    // Every child gets the place that lies its way, so that a ray can take them from near to far by its direction alone.
    const b = two * 6, mx = box[b] + box[b + 3], my = box[b + 1] + box[b + 4], mz = box[b + 2] + box[b + 5];
    for (let i = 0; i < k; i++) { const o = list[i] * 6, x = box[o] + box[o + 3] - mx, y = box[o + 1] + box[o + 4] - my, z = box[o + 2] + box[o + 5] - mz; for (let s = 0; s < 8; s++) worth[i * 8 + s] = (s & 1 ? x : -x) + (s & 2 ? y : -y) + (s & 4 ? z : -z); }
    at.fill(-1); for (let t = 0, done = 0; t < k; t++) { let v = -Infinity, c = 0, p = 0; for (let i = 0; i < k; i++) if (!(done & 1 << i)) for (let s = 0; s < 8; s++) if (at[s] < 0 && worth[i * 8 + s] > v) { v = worth[i * 8 + s]; c = i; p = s; } at[p] = list[c]; done |= 1 << c; }
    const o = put * WORDS; if (o + WORDS > nodes.length || (made + 8) * WORDS > nodes.length) { const g = new Uint32Array(Math.ceil(nodes.length * 1.4) + 320); g.set(nodes); nodes = g; }
    let exps = 0, mask = 0; const step = [0, 0, 0]; for (let j = 0; j < 3; j++) { const e = Math.min(Math.max(Math.ceil(Math.log2(Math.max(box[b + 3 + j] - box[b + j], 1e-9) / 254.5)), -40), 60); step[j] = 2 ** e; exps |= e + 127 << 8 * j; nodes[o + j] = bits(box[b + j]); }
    nodes[o + 4] = made; nodes[o + 5] = laid; let tri = 0;
    for (let s = 0; s < 8; s++) {
      const c = at[s]; if (c < 0) { for (let j = 3; j < 6; j++) nodes[o + 8 + j * 2 + (s >> 2)] &= ~(255 << 8 * (s & 3)); for (let j = 0; j < 3; j++) nodes[o + 8 + j * 2 + (s >> 2)] |= 255 << 8 * (s & 3); continue; }
      let what; if (num[c]) { what = [0, 1, 3, 7][num[c]] << 5 | tri; for (let i = 0; i < num[c]; i++) order[laid++] = pairs[kid[c] + i]; tri += num[c]; } else { what = 1 << 5 | 24 + s; mask |= 1 << s; wait.push(c, made++); }
      nodes[o + 6 + (s >> 2)] |= what << 8 * (s & 3); const q = c * 6;
      for (let j = 0; j < 3; j++) { const l = Math.max(Math.floor((box[q + j] - box[b + j]) / step[j]), 0), h = Math.min(Math.max(Math.ceil((box[q + 3 + j] - box[b + j]) / step[j]), l + 1), 255); nodes[o + 8 + j * 2 + (s >> 2)] |= l << 8 * (s & 3); nodes[o + 14 + j * 2 + (s >> 2)] |= h << 8 * (s & 3); }
    }
    nodes[o + 3] = (exps | mask << 24) >>> 0;
  }
  if (level) levels.push(made); return { nodes: nodes.slice(0, made * WORDS), order, n: made, levels };
}

// The boxes of triangles: P corners (x y z), I three corners each.
export function boxes(P, I, n = I.length / 3) { const B = new Float32Array(n * 6); for (let t = 0, i = 0, o = 0; t < n; t++, i += 3, o += 6) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; for (let k = 0; k < 3; k++) { const x = P[a + k], y = P[b + k], z = P[c + k]; B[o + k] = Math.min(x, y, z); B[o + 3 + k] = Math.max(x, y, z); } } return B; }

// The same way down the tree as on the card, in plain numbers: for tests, and to count how much a ray has to look at. T: nine numbers a triangle in the order of the tree.
export function run(t, T, o, d, far = Infinity, any = false) {
  const N = t.nodes, V = new Float32Array(N.buffer, N.byteOffset, N.length), oct = (d[0] < 0 ? 1 : 0) | (d[1] < 0 ? 2 : 0) | (d[2] < 0 ? 4 : 0), inv = 7 - oct, stack = [], r = { t: far, tri: -1, nodes: 0, tris: 0, deep: 0 }, D = d.map(v => 1 / (Math.abs(v) < 1e-12 ? 1e-12 : v)); let base = 0, hits = 0x80000000, mask = 0, first = true;
  for (;;) {
    let tb = 0, th = 0;
    if (hits & 0xFF000000) {
      const b = 31 - Math.clz32(hits); hits = (hits & ~(1 << b)) >>> 0; if (hits & 0xFF000000) { stack.push([base, hits, mask]); r.deep = Math.max(r.deep, stack.length); }
      const slot = b - 24 ^ inv, n = first ? 0 : base + pop(mask & (1 << slot) - 1), w = n * WORDS; first = false; r.nodes++; const e = N[w + 3], s = [0, 1, 2].map(j => 2 ** ((e >>> 8 * j & 255) - 127)); base = N[w + 4]; tb = N[w + 5]; mask = e >>> 24; hits = 0;
      for (let c = 0; c < 8; c++) { const m = N[w + 6 + (c >> 2)] >>> 8 * (c & 3) & 255; if (!m) continue; let lo = 0, hi = r.t; for (let j = 0; j < 3; j++) { const p = V[w + j], a = (p + (N[w + 8 + j * 2 + (c >> 2)] >>> 8 * (c & 3) & 255) * s[j] - o[j]) * D[j], z = (p + (N[w + 14 + j * 2 + (c >> 2)] >>> 8 * (c & 3) & 255) * s[j] - o[j]) * D[j]; lo = Math.max(lo, Math.min(a, z)); hi = Math.min(hi, Math.max(a, z) * 1.0000004); } if (lo > hi) continue; const k = m & 31; if (k >= 24) hits |= 1 << 24 + (k - 24 ^ inv); else th |= (m >> 5) << k; }
      hits >>>= 0; if (!th && hits) continue;
    }
    while (th) { const b = 31 - Math.clz32(th); th &= ~(1 << b); const i = tb + b; r.tris++; const h = meet(T, i * 9, o, d); if (h > 0 && h < r.t) { r.t = h; r.tri = i; if (any) return r; } }
    if (!(hits & 0xFF000000)) { if (!stack.length) return r; [base, hits, mask] = stack.pop(); }
  }
}
const pop = v => { let n = 0; for (; v; v &= v - 1) n++; return n; };
export function meet(T, i, o, d) { const ax = T[i], ay = T[i + 1], az = T[i + 2], ex = T[i + 3] - ax, ey = T[i + 4] - ay, ez = T[i + 5] - az, fx = T[i + 6] - ax, fy = T[i + 7] - ay, fz = T[i + 8] - az, px = d[1] * fz - d[2] * fy, py = d[2] * fx - d[0] * fz, pz = d[0] * fy - d[1] * fx, det = ex * px + ey * py + ez * pz; if (!det) return -1; const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) return -1; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) return -1; return (fx * qx + fy * qy + fz * qz) / det; }
