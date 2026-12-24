// Buses, streetcars, cable cars, trains and ferries: which way to take, when the next one comes, who drives it, where it is. The trips are the operators' own (tools/bake/life/transit.mjs); what a day adds are delays.
//   new Transit(items, walk)                     .open(day, seed)         the day from 04:00 to 04:00 with what is still running from yesterday
//   .best(p, q, min) → { cost, time, a, b } or null   the quickest way from door to door with waiting, in seconds (p, q: spots on the walking net, or -1 - town); .legs(way) → [{ ride: run, i, j }, { walk: place, to, s }]
//   .next(run, i, j, t) → trip or -1              the next vehicle that goes from stop i to stop j of a run after t     .time(trip, i) → seconds after 04:00 at stop i of its run
// A run is a line in one direction with all its stops. A trip has a number for the day: which service day it belongs to (yesterday, today, tomorrow) times 16384 plus its row.
import { TYPES } from './lines.js'; import { dateOf } from './calendar.js'; import { roll, bell } from './rand.js';
const NONE = 65535, FOOT = 65534, FAR = 1e9, REACH = 640, KEEP = 9, SLOT = 16384, DAY = 86400, BEGIN = 4 * 3600;
const CLASS = [300, 390, 540, 900, 1110, 1350, 1500, 1740], classOf = min => { if (min < 300) return 6; let c = 0; while (min >= CLASS[c + 1]) c++; return Math.min(c, 6); }; // early, morning peak, day, afternoon peak, evening, late, night: minutes after midnight
const IN = [20, 130, 100, 120, 240], OUT = [0, 110, 80, 60, 90]; // seconds between street and platform by kind of place: corner, BART, underground stop, train, ferry
const PACE = { bart: 0.01, train: 0.01, ferry: 0.015, metro: 0.04, historic: 0.06, cable: 0.07, cablelong: 0.07 };
export class Transit {
  constructor(items, walk) {
    this.walk = walk; const I = {}; for (const it of items) { const o = I[it.name] = { ...it }; for (const [k, v] of Object.entries(it.data)) o[k] = v.array; } const { lines, patterns, segs, stops, places, trips, vehicles, towns } = I;
    this.lines = lines.list; this.rline = lines.rline; this.rway = lines.rway; this.rfirst = lines.rfirst; this.rstop = lines.rstop; this.rrule = lines.rrule ?? new Uint8Array(lines.rstop.length); /* 1: nobody may get on here, 2: nobody may get off */ this.n = this.rline.length; this.heads = patterns.heads; this.prun = patterns.prun; this.pfirst = patterns.pfirst; this.pstop = patterns.pstop; this.pat = patterns.pat; this.pseg = patterns.pseg; this.ptime = patterns.ptime; this.times = patterns.times; this.sfirst = segs.sfirst; this.spts = segs.spts;
    this.stopName = stops.names; this.sxz = stops.sxz; this.splace = stops.splace; this.xz = places.xz; this.spot = places.spot; this.kind = places.kind; this.out = places.out; this.names = places.names; this.places = this.kind.length; this.wfirst = places.wfirst; this.wto = places.wto; this.ws = places.ws; this.day = trips.day; this.tpat = trips.tpat; this.tstart = trips.tstart; this.ttime = trips.ttime; this.tveh = trips.tveh; this.vday = vehicles.vday; this.vline = vehicles.vline; this.vout = vehicles.vout; this.vin = vehicles.vin; this.nfirst = towns.nfirst; this.nears = towns.near; this.txz = towns.txz;
    const P = this.prun.length; this.tbase = new Uint32Array(P + 1); this.ix = []; for (let p = 0; p < P; p++) { const n = this.pfirst[p + 1] - this.pfirst[p]; this.tbase[p + 1] = this.tbase[p] + (this.ptime[p + 1] - this.ptime[p]) * n; const r = this.prun[p], m = new Int16Array(this.rfirst[r + 1] - this.rfirst[r]).fill(-1); for (let k = 0; k < n; k++) m[this.pat[this.pfirst[p] + k]] = k; this.ix.push(m); }
    this.rplace = Uint16Array.from(this.rstop, s => this.splace[s]); this.by = Array.from({ length: this.places }, () => []); for (let r = 0; r < this.n; r++) for (let i = this.rfirst[r]; i < this.rfirst[r + 1]; i++) this.by[this.rplace[i]].push(r, i - this.rfirst[r]);
    this.grid = new Map(); for (let i = 0; i < this.places; i++) { if (this.out[i]) continue; const k = Math.floor(this.xz[i * 2] / 400) * 4096 + Math.floor(this.xz[i * 2 + 1] / 400), l = this.grid.get(k); if (l) l.push(i); else this.grid.set(k, [i]); } this.close = new Map(); this.kept = new Map(); this.rows = new Map();
  }
  lineOf(r) { return this.lines[this.rline[r]]; }
  type(r) { return TYPES[this.lines[this.rline[r]].type]; }
  stops(r) { return this.rfirst[r + 1] - this.rfirst[r]; }
  stop(r, i) { return this.rstop[this.rfirst[r] + i]; }
  place(r, i) { return this.rplace[this.rfirst[r] + i]; }

