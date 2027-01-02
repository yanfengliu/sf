import { STY, plain, shade, ribbon } from '../../src/world/assets/landmarks/kit.js';
import { Geo } from '../../src/world/assets/landmarks/mesh.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';

// What the four parts of the Palace of Fine Arts share: rotunda (fine-arts.js), the two arms of the colonnade (fine-arts-arm.js) and the hall (fine-arts-hall.js).
// Axes: x north along the lagoon, z towards the lagoon, 99.45 degrees; the whole complex is the same left and right of x = 0. Heights above the sea. Measured in the laser scan of 2023 and, where the laser could not look, in a photograph whose camera was solved from the scan (notes.md).
export const TAU = Math.PI * 2, RAD = Math.PI / 180, PAL = frame(-2541.88, -142.31, 99.45 * RAD);
const cos = Math.cos, sin = Math.sin, H = Math.hypot;

// Cast concrete tinted ochre, brick red on the outer shafts of the rotunda. Big blocks: courses 2.1 m high on the piers, half of that on the terraces, 1.04 m in the vaults.
// Sixty years of fog and rain on it: dirt runs down below the cornices (LEDGES: height above the sea, how far down), soot sits in the hollows, dust and lichen on what lies open. What `fine` means says src/world/assets/landmarks/fine.js.
const LEDGES = [37.1, 3.2, 30.0, 3.8, 19.9, 3.0, 9.4, 2.4], UPPER = [37.1, 3.2, 30.0, 3.8, 24.05, 3.0, 19.4, 1.7], AGED = { of: 'stone', pit: 0.3, sand: 0.8, soot: 0.75, grow: 0.7 };
plain('pfaWall', 'stone', { joint: [2.55, 2.1, 0.02, 0.42], weather: [0.3, 0.38, 0.2, 0.75], more: [0, 0.12, 0, 0.62, ...LEDGES], fine: { ...AGED, mortar: 0.05, chip: 0.25, foot: [3.0, 1.1] } });
plain('pfaBase', 'stone', { joint: [1.9, 1.05, 0.018, 0.42], weather: [0.32, 0.6, 0.24, 0.75], more: [0, 0.13, 0, 0.7, ...LEDGES], fine: { ...AGED, soot: 0.85, grow: 0.85, lichen: 0.2, mortar: 0.05, chip: 0.4, foot: [2.9, 1.5] } });
plain('pfaVault', 'stone', { joint: [1.1, 1.04, 0.014, 0.34], weather: [0.28, 0.1, 0.16, 0.6], more: [0, 0.06, 0, 0], fine: { ...AGED, soot: 0.3, grow: 0.3 } });
plain('pfaCast', 'stone', { weather: [0.26, 0.34, 0.2, 0.75], more: [0, 0, 0, 0.6, ...UPPER], fine: { ...AGED, soot: 0.9, grow: 0.75 } });
plain('pfaCarved', 'stone', { weather: [0.26, 0.2, 0.26, 0.75], more: [0, 0, 0, 0.35, ...UPPER], fine: { ...AGED, soot: 0.95, grow: 0.9 } });
plain('pfaShaft', 'stone', { joint: [0, 2.75, 0.016, 0.36], weather: [0.34, 0.36, 0.18, 0.75], more: [0, 0.05, 0, 0.42, 25.0, 3.0, 17.6, 2.4], fine: { ...AGED, soot: 0.4, grow: 0.5, foot: [3.0, 1.3] } });
plain('pfaDome', 'stone', { joint: [1, 0, 0.010, 0.16], weather: [0.16, 0.28, 0.1, 0.2], fine: { ...AGED, pit: 0.2, soot: 0.3, grow: 0.5 } });
export const C = { wall: 0xb58d60, cast: 0xb68b5c, light: 0xbf9a6c, dark: 0x7b5c3a, base: 0xab865a, red: 0x9a5637, leaf: 0xb8925f, dome: 0xefe6d2, box: 0xb29d7f, flash: 0xc9c3b2, panel: 0xe2d2ae, rib: 0xc08a48, stucco: 0xc2a27c, soil: 0x4d4632 };
export const S = STY;

