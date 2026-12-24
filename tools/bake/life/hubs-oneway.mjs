// Hub lists for streets with a direction, see hubs.mjs. out[i] is the cost from a to b, back[i] from b to a, Infinity where one may not go.
// Every node keeps two lists: the hubs it reaches (to) and the hubs it is reached from (from). The time from s to t is the least of to[s] + from[t] over the hubs in both.
import { Heap } from './hubs.mjs';
export function hubsOneWay({ n, a, b, out, back }, { log = () => {}, settle = 120 } = {}) {
  const To = Array.from({ length: n }, () => new Map()), From = Array.from({ length: n }, () => new Map());
  const put = (u, v, c) => { if (u === v || !(c < Infinity)) return; const q = To[u].get(v); if (q === undefined || q > c) { To[u].set(v, c); From[v].set(u, c); } };
  for (let i = 0; i < a.length; i++) { put(a[i], b[i], out[i]); put(b[i], a[i], back[i]); }
  const dist = new Float64Array(n).fill(Infinity), seen = [], heap = new Heap(4096);
  function around(u, v, most) {
    for (const s of seen) dist[s] = Infinity; seen.length = 0; heap.n = 0; dist[u] = 0; seen.push(u); heap.push(0, u); let k = 0;
    while (heap.n) { const x = heap.pop(), d = heap.top; if (d > dist[x]) continue; if (d > most || ++k > settle) break; for (const [y, q] of To[x]) { if (y === v) continue; const e = d + q; if (e < dist[y] && e <= most) { if (dist[y] === Infinity) seen.push(y); dist[y] = e; heap.push(e, y); } } }
  }
  function shortcuts(v, add) {
    let c = 0; const W = [...To[v]];
    for (const [u, p] of [...From[v]]) { let most = 0; for (const [w, q] of W) if (w !== u) most = Math.max(most, p + q); if (!most) continue; around(u, v, most); for (const [w, q] of W) if (w !== u && dist[w] > p + q) { c++; if (add) put(u, w, p + q); } }
    return c;
  }
  const level = new Int32Array(n), rank = new Int32Array(n).fill(-1), up = new Array(n), down = new Array(n), worth = v => 2 * shortcuts(v, false) - To[v].size - From[v].size + level[v];
  const order = new Heap(n * 2); for (let v = 0; v < n; v++) order.push(worth(v), v);
  for (let r = 0; r < n;) {
    const v = order.pop(); if (rank[v] >= 0) continue; const w = worth(v); if (order.n && w > order.k[1] + 1e-9) { order.push(w, v); continue; }
    shortcuts(v, true); rank[v] = r++; up[v] = [...To[v]]; down[v] = [...From[v]];
    for (const u of To[v].keys()) { From[u].delete(v); level[u] = Math.max(level[u], level[v] + 1); } for (const u of From[v].keys()) { To[u].delete(v); level[u] = Math.max(level[u], level[v] + 1); }
  }
  const by = new Int32Array(n); for (let v = 0; v < n; v++) by[n - 1 - rank[v]] = v; const O = new Array(n), I = new Array(n), at = new Int32Array(n).fill(-1);
  const list = (i, next, mine, other) => {
    const H = [i], C = [0]; at[i] = 0;
    for (const [u, c] of next) { const l = mine[u]; for (let j = 0; j < l.H.length; j++) { const h = l.H[j], d = c + l.C[j], k = at[h]; if (k < 0) { at[h] = H.length; H.push(h); C.push(d); } else if (d < C[k]) C[k] = d; } }
    const keep = []; for (let k = 0; k < H.length; k++) { const h = H[k]; let good = true; if (h !== i) { const l = other[by[h]]; for (let j = 0; j < l.H.length; j++) { const g = at[l.H[j]]; if (g >= 0 && l.H[j] !== h && C[g] + l.C[j] < C[k] - 1e-9) { good = false; break; } } } if (good) keep.push(k); }
    for (const h of H) at[h] = -1; keep.sort((p, q) => H[p] - H[q]); return { H: keep.map(k => H[k]), C: keep.map(k => C[k]) };
  };
  for (let i = 0; i < n; i++) { const v = by[i], o = list(i, up[v], O, I), r = list(i, down[v], I, O); O[v] = o; I[v] = r; }
  const flat = L => { const t = L.reduce((s, l) => s + l.H.length, 0), first = new Uint32Array(n + 1), hub = new Uint16Array(t), time = new Uint16Array(t); let q = 0; for (let v = 0; v < n; v++) { const l = L[v]; for (let j = 0; j < l.H.length; j++, q++) { hub[q] = l.H[j]; time[q] = Math.min(65535, l.C[j]); } first[v + 1] = q; } return { first, hub, time }; };
  const r = { to: flat(O), from: flat(I) }; log(`lists ready, ${(r.to.hub.length / n).toFixed(1)} hubs to reach and ${(r.from.hub.length / n).toFixed(1)} to come from`); return r;
}
