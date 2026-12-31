// The head of a body for a lens that comes near: its corners as the finest level of the body has them (assemble.js), so that both lie in exactly the same place, and for each what the shader (look.js) has to know. Pure numbers, made in a helper.
// A packed body (cast.bin) has points and corners; a corner is a point with one place in the picture. The finest level splits every triangle into four, each new corner halfway between two others (mesh.js).
import { refine, normals } from '../mesh.js';
import { shade, RADIUS } from './shade.js';
import { lids } from './lashes.js';
import { GROWN } from './who.js';
export const FACE = 1, CARD = 4;
const { hypot, min, max } = Math, unit = (a, o) => { const l = hypot(a[o], a[o + 1], a[o + 2]) || 1; a[o] /= l; a[o + 1] /= l; a[o + 2] /= l; };
// Everything about a body in plain numbers: P places of its points in metres (at rest), N where they face, T triangles between corners, W point of a corner, U its place in the picture (0 to 1), K its kind.
export function body(it) {
  const d = it.data, n = it.n, q = d.P.array, P = new Float32Array(n * 3), N = new Float32Array(n * 3), W = d.wp.array, K = d.kind.array, U = Float32Array.from(d.uv.array, v => v / 65535), T = d.idx.array.subarray(0, it.levels[0].n); for (let v = 0; v < n * 3; v++) { P[v] = it.lo[v % 3] + q[v] / 65535 * it.span[v % 3]; N[v] = d.N.array[v]; } for (let v = 0; v < n * 3; v += 3) unit(N, v); return { it, n, m: it.m, P, N, W, U, K, T }; }
// The middle between the eyes is as good as any to say where a head is.
export const middle = b => { const [l, r] = b.it.eyes; return [(l.c[0] + r.c[0]) / 2, (l.c[1] + r.c[1]) / 2 + .01, (l.c[2] + r.c[2]) / 2 - .075]; };
export function head(it) {
  const b = body(it), { P, N, W, U, K, T, m } = b, mid = middle(b), F = []; for (let t = 0; t < T.length; t += 3) if (K[T[t]] === FACE) F.push(T[t], T[t + 1], T[t + 2]);
  const { pairs, T: fine } = refine(m, F), known = new Map(), I = [], uv = [], out = new Uint32Array(fine.length), corner = v => { let c = known.get(v); if (c === undefined) { c = known.size; known.set(v, c); const a = v < m ? v : pairs[(v - m) * 2], e = v < m ? v : pairs[(v - m) * 2 + 1]; I.push(W[a], W[e]); uv.push((U[a * 2] + U[e * 2]) / 2 * 65535, (U[a * 2 + 1] + U[e * 2 + 1]) / 2 * 65535); } return c; };
  for (let i = 0; i < fine.length; i++) out[i] = corner(fine[i]); const n = known.size, at = new Float32Array(n * 3), no = new Float32Array(n * 3); for (let c = 0; c < n; c++) for (let j = 0; j < 3; j++) { const a = I[c * 2] * 3 + j, e = I[c * 2 + 1] * 3 + j; at[c * 3 + j] = (P[a] + P[e]) / 2; no[c * 3 + j] = N[a] + N[e]; } for (let c = 0; c < n; c++) unit(no, c * 3);
  // What can stand in the way: everything of the body that is near enough, clothes and hair too
  const near = [], thin = []; for (let t = 0; t < T.length; t += 3) { const v = W[T[t]] * 3; if (hypot(P[v] - mid[0], P[v + 1] - mid[1], P[v + 2] - mid[2]) > RADIUS * 1.25 || K[T[t]] === 5) continue; near.push(W[T[t]], W[T[t + 1]], W[T[t + 2]]); thin.push(K[T[t]] === CARD); }
  const own = shade(P, near, mid, at, no, t => thin[t]), S = new Uint8Array(n * 8); for (let c = 0; c < n; c++) for (let s = 0; s < 6; s++) S[c * 8 + s] = own[c * 6 + s];
  // The rims of the lids: moist flesh on the lower one, wet at its back edge, where tears stand; of the upper one hardly anything is seen (lashes.js)
  const eyes = GROWN ? lids(b) : [], rim = new Map(); for (const e of eyes) { const low = new Set(e.lo.slice(1, -1)), near = new Set(); for (let t = 0; t < T.length; t += 3) { const q = [W[T[t]], W[T[t + 1]], W[T[t + 2]]]; if (q.some(v => low.has(v))) for (const v of q) near.add(v); } for (const [v, r] of e.ring) if (r === 2 || r === 3) rim.set(v, near.has(v) ? (r === 2 ? [205, 255] : [70, 0]) : r === 2 ? [90, 40] : [25, 0]); }
  for (let c = 0; c < n; c++) { const p = rim.get(I[c * 2]), q = rim.get(I[c * 2 + 1]); if (p && q) for (const k of [0, 1]) S[c * 8 + 6 + k] = (p[k] + q[k]) / 2; }
  return { ...finer(n, I, uv, S, out, F, W), T: n > 65535 ? out : Uint16Array.from(out), at, no, mid }; }
