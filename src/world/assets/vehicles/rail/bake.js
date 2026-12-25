// How much daylight reaches each vertex of a railcar, after the method of cablecar/bake.js but for a car of any size: the triangles are entered into a coarse grid, light is swept through it
// from 18 directions and kept as an ambient cube per cell. Rooms get darker towards the floor, under the seats, behind the operator; the trucks lie in the shade of the floor.
// One field serves all levels of a section, and door leaves, which are meshes of their own, are looked up where they hang.
import { KIND } from '../../../kit.js';
const { abs, max, min, ceil, floor, round, sqrt, cos, sin } = Math, N0 = 18, DIRS = Array.from({ length: N0 }, (_, i) => { const y = 1 - (i + 0.5) / (N0 / 2), r = sqrt(1 - y * y), a = i * 2.399963; return [cos(a) * r, y, sin(a) * r]; });
const GROUND = 0.2, LUM = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);

// Adds the area of each triangle to the cells it crosses, seen along each axis
function enter(G, m) {
  const { h, x0, y0, z0, nx, ny, nz, X, Y, Z, glow } = G, P = m.pos, I = m.idx, M = m.mat, T = m.col, sy = nx, sz = nx * ny; let r1 = 0.5, r2 = 0.5;
  for (let t = 0; t < I.length; t += 3) {
    const i0 = I[t]; if (M[i0 * 4 + 2] === KIND.GLASS) continue; const a = i0 * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
    const fx = abs(uy * vz - uz * vy) / 2, up = (uz * vx - ux * vz) / 2, fy = abs(up), fz = abs(ux * vy - uy * vx) / 2, s = h * 0.75, L = max(abs(ux), abs(uy), abs(uz), abs(vx), abs(vy), abs(vz)), q = L < s ? 1 : ceil(max(L / s, (fx + fy + fz) / (s * s) * 2)), k = 1 / q, lum = 0.2126 * LUM[T[i0 * 4]] + 0.7152 * LUM[T[i0 * 4 + 1]] + 0.0722 * LUM[T[i0 * 4 + 2]], shine = up > 0 ? up * k * lum / (GROUND * h * h) : 0;
    for (let j = 0; j < q; j++) { let u = 1 / 3, v = 1 / 3; if (q > 1) { r1 += 0.7548776662; if (r1 >= 1) r1 -= 1; r2 += 0.569840291; if (r2 >= 1) r2 -= 1; u = r1; v = r2; if (u + v > 1) { u = 1 - u; v = 1 - v; } }
      const x = floor((ax + ux * u + vx * v - x0) / h) + 1, y = floor((ay + uy * u + vy * v - y0) / h) + 1, z = floor((az + uz * u + vz * v - z0) / h) + 1; if (x < 1 || y < 1 || z < 1 || x > nx - 2 || y > ny - 2 || z > nz - 2) continue; const i = x + y * sy + z * sz; X[i] += fx * k; Y[i] += fy * k; Z[i] += fz * k; glow[i] += shine; }
  }
}
function row(G, out, own, Cx, Cy, Cz, e, step, n, jump, sb, sc, w0, w1, w2, w3, gx, gy, gz, kx, ky, kz) { const ax = G.X, ay = G.Y, az = G.Z; for (let i = 0, f = e + jump; i < n; i++, e += step, f += step) { const L = w0 * out[f] + w1 * out[f + sb] + w2 * out[f + sc] + w3 * out[f + sb + sc], t = 1 - (ax[e] * gx + ay[e] * gy + az[e] * gz); Cx[e] += L * kx; Cy[e] += L * ky; Cz[e] += L * kz; out[e] = (t > 0 ? L * t : 0) + own[e]; } }
// Light field over a list of meshes. box: [[x0, x1], [y0, y1], [z0, z1]]
export function lightField(meshes, box, h = 0.16) {
  const [[x0, x1], [y0, y1], [z0, z1]] = box, nx = ceil((x1 - x0) / h) + 2, ny = ceil((y1 - y0) / h) + 2, nz = ceil((z1 - z0) / h) + 2, n = nx * ny * nz, G = { h, x0, y0, z0, nx, ny, nz, X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n), glow: new Float32Array(n) }; for (const m of meshes) enter(G, m);
  const cube = G.cube = Array.from({ length: 6 }, () => new Float32Array(n)), sum = new Float64Array(6), ground = new Float32Array(nx * nz), out = new Float32Array(n), own = new Float32Array(n), dim = [nx, ny, nz], st = [1, nx, nx * ny]; let gs = 0, lit = false;
  for (const d of DIRS) {
    if (d[1] < 0 && !lit) { lit = true; for (let i = 0; i < n; i++) own[i] = min(1.2, G.glow[i]) * cube[2][i] / sum[2]; }
    const A = d.map(abs), a = A[0] > A[1] && A[0] > A[2] ? 0 : A[1] > A[2] ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, up = d[1] > 0, w = 1.25 / (2 * h * h * A[a]); out.fill(up ? 1 : 0.9); if (!up) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) out[x + z * st[2]] = ground[min(nx - 2, max(1, x)) + nx * min(nz - 2, max(1, z))] / gs;
    const ob = d[b] / A[a], oc = d[c] / A[a], ib = floor(ob), fb = ob - ib, ic = floor(oc), fc = oc - ic, sa = st[a], sb = st[b], sc = st[c], dir = d[a] > 0 ? 1 : -1, jump = dir * sa + ib * sb + ic * sc, W = up ? 1 : 0.45, fx = d[0] > 0 ? 0 : 1, fy = up ? 2 : 3, fz = d[2] > 0 ? 4 : 5; sum[fx] += A[0] * W; sum[fy] += A[1] * W; sum[fz] += A[2] * W;
    for (let k = 1; k < dim[a] - 1; k++) { const q = dir > 0 ? dim[a] - 1 - k : k; for (let j = 1; j < dim[c] - 1; j++) row(G, out, own, cube[fx], cube[fy], cube[fz], q * sa + j * sc + sb, sb, dim[b] - 2, jump, sb, sc, (1 - fb) * (1 - fc), fb * (1 - fc), (1 - fb) * fc, fb * fc, A[0] * w, A[1] * w, A[2] * w, A[0] * W, A[1] * W, A[2] * W); }
    if (up) { gs += d[1]; for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) ground[x + z * nx] += out[x + nx + z * st[2]] * d[1]; }
  }
  for (let f = 0; f < 6; f++) { const C = cube[f], k = 1 / sum[f]; for (let i = 0; i < n; i++) C[i] *= k; } G.X = G.Y = G.Z = G.glow = null; return G;
}
const inside = (v, n) => min(n - 2.001, max(1, v)), pull = v => (v > 0.3 ? 0.3 : v < -0.3 ? -0.3 : v);
function look(G, x, y, z, nx, ny, nz) { const { cube, h } = G, gx = inside((x - G.x0) / h + 0.5 + nx * 0.55, G.nx), gy = inside((y - G.y0) / h + 0.5 + ny * 0.55, G.ny), gz = inside((z - G.z0) / h + 0.5 + nz * 0.55, G.nz), ix = gx | 0, iy = gy | 0, iz = gz | 0, fx = gx - ix, fy = gy - iy, fz = gz - iz, sy = G.nx, sz = G.nx * G.ny, g = ix + iy * sy + iz * sz, A = cube[nx > 0 ? 0 : 1], B = cube[ny > 0 ? 2 : 3], C = cube[nz > 0 ? 4 : 5], a = nx * nx, b = ny * ny, c = nz * nz; let v = 0; for (let t = 0; t < 8; t++) { const w = (t & 1 ? fx : 1 - fx) * (t & 2 ? fy : 1 - fy) * (t & 4 ? fz : 1 - fz), k = g + (t & 1) + (t & 2 ? sy : 0) + (t & 4 ? sz : 0); v += w * (A[k] * a + B[k] * b + C[k] * c); } return v; }
// Darkens the colours of a mesh. `at`: [x, y, z, yaw] where a leaf hangs. `lift`: how much brighter than the bare field a room is, because light bounces between its walls. A mesh may carry `keep` [[from, to], …]: vertices with a shade of their own.
// `warm`: surfaces of a cabin (kind LAMP) lean to brown the more the deeper they lie, because the engine lights and mirrors them with the open sky, while a real cabin is lit by its own wood; ceilings lean the other way.
export function applyLight(m, G, { least = 0.09, at = null, lift = p => 1, share = 1, warm = 0 } = {}) {
  const keep = m.keep ?? [];
  const P = m.pos, Q = m.nor, I = m.idx, M = m.mat, C = m.col, n = m.count, D = new Float32Array(n * 3), K = new Uint16Array(n), c = at ? cos(at[3]) : 1, s = at ? sin(at[3]) : 0;
  for (let t = 0; t < I.length; t += 3) { const v = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], [p, q, r] = v; if (abs(P[p] - P[q]) + abs(P[p + 1] - P[q + 1]) + abs(P[p + 2] - P[q + 2]) + abs(P[p] - P[r]) + abs(P[p + 1] - P[r + 1]) + abs(P[p + 2] - P[r + 2]) < 0.25) continue; for (let k = 0; k < 3; k++) { const x = P[p + k], y = P[q + k], z = P[r + k]; D[p + k] += pull(y - x) + pull(z - x); D[q + k] += pull(x - y) + pull(z - y); D[r + k] += pull(x - z) + pull(y - z); } K[I[t]] += 2; K[I[t + 1]] += 2; K[I[t + 2]] += 2; }
  for (let i = 0; i < n; i++) {
    const kind = M[i * 4 + 2]; if (kind === KIND.GLASS || kind === KIND.LIGHT || kind === KIND.SCREEN || keep.some(k => i >= k[0] && i < k[1])) continue; const j = i * 3, e = 1 / max(1, K[i]); let x = P[j] + D[j] * e, y = P[j + 1] + D[j + 1] * e, z = P[j + 2] + D[j + 2] * e, nx = Q[j], ny = Q[j + 1], nz = Q[j + 2];
    if (at) { [x, y, z, nx, nz] = [c * x + s * z + at[0], y + at[1], -s * x + c * z + at[2], c * nx + s * nz, -s * nx + c * nz]; }
    const l = least + (1 - least) * min(1, look(G, x, y, z, nx, ny, nz) * 1.06 * lift(x, y, z)), v = 1 - (1 - l) * share, k = v ** 0.4545, t = C[i * 4 + 3] > 250; if (warm && kind === KIND.LAMP && !t) { const w = warm * (1 - l) * (ny < -0.35 ? -0.3 : 1), q = i * 4; C[q] = min(255, round(C[q] * (1 + 0.09 * w))); C[q + 2] = min(255, round(C[q + 2] * (1 - 0.26 * w))); } for (let q = i * 4; q < i * 4 + 3; q++) C[q] = t ? 0 : round(C[q] * k); if (t) C[i * 4 + 3] = round(255 * (1 - (1 - k) * 0.7)); M[i * 4] = round(M[i * 4] + (242 - M[i * 4]) * (1 - v) * 0.6);
  } return m;
}
