// The simplest roof that explains the laser returns of one house. The plan is cut in two by a straight line as long as that pays; every part is level, pitched (a ridge along u or v, each side with a slope of its own, the ends hipped or not) or falls to one side.
// Three returns to a square metre are few, and leaves, wires and chimneys mix with them: so nothing is averaged. A return that misses the roof by 0.6 m or more counts as one miss, however far off it is.
import { deepRoof, wide } from './deep.mjs';
const MISS = 0.6, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), miss = r => { r = r < 0 ? -r : r; return r >= MISS ? 1 : r / MISS; };
const by = (a, i) => { const s = new Float64Array(i.length); for (let k = 0; k < i.length; k++) s[k] = a[i[k]]; return s.sort(); };

// Densest level: half a metre thick window over the sorted heights. -> [height, share inside]
function dense(s) { let best = 0, a = 0, at = 0; for (let b = 0; b < s.length; b++) { while (s[b] - s[a] > 0.5) a++; if (b - a + 1 > best) { best = b - a + 1; at = a; } } let m = 0; for (let k = at; k < at + best; k++) m += s[k]; return [m / best, best]; }
const solve3 = (A, b) => { for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; if (Math.abs(A[p][i]) < 1e-9) { A[i][i] = 1; b[i] = 0; for (let j = 0; j < 3; j++) if (j !== i) A[j][i] = 0; continue; } [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let j = 0; j < 3; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 3; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } } return b.map((v, i) => v / A[i][i]); };
// h = c - s1 (t0 - t) before the ridge at t0, c - s2 (t - t0) behind it; weights fall with the error, so that what stands on the roof has no say.
function slopes(t, h, w0, n, t0, c, s1, s2, rounds) { for (let r = 0; r < rounds; r++) { let a = 0, d = 0, e = 0, f = 0, g = 0, p = 0, q = 0, o = 0; for (let k = 0; k < n; k++) { const x = t[k] - t0, l = x < 0 ? x : 0, m = x > 0 ? -x : 0, err = c + s1 * l + s2 * m - h[k], w = w0[k] * (r === 0 && c === null ? 1 : 1 / (0.04 + err * err)); a += w; d += w * l; e += w * m; f += w * l * l; g += w * m * m; p += w * h[k]; q += w * l * h[k]; o += w * m * h[k]; } [c, s1, s2] = solve3([[a, d, e], [d, f, 0], [e, 0, g]], [p, q, o]); } return [c, s1, s2]; }