// ---- small things that repeat ----
export const blank = () => new Geo(1 << 10);
// Writes a ready piece T (made in a writer at rest) at the present place of G; k: size.
export function stamp(G, T, k = 1) {
  const b = G.n, keep = [G.C, G.Y, G.ao]; for (let i = 0; i < T.n; i++) { const N = T.N[i], j = i * 3; G.C = T.K[i]; G.Y = T.S[i]; G.ao = N >>> 24; G.v(T.P[j] * k, T.P[j + 1] * k, T.P[j + 2] * k, (N << 24 >> 24) / 127, (N << 16 >> 24) / 127, (N << 8 >> 24) / 127, T.U[i * 2] * k, T.U[i * 2 + 1] * k); }
  for (let i = 0; i < T.m; i += 3) G.t(b + T.I[i], b + T.I[i + 1], b + T.I[i + 2]); [G.C, G.Y, G.ao] = keep; return G;
}
// The same, but its x axis follows a line of points [x, z] in the present frame: at(u) from track().
export function track(P, closed = false) {
  const n = P.length, m = n - (closed ? 0 : 1), D = [0]; for (let i = 0; i < m; i++) D.push(D[i] + H(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1]));
  const at = u => { let i = 0; while (i < m - 1 && u > D[i + 1]) i++; const a = P[i], b = P[(i + 1) % n], l = D[i + 1] - D[i] || 1, t = (u - D[i]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }; at.total = D[m]; return at;
}
export function follow(G, T, at, u0 = 0, out = 0) { // T drawn along x, upright in y, standing out along z
  const b = G.n, keep = [G.C, G.Y, G.ao]; for (let i = 0; i < T.n; i++) { const N = T.N[i], j = i * 3, [px, pz, tx, tz] = at(u0 + T.P[j]), z = out + T.P[j + 2], nx = (N << 24 >> 24) / 127, nz = (N << 8 >> 24) / 127; G.C = T.K[i]; G.Y = T.S[i]; G.ao = N >>> 24; G.v(px - tz * z, T.P[j + 1], pz + tx * z, nx * tx - nz * tz, (N << 16 >> 24) / 127, nx * tz + nz * tx, T.U[i * 2], T.U[i * 2 + 1]); }
  for (let i = 0; i < T.m; i += 3) G.t(b + T.I[i], b + T.I[i + 1], b + T.I[i + 2]); [G.C, G.Y, G.ao] = keep;
}
// Row of one small piece along a line, `gap` apart, centred on every straight stretch.
export function row(G, T, P, y, gap, { out = 0, ends = 0, closed = false } = {}) {
  const n = P.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % n], l = H(b[0] - a[0], b[1] - a[1]), k = Math.round((l - ends * 2) / gap); if (k < 1) continue; const st = (l - ends * 2) / k, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, at = u => [a[0] + tx * u, a[1] + tz * u, tx, tz]; for (let j = 0; j < k; j++) put(G, T, a[0] + tx * (ends + (j + 0.5) * st) - tz * out, y, a[1] + tz * (ends + (j + 0.5) * st) + tx * out, tx, tz); }
}
// One piece at a point of the present frame, its x axis along (tx, tz).
export function put(G, T, x, y, z, tx = 1, tz = 0, k = 1) {
  const b = G.n, keep = [G.C, G.Y, G.ao]; for (let i = 0; i < T.n; i++) { const N = T.N[i], j = i * 3, p = T.P[j] * k, q = T.P[j + 2] * k, nx = (N << 24 >> 24) / 127, nz = (N << 8 >> 24) / 127; G.C = T.K[i]; G.Y = T.S[i]; G.ao = N >>> 24; G.v(x + p * tx - q * tz, y + T.P[j + 1] * k, z + p * tz + q * tx, nx * tx - nz * tz, (N << 16 >> 24) / 127, nx * tz + nz * tx, T.U[i * 2], T.U[i * 2 + 1]); }
  for (let i = 0; i < T.m; i += 3) G.t(b + T.I[i], b + T.I[i + 1], b + T.I[i + 2]); [G.C, G.Y, G.ao] = keep;
}
// The same standing on an arc in the plane z: centre (cx, cy), at angle a, feet towards the middle.
export function onArc(G, T, cx, cy, r, a, z, k = 1) {
  const b = G.n, c = sin(a), s = cos(a), keep = [G.C, G.Y, G.ao]; for (let i = 0; i < T.n; i++) { const N = T.N[i], j = i * 3, p = T.P[j] * k, q = r + T.P[j + 1] * k, nx = (N << 24 >> 24) / 127, ny = (N << 16 >> 24) / 127; G.C = T.K[i]; G.Y = T.S[i]; G.ao = N >>> 24; G.v(cx + p * c + q * s, cy - p * s + q * c, z + T.P[j + 2] * k, nx * c + ny * s, -nx * s + ny * c, (N << 8 >> 24) / 127, T.U[i * 2], T.U[i * 2 + 1]); }
  for (let i = 0; i < T.m; i += 3) G.t(b + T.I[i], b + T.I[i + 1], b + T.I[i + 2]); [G.C, G.Y, G.ao] = keep;
}
// Cushion facing +z: half axes a, b, height h over the plane z.
export function pillow(G, x, y, z, a, b, h, n = 8, turn = 0) {
  const o = G.v(x, y, z + h, 0, 0, 1, x, y), c = cos(turn), s = sin(turn); for (let i = 0; i <= n; i++) { const t = i / n * TAU, p = a * cos(t), q = b * sin(t), nx = cos(t) / a, ny = sin(t) / b, l = H(nx, ny) || 1, f = 0.86; G.v(x + p * c - q * s, y + p * s + q * c, z, (nx * c - ny * s) / l * f, (nx * s + ny * c) / l * f, 0.51, x + p, y + q); if (i) G.t(o, o + i, o + i + 1); }
}
const once = f => { let v; return () => v ??= f(); };
// Egg and dart, bead and reel, fan of leaves, square block: all look along +z, feet at y = 0.
export const eggs = (w, h, d, col) => { const T = blank(); T.use(col, { sty: S.pfaCarved, rough: 0.9 }); pillow(T, 0, h * 0.52, 0, w * 0.34, h * 0.46, d, 7); T.use(shade(col, 0.8), { sty: S.pfaCarved }); T.quad(w * 0.42, 0, 0.01, w * 0.58, 0, 0.01, w * 0.52, h * 0.95, d * 0.55, w * 0.48, h * 0.95, d * 0.55); return T; };
export const bead = (w, h, d, col) => { const T = blank(); T.use(col, { sty: S.pfaCarved, rough: 0.9 }); pillow(T, 0, h / 2, 0, w / 2, h / 2, d, 5); return T; };
export const palmette = (w, h, d, col) => { const T = blank(); T.use(col, { sty: S.pfaCarved, rough: 0.9 }); for (let i = -2; i <= 2; i++) { const a = i * 0.5, l = h * (0.82 - Math.abs(i) * 0.13); pillow(T, sin(a) * l * 0.56, h * 0.16 + cos(a) * l * 0.5, 0, w * 0.075, l * 0.46, d * (1 - Math.abs(i) * 0.12), 4, -a); } for (const s of [-1, 1]) pillow(T, s * w * 0.3, h * 0.13, 0, w * 0.16, h * 0.12, d * 0.8, 5); return T; };
export const rosette = (r, d, col, n = 6) => { const T = blank(); T.use(col, { sty: S.pfaCarved, rough: 0.9 }); for (let i = 0; i < n; i++) { const a = i / n * TAU; pillow(T, cos(a) * r * 0.58, sin(a) * r * 0.58, 0, r * 0.42, r * 0.27, d, 5, a); } pillow(T, 0, 0, d * 0.4, r * 0.24, r * 0.24, d * 0.9, 6); return T; };
export const block = (w, h, d, col, lip = 0.05) => { const T = blank(); T.use(col, { sty: S.pfaCast, rough: 0.9 }); T.box(-w / 2, 0, 0, w / 2, h, d, 'kt'); if (lip) { T.box(-w / 2 - lip, h - lip * 1.6, 0, w / 2 + lip, h, d + lip, 'kt'); } return T; };

