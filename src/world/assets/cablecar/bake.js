// Bakes how much sky and street light reaches each vertex. Screen-space occlusion only knows about nearby creases, so without this
// the cabin, the ceilings and the underframe would be lit as if the roof and the walls were not there.
// The car is entered into a coarse grid, light is swept through it from a set of directions, and the result is kept as an ambient cube per cell.
// Runs once per roof pattern. The inner loops are small functions of their own because those get compiled long before one big one would.
import { KIND } from '../../kit.js';
const H = 0.14, X0 = -1.4, Y0 = 0, Z0 = -4.41, NX = 22, NY = 27, NZ = 65, N = NX * NY * NZ, SY = NX, SZ = NX * NY; // includes a border of one cell that holds the light coming in from outside
const DIRS = Array.from({ length: 18 }, (_, i) => { const y = 1 - (i + 0.5) / 9, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; }); // from the zenith down, so the street is lit before it lights the car from below
const GROUND = 0.2, LUM = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2); // reflectance of the street, against which the car's own surfaces are compared
const abs = Math.abs, max = Math.max, min = Math.min;
let r1 = 0.5, r2 = 0.5; // running sample position on large triangles

// Adds one triangle's area to the grid, seen along each axis. Large ones are spread over sample points so that they reach every cell they cross.
function splat(g, P, a, b, c, lum) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
  const nx = abs(uy * vz - uz * vy) / 2, up = (uz * vx - ux * vz) / 2, ny = abs(up), nz = abs(ux * vy - uy * vx) / 2, s = H * 0.75;
  const L = max(abs(ux), abs(uy), abs(uz), abs(vx), abs(vy), abs(vz)), q = L < s ? 1 : Math.ceil(max(L / s, (nx + ny + nz) / (s * s) * 2)), k = 1 / q, shine = up > 0 ? up * k * lum / (GROUND * H * H) : 0;
  for (let j = 0; j < q; j++) {
    let u = 1 / 3, v = 1 / 3; if (q > 1) { r1 += 0.7548776662; if (r1 >= 1) r1 -= 1; r2 += 0.569840291; if (r2 >= 1) r2 -= 1; u = r1; v = r2; if (u + v > 1) { u = 1 - u; v = 1 - v; } }
    const x = (((ax + ux * u + vx * v - X0) / H) | 0) + 1, y = (((ay + uy * u + vy * v - Y0) / H) | 0) + 1, z = (((az + uz * u + vz * v - Z0) / H) | 0) + 1; if (x < 1 || y < 1 || z < 1 || x > NX - 2 || y > NY - 2 || z > NZ - 2) continue;
    const i = x + y * SY + z * SZ; g.x[i] += nx * k; g.y[i] += ny * k; g.z[i] += nz * k; g.glow[i] += shine;
  }
}

// Carries light along one row of cells: it arrives from the layer before, is counted, and leaves reduced by what stands in the cell.
function row(g, out, own, Cx, Cy, Cz, e, step, n, jump, sb, sc, w0, w1, w2, w3, gx, gy, gz, kx, ky, kz) {
  const ax = g.x, ay = g.y, az = g.z;
  for (let i = 0, f = e + jump; i < n; i++, e += step, f += step) { const L = w0 * out[f] + w1 * out[f + sb] + w2 * out[f + sc] + w3 * out[f + sb + sc], t = 1 - (ax[e] * gx + ay[e] * gy + az[e] * gz); Cx[e] += L * kx; Cy[e] += L * ky; Cz[e] += L * kz; out[e] = (t > 0 ? L * t : 0) + own[e]; }
}