  // The trips of one service day with their delays. Who is late at the end of the line starts late again; nobody overtakes the one before on the same line.
  service(day, seed = 1) {
    let s = this.kept.get(day); if (s) return s; const date = dateOf(day), type = date.holiday || date.wd === 6 ? 2 : date.wd === 5 ? 1 : 0, a = this.day[type], n = this.day[type + 1] - a; if (n > SLOT) throw new Error('too many trips for one day');
    const start = new Float32Array(n), fac = new Float32Array(n), order = Array.from({ length: n }, (_, i) => i).sort((x, y) => this.tstart[a + x] - this.tstart[a + y]), free = new Map(), last = new Map(), of = new Map(); s = { day, type, a, n, start, fac, vehicles: null, duties: null };
    for (const i of order) {
      const b = a + i, p = this.tpat[b], r = this.prun[p], l = this.lines[this.rline[r]], v = this.tveh[b], f0 = this.pfirst[p], m = this.pfirst[p + 1] - f0, T = this.tbase[p] + this.ttime[b] * m, plan = this.tstart[b] - BEGIN, calm = PACE[l.type] ?? 0.075, sharp = l.type === 'bart' || l.type === 'train' || l.type === 'ferry';
      let go = plan + Math.min(sharp ? 60 : 400, -Math.log(1 - roll(seed, 'start', b, day) * 0.985) * (sharp ? 10 : 62)), f = bell(roll(seed, 'pace', b, day), sharp ? 1.003 : 1.025, calm, 1 - calm * 1.2, 1 + calm * 4); const w = free.get(v); if (w !== undefined) go = Math.max(go, w + (sharp ? 240 : 90));
      const mine = this.pat, run = last.get(r); if (run) for (let q = Math.max(0, run.length - 3); q < run.length; q++) { const o = run[q], po = this.tpat[a + o], X = this.ix[po], fo = this.pfirst[po], To = this.tbase[po] + this.ttime[a + o] * (this.pfirst[po + 1] - fo); let k0 = -1, k1 = -1; for (let k = 0; k < m; k++) if (X[mine[f0 + k]] >= 0) { if (k0 < 0) k0 = k; k1 = k; } if (k0 < 0) continue; const x0 = X[mine[f0 + k0]], x1 = X[mine[f0 + k1]]; if (this.tstart[b] + this.times[T + k0] < this.tstart[a + o] + this.times[To + x0]) continue; const e0 = start[o] + this.times[To + x0] * fac[o] + 35, e1 = start[o] + this.times[To + x1] * fac[o] + 35, t0 = this.times[T + k0], t1 = this.times[T + k1]; if (go + t0 * f < e0) go = e0 - t0 * f; if (t1 > t0 && go + t1 * f < e1) f = Math.min(1.7, (e1 - go) / t1); }
      start[i] = go; fac[i] = f; free.set(v, go + this.times[T + m - 1] * f); if (run) run.push(i); else last.set(r, [i]); const V = of.get(v); if (V) V.push(i); else of.set(v, [i]);
    }
    s.vehicles = of; this.kept.set(day, s); if (this.kept.size > 5) this.kept.delete(this.kept.keys().next().value); return s;
  }
  open(day, seed = 1) {
    this.today = day; this.slots = [this.service(day - 1, seed), this.service(day, seed), this.service(day + 1, seed)]; this.start = new Float32Array(SLOT * 3).fill(NaN); this.fac = new Float32Array(SLOT * 3); this.load = new Int16Array(SLOT * 3); this.list = [];
    this.slots.forEach((s, k) => { for (let i = 0; i < s.n; i++) { const t = s.start[i] + (k - 1) * DAY, p = this.tpat[s.a + i], len = this.times[this.tbase[p] + (this.ttime[s.a + i] + 1) * (this.pfirst[p + 1] - this.pfirst[p]) - 1]; if (t >= DAY || t + len * s.fac[i] <= 0) continue; const n = k * SLOT + i; this.start[n] = t; this.fac[n] = s.fac[i]; this.list.push(n); } }); this.dep = new Map(); this.rows.clear();
    // How often each stop is served in each part of the day, and how long the way takes then.
    const N = this.rstop.length, ofRun = Array.from({ length: this.n }, () => new Map()); this.count = Array.from({ length: 7 }, () => new Uint16Array(N)); this.far = Array.from({ length: 7 }, () => new Float32Array(N).fill(NaN));
    for (const n of this.list) { const b = this.base(n), p = this.tpat[b], r = this.prun[p], c = classOf(240 + Math.max(0, this.start[n]) / 60), f = this.rfirst[r], X = this.pat; for (let k = this.pfirst[p]; k < this.pfirst[p + 1]; k++) this.count[c][f + X[k]]++; const key = (this.ptime[p] + this.ttime[b]) * 8 + c, m = ofRun[r], g = m.get(key); if (g) g.n++; else m.set(key, { p, T: this.tbase[p] + this.ttime[b] * (this.pfirst[p + 1] - this.pfirst[p]), c, n: 1 }); }
    for (let r = 0; r < this.n; r++) { const f = this.rfirst[r], len = this.rfirst[r + 1] - f, by = Array.from({ length: 7 }, () => []); for (const g of ofRun[r].values()) by[g.c].push(g); for (let c = 0; c < 7; c++) { if (!by[c].length) continue; const F = this.far[c]; for (let k = 0; k < len; k++) { let s = 0, w = 0; for (const g of by[c]) { const x = this.ix[g.p][k]; if (x < 1) continue; const was = F[f + this.pat[this.pfirst[g.p] + x - 1]]; if (was !== was) continue; s += (was + this.times[g.T + x] - this.times[g.T + x - 1]) * g.n; w += g.n; } F[f + k] = w ? s / w : k ? (F[f + k - 1] || 0) + 1 : 0; } } }
    return this;
  }
  base(n) { return this.slots[n >> 14].a + (n & 16383); }
  runOf(n) { return this.prun[this.tpat[this.base(n)]]; }
  veh(n) { return this.tveh[this.base(n)]; }
  serves(n, i) { return this.ix[this.tpat[this.base(n)]][i] >= 0; }
  time(n, i) { const b = this.base(n), p = this.tpat[b], k = this.ix[p][i]; return k < 0 ? NaN : this.start[n] + this.times[this.tbase[p] + this.ttime[b] * (this.pfirst[p + 1] - this.pfirst[p]) + k] * this.fac[n]; }
  end(n) { const b = this.base(n), p = this.tpat[b]; return this.start[n] + this.times[this.tbase[p] + (this.ttime[b] + 1) * (this.pfirst[p + 1] - this.pfirst[p]) - 1] * this.fac[n]; }
  lateness(n) { return this.start[n] - (this.tstart[this.base(n)] - BEGIN + ((n >> 14) - 1) * DAY); }
  // Everything that stops at stop i of a run, in the order of the day.
  board(r, i) { const key = this.rfirst[r] + i; let d = this.dep.get(key); if (!d) { if (this.runs?.day !== this.list) { this.runs = Array.from({ length: this.n }, () => []); this.runs.day = this.list; for (const n of this.list) this.runs[this.runOf(n)].push(n); } const l = this.runs[r].filter(n => this.serves(n, i)).map(n => [this.time(n, i), n]).sort((a, b) => a[0] - b[0]); this.dep.set(key, d = { t: Float32Array.from(l, q => q[0]), n: Uint16Array.from(l, q => q[1]) }); } return d; }
  next(r, i, j, t) { const { t: T, n: N } = this.board(r, i); let a = 0, b = T.length; while (a < b) { const m = (a + b) >> 1; if (T[m] >= t) b = m; else a = m + 1; } for (; a < T.length; a++) if (this.serves(N[a], j)) return N[a]; return -1; }
  // Minutes between two vehicles at a stop at that time of day; 0: none.
  every(r, i, min) { const c = classOf(min), n = this.count[c][this.rfirst[r] + i]; return n ? (CLASS[c + 1] - CLASS[c]) / n : 0; }