// Greek key: one unit from 0 to w, feet at 0, h high, standing d out of the wall. Its line t wide.
export function keyUnit(w, h, d, col, t = h * 0.13, side = true) {
  const T = blank(), a = t / 2; T.use(col, { sty: S.pfaCast, rough: 0.9 }); const x = [0, w * 0.17, w * 0.34, w * 0.5, w * 0.66, w * 0.83, w], y0 = a, y1 = h - a, P = [[x[0], y0], [x[2] * 0.5, y0], [x[2] * 0.5, y1], [w * 0.86, y1], [w * 0.86, y0 + (y1 - y0) * 0.3], [w * 0.42, y0 + (y1 - y0) * 0.3], [w * 0.42, y0 + (y1 - y0) * 0.64], [w * 0.62, y0 + (y1 - y0) * 0.64]]; ribbon(T, P, t, d, side ? d : 0);
  ribbon(T, [[w * 0.86 + 0, y0], [w, y0]], t, d, side ? d : 0); ribbon(T, [[w * 0.3, y0], [w * 0.86, y0]], t, d, 0); return T;
}
// Band of keys along a line of points, from height y0, h high; every `every` units a square with a rosette, as on the terraces.
export function keys(G, P, y0, h, w, d, col, { every = 0, ends = 0.25, out = 0, side = true, t = h * 0.13 } = {}) {
  const at = track(P), L = at.total - ends * 2, n = Math.max(1, Math.round(L / w)), st = L / n, U = keyUnit(st, h, d, col, t, side), Q = every ? blank() : null; if (Q) { Q.use(col, { sty: S.pfaCast, rough: 0.9 }); ribbon(Q, [[t / 2, t / 2], [st - t / 2, t / 2], [st - t / 2, h - t / 2], [t / 2, h - t / 2]], t * 0.7, d, d, { closed: true }); const R = rosette(h * 0.3, d * 1.1, col, 8); for (let i = 0; i < R.n; i++) { R.P[i * 3] += st / 2; R.P[i * 3 + 1] += h / 2; } stamp(Q, R); }
  const lift = T => { for (let i = 0; i < T.n; i++) T.P[i * 3 + 1] += y0; }; lift(U); if (Q) lift(Q); for (let i = 0; i < n; i++) follow(G, Q && i % every === (every >> 1) ? Q : U, at, ends + i * st, out);
}

