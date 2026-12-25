// Which class every piece of ground gets when it costs least in all: what a piece pays for each class, and what a metre of border between two neighbours of different classes pays (used by seal.mjs and streets.mjs).

// Least cut between two terminals (Boykov and Kolmogorov). tr: what a node gets from the source (more than 0) or gives to the sink; arcs come in pairs e and e ^ 1. Returns 1 for every node left on the side of the source.
function cut(n, tr, head, next, to, cap) {
  const NONE = -1, ROOT = -2, LOST = -3, par = new Int32Array(n).fill(NONE), tree = new Int8Array(n), ts = new Int32Array(n), far = new Int32Array(n), active = [], on = new Uint8Array(n), orphans = []; let now = 0, first = 0;
  const wake = i => { if (!on[i]) { on[i] = 1; active.push(i); } }; for (let i = 0; i < n; i++) if (tr[i]) { tree[i] = tr[i] > 0 ? 1 : 2; par[i] = ROOT; far[i] = 1; wake(i); }
  const push = a => { let b = cap[a]; for (let i = to[a ^ 1]; ; i = to[par[i]]) { if (par[i] === ROOT) { b = Math.min(b, tr[i]); break; } b = Math.min(b, cap[par[i] ^ 1]); } for (let i = to[a]; ; i = to[par[i]]) { if (par[i] === ROOT) { b = Math.min(b, -tr[i]); break; } b = Math.min(b, cap[par[i]]); }
    cap[a ^ 1] += b; cap[a] -= b; for (let i = to[a ^ 1]; ;) { const p = par[i]; if (p === ROOT) { tr[i] -= b; if (!tr[i]) { par[i] = LOST; orphans.push(i); } break; } cap[p] += b; cap[p ^ 1] -= b; const j = to[p]; if (!cap[p ^ 1]) { par[i] = LOST; orphans.push(i); } i = j; } for (let i = to[a]; ;) { const p = par[i]; if (p === ROOT) { tr[i] += b; if (!tr[i]) { par[i] = LOST; orphans.push(i); } break; } cap[p ^ 1] += b; cap[p] -= b; const j = to[p]; if (!cap[p]) { par[i] = LOST; orphans.push(i); } i = j; } };
  const adopt = i => { const s = tree[i]; let best = NONE, bd = 1e9; for (let a = head[i]; a >= 0; a = next[a]) { if (!(s === 1 ? cap[a ^ 1] : cap[a])) continue; let j = to[a]; if (tree[j] !== s || par[j] === NONE) continue; let d = 0; for (;;) { if (ts[j] === now) { d += far[j]; break; } const p = par[j]; d++; if (p === ROOT) { ts[j] = now; far[j] = 1; break; } if (p === LOST || p === NONE) { d = 1e9; break; } j = to[p]; } if (d >= 1e9) continue; if (d < bd) { bd = d; best = a; } for (j = to[a]; ts[j] !== now; j = to[par[j]]) { ts[j] = now; far[j] = d--; } }
    if (best >= 0) { par[i] = best; ts[i] = now; far[i] = bd + 1; return; } for (let a = head[i]; a >= 0; a = next[a]) { const j = to[a]; if (tree[j] !== s || par[j] === NONE) continue; if (s === 1 ? cap[a ^ 1] : cap[a]) wake(j); if (par[j] >= 0 && to[par[j]] === i) { par[j] = LOST; orphans.push(j); } } par[i] = NONE; tree[i] = 0; };
  while (first < active.length) {
    const i = active[first++]; on[i] = 0; if (first > 65536) { active.splice(0, first); first = 0; } if (par[i] === NONE) continue;
    for (let again = true; again;) { again = false; if (par[i] === NONE) break; let hit = -1; const s = tree[i]; for (let a = head[i]; a >= 0; a = next[a]) { if (!(s === 1 ? cap[a] : cap[a ^ 1])) continue; const j = to[a]; if (par[j] === NONE) { tree[j] = s; par[j] = a ^ 1; ts[j] = ts[i]; far[j] = far[i] + 1; wake(j); } else if (tree[j] !== s) { hit = s === 1 ? a : a ^ 1; break; } else if (ts[j] <= ts[i] && far[j] > far[i]) { par[j] = a ^ 1; ts[j] = ts[i]; far[j] = far[i] + 1; } }
      if (hit < 0) break; now++; push(hit); while (orphans.length) adopt(orphans.pop()); again = true; }
  }
  const out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = par[i] !== NONE && tree[i] === 1 ? 1 : 0; return out;
}

const K = 64; // the flow runs on whole numbers, so it ends exactly
// cls: the class of every piece, changed in place. cost(t, c): what class c costs piece t; Infinity: never. ends: [t, u, w] for neighbours that no line parts, w the price of a border between them. labels: the classes that may spread. Returns how many pieces changed.
export function cheapest(cls, cost, ends, labels) {
  const m = cls.length, E = ends.map(([i, j, w]) => [i, j, Math.round(w * K)]).filter(e => e[2] > 0); let all = 0;
  for (let round = 0, moved = 1; round < 5 && moved; round++) { moved = 0; for (const A of labels) {
    const un = new Float64Array(m), head = new Int32Array(m).fill(-1), next = [], to = [], cap = []; for (let t = 0; t < m; t++) { if (cls[t] === A) { un[t] = -1e9; continue; } const c = cost(t, A); un[t] = c === Infinity ? 1e9 : Math.round((c - cost(t, cls[t])) * K); } // more than 0: taking A costs
    for (const [i, j, w] of E) { const a = cls[i] !== cls[j] ? w : 0, b = cls[i] !== A ? w : 0, c = cls[j] !== A ? w : 0; if (!a && !b && !c) continue; un[i] += c - a; un[j] -= c; const q = b + c - a; to.push(j, i); cap.push(q, 0); next.push(head[i], head[j]); head[i] = to.length - 2; head[j] = to.length - 1; } // i keeps, j changes: b; i changes, j keeps: c; both keep: a
    const keep = cut(m, un, head, Int32Array.from(next), Int32Array.from(to), Float64Array.from(cap)); for (let t = 0; t < m; t++) if (!keep[t] && cls[t] !== A && un[t] <= 0) { cls[t] = A; moved++; } } all += moved; }
  return all;
}
