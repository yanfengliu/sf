// Exact shortest times between any two corners of the city in well under a microsecond.
// The graph is contracted node by node (unimportant ones first), and every node keeps a short list of hubs with the time there and back. The best way between two nodes always meets in a hub that stands in both lists.
//   hubs({ n, a, b, out, back }) → { first, hub, there, home }     a, b: ends of the edges; out, back: whole time units from a to b and from b to a. The way is chosen by the mean of both directions.
// Times are 16-bit whole numbers in the units of the edges.
export class Heap { // smallest first
  constructor(n) { this.k = new Float64Array(n + 1); this.v = new Int32Array(n + 1); this.n = 0; }
  push(k, v) { if (this.n + 2 > this.k.length) { const K = new Float64Array(this.k.length * 2), V = new Int32Array(this.v.length * 2); K.set(this.k); V.set(this.v); this.k = K; this.v = V; } let i = ++this.n; const { k: a, v: b } = this; while (i > 1 && a[i >> 1] > k) { a[i] = a[i >> 1]; b[i] = b[i >> 1]; i >>= 1; } a[i] = k; b[i] = v; }
  pop() { const { k: a, v: b } = this, r = b[1]; this.top = a[1]; const k = a[this.n], v = b[this.n--]; let i = 1; for (;;) { let c = i * 2; if (c > this.n) break; if (c < this.n && a[c + 1] < a[c]) c++; if (a[c] >= k) break; a[i] = a[c]; b[i] = b[c]; i = c; } a[i] = k; b[i] = v; return r; }
}
export function hubs({ n, a, b, out, back }, { log = () => {}, settle = 80 } = {}) {
  // Neighbours as maps: other node → [cost, out, back], cost is the mean of both directions.
  const N = Array.from({ length: n }, () => new Map()), put = (u, v, c, o, r) => { const q = N[u].get(v); if (!q || q[0] > c) { N[u].set(v, [c, o, r]); N[v].set(u, [c, r, o]); } };
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) put(a[i], b[i], (out[i] + back[i]) / 2, out[i], back[i]);
  const dist = new Float64Array(n).fill(Infinity), seen = [], heap = new Heap(4096);
  // Is there a way from u to each of the targets that avoids v and is no longer than the way through v?
  function around(u, v, most) { for (const s of seen) dist[s] = Infinity; seen.length = 0; heap.n = 0; dist[u] = 0; seen.push(u); heap.push(0, u); let k = 0; while (heap.n) { const x = heap.pop(), d = heap.top; if (d > dist[x]) continue; if (d > most || ++k > settle) break; for (const [y, q] of N[x]) { if (y === v) continue; const e = d + q[0]; if (e < dist[y] && e <= most) { if (dist[y] === Infinity) seen.push(y); dist[y] = e; heap.push(e, y); } } } }
  const level = new Int32Array(n), rank = new Int32Array(n).fill(-1), up = new Array(n);
  function shortcuts(v, add) {
    const M = [...N[v]]; let c = 0; for (let i = 0; i < M.length; i++) { const [u, p] = M[i]; let most = 0; for (let j = i + 1; j < M.length; j++) most = Math.max(most, p[0] + M[j][1][0]); if (i + 1 === M.length) break; around(u, v, most);
      for (let j = i + 1; j < M.length; j++) { const [w, q] = M[j], d = p[0] + q[0]; if (dist[w] <= d) continue; c++; if (add) put(u, w, d, p[2] + q[1], q[2] + p[1]); } } return c; }
  const worth = v => { const k = N[v].size; return 2 * shortcuts(v, false) - k + level[v] * 0.7 + (k > 8 ? k : 0); };
  const order = new Heap(n * 2); for (let v = 0; v < n; v++) order.push(worth(v), v); log('ordered');
  for (let r = 0; r < n;) { const v = order.pop(); if (rank[v] >= 0) continue; const w = worth(v); if (order.n && w > order.k[1] + 1e-9) { order.push(w, v); continue; }
    shortcuts(v, true); rank[v] = r++; up[v] = [...N[v]].map(([u, q]) => [u, q[0], q[1], q[2]]); for (const u of N[v].keys()) { N[u].delete(v); if (level[u] <= level[v]) level[u] = level[v] + 1; } N[v] = null; }
  log('contracted, depth ' + level.reduce((p, q) => Math.max(p, q), 0));
  // Lists from the most important node down: the lists of the neighbours above, one step further, without what goes quicker through another hub.
  const by = new Int32Array(n); for (let v = 0; v < n; v++) by[n - 1 - rank[v]] = v; const L = new Array(n), at = new Int32Array(n).fill(-1); let total = 0;
  for (let i = 0; i < n; i++) { const v = by[i], H = [i], C = [0], O = [0], R = [0]; at[i] = 0; // hubs are named by their place in the order, so that lists are sorted and small numbers are common
    for (const [u, c, o, r] of up[v]) { const l = L[u]; for (let j = 0; j < l.H.length; j++) { const h = l.H[j], d = c + l.C[j], k = at[h]; if (k < 0) { at[h] = H.length; H.push(h); C.push(d); O.push(o + l.O[j]); R.push(r + l.R[j]); } else if (d < C[k]) { C[k] = d; O[k] = o + l.O[j]; R[k] = r + l.R[j]; } } }
    const keep = []; for (let k = 0; k < H.length; k++) { const h = H[k], d = C[k]; let good = true; if (h !== i) { const l = L[by[h]]; for (let j = 0; j < l.H.length; j++) { const g = at[l.H[j]]; if (g >= 0 && l.H[j] !== h && C[g] + l.C[j] < d - 1e-9) { good = false; break; } } } if (good) keep.push(k); }
    for (const h of H) at[h] = -1; keep.sort((p, q) => H[p] - H[q]); L[v] = { H: Int32Array.from(keep, k => H[k]), C: Float64Array.from(keep, k => C[k]), O: Int32Array.from(keep, k => O[k]), R: Int32Array.from(keep, k => R[k]) }; total += keep.length; up[v] = null; }
  log(`lists ready, ${(total / n).toFixed(1)} hubs each`);
  const first = new Uint32Array(n + 1), hub = new Uint32Array(total), there = new Uint16Array(total), home = new Uint16Array(total); let q = 0; const most = v => Math.min(65535, v);
  for (let v = 0; v < n; v++) { const l = L[v]; for (let j = 0; j < l.H.length; j++, q++) { hub[q] = l.H[j]; there[q] = most(l.O[j]); home[q] = most(l.R[j]); } first[v + 1] = q; }
  return { first, hub, there, home };
}
// Plain search over the same graph, to check the lists.
export function search({ n, a, b, out, back }, s) {
  const deg = new Uint32Array(n + 1); for (let i = 0; i < a.length; i++) { deg[a[i] + 1]++; deg[b[i] + 1]++; } for (let i = 0; i < n; i++) deg[i + 1] += deg[i]; const p = deg.slice(), to = new Int32Array(a.length * 2), c = new Float64Array(a.length * 2); for (let i = 0; i < a.length; i++) { const w = (out[i] + back[i]) / 2; to[p[a[i]]] = b[i]; c[p[a[i]]++] = w; to[p[b[i]]] = a[i]; c[p[b[i]]++] = w; }
  const d = new Float64Array(n).fill(Infinity), h = new Heap(4096); d[s] = 0; h.push(0, s); while (h.n) { const x = h.pop(), t = h.top; if (t > d[x]) continue; for (let i = deg[x]; i < deg[x + 1]; i++) { const e = t + c[i]; if (e < d[to[i]]) { d[to[i]] = e; h.push(e, to[i]); } } } return d;
}