  // Stops a person would walk to: [place, seconds, ...]. From a town outside: its stations.
  near(door) {
    let r = this.close.get(door); if (r) return r; if (door < 0) { const w = -1 - door; r = Array.from(this.nears.subarray(this.nfirst[w], this.nfirst[w + 1])); this.close.set(door, r); return r; } const [x, z] = this.walk.at(door), i = Math.floor(x / 400), j = Math.floor(z / 400), all = [];
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const k of this.grid.get((i + a) * 4096 + j + b) ?? []) { const d = Math.hypot(this.xz[k * 2] - x, this.xz[k * 2 + 1] - z); if (d < REACH * (this.kind[k] ? 1.7 : 1)) all.push([d, k]); } all.sort((a, b) => a[0] - b[0]);
    const seen = new Uint8Array(this.n), got = []; for (const [, k] of all) { let news = this.kind[k]; const l = this.by[k]; for (let q = 0; q < l.length; q += 2) if (!seen[l[q]]) news = 1; if (!news) continue; const s = this.walk.time(door, this.spot[k]); if (!(s < 1200)) continue; for (let q = 0; q < l.length; q += 2) seen[l[q]] = 1; got.push(k, s); if (got.length >= KEEP * 2) break; }
    this.close.set(door, r = got); return r;
  }
  // Seconds from one place to all others in a part of the day, with the way back to the start: up to three vehicles, short walks between them.
  row(s, c) {
    const key = c * this.places + s; let r = this.rows.get(key); if (r) return r; const n = this.places, t = new Float32Array(n).fill(FAR), from = new Uint16Array(n), pat = new Uint16Array(n).fill(NONE), F = this.far[c], N = this.count[c], W = (CLASS[c + 1] - CLASS[c]) * 60, on = new Uint8Array(this.n), prev = new Float32Array(n), Z = this.rrule; t[s] = 0; let marked = [s];
    for (let round = 0; round < 3 && marked.length; round++) {
      on.fill(0); for (const k of marked) { const l = this.by[k]; for (let q = 0; q < l.length; q += 2) on[l[q]] = 1; } prev.set(t); const news = new Set();
      for (let p = 0; p < this.n; p++) { if (!on[p]) continue; const a = this.rfirst[p], b = this.rfirst[p + 1], extra = this.lines[this.rline[p]].type.startsWith('cable') ? 300 : 0; let val = FAR, at = -1, had = 1; for (let i = a; i < b; i++) { const m = N[i]; if (!m) continue; const k = this.rplace[i], f = F[i]; if (at >= 0 && k !== at && !(Z[i] & 2)) { const h = W / m, more = m < had * 0.7 ? (h - W / had) / 2 : 0, arr = val + f + more + OUT[this.kind[k]]; if (arr < t[k] - 5) { t[k] = arr; from[k] = at; pat[k] = p; news.add(k); } } if (prev[k] < FAR && !(Z[i] & 1)) { const h = W / m, v = prev[k] + (round ? h / 2 + 220 : Math.min(h / 2, 210 + h * 0.16)) + IN[this.kind[k]] + extra - f; if (v < val) { val = v; at = k; had = m; } } } }
      const walked = []; for (const k of news) for (let q = this.wfirst[k]; q < this.wfirst[k + 1]; q++) { const to = this.wto[q], v = t[k] + this.ws[q] * 1.1; if (v < t[to] - 5 && pat[k] !== FOOT) { t[to] = v; from[to] = k; pat[to] = FOOT; walked.push(to); } } marked = [...news, ...walked];
    }
    this.rows.set(key, r = { t, from, pat }); return r;
  }
  // From door to door. weight: how much worse a minute on foot feels than one on board (more for the frail, uphill, with bags).
  best(p, q, min, weight = 1.25) {
    const A = this.near(p), B = this.near(q), c = classOf(min); let cost = FAR, a = -1, b = -1, time = 0; for (let i = 0; i < A.length; i += 2) { const r = this.row(A[i], c), wa = A[i + 1]; for (let j = 0; j < B.length; j += 2) { const t = r.t[B[j]]; if (t >= FAR || t === 0) continue; const v = wa * (p < 0 ? 1 : weight) + t + B[j + 1] * (q < 0 ? 1 : weight); if (v < cost) { cost = v; a = A[i]; b = B[j]; time = wa + t + B[j + 1]; } } } return a < 0 ? null : { cost, time, a, b, c };
  }
  // The same with choices: the best way from each stop nearby, best first.
  ways(p, q, min, weight = 1.25, n = 3) {
    const A = this.near(p), B = this.near(q), c = classOf(min), out = []; for (let i = 0; i < A.length; i += 2) { const r = this.row(A[i], c), wa = A[i + 1]; let cost = FAR, b = -1, time = 0; for (let j = 0; j < B.length; j += 2) { const t = r.t[B[j]]; if (t >= FAR || t === 0) continue; const v = wa * (p < 0 ? 1 : weight) + t + B[j + 1] * (q < 0 ? 1 : weight); if (v < cost) { cost = v; b = B[j]; time = wa + t + B[j + 1]; } } if (b >= 0) out.push({ cost, time, a: A[i], b, c }); } out.sort((x, y) => x.cost - y.cost); if (out.length > n) out.length = n; return out;
  }
  legs(w) { const r = this.row(w.a, w.c), F = this.far[w.c], N = this.count[w.c], out = []; let k = w.b; while (k !== w.a && out.length < 9) { const f = r.from[k], p = r.pat[k]; if (p === NONE) return null; if (p === FOOT) { let s = 60; for (let q = this.wfirst[f]; q < this.wfirst[f + 1]; q++) if (this.wto[q] === k) s = this.ws[q]; out.push({ walk: f, to: k, s }); } else { const s = this.rfirst[p], e = this.rfirst[p + 1]; let bi = -1, bj = -1, len = FAR; for (let i = s; i < e; i++) if (this.rplace[i] === f && N[i] && !(this.rrule[i] & 1)) for (let j = i + 1; j < e; j++) if (this.rplace[j] === k && N[j] && !(this.rrule[j] & 2) && F[j] - F[i] < len) { len = F[j] - F[i]; bi = i - s; bj = j - s; } if (bi < 0) return null; out.push({ ride: p, i: bi, j: bj }); } k = f; } return out.reverse(); }

  // Work for the crews of a service day, in seconds after 04:00 of that day. A vehicle's day is cut at ends of the line near the yard into pieces of three to five hours; two pieces with a break between them make a duty.
  duties(day, seed = 1) {
    const s = this.service(day, seed); if (s.duties) return s.duties; const pieces = [], S = i => s.start[i], E = i => { const b = s.a + i, p = this.tpat[b]; return s.start[i] + this.times[this.tbase[p] + (this.ttime[b] + 1) * (this.pfirst[p + 1] - this.pfirst[p]) - 1] * s.fac[i]; };
    for (const [v, l] of s.vehicles) { const line = this.lines[this.vline[v]]; if (!line.yard) continue; let from = 0; while (from < l.length) { const t0 = S(l[from]); let to = l.length - 1; if (E(l[to]) - t0 > 5.2 * 3600) { let best = -1, val = 1e9; for (let k = from; k < l.length - 1; k++) { const h = (E(l[k]) - t0) / 3600, rest = (E(l[l.length - 1]) - S(l[k + 1])) / 3600; if (h > 5.2 && best >= 0) break; const c = (h < 3 ? (3 - h) * 3 : h > 4.7 ? (h - 4.7) * 6 : 0) + (rest < 2.5 ? (2.5 - rest) * 2 : 0); if (c < val) { val = c; best = k; } } to = best; } const trips = l.slice(from, to + 1), first = from === 0, final = to === l.length - 1; pieces.push({ v, yard: line.yard, type: line.type, line: this.vline[v], trips, t0: t0 - (first ? this.vout[v] + 600 : 120), t1: E(l[to]) + (final ? this.vin[v] + 300 : 60), out: first, in: final }); from = to + 1; } }
    pieces.sort((a, b) => a.t0 - b.t0); const duties = [], used = new Uint8Array(pieces.length); pieces.forEach((a, i) => { if (used[i]) return; used[i] = 1; const wa = (a.t1 - a.t0) / 3600; let best = -1, top = 0.5; for (let j = i + 1; j < pieces.length; j++) { const b = pieces[j], gap = (b.t0 - a.t1) / 3600; if (gap > 3.5) { if (b.t0 > a.t1 + 4 * 3600) break; continue; } if (used[j] || b.yard !== a.yard || gap < 0.6 || TYPES[b.type].crew !== TYPES[a.type].crew || /metro|historic|cable/.test(a.type + b.type) && a.type !== b.type) continue; const w = wa + (b.t1 - b.t0) / 3600, span = (b.t1 - a.t0) / 3600; if (w > 9.2 || span > 12) continue; const val = w - Math.max(0, gap - 0.8) * 1.6 - Math.abs(w - 7.6) * 0.5 + (b.line === a.line ? 0.8 : 0); if (val > top) { top = val; best = j; } } const l = [a]; if (best >= 0) { used[best] = 1; l.push(pieces[best]); } duties.push({ yard: a.yard, type: a.type, crew: TYPES[a.type].crew, t0: l[0].t0 - 300, t1: l[l.length - 1].t1 + 300, pieces: l }); }); return s.duties = duties;
  }

  // Where a trip is at a time: { x, z, dir, stop: last stop of the pattern, still: at a stop } or null before and after.
  where(n, t) {
    const b = this.base(n), p = this.tpat[b], a = this.pfirst[p], m = this.pfirst[p + 1] - a, T = this.tbase[p] + this.ttime[b] * m, u = (t - this.start[n]) / this.fac[n]; if (u < 0 || u > this.times[T + m - 1]) return null; let lo = 0, hi = m - 1; while (hi - lo > 1) { const q = (lo + hi) >> 1; if (this.times[T + q] <= u) lo = q; else hi = q; }
    const s = this.times[T + lo], e = this.times[T + hi], hold = Math.min(16, (e - s) * 0.3), w = u - s < hold ? 0 : (u - s - hold) / Math.max(1e-6, e - s - hold); return { ...this.point(this.pseg[a + lo], w * w * (3 - 2 * w) * 0.35 + w * 0.65), stop: lo, still: w === 0 };
  }
  length(g) { const P = this.spts; if (!this.slen) this.slen = new Float32Array(this.sfirst.length - 1).fill(-1); if (this.slen[g] < 0) { let s = 0; for (let i = this.sfirst[g] + 1; i < this.sfirst[g + 1]; i++) s += Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); this.slen[g] = s; } return this.slen[g]; }
  point(g, u) { const P = this.spts, a = this.sfirst[g], b = this.sfirst[g + 1]; let d = this.length(g) * u, i = a + 1; for (; i < b - 1; i++) { const l = Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); if (d <= l) break; d -= l; } const dx = P[i * 2] - P[i * 2 - 2], dz = P[i * 2 + 1] - P[i * 2 - 1], l = Math.hypot(dx, dz) || 1, v = Math.min(1, d / l); return { x: P[i * 2 - 2] + dx * v, z: P[i * 2 - 1] + dz * v, dir: Math.atan2(dx, dz) }; }
}
