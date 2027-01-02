import { hex, shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY } from '../../src/world/assets/landmarks/kit.js';

// Tools for the stone buildings of the Richmond: copies, walls of ashlar laid stone by stone, Ionic and Corinthian orders, balustrades, garlands, carved panels, statues.
// G is a writer (mesh.js). A building is drawn at rest, its middle at 0 and its front along +z; `mirror` lays the left half beside the right one, `settle` turns the whole into its place in the city.
const TAU = Math.PI * 2, H = Math.hypot, cl = (x, a, b) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const once = f => { let v; return () => v ??= f(); };
export const rnd = (a, b = 0, c = 0) => { let n = Math.imul(a + 7, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 29, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---- copies ----
const room = (G, n, m) => { if (G.n + n > G.cap) G.grow(Math.max(G.cap * 2, G.n + n)); if (G.m + m > G.icap) G.growI(Math.max(G.icap * 2, G.m + m)); };
export const tint = (C, k) => { const f = v => Math.min(255, Math.max(0, Math.round(v * k))); return ((C & 0xff000000) | (f(C >>> 16 & 255) << 16) | (f(C >>> 8 & 255) << 8) | f(C & 255)) >>> 0; };
// A pattern T, drawn once at rest, set into G at a point of G's present frame, turned by rot. tone: lighter or darker than the pattern.
export function stamp(G, T, x = 0, y = 0, z = 0, rot = 0, { k = 1, tone = 1, ex = -1 } = {}) {
  room(G, T.n, T.m); const b = G.n, c0 = Math.cos(rot), s0 = Math.sin(rot), C = G.c * c0 - G.s * s0, S = G.s * c0 + G.c * s0, X = G.ox + x * G.c + z * G.s, Y = G.oy + y, Z = G.oz - x * G.s + z * G.c, { P, N, U, K, S: Q, I } = G;
  for (let i = 0, j = b * 3; i < T.n; i++, j += 3) { const p = T.P[i * 3] * k, r = T.P[i * 3 + 2] * k, q = T.N[i], nx = q << 24 >> 24, nz = q << 8 >> 24, n = b + i; P[j] = X + p * C + r * S; P[j + 1] = Y + T.P[i * 3 + 1] * k; P[j + 2] = Z - p * S + r * C; N[n] = ((q & 0xff00ff00) | (Math.round(nx * C + nz * S) & 255) | ((Math.round(nz * C - nx * S) & 255) << 16)) >>> 0; U[n * 2] = T.U[i * 2]; U[n * 2 + 1] = T.U[i * 2 + 1]; K[n] = tone === 1 ? T.K[i] : tint(T.K[i], tone); Q[n] = ex < 0 ? T.S[i] : ((T.S[i] & 0xffffff) | ex << 24) >>> 0; }
  for (let i = 0; i < T.m; i++) I[G.m + i] = T.I[i] + b; G.n += T.n; G.m += T.m; return G;
}
// What was drawn from corner n0 and index m0 on, once more on the other side of x = 0.
export function mirror(G, n0 = 0, m0 = 0) {
  const n1 = G.n, m1 = G.m, d = n1 - n0; room(G, d, m1 - m0); const { P, N, U, K, S, I } = G;
  for (let i = n0; i < n1; i++) { const j = i + d, q = N[i]; P[j * 3] = -P[i * 3]; P[j * 3 + 1] = P[i * 3 + 1]; P[j * 3 + 2] = P[i * 3 + 2]; N[j] = ((q & 0xffffff00) | (-(q << 24 >> 24) & 255)) >>> 0; U[j * 2] = U[i * 2]; U[j * 2 + 1] = U[i * 2 + 1]; K[j] = K[i]; S[j] = ((S[i] & 0xff00ffff) | (((S[i] >>> 16 & 255) + 57 & 255) << 16)) >>> 0; }
  for (let i = m0; i < m1; i += 3) { I[G.m++] = I[i] + d; I[G.m++] = I[i + 2] + d; I[G.m++] = I[i + 1] + d; } G.n = n1 + d; return G;
}
// The mirror image of T goes into another writer G.
export function reflect(T, G) { const b = G.n; stamp(G, T); for (let i = b; i < G.n; i++) { const q = G.N[i]; G.P[i * 3] *= -1; G.N[i] = ((q & 0xffffff00) | (-(q << 24 >> 24) & 255)) >>> 0; } for (let i = G.m - T.m; i < G.m; i += 3) { const k = G.I[i + 1]; G.I[i + 1] = G.I[i + 2]; G.I[i + 2] = k; } return G; }
// From rest to its place: f is a frame (parts.js).
export function settle(G, f) { const c = Math.cos(f.r), s = Math.sin(f.r), [X, Y, Z] = f.w(0, 0, 0), { P, N } = G; for (let i = 0; i < G.n; i++) { const j = i * 3, x = P[j], z = P[j + 2], q = N[i], nx = q << 24 >> 24, nz = q << 8 >> 24; P[j] = X + x * c + z * s; P[j + 1] += Y; P[j + 2] = Z - x * s + z * c; N[i] = ((q & 0xff00ff00) | (Math.round(nx * c + nz * s) & 255) | ((Math.round(nz * c - nx * s) & 255) << 16)) >>> 0; } return G; }
export function settleLines(W, f) { for (let i = 0; i < W.n; i++) for (const M of [W.A, W.B]) { const j = i * 4, [x, y, z] = f.w(M[j], M[j + 1], M[j + 2]); M[j] = x; M[j + 1] = y; M[j + 2] = z; } return W; }

// ---- surfaces ----
// A net of points V(i, j) → [x, y, z], i = 0…m to the right and j = 0…n upward as seen from outside; round and smooth. tone(i, j): how light a corner is, open(i, j): how free it lies, 1 or less in a hollow where dirt stays.
export function net(G, m, n, V, { tone = null, open = null, u = 1, v = 1, flat = false } = {}) {
  const A = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) A.push(V(i, j)); const at = (i, j) => A[cl(j, 0, n) * (m + 1) + cl(i, 0, m)], C = G.C, b = G.n;
  if (flat) { for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { if (tone) G.C = tint(C, tone(i + 0.5, j + 0.5)); G.quad(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j + 1)); } G.C = C; return G; }
  const dir = (i, j) => { const l = at(i - 1, j), r = at(i + 1, j), d = at(i, j - 1), t = at(i, j + 1), ax = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = t[0] - d[0], by = t[1] - d[1], bz = t[2] - d[2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, k = H(x, y, z); return k > 1e-9 ? [x / k, y / k, z / k] : null; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const q = dir(i, j) ?? dir(i, j ? j - 1 : 1) ?? [0, 0, 1], p = at(i, j); if (tone) G.C = tint(C, tone(i, j)); if (open) G.ao = Math.round(127 * open(i, j)); G.v(p[0], p[1], p[2], q[0], q[1], q[2], i * u, j * v); } if (open) G.ao = 127;
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = b + j * (m + 1) + i, c = a + m + 1; G.t(a, a + 1, c + 1); G.t(a, c + 1, c); } G.C = C; return G;
}
// Folded cloth, a wing, a mane as raised work: E: edges from the hem upward (as net counts), each a list of [x, y] from left to right; f folds run across them, z metres before the ground with ridges d high.
export function sheet(G, E, f, z, d, { ground = 0, wave = 0.01 } = {}) { const m = 2 * f, on = (L, t) => { const k = Math.min(L.length - 2, Math.floor(t * (L.length - 1))), q = t * (L.length - 1) - k; return [mix(L[k][0], L[k + 1][0], q), mix(L[k][1], L[k + 1][1], q)]; }; return net(G, m, E.length - 1, (i, j) => { const [x, y] = on(E[j], cl(i / m + (i && i < m ? 0.22 / m * Math.sin(i * 2.1 + j) : 0), 0, 1)); return [x + wave * Math.sin(j * 1.7 + i), y + wave * Math.cos(j * 2.3 + i), i === 0 || i === m || (j === 0 && f > 2) ? ground - 0.004 : ground + z + (i % 2 ? d : -d * 0.8)]; }, { tone: (i, j) => i === 0 || i === m ? 0.72 : i % 2 ? 1.04 : 0.8 }); }
// Upright wall from a to b (left to right from outside) between y0 and y1 with holes [[u0, u1, y0, y1], …] left open. back: metres behind the line.
export function holed(G, a, b, y0, y1, holes = [], { back = 0, foot = 0, u: from = 0, uv: [p, q] = [1, 1] } = {}) {
  const L = H(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, X = u => a[0] + tx * u + tz * back, Z = u => a[1] + tz * u - tx * back, E = [...new Set([0, L, ...holes.flatMap(h => [h[0], h[1]])])].filter(u => u >= 0 && u <= L).sort((a, b) => a - b), put = (u0, u1, y, e) => G.wall(X(u0), Z(u0), X(u1), Z(u1), y, e, (u0 + from) * p, (y - foot) * q, (u1 + from) * p, (e - foot) * q);
  for (let i = 0; i + 1 < E.length; i++) { const u0 = E[i], u1 = E[i + 1]; if (u1 - u0 < 1e-4) continue; let y = y0; for (const h of holes.filter(h => h[0] < u1 - 1e-4 && h[1] > u0 + 1e-4).sort((a, b) => a[2] - b[2])) { if (h[2] > y + 1e-4) put(u0, u1, y, Math.min(h[2], y1)); y = Math.max(y, h[3]); } if (y < y1 - 1e-4) put(u0, u1, y, y1); }
}
// The same wall, its courses counted from the height foot and its stones from u on. Blocks, mortar and the tone of every stone come from the style (src/world/assets/landmarks/fine.js); uv: how much larger than in the style they are.
export const ashlar = (G, a, b, y0, y1, holes = [], { foot = y0, u = 0, uv = [1, 1] } = {}) => holed(G, a, b, y0, y1, holes, { foot, u, uv });
// The four sides of a block with a moulded outline [[half width, y], …] from the bottom, square in plan; hz: half depth if it is not square.
export function squares(G, x, z, prof, { hz = 0, top = false, bottom = false } = {}) { const d = hz ? hz - prof[0][0] : 0; for (let k = 0; k + 1 < prof.length; k++) { const [a, p] = prof[k], [b, q] = prof[k + 1], c = a + d, e = b + d, v = Math.abs(q - p) > 1e-3 ? q : p + Math.abs(b - a); G.quad(x - a, p, z + c, x + a, p, z + c, x + b, q, z + e, x - b, q, z + e, 0, p, 2 * a, v); G.quad(x + a, p, z - c, x - a, p, z - c, x - b, q, z - e, x + b, q, z - e, 0, p, 2 * a, v); G.quad(x + a, p, z + c, x + a, p, z - c, x + b, q, z - e, x + b, q, z + e, 0, p, 2 * c, v); G.quad(x - a, p, z - c, x - a, p, z + c, x - b, q, z + e, x - b, q, z - e, 0, p, 2 * c, v); } if (top) { const [a, p] = prof.at(-1), c = a + d; G.quad(x - a, p, z + c, x + a, p, z + c, x + a, p, z - c, x - a, p, z - c, 0, 0, 2 * a, 2 * c); } if (bottom) { const [a, p] = prof[0], c = a + d; G.quad(x - a, p, z - c, x + a, p, z - c, x + a, p, z + c, x - a, p, z + c, 0, 0, 2 * a, 2 * c); } }

// ---- the Ionic order ----
// Attic base on a square plinth, foot at y = 0; r: radius of the shaft. Its height is 1.13 r.
export function atticBase(G, r, { seg = 16, plinth = 0.43, light = false } = {}) { const p = r * plinth, k = r / 0.3; G.box(-1.5 * r, 0, -1.5 * r, 1.5 * r, p, 1.5 * r, 'b'); G.lathe(0, 0, (light ? [[0.38, 0], [0.412, 0.045], [0.352, 0.095], [0.343, 0.118], [0.374, 0.165], [0.3, 0.262]] : [[0.385, 0], [0.412, 0.03], [0.41, 0.066], [0.364, 0.094], [0.342, 0.11], [0.366, 0.135], [0.375, 0.162], [0.35, 0.189], [0.318, 0.2], [0.3, 0.262]]).map(([a, b]) => [a * k, p + b * k]), seg, { smooth: true }); }
// Smooth shaft from y0 to y1 with entasis: r below, t above.
export const shaft = (G, r, t, y0, y1, seg = 20) => { const h = y1 - y0; G.lathe(0, 0, [[r, y0], [mix(r, t, 0.1), y0 + h * 0.4], [t, y1]], seg, { smooth: true }); };
// Capital with canal and volutes in front and behind and bolsters at the sides, as in the court of the Legion of Honor; close: its scrolls are round from five metres as well, light: with two thirds of the triangles, for a building that has many and is seen from the street (base and baluster have the same). Its top is at y = 0, its faces look along z; r: upper radius of the shaft, which has to reach up to y = -1.02 r.
const SPIRAL = [[0, 0.195], [15, 0.202], [30, 0.197], [45, 0.183], [62, 0.168], [90, 0.15], [135, 0.144], [180, 0.138], [270, 0.127], [360, 0.117], [450, 0.096], [540, 0.08], [630, 0.069], [720, 0.06], [810, 0.05], [900, 0.03]];
const turn = a => { let i = 0; while (i < SPIRAL.length - 2 && SPIRAL[i + 1][0] < a) i++; const [p, q] = SPIRAL[i], [s, t] = SPIRAL[i + 1]; return mix(q, t, cl((a - p) / (s - p), 0, 1)); };
export function ionicCapital(G, r, { close = false, light = false } = {}) {
  const k = r / 0.262, ex = 0.283 * k, ey = -0.24 * k, zf = 0.312 * k, C = G.C, rad = a => a * Math.PI / 180, pt = (a, q, z) => [ex + q * k * Math.sin(rad(a)), ey + q * k * Math.cos(rad(a)), z];
  const T = close ? [0, 15, 30, 45, 62, 80, 98, 116, 134, 153, 172, 191, 210, 230, 250, 270, 291, 312, 334, 357, 381, 406, 432, 459, 487, 516, 546, 577, 609, 643, 680, 725, 830] : light ? [0, 22, 50, 88, 132, 178, 224, 270, 320, 375, 435, 505, 590, 700, 830] : [0, 16, 32, 48, 66, 86, 110, 134, 158, 182, 206, 230, 254, 280, 306, 333, 361, 394, 430, 470, 514, 564, 622, 700, 830], m = T.length - 1, R = q => turn(q), O = close ? 14 : light ? 6 : 8, S = q => q + 360 > 830 ? 0.03 : turn(q + 360), F = q => Math.max(R(q) - 0.014, mix(R(q), S(q), 0.35)), zc = q => zf - 0.006 * k * q / 360;
  const half = () => {
    // face: a raised fillet along the edge, then the hollow down to the next turn inside
    net(G, m, 1, (i, j) => pt(T[i], j ? R(T[i]) : F(T[i]), zc(T[i])), { tone: () => 1.01 });
    net(G, m, 2, (i, j) => { const q = T[i]; return j === 1 ? pt(q, F(q) * 0.46 + S(q) * 0.54, zf - 0.034 * k) : j ? pt(q, F(q), zc(q)) : pt(q, S(q), zc(q + 360)); }, { tone: (i, j) => j === 1 ? 0.86 : 0.97, open: (i, j) => j === 1 ? 0.5 : 0.9 });
    G.C = tint(C, 1.02); const o = G.v(ex, ey, zf + 0.006 * k, 0, 0, 1, 0, 0); for (let i = 0; i <= O; i++) { const a = i / O * TAU; G.v(ex + 0.031 * k * Math.cos(a), ey + 0.031 * k * Math.sin(a), zf - 0.02 * k, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.7, 0, 0); if (i) G.t(o, o + i, o + i + 1); }
    G.C = tint(C, 0.72); G.ao = 60; { const c = G.v(ex, ey, zf - 0.037 * k, 0, 0, 1, 0, 0); for (let i = 0; i <= O; i++) { const a = i / O * TAU; G.v(ex + 0.09 * k * Math.cos(a), ey + 0.09 * k * Math.sin(a), zf - 0.037 * k, 0, 0, 1, 0, 0); if (i) G.t(c, c + i, c + i + 1); } } G.ao = 127; // ground of the innermost turns, or the sky looks through
    // canal over the eggs
    const y0 = -0.045 * k, y1 = -0.123 * k, yf = y0 - 0.014 * k, ym = mix(yf, y1, 0.5), zv = zf - 0.034 * k; G.C = tint(C, 1.01); G.quad(0, yf, zf, ex, yf, zf, ex, y0, zf, 0, y0, zf); net(G, 1, 2, (i, j) => [i * ex, [y1, ym, yf][j], [zf - 0.006 * k, zv, zf][j]], { tone: (i, j) => j === 1 ? 0.86 : 0.97, open: (i, j) => j === 1 ? 0.5 : 0.9 });
    // front half of the bolster; at the face it is as wide as the plate, so that no back of the plate shows from behind, past the shaft
    G.C = C; const A = close ? [0, 26, 52, 80, 110, 140, 172, 204, 236, 270, 306, 345] : light ? [0, 58, 116, 180, 252, 345] : [0, 38, 74, 112, 150, 190, 234, 286, 345], Q = [[1, zf], [0.72, zf * 0.36], [0.8, zf * 0.14], [0.8, 0]]; net(G, A.length - 1, Q.length - 1, (i, j) => pt(A[A.length - 1 - i], Math.min(turn(A[A.length - 1 - i]), j === Q.length - 1 ? 1 : 0.16) * Q[Q.length - 1 - j][0], Q[Q.length - 1 - j][1]), { tone: (i, j) => j === 2 ? 0.82 : 0.96, open: (i, j) => j === 2 ? 0.7 : 1 });
  };
  const n0 = G.n, m0 = G.m; half(); mirror(G, n0, m0);
  // egg and dart, between the volutes only; beads below
  G.C = C; const E = light ? 12 : 16, W = rad(52), rows = [[0.283, -0.228], [0.3, -0.185], [0.306, -0.135]]; net(G, E, 2, (i, j) => { const a = -W + 2 * W * i / E, d = Math.abs(((a / rad(30)) % 1 + 1.5) % 1 - 0.5) * 2, bump = 0.02 * Math.sqrt(Math.max(0, 1 - d * d)) * [0.55, 1, 0.7][j], q = (rows[j][0] + bump) * k; return [q * Math.sin(a), rows[j][1] * k, q * Math.cos(a)]; }, { tone: (i, j) => { const a = -W + 2 * W * i / E, d = Math.abs(((a / rad(30)) % 1 + 1.5) % 1 - 0.5) * 2; return mix(1.02, 0.62, smooth(0.35, 1, d)); }, open: (i, j) => { const a = -W + 2 * W * i / E, d = Math.abs(((a / rad(30)) % 1 + 1.5) % 1 - 0.5) * 2; return mix(0.95, 0.4, smooth(0.35, 1, d)); } });
  const n1 = G.n, m1 = G.m; room(G, n1 - n0, m1 - m0); for (let i = n0; i < n1; i++) { const j = i - n0 + n1, q = G.N[i]; G.P[j * 3] = -G.P[i * 3]; G.P[j * 3 + 1] = G.P[i * 3 + 1]; G.P[j * 3 + 2] = -G.P[i * 3 + 2]; G.N[j] = ((q & 0xff00ff00) | (-(q << 24 >> 24) & 255) | ((-(q << 8 >> 24) & 255) << 16)) >>> 0; G.U[j * 2] = G.U[i * 2]; G.U[j * 2 + 1] = G.U[i * 2 + 1]; G.K[j] = G.K[i]; G.S[j] = G.S[i]; } for (let i = m0; i < m1; i++) G.I[m1 + i - m0] = G.I[i] + n1 - n0; G.n = 2 * n1 - n0; G.m = 2 * m1 - m0; // the back is the front turned round
  G.C = tint(C, 0.68); G.ao = 75; G.box(-0.312 * k, -0.123 * k, 0.045 * k - zf, 0.312 * k, -0.045 * k, zf - 0.045 * k, 't'); G.C = C; G.ao = 127; // the block between canal, bolsters and abacus: without it the sky shines through above the bolsters
  G.lathe(0, 0, [[0.274, -0.27], [0.296, -0.25], [0.28, -0.228]].map(([a, b]) => [a * k, b * k]), light ? 12 : 16, { smooth: true }); squares(G, 0, 0, [[0.318, -0.046], [0.35, -0.014], [0.35, 0]].map(([a, b]) => [a * k, b * k]), { bottom: true }); G.C = C;
}
// What stands for the capital from afar.
export const ionicBlock = (G, r) => { const k = r / 0.262; G.box(-0.4 * k, -0.37 * k, -0.3 * k, 0.4 * k, -0.1 * k, 0.3 * k, 't'); G.box(-0.35 * k, -0.1 * k, -0.312 * k, 0.35 * k, 0, 0.312 * k, 'tb'); };

// ---- balustrades ----
// Baluster h high from y = 0, belly r.
export const baluster = (G, h, r = 0.062, seg = 6, light = false) => { G.lathe(0, 0, light ? [[r * 0.8, 0], [r, h * 0.24], [r * 0.52, h * 0.66], [r * 0.84, h * 0.88], [r * 0.8, h]] : [[r * 0.74, 0], [r * 0.98, h * 0.17], [r * 0.92, h * 0.34], [r * 0.5, h * 0.62], [r * 0.52, h * 0.78], [r * 0.9, h * 0.87], [r * 0.8, h]], seg, { smooth: true }); };

// ---- garlands ----
// Rope of leaves along a line of points [x, y] on the plane z (facing +z): bundles that overlap like tiles, r thick, pitch p; every bundle three ridges.
export function garland(G, L, z, r, p, { flat = 0.8, ends = false } = {}) {
  const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + H(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = D.at(-1), n = Math.max(1, Math.round(T / p)), at = d => { let i = 0; while (i < L.length - 2 && D[i + 1] < d) i++; const t = (d - D[i]) / (D[i + 1] - D[i]), dx = L[i + 1][0] - L[i][0], dy = L[i + 1][1] - L[i][1], l = H(dx, dy); return [mix(L[i][0], L[i + 1][0], t), mix(L[i][1], L[i + 1][1], t), dx / l, dy / l]; }, C = G.C;
  for (let k = 0; k < n; k++) { const d0 = k / n * T, d1 = Math.min(T, (k + 1.12) / n * T), S = [[0, 0.62, 0.72], [0.3, 1, 1], [0.72, 0.92, 1.04], [1, 0.5, 0.8]]; net(G, 6, 3, (i, j) => { const [x, y, tx, ty] = at(mix(d0, d1, S[j][0])), a = Math.PI * (1 - i / 6), q = r * S[j][1] * (i === 1 || i === 3 || i === 5 ? 1 : 0.86); return [x + ty * q * -Math.cos(a) * -1, y - tx * q * Math.cos(a), z + q * flat * Math.sin(a) + 0.002]; }, { tone: (i, j) => (i === 2 || i === 4 ? 0.8 : i === 0 || i === 6 ? 0.6 : 1) * S[j][2] }); } G.C = C;
}

// ---- the Corinthian order ----
// Leaf of acanthus standing at (0, y0) before a bell of radius r0 and bending over at the top: h high, w wide, its tip `out` before its foot. Faces +z; middle rib, three lobes a side.
export function acanthus(G, r0, y0, h, w, out, { m = 4, n = 5, lean = 0.06 } = {}) {
  net(G, m, n, (i, j) => { const t = j / n, s = (i / m - 0.5) * 2, e = Math.abs(s), lobe = 1 - 0.2 * Math.abs(Math.sin(t * Math.PI * 3.2)) * e, W = w / 2 * (0.62 + 0.62 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.72)) * (t > 0.8 ? 1 - (t - 0.8) * 2.6 : 1) * lobe, k = out * 0.52, y = t < 0.62 ? y0 + h * t * 1.28 : y0 + h * (0.794 + 0.206 * Math.sin((t - 0.62) / 0.38 * 2.3) / 0.93), z = r0 + lean * h * t + (t < 0.62 ? 0.12 * out * t : 0.075 * out + k * (1 - Math.cos((t - 0.62) / 0.38 * 2.1))); return [s * W, y, z - e * e * w * 0.13 - (i % 2 && i !== m / 2 ? w * 0.035 : 0) + (i === m / 2 ? w * 0.05 : 0)]; }, { tone: (i, j) => mix(0.7, 1.06, smooth(0, 0.9, j / n)) * (i % 2 && i !== m / 2 ? 0.84 : 1) });
}
// Band w wide and t thick along points [out, y] in the upright plane that looks towards the angle a (0: +z).
export function coil(G, L, w, t, a, { x = 0, z = 0 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), n = L.length, N = L.map((p, i) => { const q = L[Math.max(0, i - 1)], r = L[Math.min(n - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = H(dx, dy) || 1; return [-dy / l, dx / l]; }), P = (i, e, k) => { const u = L[i][0] - N[i][0] * k, y = L[i][1] - N[i][1] * k; return [x + u * s + e * w / 2 * c, y, z + u * c - e * w / 2 * s]; };
  const Q = (a, b, c, d) => t > 0 ? G.quad(...d, ...c, ...b, ...a) : G.quad(...a, ...b, ...c, ...d); // its faces look outward to whichever side it is thick
  for (let i = 0; i + 1 < n; i++) { Q(P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, -1, 0), P(i, -1, 0)); Q(P(i, 1, t), P(i + 1, 1, t), P(i + 1, 1, 0), P(i, 1, 0)); Q(P(i + 1, -1, t), P(i, -1, t), P(i, -1, 0), P(i + 1, -1, 0)); Q(P(i, -1, t), P(i + 1, -1, t), P(i + 1, 1, t), P(i, 1, t)); }
}
// Points of a spiral round (cx, cy) from radius r0 at the angle a0 to r1 at a1 (degrees).
export const spiral = (cx, cy, r0, r1, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (a0 + (a1 - a0) * t) * Math.PI / 180, r = r0 + (r1 - r0) * Math.pow(t, 0.8); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
// Capital with two rows of eight leaves, volutes at the corners, small ones in the middle of the sides and a hollow abacus with a flower. Top at y = 0; r: upper radius of the shaft, h: height. front: leave out what a column standing in a wall hides behind it.
export function corinthianCapital(G, r, h, { front = false } = {}) {
  const C = G.C, X = [G.ox, G.oy, G.oz, G.c, G.s], turn = a => { const c = Math.cos(a), s = Math.sin(a); G.ox = X[0]; G.oz = X[2]; G.c = X[3] * c - X[4] * s; G.s = X[4] * c + X[3] * s; }, back = () => { [G.ox, G.oy, G.oz, G.c, G.s] = X; }, vis = a => !front || Math.cos(a) > -0.2;
  G.C = tint(C, 0.72); G.lathe(0, 0, [[r * 0.99, -h], [r * 1.03, -h * 0.6], [r * 1.2, -h * 0.28], [r * 1.36, -h * 0.13]], 10, { smooth: true }); G.C = C; G.lathe(0, 0, [[r, -h * 1.06], [r * 1.09, -h * 1.035], [r, -h * 1.0]], 14, { smooth: true });
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; if (vis(a)) { turn(a); acanthus(G, r * 1.0, -h, h * 0.4, r * 0.72, r * 0.5); } if (vis(a + TAU / 16)) { turn(a + TAU / 16); acanthus(G, r * 1.03, -h * 0.94, h * 0.62, r * 0.7, r * 0.52); } }
  back(); for (let k = 0; k < 4; k++) { const a = k * TAU / 4; for (const e of [-1, 1]) {
    if (vis(a + e * TAU / 8)) coil(G, [[r * 1.1, -h * 0.5], [r * 1.2, -h * 0.36], [r * 1.38, -h * 0.22], [r * 1.62, -h * 0.155], ...spiral(r * 1.79, -h * 0.262, h * 0.112, h * 0.03, 105, -280, 7)], r * 0.13, r * 0.07, a + e * TAU / 8 - e * 0.09);
    if (!vis(a)) continue; turn(a); const Q = [[r * 0.5, -h * 0.46], [r * 0.42, -h * 0.34], [r * 0.3, -h * 0.25], ...spiral(r * 0.17, -h * 0.245, h * 0.07, h * 0.02, 60, 400, 6)].map(([u, y]) => [e * u, y]), zf = r * 1.27, w = r * 0.075;
    for (let i = 0; i + 1 < Q.length; i++) { const [x0, y0] = e > 0 ? Q[i + 1] : Q[i], [x1, y1] = e > 0 ? Q[i] : Q[i + 1], l = H(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; G.quad(x0 - nx, y0 - ny, zf, x1 - nx, y1 - ny, zf, x1 + nx, y1 + ny, zf, x0 + nx, y0 + ny, zf); G.quad(x0 + nx, y0 + ny, zf, x1 + nx, y1 + ny, zf, x1 + nx, y1 + ny, zf - 0.05, x0 + nx, y0 + ny, zf - 0.05); G.quad(x1 - nx, y1 - ny, zf, x0 - nx, y0 - ny, zf, x0 - nx, y0 - ny, zf - 0.05, x1 - nx, y1 - ny, zf - 0.05); } back(); } }
  // abacus: hollow sides, cut corners, a fillet over a cove
  const ring = (R, f) => { const P = []; for (let k = 0; k < 4; k++) { const c = Math.cos(k * TAU / 4), s = Math.sin(k * TAU / 4); for (let i = 0; i < 5; i++) { const t = (i / 4 - 0.5) * 2, x = t * R * 0.93, z = f + (R - f) * t * t; P.push([x * c + z * s, -x * s + z * c]); } } return P; };
  const A = [[1.5, 1.2, -0.13], [1.56, 1.25, -0.075], [1.64, 1.33, -0.06], [1.64, 1.33, 0]].map(([R, f, y]) => [ring(r * R, r * f), y * h]); for (let i = 0; i + 1 < A.length; i++) G.loft(A[i][0], A[i][1], A[i + 1][0], A[i + 1][1]); G.C = tint(C, 0.7); G.cap2(A[0][0], A[0][1], false); G.C = C;
  for (let k = 0; k < 4; k++) if (vis(k * TAU / 4)) { turn(k * TAU / 4); const z0 = r * 1.3, o = -h * 0.065; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 0.5) / 6 * TAU, c = (i - 0.5) / 6 * TAU, q = r * 0.25, p = r * 0.14; G.quad(0, o, z0 + 0.05, p * Math.cos(c), o + p * Math.sin(c), z0 + 0.03, q * Math.cos(a), o + q * Math.sin(a), z0 + 0.085, p * Math.cos(b), o + p * Math.sin(b), z0 + 0.03); } back(); }
  G.C = C;
}