export function lightField(m) {
  const g = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), glow: new Float32Array(N) }, P = m.pos, I = m.idx, M = m.mat, T = m.col; r1 = r2 = 0.5;
  for (let i = 0; i < I.length; i += 3) { const a = I[i], t = a * 4; if (M[t + 2] !== KIND.GLASS) splat(g, P, a * 3, I[i + 1] * 3, I[i + 2] * 3, 0.2126 * LUM[T[t]] + 0.7152 * LUM[T[t + 1]] + 0.0722 * LUM[T[t + 2]]); }
  const cube = Array.from({ length: 6 }, () => new Float32Array(N)), sum = new Float64Array(6), ground = new Float32Array(NX * NZ), out = new Float32Array(N), own = new Float32Array(N), dim = [NX, NY, NZ], st = [1, SY, SZ]; let gs = 0, lit = false;
  for (const d of DIRS) {
    if (d[1] < 0 && !lit) { lit = true; for (let i = 0; i < N; i++) own[i] = min(1.2, g.glow[i]) * cube[2][i] / sum[2]; } // the sky's share is known now: what faces up passes it on to what faces down
    const A = d.map(abs), a = A[0] > A[1] && A[0] > A[2] ? 0 : A[1] > A[2] ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, up = d[1] > 0, w = 1.25 / (2 * H * H * A[a]);
    out.fill(up ? 1 : 0.9); if (!up) for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) out[x + z * SZ] = ground[min(NX - 2, max(1, x)) + NX * min(NZ - 2, max(1, z))] / gs;
    const ob = d[b] / A[a], oc = d[c] / A[a], ib = Math.floor(ob), fb = ob - ib, ic = Math.floor(oc), fc = oc - ic, sa = st[a], sb = st[b], sc = st[c], dir = d[a] > 0 ? 1 : -1, jump = dir * sa + ib * sb + ic * sc;
    const W = up ? 1 : 0.45, fx = d[0] > 0 ? 0 : 1, fy = up ? 2 : 3, fz = d[2] > 0 ? 4 : 5; sum[fx] += A[0] * W; sum[fy] += A[1] * W; sum[fz] += A[2] * W;
    for (let n = 1; n < dim[a] - 1; n++) { const q = dir > 0 ? dim[a] - 1 - n : n; for (let j = 1; j < dim[c] - 1; j++) row(g, out, own, cube[fx], cube[fy], cube[fz], q * sa + j * sc + sb, sb, dim[b] - 2, jump, sb, sc, (1 - fb) * (1 - fc), fb * (1 - fc), (1 - fb) * fc, fb * fc, A[0] * w, A[1] * w, A[2] * w, A[0] * W, A[1] * W, A[2] * W); }
    if (up) { gs += d[1]; for (let z = 1; z < NZ - 1; z++) for (let x = 1; x < NX - 1; x++) ground[x + z * NX] += out[x + SY + z * SZ] * d[1]; }
  }
  for (let f = 0; f < 6; f++) { const C = cube[f], k = 1 / sum[f]; for (let i = 0; i < N; i++) C[i] *= k; } return cube;
}

