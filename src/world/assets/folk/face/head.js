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
  // The rims of the lids, and the lower one wet at its back edge, where tears stand (lashes.js)
  const eyes = GROWN ? lids(b) : [], rim = new Map(); for (const e of eyes) for (const [v, r] of e.ring) if (r === 2 || r === 3) rim.set(v, r); for (let c = 0; c < n; c++) { const p = rim.get(I[c * 2]), q = rim.get(I[c * 2 + 1]); if (p && q) { S[c * 8 + 6] = p === 2 && q === 2 ? 255 : p === 3 && q === 3 ? 110 : 200; S[c * 8 + 7] = p === 3 && q === 3 ? 60 : 255; } }
  return { n, aI: Int32Array.from(I), aUv: Uint16Array.from(uv), aS: S, T: n > 65535 ? out : Uint16Array.from(out), at, no, mid }; }
