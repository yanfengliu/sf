// Where the elbow is while a hand lies still. The trunk goes on moving then (breathing, leaning, shifting about), and the place where the arm has least to do may hop from one side to the other, or lie beyond the edge of a table.
// So every .7 s of the rest (knots) it is looked up what each turn of the arm would cost at that moment (Body.rehearse goes there), one way through these knots is chosen, and the arm goes smoothly from one to the next.
// Long rests are worked out in windows of a few seconds. What holds at their borders follows from the knots around it alone, so any moment can be asked for by itself and always gives the same.
//   new Rest(a, b)     the hand comes to rest at a and leaves at b (seconds; b may be Infinity)
//   at(t, ask)         the turn of the arm at t; NaN if knots are missing: ask(moment, put) is called for each of them
//   first(ask), last(ask)     the turns with which it comes and leaves; upFirst, upLast: whether the elbow is over the table then
const STEP = Math.PI / 13, FULL = 13, SLOW = 1.5, GAP = .7, SIZE = 8, SIDE = 8, { min, max, round, floor } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, F = new Float64Array(FULL * 40), B = new Int8Array(FULL * 40), J = new Int8Array(40), AT = new Float64Array(40), WT = new Float64Array(40), MID = new Float64Array(40);
// The best way through the knots N, each { hang: the turn where the elbow would hang, cost: of the 13 turns around that, over: how far the elbow is past the table's edge then }. An elbow would rather stay where it is than change sides for a small gain, least of all right through what is dear in between.
// v0, v1: the turns at its ends, where they are settled already.
function way(N, v0, v1) {
  const m = N.length, v = new Float64Array(m), cost = (q, j) => { const k = N[q], f = q === 0 ? v0 : q === m - 1 ? v1 : NaN; if (f !== f) return k.cost[j]; const d = k.hang + (j - 6) * STEP - f; return 60 * d * d; };
  for (let j = 0; j < FULL; j++) F[j] = cost(0, j);
  for (let q = 1; q < m; q++) { const c = q * FULL, d = c - FULL, dh = N[q].hang - N[q - 1].hang, c0 = N[q - 1].cost, c1 = N[q].cost; for (let j = 0; j < FULL; j++) { let best = 1e18, b = j; for (const s of [-1, 1]) { let top = 0; for (let i = s < 0 ? j : j + 1; i >= 0 && i < FULL; i += s) { const a = dh + (j - i) * STEP, x = top - max(c0[i], c1[j]), f = F[d + i] + SLOW * a * a + (x > 0 ? .5 * x : 0); if (f < best) { best = f; b = i; } if (i !== j) top = max(top, c1[i], c0[i]); } } F[c + j] = best + cost(q, j); B[c + j] = b; } }
  let j = 0; for (let i = 1; i < FULL; i++) if (F[(m - 1) * FULL + i] < F[(m - 1) * FULL + j]) j = i; for (let q = m - 1; q >= 0; q--) { J[q] = j; j = B[q * FULL + j]; }
  // Between the turns that were looked at: down to the bottom of each hollow, and evened out along the way.
  for (let q = 0; q < m; q++) { const j = J[q], c0 = cost(q, j), a = j ? cost(q, j - 1) : c0 + 9, b = j < FULL - 1 ? cost(q, j + 1) : c0 + 9, h = max(.4, (a + b - 2 * c0) / STEP / STEP); MID[q] = N[q].hang + (j - 6) * STEP; AT[q] = v[q] = MID[q] - clamp((b - a) / (2 * STEP) / h, -.6 * STEP, .6 * STEP); WT[q] = min(40, h); }
  for (let k = 0; k < 4; k++) for (let q = 0; q < m; q++) { let s = WT[q] * AT[q], g = WT[q]; if (q) { s += 2 * SLOW * v[q - 1]; g += 2 * SLOW; } if (q < m - 1) { s += 2 * SLOW * v[q + 1]; g += 2 * SLOW; } v[q] = clamp(s / g, MID[q] - .7 * STEP, MID[q] + .7 * STEP); } if (v0 === v0) v[0] = v0; if (v1 === v1) v[m - 1] = v1; return v;
}
const slope = (d0, d1) => d0 * d1 > 0 ? 2 * d0 * d1 / (d0 + d1) : 0, over = (N, q) => clamp(N[q].over[J[q]] / .08 + .5, 0, 1);
export class Rest {
  constructor(a, b) { this.a = a; this.b = b; const d = b - a; this.m = d < 2e-3 ? 0 : d === Infinity ? Infinity : max(1, round(d / GAP)); this.dt = this.m === Infinity ? GAP : this.m ? d / this.m : 1; this.n = this.m <= SIZE + SIDE ? 1 : this.m === Infinity ? Infinity : round(this.m / SIZE); this.knots = new Map(); this.edges = new Map(); this.wins = new Map(); this.upFirst = this.upLast = 0; }
  border(w) { return w >= this.n ? this.m : this.n === Infinity ? w * SIZE : round(w * this.m / this.n); }
  // Knots i to j, or null.
  some(i, j, ask) { let N = []; for (let q = i; q <= j; q++) { const k = this.knots.get(q); if (k) { if (N) N.push(k); } else { N = null; ask(this.a + q * this.dt - (q && q === this.m ? 1e-3 : 0), u => { this.knots.set(q, { hang: u.hang, cost: u.cost, over: u.over }); }); } } return N; }
  edge(q, ask) { let e = this.edges.get(q); if (e) return e; const i = max(0, q - SIDE), N = this.some(i, min(this.m, q + SIDE), ask); if (!N) return null; const v = way(N, NaN, NaN), k = q - i; e = { v: v[k], s: slope(v[k] - v[k - 1], v[k + 1] - v[k]) }; this.edges.set(q, e); return e; }
  window(w, ask) {
    let r = this.wins.get(w); if (r) return r; const i = this.border(w), j = this.border(w + 1), e0 = w ? this.edge(i, ask) : FREE, e1 = w + 1 < this.n ? this.edge(j, ask) : FREE, N = this.some(i, j, ask); if (!e0 || !e1 || !N) return null;
    const v = way(N, e0.v, e1.v), n = v.length, s = new Float64Array(n); for (let q = 1; q < n - 1; q++) s[q] = slope(v[q] - v[q - 1], v[q + 1] - v[q]); s[0] = e0.s; s[n - 1] = e1.s; if (!w) this.upFirst = over(N, 0); if (w + 1 >= this.n) this.upLast = over(N, n - 1); r = { i, v, s }; this.wins.set(w, r);
    if (this.wins.size > 3) for (const x of this.wins.keys()) if (Math.abs(x - w) > 1) this.wins.delete(x); if (this.knots.size > 60) for (const x of this.knots.keys()) if (x < i - SIDE || x > j + SIDE) this.knots.delete(x); if (this.edges.size > 4) for (const x of this.edges.keys()) if (x < i || x > j) this.edges.delete(x); return r;
  }
  at(t, ask) { const u = clamp((t - this.a) / this.dt, 0, this.m); let w = this.n === 1 ? 0 : this.n === Infinity ? floor(u / SIZE) : min(this.n - 1, floor(u / this.m * this.n)); while (w && this.border(w) > u) w--; while (w + 1 < this.n && this.border(w + 1) <= u) w++; const r = this.window(w, ask); if (!r) return NaN; const { v, s } = r, n = v.length; if (n === 1) return v[0]; const q = min(n - 2, floor(u - r.i)), f = u - r.i - q, g = 1 - f; return v[q] * (1 + 2 * f) * g * g + v[q + 1] * (3 - 2 * f) * f * f + s[q] * f * g * g - s[q + 1] * f * f * g; }
  first(ask) { const r = this.window(0, ask); return r ? r.v[0] : NaN; }
  last(ask) { const r = this.window(this.n - 1, ask); return r ? r.v[r.v.length - 1] : NaN; }
}
const FREE = { v: NaN, s: 0 };