const inside = (v, n) => min(n - 2.001, max(1, v)), pull = v => (v > 0.3 ? 0.3 : v < -0.3 ? -0.3 : v);
// Long parts have vertices only at their ends, so each vertex looks up the light a little way in towards its neighbours.
function lean(P, D, K, p, q, r) {
  if (abs(P[p * 3] - P[q * 3]) + abs(P[p * 3 + 1] - P[q * 3 + 1]) + abs(P[p * 3 + 2] - P[q * 3 + 2]) + abs(P[p * 3] - P[r * 3]) + abs(P[p * 3 + 1] - P[r * 3 + 1]) + abs(P[p * 3 + 2] - P[r * 3 + 2]) < 0.25) return;
  for (let k = 0; k < 3; k++) { const x = P[p * 3 + k], y = P[q * 3 + k], z = P[r * 3 + k]; D[p * 3 + k] += pull(y - x) + pull(z - x); D[q * 3 + k] += pull(x - y) + pull(z - y); D[r * 3 + k] += pull(x - z) + pull(y - z); } K[p] += 2; K[q] += 2; K[r] += 2;
}
// Light on a face with normal n at grid position (gx, gy, gz)
function sample(cube, gx, gy, gz, nx, ny, nz) {
  const x = gx | 0, y = gy | 0, z = gz | 0, fx = gx - x, fy = gy - y, fz = gz - z, g = x + y * SY + z * SZ, A = cube[nx > 0 ? 0 : 1], B = cube[ny > 0 ? 2 : 3], C = cube[nz > 0 ? 4 : 5], a = nx * nx, b = ny * ny, c = nz * nz; let v = 0;
  for (let t = 0; t < 8; t++) { const w = (t & 1 ? fx : 1 - fx) * (t & 2 ? fy : 1 - fy) * (t & 4 ? fz : 1 - fz), h = g + (t & 1) + (t & 2 ? SY : 0) + (t & 4 ? SZ : 0); v += w * (A[h] * a + B[h] * b + C[h] * c); } return v;
}
// Panels marked with even() get one straight gradient from bottom to top, since a few far-apart vertices would show the grid as streaks.
function level(P, Q, light, a, b, least) {
  const G = new Map(); for (let i = a; i < b; i++) { const k = Math.round(Q[i * 3]) * 9 + Math.round(Q[i * 3 + 1]) * 3 + Math.round(Q[i * 3 + 2]), y = P[i * 3 + 1], v = light[i]; let g = G.get(k); if (!g) G.set(k, g = [0, 0, 0, 0, 0, []]); g[0]++; g[1] += y; g[2] += v; g[3] += y * y; g[4] += y * v; g[5].push(i); }
  for (const [n, y, v, yy, yv, ids] of G.values()) { const d = n * yy - y * y, s = d > 1e-6 ? (n * yv - y * v) / d : 0, c = (v - s * y) / n; for (const i of ids) light[i] = min(1, max(least, c + s * P[i * 3 + 1])); }
}
// Darkens the colour of vertex i to a share v. Part of the loss goes into roughness, which keeps enclosed paint from mirroring the horizon.
function shade(col, M, i, v) { const k = v ** 0.4545; for (let j = i * 4; j < i * 4 + 3; j++) col[j] = Math.round(col[j] * k); M[i * 4] = Math.round(M[i * 4] + (242 - M[i * 4]) * (1 - v) * 0.6); }

// apart: the light stays out of the colour and is written beside it, into its fourth number (enamel.js).
export function applyLight(m, cube, { least = 0.09, power = 1, apart = false } = {}) {
  const P = m.pos, Q = m.nor, I = m.idx, M = m.mat, n = m.count, off = 0.55, D = new Float32Array(n * 3), K = new Uint16Array(n), light = new Float32Array(n).fill(1); for (let i = 0; i < I.length; i += 3) lean(P, D, K, I[i], I[i + 1], I[i + 2]);
  for (let i = 0; i < n; i++) {
    const kind = M[i * 4 + 2]; if (kind === KIND.GLASS || kind === KIND.LIGHT) continue; const x = i * 3, nx = Q[x], ny = Q[x + 1], nz = Q[x + 2], e = 1 / max(1, K[i]);
    const v = sample(cube, inside((P[x] + D[x] * e - X0) / H + 0.5 + nx * off, NX), inside((P[x + 1] + D[x + 1] * e - Y0) / H + 0.5 + ny * off, NY), inside((P[x + 2] + D[x + 2] * e - Z0) / H + 0.5 + nz * off, NZ), nx, ny, nz); light[i] = least + (1 - least) * min(1, v * 1.06) ** power;
  }
  for (const [a, b] of m.even ?? []) level(P, Q, light, a, b, least); if (apart) { for (let i = 0; i < n; i++) m.col[i * 4 + 3] = Math.round(light[i] * 255); return m; } for (let i = 0; i < n; i++) if (light[i] !== 1) shade(m.col, M, i, light[i]); return m;
}