// ---- columns ----
const lit = (c, k) => { const f = s => Math.min(255, Math.round((c >>> s & 255) * k)) << s; return ((c & 0xff000000) | f(0) | f(8) | f(16)) >>> 0; }; // a packed colour, k times as light
// Shaft at the writer's origin with n real flutes that run out round at both ends; entasis from a third of its height.
export function fluted(G, y0, y1, r0, r1, { n = 24, deep = 0.085, end = 0.24, from = 0, to = n, mid = 1 } = {}) {
  const h = y1 - y0, Y = [y0, y0 + end]; for (let i = 1; i <= mid; i++) Y.push(y0 + end + (h - 2 * end) * i / (mid + 1)); Y.push(y1 - end, y1); const R = y => { const t = Math.max(0, (y - y0) / h - 0.3) / 0.7; return r0 - (r0 - r1) * t ** 1.4; }, p = TAU / n, f = 0.24, o = G.n, W = (to - from) * 6, ao = G.ao, body = G.C, edge = lit(body, 1.13); // the edges between the flutes are rubbed pale by the weather
  Y.forEach((y, l) => { const r = R(y), d = l === 0 || l === Y.length - 1 ? 0 : deep * r; for (let i = from; i < to; i++) for (let k = 0; k < 6; k++) { const t = k < 2 ? 0 : (k - 2) / 3, a = i * p + (k === 0 ? 0 : k === 1 ? p * f : p * (f + (1 - f) * t)), q = r - d * sin(Math.PI * t), dq = k < 2 ? 0 : -d * Math.PI * cos(Math.PI * t), da = q * p * (1 - f), m = H(da, dq) || 1, c = cos(a), s = -sin(a), nr = da / m, nt = -dq / m; G.ao = Math.round(ao * (1 - 0.42 * sin(Math.PI * t) * (d ? 1 : 0))); G.C = k < 2 ? edge : body; G.v(q * c, y, q * s, nr * c + nt * s, 0, nr * s - nt * c, a * r, y); } });
  G.ao = ao; G.C = body; for (let l = 0; l + 1 < Y.length; l++) for (let i = 0; i < to - from; i++) for (const k of [0, 2, 3, 4]) { const a = o + l * W + i * 6 + k; G.t(a, a + 1, a + W + 1); G.t(a, a + W + 1, a + W); }
}
// Flat pilaster face in the plane z from x0 to x1 with n flutes cut into it.
export function flutedFace(G, x0, x1, y0, y1, z, n, { deep = 0.07, edge = 0.13, end = 0.2 } = {}) {
  const w = (x1 - x0 - edge * 2) / n, f = 0.3, ao = G.ao, X = [[x0, 0, 0, 0]]; for (let i = 0; i < n; i++) { const a = x0 + edge + i * w + w * f / 2, b = a + w * (1 - f); X.push([a, 0, 0, 0]); for (let k = 0; k <= 3; k++) { const t = k / 3; X.push([a + (b - a) * t, sin(Math.PI * t), cos(Math.PI * t) * Math.PI / (b - a), 1]); } X.push([b, 0, 0, 0]); } X.push([x1, 0, 0, 0]);
  const Y = [y0, y0 + end, y1 - end, y1], o = G.n, W = X.length; Y.forEach((y, l) => { const d = l === 0 || l === 3 ? 0 : deep; for (const [x, s, g] of X) { const m = H(1, g * d); G.ao = Math.round(ao * (1 - 0.4 * s * (d ? 1 : 0))); G.v(x, y, z - d * s, g * d / m, 0, 1 / m, x, y); } }); G.ao = ao;
  for (let l = 0; l < 3; l++) for (let i = 0; i + 1 < W; i++) { if (X[i + 1][0] - X[i][0] < 1e-5) continue; const a = o + l * W + i; G.t(a, a + 1, a + W + 1); G.t(a, a + W + 1, a + W); }
}
// Attic base: two round mouldings with a hollow between them, r the shaft over it.
export const baseline = (r, y, h) => [[r * 1.62, y], [r * 1.7, y + h * 0.1], [r * 1.72, y + h * 0.22], [r * 1.66, y + h * 0.36], [r * 1.5, y + h * 0.4], [r * 1.34, y + h * 0.48], [r * 1.3, y + h * 0.56], [r * 1.38, y + h * 0.6], [r * 1.42, y + h * 0.7], [r * 1.36, y + h * 0.82], [r * 1.18, y + h * 0.86], [r * 1.1, y + h * 0.93], [r * 1.0, y + h]];