// For the nearest every triangle is split once more. Each corner then lies on a curved patch over three points (look.js, stand), said by those points and by how many quarters it has of the second and the third; what it has most of comes first, so a corner two patches share is found the same way by both. The corners of the coarser net are the first n, so both nets live on the same numbers.
// On the edge of the head, where the body goes on, a new corner stays on the straight line between its neighbours (pin): the body has nothing that would follow it.
function finer(n, I, uv, S, T, F, W) {
  const { pairs, T: T2 } = refine(n, T), more = pairs.length / 2, all = n + more, aI = new Uint16Array(all * 4), aUv = new Uint16Array(all * 2), aS = new Uint8Array(all * 8), seen = new Map(), key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a); for (let t = 0; t < F.length; t += 3) for (let j = 0; j < 3; j++) { const k = key(W[F[t + j]], W[F[t + (j + 1) % 3]]); seen.set(k, (seen.get(k) ?? 0) + 1); }
  const put = (c, points) => { const w = new Map(); for (const v of points) w.set(v, (w.get(v) ?? 0) + 4 / points.length); const q = [...w].sort((a, b) => b[1] - a[1] || a[0] - b[0]), [a, b = [a[0], 0], d = [a[0], 0]] = q, pin = q.length === 2 && b[1] === 1 && seen.get(key(a[0], b[0])) === 1; aI.set([a[0], b[0], d[0], b[1] | d[1] << 4 | (pin ? 256 : 0)], c * 4); };
  for (let c = 0; c < n; c++) put(c, [I[c * 2], I[c * 2 + 1]]); aUv.set(uv.map(Math.round)); aS.set(S);
  for (let i = 0; i < more; i++) { const a = pairs[i * 2], b = pairs[i * 2 + 1], c = n + i; put(c, [I[a * 2], I[a * 2 + 1], I[b * 2], I[b * 2 + 1]]); for (let j = 0; j < 2; j++) aUv[c * 2 + j] = (aUv[a * 2 + j] + aUv[b * 2 + j]) / 2; for (let j = 0; j < 8; j++) aS[c * 8 + j] = (aS[a * 8 + j] + aS[b * 8 + j]) / 2; }
  return { n, all, aI, aUv, aS, T2: all > 65535 ? T2 : Uint16Array.from(T2) }; }
// Where a corner of either net stands, as the shader finds it (look.js, SKIN_VERT), for whoever has to know it without the card: h from head(), P and N the points of the body and where they face
export function stands(h, P, N, c, fine) {
  const v = [0, 1, 2].map(k => h.aI[c * 4 + k]), q = h.aI[c * 4 + 3], b = (q & 15) / 4, d = (q >> 4 & 15) / 4, a = 1 - b - d, f = q > 255 ? 0 : fine, p = v.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), n = v.map(i => [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], lean = (i, j) => { const l = dot(p[j].map((x, k) => x - p[i][k]), n[i]); return n[i].map(x => x * l); };
  const bend = (i, j) => { const l = lean(i, j); return [0, 1, 2].map(k => p[i][k] * 2 + p[j][k] - l[k]); }, half = (i, j) => { const l = lean(i, j), m = lean(j, i); return [0, 1, 2].map(k => (p[i][k] + p[j][k]) / 2 - (l[k] + m[k]) / 8); }; if (!b) return p[0];
  const t01 = bend(0, 1), t10 = bend(1, 0), m = half(0, 1), t = d ? [bend(0, 2), bend(2, 0), bend(1, 2), bend(2, 1), half(0, 2)] : null;
  return [0, 1, 2].map(k => { let w = p[0][k] * (2 * a - 1) + m[k] * 2 * b, r = p[0][k] * a ** 3 + p[1][k] * b ** 3 + t01[k] * a * a * b + t10[k] * a * b * b; if (t) { w += t[4][k] * 2 * d; r += p[2][k] * d ** 3 + t[0][k] * a * a * d + t[1][k] * a * d * d + t[2][k] * b * b * d + t[3][k] * b * d * d + ((t01[k] + t10[k] + t[0][k] + t[1][k] + t[2][k] + t[3][k]) / 2 - p[0][k] - p[1][k] - p[2][k]) * a * b * d; } return w + (r - w) * f; }); }