export function fitRoof(U, V, Z, box, { cuts = 4, least = 1.5, deep = false } = {}) {
  const all = Uint32Array.from(U, (_, i) => i), T = [U, V];
  // The best single roof over the returns i, which fill the rectangle b.
  const single = (i, b) => {
    const n = i.length, s = by(Z, i), [lv] = dense(s); let cost = 0; for (let k = 0; k < n; k++) cost += miss(Z[i[k]] - lv); let best = { flat: true, h: lv, cost, n }; if (n < 24 || cost < n * 0.1) return best;
    for (let ax = 0; ax < 2; ax++) { // across the ridge: rows of half a metre, each with its middle height
      const lo = b[ax], hi = b[ax + 2], m = Math.max(1, Math.round((hi - lo) / 0.5)), row = Array.from({ length: m }, () => []); if (hi - lo < 3) continue; for (let k = 0; k < n; k++) row[clamp(Math.floor((T[ax][i[k]] - lo) / (hi - lo) * m), 0, m - 1)].push(Z[i[k]]);
      const t = [], h = [], w = []; row.forEach((r, k) => { if (r.length < 3) return; r.sort((p, q) => p - q); t.push(lo + (k + 0.5) * (hi - lo) / m); h.push(r[r.length >> 1]); w.push(Math.sqrt(r.length)); }); if (t.length < 5) continue; let top = null;
      for (let q = 0; q <= m; q++) { const t0 = lo + q * (hi - lo) / m; if (q && q < m && (q < 2 || q > m - 2)) continue; let [c, s1, s2] = slopes(t, h, w, t.length, t0, null, 0, 0, 1); [c, s1, s2] = slopes(t, h, w, t.length, t0, c, s1, s2, 5); if (s1 < -0.03 || s2 < -0.03) continue; let e = 0; for (let k = 0; k < t.length; k++) e += w[k] * miss(c + (t[k] < t0 ? s1 * (t[k] - t0) : s2 * (t0 - t[k])) - h[k]); if (!top || e < top.e) top = { e, t0, c, s1, s2 }; } if (!top) continue;
      const tt = new Float64Array(n), hh = by, zz = new Float64Array(n), ww = new Float64Array(n).fill(1); void hh; for (let k = 0; k < n; k++) { tt[k] = T[ax][i[k]]; zz[k] = Z[i[k]]; } let { t0, c, s1, s2 } = top, end = 1e9; for (const d of [0, -0.25, 0.25]) { const t1 = clamp(top.t0 + d, lo, hi), [c1, a1, b1] = slopes(tt, zz, ww, n, t1, top.c, top.s1, top.s2, 4); if (a1 < -0.03 || b1 < -0.03) continue; let e = 0; for (let k = 0; k < n; k++) e += miss(c1 + (tt[k] < t1 ? a1 * (tt[k] - t1) : b1 * (t1 - tt[k])) - zz[k]); if (e < end) { end = e; t0 = t1; c = c1; s1 = a1; s2 = b1; } } if (end === 1e9) continue;
      s1 = Math.max(0, s1); s2 = Math.max(0, s2); const drop = Math.max(s1 * (t0 - lo), s2 * (hi - t0)); if (drop < 0.7 || s1 > 2.6 || s2 > 2.6) continue; const M = { flat: false, ax, t0, c, s1, s2, n }, ridge = (hi - lo) * 0.12 < t0 - lo && t0 - lo < (hi - lo) * 0.88;
      if (ridge) { // hipped ends: where the returns near an end lie below the ridge and rise away from it
        const o = 1 - ax, eLo = b[o], eHi = b[o + 2], hw = Math.min(t0 - lo, hi - t0), sl = (s1 + s2) / 2; for (const side of [0, 1]) { if (eHi - eLo < hw * 1.1) continue; const x = [], y = []; let before = 0; for (let k = 0; k < n; k++) { const d = side ? eHi - T[o][i[k]] : T[o][i[k]] - eLo, roof = c + (tt[k] < t0 ? s1 * (tt[k] - t0) : s2 * (t0 - tt[k])); if (d < hw * 1.15 && c - sl * Math.max(0, hw - d) < roof + 0.1) { x.push(d); y.push(zz[k]); before += miss(roof - zz[k]); } } if (x.length < 8) continue; let e = 1e9, at = null; for (let f = 0.4; f <= 1.8; f += 0.2) for (let g = -0.6; g <= 0.6; g += 0.3) { const e0 = c - sl * hw + g; let q = 0; for (let k = 0; k < x.length; k++) q += miss(Math.min(c, e0 + sl * f * x[k]) - y[k]); if (q < e) { e = q; at = [e0, sl * f]; } } if (e < before * 0.7 - 1.5) { (M.hip ??= [null, null])[side] = at; end += e - before; } }
      }
      M.cost = end + n * 0.03 + 2 + (M.hip ? 1.5 : 0); if (M.cost < best.cost * 0.8 - 1) best = M;
    }
    return best;
  };
  const leaves = []; let left = cuts;
  const grow = (i, b, own) => {
    const n = i.length, wide = [b[2] - b[0], b[3] - b[1]]; let best = null; if (left > 0 && n >= 16 && own.cost > Math.max(3, n * 0.09)) {
      const tries = []; for (let ax = 0; ax < 2; ax++) { if (wide[ax] < least * 2) continue; const m = Math.floor((wide[ax] - least * 2) / 0.5) + 1, step = Math.max(1, Math.ceil(m / 60)), l = []; for (let q = 0; q < m; q += step) { const at = b[ax] + least + q * 0.5, A = [], B = []; for (let k = 0; k < n; k++) (T[ax][i[k]] < at ? A : B).push(Z[i[k]]); if (A.length < 6 || B.length < 6) continue; const p = dense(Float64Array.from(A).sort())[1] + dense(Float64Array.from(B).sort())[1]; l.push([p, at, ax]); } l.sort((p, q) => q[0] - p[0]); const took = []; for (const q of l) { if (took.length > 4) break; if (took.every(o => Math.abs(o[1] - q[1]) > 0.9)) took.push(q); } for (let at = b[ax] + Math.max(least, 2.5); at < b[ax + 2] - Math.max(least, 2.5); at += Math.max(2.5, wide[ax] / 6)) if (took.every(o => Math.abs(o[1] - at) > 0.9)) took.push([0, at, ax]); tries.push(...took); }
      for (const [, at, ax] of tries) { const A = i.filter(k => T[ax][k] < at), B = i.filter(k => T[ax][k] >= at); if (A.length < 4 || B.length < 4) continue; const ba = b.slice(), bb = b.slice(); ba[ax + 2] = at; bb[ax] = at; const a = single(A, ba), c = single(B, bb), cost = a.cost + c.cost; const same = !a.flat && !c.flat && a.ax === c.ax && ax !== a.ax && Math.abs(a.t0 - c.t0) < 1 && Math.abs(a.c - c.c) < 0.8 && !own.flat; if (same && cost > own.cost * 0.55) continue; if (!best || cost < best.cost) best = { cost, A, B, ba, bb, a, c, ax, at }; }
    }
    if (best && best.cost < own.cost * 0.88 - Math.max(2.5, n * 0.02)) { left--; const { A, B, ba, bb, a, c } = best; if (a.cost > c.cost) { grow(A, ba, a); grow(B, bb, c); } else { grow(B, bb, c); grow(A, ba, a); } return; }
    leaves.push({ b, m: own, n, ix: i });
  }; const own = single(all, box); grow(all, box, own); const total = leaves.reduce((a, l) => a + l.m.cost, 0), N = Math.max(1, all.length), out = (l, c) => ({ leaves: l, cost: c / N, one: own.cost / N });
  // Where much is missed, or little by many metres, the second fit has a try; it must be clearly better, with what its parts cost counted in.
  if (deep && N > 200) { const far = leaves.reduce((a, l) => a + wide(l.m, l.b, U, V, Z, l.ix), 0); if (total + far > N * 0.25) { const part = N * 0.012, D = deepRoof(single, U, V, Z, box, { least }); if (D && D.total + D.far + part * (D.leaves.length - 1) < (total + far + part * (leaves.length - 1)) * 0.9) return out(D.leaves, D.total); } }
  return out(leaves, total);
}

// The planes of a part, [a, b, c] with height = min(a u + b v + c); a level part has none.
export function planes(m, b) {
  if (m.flat) return null; const { ax, t0, c, s1, s2 } = m, P = [], put = (k, s, e) => P.push(k === 0 ? [s, 0, e] : [0, s, e]); if (t0 > b[ax] + 0.3) put(ax, s1, c - s1 * t0); if (t0 < b[ax + 2] - 0.3) put(ax, -s2, c + s2 * t0);
  if (m.hip) { const o = 1 - ax; if (m.hip[0]) put(o, m.hip[0][1], m.hip[0][0] - m.hip[0][1] * b[o]); if (m.hip[1]) put(o, -m.hip[1][1], m.hip[1][0] + m.hip[1][1] * b[o + 2]); } return P;
}
