// Putting bodies together and changing their shape: the clothes of one, the head of another, new pieces laid over them. Works on what person() gives (../person.mjs).
import { B, MOVED } from '../../../../src/world/assets/folk/rig.js';
import { normals } from '../../../../src/world/assets/folk/mesh.js';
export const PART = { BODY: 0, HEAD: 1, CARD: 2, GLASS: 3 };
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;

// The body of `a` with the head of `b`. Both stand on the same skeleton (all of one sex and size do), so nothing has to be moved. keepA, keepB: which triangles to take, given their three points.
export function join(a, b, { keepA = () => true, keepB = () => true, scale = null } = {}) {
  const o = { id: a.id, dir: a.dir, mesh: b.mesh, D: a.D, g: null, bind: Float32Array.from(a.bind), eyes: b.eyes, P: [], wt: [], cls: [], src: [], wp: [], uv: [], T: [], tpart: [] };
  const take = (p, parts, keep, own) => { const pts = new Map(), wed = new Map(); for (let t = 0; t < p.tpart.length; t++) { if (!parts(p.tpart[t])) continue; const v = [0, 1, 2].map(c => p.wp[p.T[t * 3 + c]]); if (!keep(v, p, t)) continue; for (let c = 0; c < 3; c++) { const q = p.T[t * 3 + c]; let w = wed.get(q); if (w === undefined) { let i = pts.get(v[c]); if (i === undefined) { i = o.cls.length; pts.set(v[c], i); o.P.push(p.P[v[c] * 3], p.P[v[c] * 3 + 1], p.P[v[c] * 3 + 2]); o.wt.push(Float64Array.from(p.wt[v[c]])); o.cls.push(p.cls[v[c]]); o.src.push(own ? p.src[v[c]] : -1); } w = o.wp.length; wed.set(q, w); o.wp.push(i); o.uv.push(p.uv[q * 2], p.uv[q * 2 + 1]); } o.T.push(w); } o.tpart.push(p.tpart[t]); } };
  take(a, k => k === 0, keepA, false); take(b, k => k > 0, keepB, true); for (const k of ['eyeL', 'eyeR']) for (let c = 0; c < 3; c++) o.bind[B[k] * 3 + c] = b.bind[B[k] * 3 + c];
  if (scale) for (let v = 0; v < o.cls.length; v++) if (o.src[v] >= 0) scale(o.P, v * 3);
  return o;
}
// What the later steps want: typed arrays, and the triangles by points.
export function finish(o) { const n = o.cls.length; return { ...o, n, P: Float32Array.from(o.P), wp: Uint32Array.from(o.wp), uv: Float32Array.from(o.uv), T: Uint32Array.from(o.T), tp: Uint32Array.from(o.T, w => o.wp[w]), tpart: Uint8Array.from(o.tpart) }; }
export const pointNormals = o => normals(Float32Array.from(o.P), Uint32Array.from(o.T, w => o.wp[w]), o.cls.length);
export const at = (o, v) => [o.P[v * 3], o.P[v * 3 + 1], o.P[v * 3 + 2]];

