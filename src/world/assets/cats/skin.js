// Draws a skin over the flesh of a cat (flesh.js) in one pose: finds where the distance is nought and lays a net of even triangles there. No three.js.
import { BONES, REST, inv, mul, turn } from './bones.js';

const { min, max, abs, hypot, exp, floor, ceil, sqrt } = Math, N8 = 8, N4 = 4;
// box: [x0, y0, z0, x1, y1, z1] in millimetres, h: size of a cell, keep(x, y, z): whether the net is wanted there. -> { p, n, i }
export function net(F, box, h, keep = null) {
  const nx = ceil((box[3] - box[0]) / h / N8) * N8, ny = ceil((box[4] - box[1]) / h / N8) * N8, nz = ceil((box[5] - box[2]) / h / N8) * N8, X = nx + 1, Y = ny + 1, V = new Float32Array(X * Y * (nz + 1)).fill(NaN), id = new Int32Array(nx * ny * nz).fill(-1), P = [], cells = [], lists = new Map(), r = h * N8 * 0.87;
  const at = (i, j, k) => (k * Y + j) * X + i, cell = (i, j, k) => (k * ny + j) * nx + i;
  for (let bk = 0; bk < nz; bk += N8) for (let bj = 0; bj < ny; bj += N8) for (let bi = 0; bi < nx; bi += N8) {
    const cx = box[0] + (bi + N8 / 2) * h, cy = box[1] + (bj + N8 / 2) * h, cz = box[2] + (bk + N8 / 2) * h; if (keep && !keep(cx, cy, cz, r)) continue; const list = F.near(cx, cy, cz, r); if (!list.length || abs(F.at(cx, cy, cz, list)) > r * 1.6 + 3) continue;
    // in each eighth of the block only if the skin can be there
    let low = 0, high = 0; for (let e = 0; e < 8; e++) { const i0 = bi + (e & 1) * N4, j0 = bj + (e >> 1 & 1) * N4, k0 = bk + (e >> 2) * N4; if (abs(F.at(box[0] + (i0 + N4 / 2) * h, box[1] + (j0 + N4 / 2) * h, box[2] + (k0 + N4 / 2) * h, list)) > r * 0.8 + 3) continue; for (let k = k0; k <= k0 + N4; k++) for (let j = j0; j <= j0 + N4; j++) for (let i = i0, o = at(i0, j, k); i <= i0 + N4; i++, o++) { let v = V[o]; if (v !== v) v = V[o] = F.at(box[0] + i * h, box[1] + j * h, box[2] + k * h, list); if (v < 0) low++; else high++; } }
    if (!low || !high) continue; const Y1 = X, Z1 = X * Y;
    for (let k = 0; k < N8; k++) for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) {
      const a = bi + i, b = bj + j, c = bk + k, o = at(a, b, c); v8[0] = V[o]; v8[1] = V[o + 1]; v8[2] = V[o + Y1]; v8[3] = V[o + Y1 + 1]; v8[4] = V[o + Z1]; v8[5] = V[o + Z1 + 1]; v8[6] = V[o + Z1 + Y1]; v8[7] = V[o + Z1 + Y1 + 1]; let n = 0, m = 0, x = 0, y = 0, z = 0; for (let q = 0; q < 8; q++) { const v = v8[q]; if (v < 0) n++; else if (v !== v) n = 99; } if (n === 0 || n >= 8) continue;
      for (let e = 0; e < 12; e++) { const p = E0[e], q = E1[e], s = v8[p], t = v8[q]; if (s < 0 === t < 0) continue; const f = s / (s - t); m++; x += (p & 1) + ((q & 1) - (p & 1)) * f; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * f; z += (p >> 2) + ((q >> 2) - (p >> 2)) * f; }
      const px = box[0] + (a + x / m) * h, py = box[1] + (b + y / m) * h, pz = box[2] + (c + z / m) * h; if (keep && !keep(px, py, pz, 0)) continue; id[cell(a, b, c)] = P.length / 3; P.push(px, py, pz); cells.push(list); }
  }
  const I = []; const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (id[cell(i, j, k)] < 0) continue; const v = V[at(i, j, k)] < 0; // edges that start at the first corner of this cell
    if (j && k && V[at(i + 1, j, k)] < 0 !== v) quad(id[cell(i, j - 1, k - 1)], id[cell(i, j, k - 1)], id[cell(i, j - 1, k)], id[cell(i, j, k)], !v); if (i && k && V[at(i, j + 1, k)] < 0 !== v) quad(id[cell(i - 1, j, k - 1)], id[cell(i - 1, j, k)], id[cell(i, j, k - 1)], id[cell(i, j, k)], !v); if (i && j && V[at(i, j, k + 1)] < 0 !== v) quad(id[cell(i - 1, j - 1, k)], id[cell(i, j - 1, k)], id[cell(i - 1, j, k)], id[cell(i, j, k)], !v); }
  void lists; const g = { p: Float64Array.from(P), i: Uint32Array.from(I), cells }; settle(F, g, h); return g;
}
const v8 = new Float64Array(8), E0 = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], E1 = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
// On to the skin exactly, and evenly spread along it.
function settle(F, g, h) {
  const { p, i, cells } = g, n = p.length / 3, N = g.n = new Float64Array(n * 3), sum = new Float64Array(n * 3), cnt = new Float64Array(n);
  // full: which way the skin faces is worked out anew for every corner, otherwise only where one has gone astray: on the short way it goes that hardly changes
  const e = min(0.5, h * 0.3), steep = new Float64Array(n), fall = full => { for (let v = 0; v < n; v++) { const o = v * 3, x = p[o], y = p[o + 1], z = p[o + 2], l = cells[v], far = F.at(x, y, z, l); if (full || abs(far) > h * 0.12) { const a = F.at(x + e, y - e, z - e, l), b = F.at(x - e, y - e, z + e, l), c = F.at(x - e, y + e, z - e, l), d = F.at(x + e, y + e, z + e, l), gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, s = sqrt(gx * gx + gy * gy + gz * gz) || 1; N[o] = gx / s; N[o + 1] = gy / s; N[o + 2] = gz / s; steep[v] = max(0.5, min(1.5, s / (4 * e))); } const q = max(-h, min(h, far / steep[v])); p[o] -= N[o] * q; p[o + 1] -= N[o + 1] * q; p[o + 2] -= N[o + 2] * q; } };
  fall(true); for (let round = 0; round < 3; round++) { sum.fill(0); cnt.fill(0); for (let t = 0; t < i.length; t += 3) for (let e = 0; e < 3; e++) { const a = i[t + e], b = i[t + (e + 1) % 3]; for (let c = 0; c < 3; c++) { sum[a * 3 + c] += p[b * 3 + c]; sum[b * 3 + c] += p[a * 3 + c]; } cnt[a]++; cnt[b]++; } for (let v = 0; v < n; v++) { const w = cnt[v]; if (!w) continue; const o = v * 3, x = sum[o] / w - p[o], y = sum[o + 1] / w - p[o + 1], z = sum[o + 2] / w - p[o + 2], k = x * N[o] + y * N[o + 1] + z * N[o + 2]; p[o] += (x - N[o] * k) * 0.5; p[o + 1] += (y - N[o + 1] * k) * 0.5; p[o + 2] += (z - N[o + 2] * k) * 0.5; } fall(round === 2); }
}
void BONES; void REST; void inv; void mul; void turn; void hypot; void exp; void floor; void sqrt;