// Acanthus leaf on a bell: root at radius r0 and height y0 at angle a, w wide, tip curling out to r1 at height y1.
function leaf(G, a, w, r0, y0, r1, y1, bell, lean = false) {
  const V = lean ? [0, 0.6, 1, 0.98] : [0, 0.42, 0.8, 1, 0.98], K = lean ? [0, 0.08, 0.86, 1] : [0, 0, 0.34, 0.86, 1], half = lean ? [0.7, 1, 0.76, 0.4] : [0.66, 1, 0.95, 0.72, 0.4], N = lean ? 2 : 4, M = V.length, c = cos(a), s = sin(a), o = G.n, ao = G.ao, ring = V.map((v, j) => { const y = j === M - 1 ? y1 - (y1 - y0) * 0.17 : y0 + (y1 - y0) * v, b = bell(Math.min(y, y1 - (y1 - y0) * 0.04)); return { y, out: K[j] ? b + (r1 - b) * K[j] : b + 0.05 + 0.05 * v, half: w / 2 * half[j] }; });
  for (let j = 0; j < M; j++) for (let i = 0; i <= N; i++) { const { y, out, half } = ring[j], u = i / N * 2 - 1, lobe = lean ? 1 : (i & 1) ? 1.05 : i === 2 ? 1.0 : 0.9, r = out - 0.09 * u * u + (u === 0 ? 0.045 : 0), q = u * half * lobe, dn = ring[Math.min(M - 1, j + 1)], up = ring[Math.max(0, j - 1)], ty = dn.y - up.y, tr = dn.out - up.out, m = H(ty, tr) || 1; const nr = ty / m, ny = -tr / m, nt = u * 0.5 + (!lean && (i & 1) ? (u > 0 ? -0.34 : 0.34) : 0), l = H(nr, ny, nt); G.ao = Math.round(ao * (0.5 + 0.5 * V[Math.min(j, 3)]) * (!lean && i & 1 ? 0.82 : 1)); G.v(r * s + q * c, y, r * c - q * s, (nr * s + nt * c) / l, ny / l, (nr * c - nt * s) / l, q, y); }
  G.ao = ao; for (let j = 0; j < M - 1; j++) for (let i = 0; i < N; i++) { const p = o + j * (N + 1) + i; G.t(p, p + 1, p + N + 2); G.t(p, p + N + 2, p + N + 1); }
}
// Spiral scroll in the plane z of the writer, eye at (cx, cy), wound `turns` times inwards from radius r; dir 1: its band comes from the left over the top. Stands d out.
export function scroll(G, cx, cy, r, z, d, { turns = 1.4, dir = 1, seg = 8, w = 0.3, stem = null, plate = true } = {}) {
  const n = Math.round(turns * seg), P = [], R = t => r * (1 - 0.84 * t ** 0.8); for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI / 2 - dir * t * turns * TAU, q = R(t), b = Math.max(0.03 * r, w * r * (1 - 0.6 * t)); P.push([cx + q * cos(a), cy + q * sin(a), cx + (q - b) * cos(a), cy + (q - b) * sin(a)]); } if (stem) for (const s of stem) P.unshift(s);
  for (let i = 0; i + 1 < P.length; i++) { const A = P[i], B = P[i + 1], [p, q] = dir > 0 ? [A, B] : [B, A]; G.quad(p[2], p[3], z + d, q[2], q[3], z + d, q[0], q[1], z + d, p[0], p[1], z + d); G.quad(q[0], q[1], z, p[0], p[1], z, p[0], p[1], z + d, q[0], q[1], z + d); if (i < P.length * 0.5) G.quad(p[2], p[3], z + d * 0.3, q[2], q[3], z + d * 0.3, q[2], q[3], z + d, p[2], p[3], z + d); }
  if (plate) { const ao = G.ao; G.ao = Math.round(ao * 0.6); const o = G.v(cx, cy, z + d * 0.45, 0, 0, 1, cx, cy); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; G.v(cx + cos(a) * r * 0.92, cy + sin(a) * r * 0.92, z + d * 0.3, 0, 0, 1, cx, cy); if (i) G.t(o, o + i, o + i + 1); } G.ao = ao; }
  pillow(G, cx, cy, z + d * 0.55, r * 0.17, r * 0.17, d * 0.7, 5);
}
// The Palace's own Corinthian capital: two rings of leaves, scrolls under the corners, a winged woman (or a shell) in the middle of each side, a hollow-sided slab on top. r: shaft under it, h: height, reach: half diagonal of the slab. sides: which of the four are made (0 front, 1 right, 2 back, 3 left); genius: template of the woman, drawn at rest in front of side 0.
export function capital({ r, h, reach, col = C.leaf, sides = [0, 1, 2, 3], genius = null, lean = false }) {
  const T = blank(), bell = y => { const t = y / h; return t < 0.35 ? r * 0.97 : r * (0.97 + 0.62 * ((t - 0.35) / 0.65) ** 1.8); }, F = { sty: S.pfaCarved, rough: 0.88 }, top = h * 0.85, all = sides.length === 4, seen = a => all || cos(a) > -0.75, lathe = (P, k) => T.lathe(0, 0, P, k, { smooth: true, ...(all ? {} : { a0: -0.75 * Math.PI, a1: 0.75 * Math.PI }) });
  T.use(shade(col, 0.74), { ...F, ao: 0.75 }); lathe([0.03, 0.45, 0.7, 0.86].map(t => [bell(t * h), t * h]), all ? lean ? 8 : 12 : 9); T.use(col, F); lathe([[r, -0.03], [r * 1.1, 0], [r * 1.1, h * 0.05], [r, h * 0.06]], all && !lean ? 16 : 12);
  for (let i = 0; i < 8; i++) if (seen(i * TAU / 8)) leaf(T, i * TAU / 8, r * 0.72, bell(0), h * 0.055, r * 1.5, h * 0.41, bell, lean); T.use(shade(col, 1.03), F); const mid = r * 0.8, corner = new Set(); for (const i of sides) { leaf(T, i * TAU / 4, mid * 0.86, bell(h * 0.2), h * 0.24, r * 1.62, h * 0.55, bell, lean); corner.add(i); corner.add((i + 3) % 4); } for (const i of corner) leaf(T, (i + 0.5) * TAU / 4, mid * 1.08, bell(h * 0.2), h * 0.22, reach * 0.8, h * 0.62, bell, lean);
  // scrolls: a pair at every corner, each on the plane that runs from the middle of its side out to the corner
  const e = reach * Math.SQRT1_2, cut = reach * 0.105, q = r * 0.42; T.use(col, F); for (const i of sides) { const a = i * TAU / 4, c = cos(a), s = sin(a), X = (x, z) => [x * c + z * s, -x * s + z * c]; for (const m of [-1, 1]) { const px = r * 0.42 * m, pz = bell(top * 0.8) * 0.98, dx = (e - cut * 0.3) * m - px, dz = e * 0.985 - pz, l = H(dx, dz), t = Math.atan2(-dz / l * m, dx / l * m), [wx, wz] = X(px, pz), cx = m * (l - q * 1.02), cy = top - q * 1.02; T.at(wx, 0, wz, a + t); scroll(T, cx, cy, q, -0.02, r * 0.17, { dir: m, w: 0.34, turns: lean ? 1.2 : 1.4, seg: lean ? 6 : 8, stem: [[cx - m * q * 0.9, top, cx - m * q * 0.9, top - q * 0.34], [cx - m * q * 1.9, top - q * 0.7, cx - m * q * 1.55, top - q * 0.96], [cx - m * q * 2.35, top - q * 2.3, cx - m * q * 1.95, top - q * 2.3]] }); } T.at(); }
  for (const i of sides) { T.at(0, 0, 0, i * TAU / 4); if (genius) stamp(T, genius); else { T.use(shade(col, 1.05), F); for (let k = -2; k <= 2; k++) pillow(T, sin(k * 0.42) * r * 0.32, h * 0.7 + cos(k * 0.42) * r * 0.3, r * 1.36 - Math.abs(k) * 0.02, r * 0.1, r * 0.34, r * 0.14, 4, -k * 0.42); pillow(T, 0, h * 0.66, r * 1.36, r * 0.2, r * 0.12, r * 0.16, 5); } T.at(); }
  // the slab with hollow sides and cut corners
  const hollow = reach * 0.655, n = lean ? 3 : 4, out = o => { const L = []; for (const i of [0, 1, 2, 3]) { const a = i * TAU / 4, c = cos(a), s = sin(a); for (let k = 0; k <= n; k++) { const u = k / n * 2 - 1, x = u * (e - cut * 0.7 + o * 0.6), z = hollow + (e + cut * 0.7 - hollow) * u * u + o; L.push([x * c + z * s, -x * s + z * c]); } } return L; }, lv = [[-0.16 * r, top], [-0.03 * r, top + h * 0.05], [0.05 * r, top + h * 0.09], [0.05 * r, h]], m = (n + 1) * 4, back = k => !all && k >= (n + 1) * 2 && k < (n + 1) * 3 - 1;
  T.use(shade(col, 1.04), F); for (let j = 0; j + 1 < lv.length; j++) { const A = out(lv[j][0]), B = out(lv[j + 1][0]); for (let k = 0; k < m; k++) { const b = (k + 1) % m; if (!back(k)) T.quad(A[k][0], lv[j][1], A[k][1], A[b][0], lv[j][1], A[b][1], B[b][0], lv[j + 1][1], B[b][1], B[k][0], lv[j + 1][1], B[k][1], 0, lv[j][1], 0.4, lv[j + 1][1] + 0.01); } }
  T.use(C.flash, { sty: S.pfaCast, rough: 0.7 }); T.cap2(out(lv.at(-1)[0]), h); T.use(shade(col, 0.6), F); T.cap2(out(lv[0][0]), top, false); return T;
}
// The same from afar: bell, slab, eight blobs for scrolls and leaves.
export function plainCapital({ r, h, reach, col = C.leaf, seg = 8, half = false }) {
  const T = blank(), e = reach * Math.SQRT1_2, o = half ? { a0: 0, a1: Math.PI } : {}; T.use(shade(col, 0.8), { sty: S.pfaCarved, rough: 0.9 }); T.lathe(0, 0, [[r, 0], [r * 1.36, h * 0.22], [r * 1.2, h * 0.44], [r * 1.5, h * 0.6], [r * 1.62, h * 0.84]], half ? seg / 2 | 0 : seg, { smooth: true, ...o }); T.use(shade(col, 0.96), { sty: S.pfaCarved }); T.box(-e * 0.96, h * 0.85, half ? 0 : -e * 0.96, e * 0.96, h, e * 0.96, ''); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!half || z > 0) T.cbox(x * e * 0.84, h * 0.69, z * e * 0.84, r * 0.42, h * 0.32, r * 0.42, 't'); return T;
}
// Flat capital over a pilaster w wide standing in front of the plane z = 0 of its template: leaves, two scrolls, a shell, the slab.
export function flatCapital(w, h, out, { col = C.leaf, plainer = false } = {}) {
  const T = blank(), F = { sty: S.pfaCarved, rough: 0.88 }, e = w / 2, wide = e + out, bell = y => 0.05 + 0.34 * out * Math.max(0, y / h - 0.35); T.use(shade(col, 0.76), { ...F, ao: 0.8 }); T.quad(-e, 0, 0.05, e, 0, 0.05, e * 1.12, h * 0.86, out * 0.5, -e * 1.12, h * 0.86, out * 0.5); for (const s of [-1, 1]) { const A = [s * e, 0, 0.05], B = [s * e, 0, -0.1], D = [s * e * 1.12, h * 0.86, -0.1], E = [s * e * 1.12, h * 0.86, out * 0.5]; s > 0 ? T.quad(...A, ...B, ...D, ...E) : T.quad(...B, ...A, ...E, ...D); }
  T.use(col, F); T.box(-e - 0.05, -0.03, 0, e + 0.05, h * 0.055, 0.1, 'k'); if (!plainer) { const n = Math.max(2, Math.round(w / 0.47)), st = w / n, flat = (x, ww, y0, y1, o) => { const keep = [T.ox, T.oz]; T.at(x, 0, -10); leaf(T, 0, ww, 10, y0, 10 + o, y1, y => 10 + bell(y)); T.at(...[0, 0, 0]); T.ox = keep[0]; T.oz = keep[1]; }; for (let i = 0; i < n; i++) flat(-e + (i + 0.5) * st, st * 1.05, h * 0.055, h * 0.42, out * 0.62); for (let i = 0; i <= n; i += 1) if (n < 4 || i !== n / 2) flat(-e + i * st, st * 0.95, h * 0.2, h * 0.6, out * 0.85); T.use(shade(col, 1.03), F); const q = Math.min(0.36, w * 0.24); for (const s of [-1, 1]) scroll(T, s * (wide - q * 1.02), h * 0.85 - q * 1.03, q, out * 0.62, 0.14, { dir: s, w: 0.34, stem: [[s * (wide - q * 1.02) - s * q * 0.9, h * 0.85, s * (wide - q * 1.02) - s * q * 0.9, h * 0.85 - q * 0.34], [s * (wide - q * 2.9), h * 0.8, s * (wide - q * 2.6), h * 0.74]] }); for (let k = -2; k <= 2; k++) pillow(T, sin(k * 0.45) * 0.2, h * 0.7 + cos(k * 0.45) * 0.17, out * 0.62, 0.06, 0.2, 0.1, 4, -k * 0.45); }
  else for (const s of [-1, 1]) T.cbox(s * wide * 0.8, h * 0.7, out * 0.45, wide * 0.42, h * 0.3, out * 0.7, 'k');
  T.use(shade(col, 1.04), F); T.box(-wide * 0.93, h * 0.85, -0.05, wide * 0.93, h * 0.92, out * 0.88, 'kt'); T.box(-wide, h * 0.92, -0.05, wide, h, out, 'k'); return T;
}

