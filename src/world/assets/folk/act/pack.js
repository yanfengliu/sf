// A shape as shelf.js wants it: from the lists of a Shape (../things.js) to arrays that go to the graphics card as they are. Done by a helper while the page goes on (shelf.worker.js), or in the page when a picture waits for it.
// s: a Shape. Out: P place, N normal, C colour and roughness, A kind, metal, light coming through, number, for every corner; T the triangles; r how far it reaches from its own middle.
import { PAINT } from './shapes.js';
const { max, round, sqrt, hypot } = Math;
export function pack(s) {
  const own = s.own, n = s.M.length, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), A = new Uint8Array(n * 4), T = Uint32Array.from(s.T); let r = 0;
  for (let v = 0; v < n; v++) { const w = PAINT[s.M[v]], p = v * 3, o = v * 4, x = P[p] = s.P[p], y = P[p + 1] = s.P[p + 1], z = P[p + 2] = s.P[p + 2]; r = max(r, hypot(x, y, z)); for (let c = 0; c < 3; c++) { N[o + c] = round(s.N[p + c] * 127); C[o + c] = round((own ? own[p + c] : sqrt(w.c[c])) * 255); } /* own: three numbers for every corner in place of the colour, from 0 to 1 (a printed page: where on it) */ C[o + 3] = round(w.r * 255); A[o] = w.k ?? 0; A[o + 1] = round((w.m ?? 0) * 255); A[o + 2] = round((w.t ?? 0) * 255); A[o + 3] = w.n ?? 0; }
  return { P, N, C, A, T, r };
}
