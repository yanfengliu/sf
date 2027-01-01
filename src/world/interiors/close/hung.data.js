// What hangs at the windows of a home furnished by hand, and how it moves: /world/interiors/hung.<house>.bin, worked out with real cloth by tools/bake/interiors/cloth/hang.mjs and made small by pack.hung.mjs. Used by hung.js and, in Node, by the tests.
// A piece is a smooth surface over the flat cloth (cubic B-splines): handles for how it hangs on average, and some coarser nets of handles, its shapes, each of which comes and goes with a weight of its own, over and over in a round of 24 seconds.
export const spline = t => { const u = 1 - t; return [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6]; };
const unzig = v => (v >>> 1) ^ -(v & 1);
// n u x n v handles, each coordinate by itself: what differs from left, above and left above, low bytes and high bytes apart. Four numbers each, as the card wants them
function net(b, at, nu, nv, step) { const N = nu * nv, out = new Float32Array(N * 4), v = new Int32Array(N); for (let c = 0; c < 3; c++) { const lo = at + c * N, hi = lo + 3 * N; for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++, k++) { v[k] = unzig(b[lo + k] | b[hi + k] << 8) + (i ? v[k - 1] : 0) + (j ? v[k - nu] : 0) - (i && j ? v[k - nu - 1] : 0); out[k * 4 + c] = v[k] * step; } } return out; }
export class Piece {
  // q: what the head of the file says of it: name, kind, w, h: metres of flat cloth, nu, nv: handles of the average, mu, mv: of a shape, k shapes, f pictures
  constructor(q, mean, shapes, weights, rate, light) { Object.assign(this, q, { mean, shapes, weights, rate, light }); this.patches = (q.mu - 3) * (q.mv - 3); this.mid = this.middles(); }
  // Adds up the shapes at time t (seconds) into out: mu x mv handles, four numbers each
  at(t, out) {
    const { k: K, f: F, weights: W, shapes: S, rate } = this, n = this.mu * this.mv * 4, x = ((t * rate) % F + F) % F, i = Math.floor(x), e = x - i, a = (i + F - 1) % F, b = i % F, c = (i + 1) % F, d = (i + 2) % F; out.fill(0);
    for (let k = 0; k < K; k++) { const o = k * F, p = W[o + a], q = W[o + b], r = W[o + c], s = W[o + d], w = (q + 0.5 * e * (r - p + e * (2 * p - 5 * q + 4 * r - s + e * (3 * (q - r) + s - p)))), H = S[k]; if (Math.abs(w) < 1e-5) continue; for (let j = 0; j < n; j += 4) { out[j] += w * H[j]; out[j + 1] += w * H[j + 1]; out[j + 2] += w * H[j + 2]; } } return out;
  }
  // Where the average hangs at a place of the flat cloth (0 to 1 each way), with the handles of this moment added when given
  point(u, v, now = null) { const p = [0, 0, 0]; for (const [H, nu, nv] of now ? [[this.mean, this.nu, this.nv], [now, this.mu, this.mv]] : [[this.mean, this.nu, this.nv]]) { const x = u * (nu - 3), y = v * (nv - 3), i = Math.min(nu - 4, Math.max(0, Math.floor(x))), j = Math.min(nv - 4, Math.max(0, Math.floor(y))), a = spline(x - i), b = spline(y - j); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const w = a[c] * b[r], o = ((j + r) * nu + i + c) * 4; p[0] += w * H[o]; p[1] += w * H[o + 1]; p[2] += w * H[o + 2]; } } return p; }
  // The middle of every patch of the average, for the order in which they are drawn
  middles() { const I = this.mu - 3, J = this.mv - 3, out = new Float32Array(I * J * 3); for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) out.set(this.point((i + 0.5) / I, (j + 0.5) / J), (j * I + i) * 3); return out; }
}
export function unpack(b) { // the file, unpacked -> Map name -> Piece
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), out = new Map(); let at = 4 + n; for (const q of head.list) { const mean = net(b, at, q.nu, q.nv, 1e-4); at += q.nu * q.nv * 6; const shapes = []; for (let k = 0; k < q.k; k++) { shapes.push(net(b, at, q.mu, q.mv, 1.5e-4)); at += q.mu * q.mv * 6; } const W = new Float32Array(q.k * q.f); for (let k = 0; k < q.k; k++, at += q.f * 2) for (let i = 0, v = 0, d = 0; i < q.f; i++) { const e = unzig(b[at + i] | b[at + q.f + i] << 8); if (i) { d += e; v += d; } else v = e; W[k * q.f + i] = v / q.m[k]; } const n = (q.fu ?? 0) * (q.fv ?? 0), light = new Uint8Array(n * 2); for (const s of [0, 1]) for (let i = 0, v = 0; i < n; i++) light[i * 2 + s] = v = (v + b[at++]) & 255; out.set(q.name, new Piece(q, mean, shapes, W, head.rate, light)); } out.more = head.more ?? 0; return out;
}
const got = new Map();
const load = name => fetch(`/world/interiors/${name}.bin`).then(async r => { if (!r.ok) throw new Error(`${name}.bin ${r.status}`); return unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); });
export const pieces = house => { if (!got.has(house)) got.set(house, load(`hung.${house}`).then(async all => { for (let i = 1; i <= all.more; i++) for (const [n, p] of await load(`hung.${house}.${i}`)) all.set(n, p); return all; })); return got.get(house); };