// ---- urns ----
// The big fluted jars beside the entrances: foot, ribbed body, smooth band with little figures, ribbed shoulder, lid, two handles like swans' necks. 1 = height without the lid's knob.
export const urn = once(() => {
  const T = blank(), F = { sty: S.pfaCarved, rough: 0.9 }, N = 40, zone = (P, n, ribs) => { const o = T.n, W = n + 1; P.forEach(([r, y], j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], ty = b[1] - a[1], tr = b[0] - a[0], l = H(ty, tr) || 1; for (let i = 0; i <= n; i++) { const t = -i / n * TAU, dip = ribs && i & 1, q = r * (dip ? 0.935 : 1); T.ao = dip ? 92 : 127; /* a little soot, not black stripes */ T.v(q * cos(t), y, q * sin(t), ty / l * cos(t), -tr / l, ty / l * sin(t), i / n * TAU * r, y); } }); T.ao = 127; for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) { const a = o + j * W + i; if (P[j][0] > 1e-4) T.t(a, a + 1, a + W + 1); if (P[j + 1][0] > 1e-4) T.t(a, a + W + 1, a + W); } };
  T.use(C.light, F); zone([[0.135, 0], [0.135, 0.035], [0.064, 0.085], [0.1, 0.135]], 13); zone([[0.1, 0.135], [0.19, 0.24], [0.258, 0.4], [0.272, 0.5]], N, true); zone([[0.272, 0.5], [0.281, 0.505], [0.281, 0.52], [0.27, 0.526], [0.27, 0.66], [0.281, 0.665], [0.27, 0.685]], 16); zone([[0.268, 0.685], [0.238, 0.755], [0.185, 0.825]], N, true); zone([[0.185, 0.825], [0.115, 0.87], [0.15, 0.9], [0.145, 0.915], [0.05, 0.965], [0.028, 0.98], [0.04, 1.0], [0, 1.035]], 12);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = blank(); b.use(C.light, F); pillow(b, 0, 0.594, 0, 0.022 + 0.012 * (i % 3), 0.05 + 0.008 * (i % 2), 0.024, 4, (i % 5 - 2) * 0.15); put(T, b, 0.268 * sin(a), 0, 0.268 * cos(a), cos(a), -sin(a)); }
  for (const s of [-1, 1]) { const L = [[0.25, 0.7], [0.29, 0.77], [0.28, 0.84], [0.228, 0.872], [0.225, 0.825]]; for (let i = 0; i + 1 < L.length; i++) T.tube(s * L[i][0], L[i][1], 0, s * L[i + 1][0], L[i + 1][1], 0, 0.024 - i * 0.002, 0.022 - i * 0.002, 4); } return T;
});
// Rounder jars on the attic with high square handles.
export const jar = once(() => { const T = blank(), F = { sty: S.pfaCarved, rough: 0.9 }; T.use(C.light, F); T.lathe(0, 0, [[0.19, 0], [0.19, 0.03], [0.1, 0.09], [0.22, 0.2], [0.3, 0.33], [0.322, 0.45], [0.336, 0.465], [0.336, 0.49], [0.316, 0.51], [0.3, 0.6], [0.19, 0.72], [0.23, 0.75], [0.225, 0.79], [0.06, 0.88], [0.07, 0.95], [0, 1.0]], 14, { smooth: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = blank(); b.use(C.light, F); pillow(b, 0, 0.555, 0, 0.03, 0.045, 0.02, 4); put(T, b, 0.306 * sin(a), 0, 0.306 * cos(a), cos(a), -sin(a)); } for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[0.25, 0.66, 0.33, 0.76], [0.33, 0.76, 0.31, 0.88], [0.31, 0.88, 0.2, 0.84]]) T.tube(s * x0, y0, 0, s * x1, y1, 0, 0.022, 0.022, 3); return T; });

