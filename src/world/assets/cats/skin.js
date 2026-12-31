// Draws a skin over the flesh of a cat (flesh.js) in one pose: finds where the distance is nought and lays a net of even triangles there. No three.js.
import { BONES, REST, inv, mul, turn } from './bones.js';

const { min, max, abs, hypot, exp, floor, ceil, sqrt } = Math, N8 = 8;
// box: [x0, y0, z0, x1, y1, z1] in millimetres, h: size of a cell, keep(x, y, z): whether the net is wanted there. -> { p, n, i }
export function net(F, box, h, keep = null) {
  const nx = ceil((box[3] - box[0]) / h / N8) * N8, ny = ceil((box[4] - box[1]) / h / N8) * N8, nz = ceil((box[5] - box[2]) / h / N8) * N8, X = nx + 1, Y = ny + 1, V = new Float32Array(X * Y * (nz + 1)).fill(NaN), id = new Int32Array(nx * ny * nz).fill(-1), P = [], cells = [], lists = new Map(), r = h * N8 * 0.87;
  const at = (i, j, k) => (k * Y + j) * X + i, cell = (i, j, k) => (k * ny + j) * nx + i;
  for (let bk = 0; bk < nz; bk += N8) for (let bj = 0; bj < ny; bj += N8) for (let bi = 0; bi < nx; bi += N8) {
    const cx = box[0] + (bi + N8 / 2) * h, cy = box[1] + (bj + N8 / 2) * h, cz = box[2] + (bk + N8 / 2) * h; if (keep && !keep(cx, cy, cz, r)) continue; const list = F.near(cx, cy, cz, r); if (!list.length || abs(F.at(cx, cy, cz, list)) > r * 1.6 + 3) continue;
    for (let k = 0; k <= N8; k++) for (let j = 0; j <= N8; j++) for (let i = 0; i <= N8; i++) { const o = at(bi + i, bj + j, bk + k); if (V[o] !== V[o]) V[o] = F.at(box[0] + (bi + i) * h, box[1] + (bj + j) * h, box[2] + (bk + k) * h, list); }
    for (let k = 0; k < N8; k++) for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) {
      const a = bi + i, b = bj + j, c = bk + k; let n = 0, m = 0, x = 0, y = 0, z = 0; const v = [V[at(a, b, c)], V[at(a + 1, b, c)], V[at(a, b + 1, c)], V[at(a + 1, b + 1, c)], V[at(a, b, c + 1)], V[at(a + 1, b, c + 1)], V[at(a, b + 1, c + 1)], V[at(a + 1, b + 1, c + 1)]]; for (const q of v) if (q < 0) n++; if (n === 0 || n === 8) continue;
      for (let e = 0; e < 12; e++) { const p = E0[e], q = E1[e], s = v[p], t = v[q]; if (s < 0 === t < 0) continue; const f = s / (s - t); m++; x += (p & 1) + ((q & 1) - (p & 1)) * f; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * f; z += (p >> 2) + ((q >> 2) - (p >> 2)) * f; }
      const px = box[0] + (a + x / m) * h, py = box[1] + (b + y / m) * h, pz = box[2] + (c + z / m) * h; if (keep && !keep(px, py, pz, 0)) continue; id[cell(a, b, c)] = P.length / 3; P.push(px, py, pz); cells.push(list); }
  }
  const I = []; const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (id[cell(i, j, k)] < 0) continue; const v = V[at(i, j, k)] < 0; // edges that start at the first corner of this cell
    if (j && k && V[at(i + 1, j, k)] < 0 !== v) quad(id[cell(i, j - 1, k - 1)], id[cell(i, j, k - 1)], id[cell(i, j - 1, k)], id[cell(i, j, k)], !v); if (i && k && V[at(i, j + 1, k)] < 0 !== v) quad(id[cell(i - 1, j, k - 1)], id[cell(i - 1, j, k)], id[cell(i, j, k - 1)], id[cell(i, j, k)], !v); if (i && j && V[at(i, j, k + 1)] < 0 !== v) quad(id[cell(i - 1, j - 1, k)], id[cell(i, j - 1, k)], id[cell(i - 1, j, k)], id[cell(i, j, k)], !v); }
  void lists; const g = { p: Float64Array.from(P), i: Uint32Array.from(I), cells }; settle(F, g, h); return g;
}
const E0 = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], E1 = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
// On to the skin exactly, and evenly spread along it.
function settle(F, g, h) {
  const { p, i, cells } = g, n = p.length / 3, N = g.n = new Float64Array(n * 3), sum = new Float64Array(n * 3), cnt = new Float64Array(n);
  const fall = () => { for (let v = 0; v < n; v++) { const o = v * 3, s = F.slope(p[o], p[o + 1], p[o + 2], cells[v], min(0.5, h * 0.3)), d = F.at(p[o], p[o + 1], p[o + 2], cells[v]) / max(0.5, min(1.5, s[3])), q = max(-h, min(h, d)); p[o] -= s[0] * q; p[o + 1] -= s[1] * q; p[o + 2] -= s[2] * q; N[o] = s[0]; N[o + 1] = s[1]; N[o + 2] = s[2]; } };
  fall(); for (let round = 0; round < 3; round++) { sum.fill(0); cnt.fill(0); for (let t = 0; t < i.length; t += 3) for (let e = 0; e < 3; e++) { const a = i[t + e], b = i[t + (e + 1) % 3]; for (let c = 0; c < 3; c++) { sum[a * 3 + c] += p[b * 3 + c]; sum[b * 3 + c] += p[a * 3 + c]; } cnt[a]++; cnt[b]++; } for (let v = 0; v < n; v++) { if (!cnt[v]) continue; const o = v * 3, d = [0, 1, 2].map(c => sum[o + c] / cnt[v] - p[o + c]), k = d[0] * N[o] + d[1] * N[o + 1] + d[2] * N[o + 2]; for (let c = 0; c < 3; c++) p[o + c] += (d[c] - N[o + c] * k) * 0.5; } fall(); }
}
void BONES; void REST; void inv; void mul; void turn; void hypot; void exp; void floor; void sqrt;
