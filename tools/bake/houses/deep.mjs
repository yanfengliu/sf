// A second fit for buildings of many levels, where the greedy one of fit.mjs sees no gain in any first cut (a tower in the middle of a wide base: three cuts bring nothing, the fourth brings everything).
// Grown like a decision tree: cuts that make the heights on both sides purer and closer to each other, whatever a single roof over them would miss; rows of parallel gables are cut at all their valleys at once; then pruned from the leaves up by what is really missed, and by how many metres.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GRID = 0.5;

// Levels: the fullest windows of 0.7 m, one after the other. -> class of every return, -1 for what fits none
function levels(Z, most = 24) {
  const n = Z.length; let left = Array.from({ length: n }, (_, i) => i).sort((a, b) => Z[a] - Z[b]), k = 0; const cls = new Int16Array(n).fill(-1);
  while (k < most && left.length > n * 0.01 + 6) { let a = 0, best = 0, at = 0; for (let b = 0; b < left.length; b++) { while (Z[left[b]] - Z[left[a]] > 0.7) a++; if (b - a + 1 > best) { best = b - a + 1; at = a; } } if (best < n * 0.008 + 5) break; for (let q = at; q < at + best; q++) cls[left[q]] = k; left = left.filter((_, q) => q < at || q >= at + best); k++; }
  return { cls, k };
}
// The height of a fitted roof over a point.
export const over = (m, b, u, v) => { if (m.flat) return m.h; const p = [u, v], t = p[m.ax]; let h = m.c + (t < m.t0 ? m.s1 * (t - m.t0) : m.s2 * (m.t0 - t)); if (m.hip) { const o = 1 - m.ax; if (m.hip[0]) h = Math.min(h, m.hip[0][0] + m.hip[0][1] * (p[o] - b[o])); if (m.hip[1]) h = Math.min(h, m.hip[1][0] + m.hip[1][1] * (b[o + 2] - p[o])); } return h; };
// What a wrong height costs on top of the miss itself: a tower that is not there is worse than a shed that is not there.
export const wide = (m, b, U, V, Z, ix) => { let s = 0; for (const i of ix) { const d = Math.abs(Z[i] - over(m, b, U[i], V[i])) - 2.5; if (d > 0) s += Math.min(12, d / 5); } return s; };