// Takes the triangles that `keep` names out of the body and splits them where f (a number for a place, above 0: in) changes sign. Gives the pieces inside as a mesh of their own: { P, N, wt, uv, T } with the points still on the body.
export function cut(o, keep, f, N = pointNormals(o)) {
  const r = { P: [], N: [], wt: [], uv: [], T: [], edge: [] }, seen = new Map(), val = new Map(), F = v => { let x = val.get(v); if (x === undefined) { x = f(at(o, v), v); if (Math.abs(x) < 1e-5) x = 1e-5; val.set(v, x); } return x; };
  const corner = q => { let i = seen.get(q); if (i === undefined) { const v = o.wp[q]; i = r.wt.length; seen.set(q, i); r.P.push(...at(o, v)); r.N.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); r.wt.push(Float64Array.from(o.wt[v])); r.uv.push(o.uv[q * 2], o.uv[q * 2 + 1]); } return i; };
  const split = (q, s) => { const k = q < s ? `${q}/${s}` : `${s}/${q}`; let i = seen.get(k); if (i === undefined) { const v = o.wp[q], w = o.wp[s], a = F(v), b = F(w), t = a / (a - b); i = r.wt.length; seen.set(k, i); for (let c = 0; c < 3; c++) { r.P.push(mix(o.P[v * 3 + c], o.P[w * 3 + c], t)); } for (let c = 0; c < 3; c++) r.N.push(mix(N[v * 3 + c], N[w * 3 + c], t)); r.wt.push(Float64Array.from(o.wt[v], (x, j) => mix(x, o.wt[w][j], t))); r.uv.push(mix(o.uv[q * 2], o.uv[s * 2], t), mix(o.uv[q * 2 + 1], o.uv[s * 2 + 1], t)); } return i; };
  for (let t = 0; t < o.tpart.length; t++) { if (!keep(t)) continue; const q = [0, 1, 2].map(c => o.T[t * 3 + c]), s = q.map(w => F(o.wp[w]) > 0), k = s[0] + s[1] + s[2]; if (!k) continue; if (k === 3) { r.T.push(...q.map(corner)); continue; } const i = k === 1 ? s.indexOf(true) : s.indexOf(false), a = q[i], b = q[(i + 1) % 3], c = q[(i + 2) % 3]; if (k === 1) { const x = split(a, b), y = split(a, c); r.T.push(corner(a), x, y); r.edge.push([x, y]); } else { const x = split(a, b), y = split(a, c), m = corner(b), n = corner(c); r.T.push(x, m, n, x, n, y); r.edge.push([y, x]); } }
  return r;
}
// Lays a piece over the body. off: how far out, a number for a place; rim: how thick its edge is where it was cut. part: 0 cloth.
export function lay(o, s, off, { rim = .003, part = 0, uv = null } = {}) {
  const base = o.cls.length, w0 = o.wp.length, n = s.wt.length, put = (i, d) => { const k = o.cls.length; for (let c = 0; c < 3; c++) o.P.push(s.P[i * 3 + c] + s.N[i * 3 + c] * d); o.wt.push(Float64Array.from(s.wt[i])); o.cls.push(part); o.src.push(-1); return k; }, same = new Map();
  // Corners at one place are one point, or the piece would fall apart along the seams of the picture.
  const pt = []; for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(c => Math.round(s.P[i * 3 + c] * 2e4)).join(); let v = same.get(k); if (v === undefined) { v = put(i, off([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]], i)); same.set(k, v); } pt.push(v); o.wp.push(v); const u = uv ? uv([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]], [s.uv[i * 2], s.uv[i * 2 + 1]], i) : [s.uv[i * 2], s.uv[i * 2 + 1]]; o.uv.push(u[0], u[1]); }
  for (let t = 0; t < s.T.length; t += 3) { o.T.push(w0 + s.T[t], w0 + s.T[t + 1], w0 + s.T[t + 2]); o.tpart.push(part); }
  if (rim) { const low = new Map(), under = i => { const v = pt[i]; let w = low.get(v); if (w === undefined) { const k = o.cls.length, d = off([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]], i) - rim; for (let c = 0; c < 3; c++) o.P.push(s.P[i * 3 + c] + s.N[i * 3 + c] * d); o.wt.push(Float64Array.from(s.wt[i])); o.cls.push(part); o.src.push(-1); w = o.wp.length; o.wp.push(k); o.uv.push(o.uv[(w0 + i) * 2], o.uv[(w0 + i) * 2 + 1]); low.set(v, w); } return w; }; for (const [x, y] of s.edge) { const a = w0 + x, b = w0 + y, c = under(x), d = under(y); o.T.push(b, a, c, b, c, d); o.tpart.push(part, part); } }
  return { points: [base, o.cls.length], wedges: [w0, o.wp.length], of: pt };
}
// Drops triangles of the body (not those of pieces laid over it).
export function drop(o, test) { let k = 0; for (let t = 0; t < o.tpart.length; t++) { if (test(t, [0, 1, 2].map(c => o.wp[o.T[t * 3 + c]]))) continue; for (let c = 0; c < 3; c++) o.T[k * 3 + c] = o.T[t * 3 + c]; o.tpart[k++] = o.tpart[t]; } o.T.length = k * 3; o.tpart.length = k; }
// Leaves out points and corners that no triangle uses any more.
export function tidy(o) { const w = new Map(), p = new Map(), r = { ...o, P: [], wt: [], cls: [], src: [], wp: [], uv: [], T: [], tpart: o.tpart }; for (const q of o.T) { let i = w.get(q); if (i === undefined) { const v = o.wp[q]; let j = p.get(v); if (j === undefined) { j = r.cls.length; p.set(v, j); r.P.push(...at(o, v)); r.wt.push(o.wt[v]); r.cls.push(o.cls[v]); r.src.push(o.src[v]); } i = r.wp.length; w.set(q, i); r.wp.push(j); r.uv.push(o.uv[q * 2], o.uv[q * 2 + 1]); } r.T.push(i); } return r; }
// The sum of somebody's weights on some bones.
export const on = (w, names) => { let s = 0; for (const n of names) s += w[B[n]]; return s; };
void MOVED;
// Another size: the body s times as large, the head h times, which grows or shrinks around its joint. (Small people have nearly as large a head as tall ones, and a child's head is almost grown.) Gives the move for single places as well: map(place, 1 if it belongs to the head).
export function sized(o, s, h) {
  const J = [0, 1, 2].map(c => o.bind[B.head * 3 + c]), map = (p, w) => p.map((x, c) => mix(x * s, J[c] * s + (x - J[c]) * h, w)), heads = ['head', 'eyeL', 'eyeR'].map(k => B[k]);
  for (let v = 0; v < o.cls.length; v++) { let w = 0; for (const b of heads) w += o.wt[v][b]; const q = map(at(o, v), Math.min(1, w)); for (let c = 0; c < 3; c++) o.P[v * 3 + c] = q[c]; }
  for (let b = 0; b < o.bind.length / 3; b++) { const q = map([0, 1, 2].map(c => o.bind[b * 3 + c]), heads.includes(b) ? 1 : 0); for (let c = 0; c < 3; c++) o.bind[b * 3 + c] = q[c]; } o.eyes = o.eyes.map(e => ({ ...e, c: map([...e.c], 1), r: e.r * h })); return map;
}