// ---- the frames of the rotunda: eight arches (z out of the opening, x to the right) and eight piers between them, 22.5 degrees on ----
const A8 = Math.PI / 8, c8 = cos(A8), s8 = sin(A8);
export const toPier = (x, z) => [x * c8 - z * s8, x * s8 + z * c8], toArch = (x, z) => [x * c8 + z * s8, z * c8 - x * s8]; // the pier on the right of an arch; its left half has x < 0
// Doubles what was drawn left of x = 0 to the other side. The writer has to be at rest.
export function mirror(T) { const n = T.n, m = T.m, keep = [T.C, T.Y, T.ao]; T.at(); for (let i = 0; i < n; i++) { const N = T.N[i], j = i * 3; T.C = T.K[i]; T.Y = T.S[i]; T.ao = N >>> 24; T.v(-T.P[j], T.P[j + 1], T.P[j + 2], -(N << 24 >> 24) / 127, (N << 16 >> 24) / 127, (N << 8 >> 24) / 127, -T.U[i * 2], T.U[i * 2 + 1]); } for (let i = 0; i < m; i += 3) T.t(n + T.I[i], n + T.I[i + 2], n + T.I[i + 1]); [T.C, T.Y, T.ao] = keep; return T; }
// Sets the writer so that its x axis runs from a to b (points [x, z]; the writer has to be at rest) and calls f(length).
export function along(T, a, b, f) { const dx = b[0] - a[0], dz = b[1] - a[1]; T.at(a[0], 0, a[1], Math.atan2(-dz, dx)); f(H(dx, dz)); T.at(); }
// Full outline of a pier from its left half, which runs from the arch to the middle; closed ring round the rotunda out of eight of them.
export const both = L => [...L, ...L.slice().reverse().filter(p => Math.abs(p[0]) > 1e-6).map(([x, z]) => [-x, z])];
export const ring8 = L => { const F = both(L), out = []; for (let k = 0; k < 8; k++) { const a = (k + 0.5) * TAU / 8, c = cos(a), s = sin(a); for (const [x, z] of F) out.push([x * c + z * s, z * c - x * s]); } return out; };
export const eight = (G, T, off = 0, pick = null) => { for (let k = 0; k < 8; k++) if (!pick || pick(k)) { PAL(G, 0, 0, (k + off) * TAU / 8); stamp(G, T); } PAL(G); };
// Inside of a barrel vault on straight feet: radius r round (0, cy), from z0 (front) to z1; smooth.
export function vault(G, r, cy, foot, z0, z1, n) { const L = [[-r, foot, 1, 0, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); L.push([r * cos(a), cy + r * sin(a), -cos(a), -sin(a), cy - foot + r * Math.PI * i / n]); } L.push([r, foot, -1, 0, 2 * (cy - foot) + r * Math.PI]); const o = G.n; for (const [x, y, p, q, u] of L) { G.v(x, y, z1, p, q, 0, z1, u); G.v(x, y, z0, p, q, 0, z0, u); } for (let i = 0; i + 1 < L.length; i++) { const a = o + i * 2; G.t(a, a + 2, a + 3); G.t(a, a + 3, a + 1); } }
// Moulding round an arch on straight feet, drawn from its outer radius inwards: prof = [[r, z], …], facing +z (turn the writer for the other side).
export function archband(G, cy, foot, prof, n) { for (let j = 0; j + 1 < prof.length; j++) { const [r0, z0] = prof[j], [r1, z1] = prof[j + 1], dn = r0 - r1, dz = z1 - z0, l = H(dn, dz); if (l < 1e-6) continue; const nr = dz / l, nz = dn / l, o = G.n; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, c = cos(a), s = sin(a); G.v(r0 * c, cy + r0 * s, z0, nr * c, nr * s, nz, r0 * c, cy + r0 * s); G.v(r1 * c, cy + r1 * s, z1, nr * c, nr * s, nz, r1 * c, cy + r1 * s); if (i) { const p = o + i * 2 - 2; G.t(p, p + 2, p + 3); G.t(p, p + 3, p + 1); } } if (foot < cy) { G.quad(r1, foot, z1, r0, foot, z0, r0, cy, z0, r1, cy, z1, r1, foot, r0, cy); G.quad(-r0, foot, z0, -r1, foot, z1, -r1, cy, z1, -r0, cy, z0, -r0, foot, -r1, cy); } } }