export function deepRoof(single, U, V, Z, box, { most = 18, least = 2, share = 0.012, side = 7, kinds = 15 } = {}) {
  const N = Z.length, step = Math.max(1, Math.ceil(N / 5000)), S = []; for (let i = 0; i < N; i += step) S.push(i); const n = S.length, T = [Float64Array.from(S, i => U[i]), Float64Array.from(S, i => V[i])], H = Float64Array.from(S, i => Z[i]), { cls, k: K } = levels(H); let mean = 0, vary = 0; for (const h of H) mean += h / n; for (const h of H) vary += (h - mean) ** 2; vary = Math.max(vary, n * 0.5);
  // the best cut of the returns i in the box b: purer levels, less spread
  const cut = (ix, b) => {
    let best = null; for (let ax = 0; ax < 2; ax++) {
      const lo = b[ax], w = b[ax + 2] - lo, m = Math.floor(w / GRID); if (w < least * 2) continue; const tab = new Uint32Array((m + 1) * (K + 1)), sum = new Float64Array(m + 1), all = new Uint32Array(K + 1); let tot = 0, hs = 0; for (const i of ix) { const q = clamp(Math.floor((T[ax][i] - lo) / GRID), 0, m), c = cls[i] < 0 ? K : cls[i]; tab[q * (K + 1) + c]++; sum[q] += H[i] - mean; hs += H[i] - mean; all[c]++; tot++; }
      const L = new Uint32Array(K + 1); let nl = 0, sl = 0; const pure = (sub, cnt) => { let s = 0; for (let c = 0; c < K; c++) { const v = sub ? all[c] - L[c] : L[c]; s += v * v; } return cnt ? s / cnt : 0; }, base = pure(true, tot);
      for (let q = 0; q <= m; q++) { const at = lo + q * GRID; if (q && at - lo >= least && b[ax + 2] - at >= least && nl > 5 && tot - nl > 5) { const g = (pure(false, nl) + pure(true, tot - nl) - base) / n + (sl * sl / nl + (hs - sl) ** 2 / (tot - nl) - hs * hs / tot) / vary; if (!best || g > best.g) best = { g, ax, at }; } for (let c = 0; c <= K; c++) { const v = tab[q * (K + 1) + c]; L[c] += v; nl += v; } sl += sum[q]; }
    } return best;
  };
  const cost = nd => { if (nd.cost === undefined) { nd.own = single(nd.ix.map(i => S[i]), nd.b); nd.cost = nd.own.cost + wide(nd.own, nd.b, T[0], T[1], H, nd.ix); } return nd.cost; };
  // Rows of gables: cuts at every valley of the profile across them, all at once.
  const comb = (nd, alpha) => {
    if (nd.ix.length < Math.max(60, n * 0.04) || cost(nd) < nd.ix.length * 0.3) return null; let best = null; for (const ax of [0, 1]) {
      const lo = nd.b[ax], w = nd.b[ax + 2] - lo, m = Math.floor(w / GRID); if (w < 8) continue; const rows = Array.from({ length: m + 1 }, () => []); for (const i of nd.ix) rows[clamp(Math.floor((T[ax][i] - lo) / GRID), 0, m)].push(H[i]); const mid = rows.map(r => r.length > 2 ? r.sort((a, b) => a - b)[r.length >> 1] : NaN), p = mid.map((_, i) => { let s = 0, k = 0; for (let q = -1; q <= 1; q++) if (mid[i + q] === mid[i + q]) { s += mid[i + q]; k++; } return k ? s / k : NaN; });
      const low = []; let peak = -1e9, dip = 1e9, at = -1, up = false; for (let i = 0; i <= m; i++) { const h = p[i]; if (h !== h) continue; if (up) { if (h > peak) peak = h; if (h < peak - 0.7) { up = false; dip = h; at = i; } continue; } if (peak < -1e8) peak = h; if (h < dip) { dip = h; at = i; } if (h > dip + 0.7) { if (peak > dip + 0.7) low.push(lo + (at + 0.5) * GRID); up = true; peak = h; } }
      const C = low.filter((v, i) => v - lo > 2.5 && nd.b[ax + 2] - v > 2.5 && (!i || v - low[i - 1] > 2.5)); if (C.length < 1 || C.length > side) continue; const e = [lo, ...C, nd.b[ax + 2]]; let sum = alpha * C.length; for (let q = 0; q + 1 < e.length; q++) { const b = nd.b.slice(); b[ax] = e[q]; b[ax + 2] = e[q + 1]; const ix = nd.ix.filter(i => T[ax][i] >= e[q] && T[ax][i] < e[q + 1]); if (ix.length < 5) { sum = 1e9; break; } const o = single(ix.map(i => S[i]), b); sum += o.cost + wide(o, b, T[0], T[1], H, ix); } if (sum < cost(nd) * 0.62 && (!best || sum < best.sum)) best = { sum, ax, C };
    } return best;
  };
  let alpha = Math.max(2.5 / step, n * share);
  const root = { ix: Array.from({ length: n }, (_, i) => i), b: box.slice() }, open = [root]; if (K > 1) root.c = cut(root.ix, root.b); let made = 0; const part = (x, ax, at) => { const A = [], B = []; for (const i of x.ix) (T[ax][i] < at ? A : B).push(i); const ba = x.b.slice(), bb = x.b.slice(); ba[ax + 2] = at; bb[ax] = at; x.c = { ...x.c, ax, at }; x.kids = [{ ix: A, b: ba }, { ix: B, b: bb }]; return x.kids; };
  while (made < most) { let x = null; for (const o of open) if (o.c && (!x || o.c.g > x.c.g)) x = o; if (!x || x.c.g < 0.004) break; open.splice(open.indexOf(x), 1); const row = comb(x, alpha); if (row) { let o = x; for (const at of row.C) { const [a, b] = part(o, row.ax, at); a.c = cut(a.ix, a.b); open.push(a); o = b; made++; } o.c = cut(o.ix, o.b); open.push(o); continue; } for (const k of part(x, x.c.ax, x.c.at)) { k.c = k.ix.length > 12 ? cut(k.ix, k.b) : null; open.push(k); } made++; }
  // Pruned: a cut stays when it explains more than alpha returns for every part it adds.
  const prune = nd => { if (!nd.kids || nd.shut) return [cost(nd), 1]; const [a, na] = prune(nd.kids[0]), [b, nb] = prune(nd.kids[1]); if (cost(nd) <= a + b + alpha * (na + nb - 1)) { nd.shut = true; return [cost(nd), 1]; } return [a + b, na + nb]; }, leavesOf = nd => nd.kids && !nd.shut ? nd.kids.flatMap(leavesOf) : [nd], cutsOf = nd => nd.kids && !nd.shut ? [nd, ...nd.kids.flatMap(cutsOf)] : []; prune(root);
  for (let q = 0; ; q++) {
    if (q) prune(root); const C = cutsOf(root); if (!C.length || q > 30) return null; let again = false;
    // cuts of the same axis that lie closer than 0.9 m fall together, on the one that parts more
    for (const ax of [0, 1]) { const L = C.filter(c => c.c.ax === ax).sort((a, b) => b.c.g - a.c.g), kept = []; for (const c of L) { const o = kept.find(v => Math.abs(v - c.c.at) < 0.9); if (o !== undefined) c.at = o; else { c.at = c.c.at; kept.push(c.at); } } if (kept.length > side) again = true; }
    if (!again) break; alpha *= 1.4;
  }
  // The leaves again with all returns.
  const out = [], down = (nd, ix, b) => { if (!nd.kids || nd.shut) { out.push({ b, m: ix.length ? single(ix, b) : { flat: true, h: 0, cost: 0, n: 0 }, n: ix.length, ix }); return; } const ax = nd.c.ax, at = nd.at, A = ix.filter(i => (ax ? V : U)[i] < at), B = ix.filter(i => (ax ? V : U)[i] >= at), ba = b.slice(), bb = b.slice(); ba[ax + 2] = Math.max(b[ax] + 0.1, at); bb[ax] = Math.min(b[ax + 2] - 0.1, at); down(nd.kids[0], A, ba); down(nd.kids[1], B, bb); };
  down(root, Uint32Array.from({ length: N }, (_, i) => i), box.slice()); if (out.some(l => l.n < 4) || out.length < 2) return null; const flats = []; let slopes = 0; for (const l of out) if (!l.m.flat) slopes++; else if (!flats.some(h => Math.abs(h - l.m.h) < 0.4)) flats.push(l.m.h); if (flats.length + slopes > kinds) return null;
  return { leaves: out, total: out.reduce((a, l) => a + l.m.cost, 0), far: out.reduce((a, l) => a + wide(l.m, l.b, U, V, Z, l.ix), 0) };
}
