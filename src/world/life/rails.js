// Streetcars, light rail and cable cars by the timetable on their own tracks, among the cars of driving.js. Runs in the helper of the page and in Node; no three.js.
//   const T = new Rails(D);   T.add(items)          items: public/world/life/rails.bin (tools/bake/life/tracks.mjs); D: the Driving they are part of
//   T.wake(t)                         puts every trip that is under way into T.trips
//   T.enter(t)                        whoever is on a street near by now becomes a vehicle in D.cars, with c.rail = its way; away from tunnels and never in front of somebody's eyes
//   T.think(c, t, dt), T.move(c, t, dt)   how hard it speeds up or brakes; one step along the rails. The second car of a train (c.rear, its c.front is the first) is moved with the first
//   T.number(r, name, second)         { number, paint }: what is painted on it
// At the end of a line it goes round the loop, or draws ahead past a switch where the crew walks to the other end, or is pushed round on a turntable; it waits at the first stop and makes its next trip (joined, turn). Where no rails lead on it stands until nobody looks. One at a time uses a turning place (lock), the next one waits where it is out of the way. A vehicle keeps to its track and its timetable: it waits at a stop until it is time, stops at red lights and behind whoever stands on the track, and slows down for curves. On bridges, in cuts and in the first metres of a tunnel the rails have a height of their own; deeper inside a train is not to be seen.
import { FACTS, NUMBERS } from './models.js'; import { busKey } from './lines.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, BRAKE = 1.15 /* m/s² for a stop that is no surprise */, HARD = 2.6, GO = 0.95 /* m/s² when starting */, SIDE = 0.75 /* m/s² sideways in a curve */, STREET = 11.2, OWN = 15.2 /* m/s: 25 and 34 miles an hour */, DOOR = 1.6, LONGEST = 80, EARLY = 240 /* seconds before it starts a vehicle opens its doors at the first stop */, TAIL = 100, LINE = 10.5 /* metres before the middle of a crossing it stops */, SPIN = 24 /* seconds for half a turn on the turntable, pushed by hand */, STEPS = 7 /* and for the crew to get off or on */, ROUND = 4.5 /* metres a cable car sweeps round the middle */, APART = 2.6 /* metres between two tracks on which others pass */, SHOW = {};
const PCC = [1050, 1040, 1052, 1053, 1055, 1057, 1058, 1059, 1060, 1061, 1062, 1063, 1070, 1071, 1073, 1074, 1075, 1076, 1077, 1078]; // in the order of the liveries (rail.facts.js)
// Which model runs on which kind of line. coupled: how many cars make a train.
const has = n => FACTS[n]?.sections?.length > 0, MODEL = { historic: ['pcc'], metro: ['lrv'], cable: Object.keys(NUMBERS), cablelong: ['calcar'] };
export const PAIRS = new Set(['K', 'L', 'M', 'N']); // lines on which two cars run together
// At a short platform only the two middle sections of a coupled train fit.
// The same section must open on the page and take passengers in the helper.
export const besidePlatform = (flags, section) => !(flags & (32 << section));
const size = n => { const F = FACTS[n], a = F.sections[0], b = F.sections[1]; return { L: F.length, W: F.width, wb: a.guides[1] - a.guides[0], fo: a.guides[0] - a.ends[0], tl: b ? b.guides[1] - b.guides[0] : 0, hitch: b ? (a.behind ?? 0) + (b.gap ?? 0) : 0 }; };

export class Rails {
  constructor(D) { this.D = D; this.d = null; this.ways = new Map(); this.row = new Map(); this.clear(); }
  clear() { this.trips = []; this.next = 0; this.byRun = new Map(); this.busy = new Map(); // byRun: every trip that has begun, by its number; busy: which vehicle has which turning place, by the number of the vehicle
    this.stats = { came: 0, stops: 0, late: 0, most: 0, red: 0, held: 0 }; }
  add(items) { const it = items.find(i => i.name === 'rails') ?? items[0], u = items.find(i => i.name === 'turns'), d = this.d = Object.fromEntries(Object.entries(it.data).map(([k, v]) => [k, v.array ?? v])), n = d.wp.length, sum = a => { const o = new Uint32Array(n + 1); for (let i = 0; i < n; i++) o[i + 1] = o[i] + a[i]; return o; }; this.pts = sum(d.wn); this.stp = sum(d.wm); this.row.clear(); this.ways.clear(); this.chained = null; for (let i = 0; i < n; i++) this.row.set(d.wp[i], i); this.turns = new Map(); if (u) { const q = Object.fromEntries(Object.entries(u.data).map(([k, v]) => [k, v.array ?? v])); let a = 0; for (let i = 0; i < q.ta.length; i++) { this.turns.set(q.ta[i] * 4096 + q.tb[i], { l: q.tp.subarray(a, a + q.tn[i]), kind: q.tk?.[i] ?? 0, out: q.tr?.[i] ?? 0 }); a += q.tn[i]; } } }
  // The model of trip r of a line, or null when it does not run on rails that are drawn here. Every fifth streetcar of the F line comes from Milan; the Powell cars wear one of the numbers that are lettered.
  model(line, r) { const l = this.D.lines.lines.list[line], all = MODEL[l.type], m = all?.find(has); if (!m) return null; const v = this.D.lines.runs.d.rv[r]; return all.length > 1 ? all[v % all.length] : m === 'pcc' && has('milan') && v % 5 === 2 ? 'milan' : m; }
  // Metres of a whole train on way p.
  whole(p) { const { lines } = this.D.lines, l = lines.list[lines.d.pl[p]], m = MODEL[l.type].find(has); return FACTS[m].length * (m === 'lrv' && PAIRS.has(l.name) ? 2 : 1); }
  // The way of a pattern: its points with metres from the beginning, how fast one may go at each, where it is under ground, its stops and the lights it passes.
  way(p) {
    let w = this.ways.get(p); if (w !== undefined) return w; const i = this.row.get(p), { d } = this; if (i === undefined) { this.ways.set(p, null); return null; } const a = this.pts[i]; w = this.shape(p, d.wv.subarray(a, a + d.wn[i])); for (let k = 0; k < d.wm[i]; k++) { const j = this.stp[i] + k, at = d.ws[j] / 10, f = d.wd?.[j] ?? 0; w.stops.push({ i: d.wk[i] + k, at, side: (f & 1 ? 8 : 0) + (f & 4 ? 16 /* the platform is built as high as the floor: the steps stay up */ : 0) + (f & 8 ? 32 : 0), deep: !!this.at(w, at, {}).dark }); } this.ways.set(p, w); return w;
  }
  // From the last metres of way a round the loop and on along way b, for a vehicle that makes both trips; null where no rails lead from one to the other. tail: metres to where way a ends.
  // Where it is turned (kind 1: it changes direction, 2: on a turntable) the way begins at the turning place, and first is the way there from the last metres of way a, without stops, with then = the way back. nose: where the front is once it has turned.
  // clear: from there on the place is free for the next one. gate: metres before the end of way a where one waits while the place is taken; 0: at the last stop.
  joined(a, b) {
    const k = a * 4096 + b, was = this.ways.get(-1 - k); if (was !== undefined) return was; const T = this.turns?.get(k), A = T && this.way(a), B = T && this.way(b); if (!A || !B) { this.ways.set(-1 - k, null); return null; } const { d } = this, i = this.row.get(a), j = this.row.get(b); let from = 0; while (from < A.n - 2 && A.s[from + 1] < A.len - TAIL) from++;
    const one = d.wv.subarray(this.pts[i] + from, this.pts[i] + d.wn[i]), two = d.wv.subarray(this.pts[j], this.pts[j] + d.wn[j]); let w, off; if (!T.kind) { w = this.shape(b, [...one, ...T.l, ...two]); w.tail = w.s[one.length - 1]; off = w.s[one.length + T.l.length]; } else {
      const L = this.whole(b), half = T.kind === 2 ? L / 2 : 0, back = T.l.subarray(T.out), V = this.shape(b, [...one, ...T.l.subarray(0, T.out)], 0, half), O = {}, far = (u, s, v, a, b) => { this.at(u, s, O); let low = 1e9; for (let k = 1; k < v.n; k++) { if (v.s[k] < a || v.s[k - 1] > b) continue; const ux = v.x[k] - v.x[k - 1], uz = v.z[k] - v.z[k - 1], g = clamp(((O.x - v.x[k - 1]) * ux + (O.z - v.z[k - 1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); low = Math.min(low, hyp(v.x[k - 1] + ux * g - O.x, v.z[k - 1] + uz * g - O.z)); } return low; };
      w = this.shape(b, [...back, ...two], half); off = w.s[back.length + (half ? 1 : 0)]; Object.assign(V, { tail: V.s[one.length - 1], then: w, kind: T.kind }); Object.assign(w, { first: V, kind: T.kind, tail: 0, nose: L }); let s = half ? half + ROUND : 1; if (!half) while (s < Math.min(w.len, 600) && far(w, s, V, 0, V.len) < APART) s++; w.clear = s + L;
      let g = V.tail; while (g > 1 && far(V, g, w, 0, w.clear + 60) < APART) g--; const last = A.stops.at(-1).at; w.gate = V.tail - g > A.len - last + 0.2 ? V.tail - g + 0.5 : 0; const spots = w.spots = []; for (const u of [V, w]) for (let s = u === V ? Math.max(0, V.tail - 5) : 0; s <= (u === V ? V.len : Math.max(off, w.clear - L)); s += 3) { this.at(u, s, O); spots.push(O.x, O.z); }
    } w.stops = B.stops.map(o => ({ ...o, at: o.at + off })); this.ways.set(-1 - k, w); return w;
  }
  // Whether two turning places use the same rails.
  clash(a, b) { if (a === b) return true; const m = a.meets ??= new Map(); let v = m.get(b); if (v !== undefined) return v; v = false; const p = a.spots, q = b.spots; for (let i = 0; i < p.length && !v; i += 2) for (let j = 0; j < q.length; j += 2) if (Math.abs(p[i] - q[j]) < APART && Math.abs(p[i + 1] - q[j + 1]) < APART) { v = true; break; } m.set(b, v); return v; }
  taken(v, w) { for (const [u, o] of this.busy) if (u !== v && this.clash(w, o)) return true; return false; }
  lock(v, w) { if (this.busy.get(v) === w) return true; if (this.taken(v, w)) return false; this.busy.set(v, w); return true; }
  vehicle(e) { return this.D.lines.runs.d.rv[e.r]; }
  // The way along which trip e goes on as the next one, or null.
  following(e) { if (e.then === undefined) { const r = this.after.get(e.r), { rp } = this.D.lines.runs.d; e.then = r === undefined ? null : this.joined(rp[e.r], rp[r]); } return e.then; }
  // lead, on: metres to go on straight before the first and behind the last point.
  shape(p, list, lead = 0, on = 0) {
    const { d } = this, f = lead ? 1 : 0, m = list.length, n = m + f + (on ? 1 : 0), x = new Float32Array(n), z = new Float32Array(n), y = new Float32Array(n).fill(NaN), s = new Float32Array(n), v = new Float32Array(n), dark = new Uint8Array(n), own = new Uint8Array(n);
    for (let i = 0; i < m; i++) { const q = list[i], k = i + f; x[k] = d.tx[q] / 50; z[k] = d.tz[q] / 50; dark[k] = d.tv[q] & 1; own[k] = d.tv[q] & 5 ? 1 : 0; if (d.ty && d.ty[q] !== -32768) y[k] = d.ty[q] / 50; }
    const out = (to, at, step, far) => { let k = at + step; while (k > f && k < f + m - 1 && hyp(x[k] - x[at], z[k] - z[at]) < 0.5) k += step; const l = hyp(x[at] - x[k], z[at] - z[k]) || 1; x[to] = x[at] + (x[at] - x[k]) / l * far; z[to] = z[at] + (z[at] - z[k]) / l * far; y[to] = y[at]; dark[to] = dark[at]; own[to] = own[at]; }; if (lead) out(0, 1, 1, lead); if (on) out(n - 1, n - 2, -1, on); for (let k = 1; k < n; k++) s[k] = s[k - 1] + hyp(x[k] - x[k - 1], z[k] - z[k - 1]);
    for (let k = 0; k < n; k++) { let R = 1e9, a = k - 1, b = k + 1; while (a > 0 && s[k] - s[a] < 0.05) a--; while (b < n - 1 && s[b] - s[k] < 0.05) b++; if (a >= 0 && b < n) { const ux = x[k] - x[a], uz = z[k] - z[a], vx = x[b] - x[k], vz = z[b] - z[k], l = Math.min(hyp(ux, uz), hyp(vx, vz)) || 1, turn = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)); if (turn > 0.02) R = l / turn; } v[k] = Math.max(2.8, Math.sqrt(SIDE * R)); }
    for (let k = 0; k < n; k++) if (dark[k]) { let m = k; while (m + 1 < n && dark[m + 1]) m++; const a = k ? y[k - 1] : NaN, b = m + 1 < n ? y[m + 1] : NaN, mid = (s[k] + s[m]) / 2; for (let j = k; j <= m; j++) y[j] = a === a && (s[j] < mid || b !== b) ? a : b; k = m; } // out of sight: as high as the nearer mouth
    return { p, rail: true, n, x, z, y, s, v, dark, own, stops: [], len: s[n - 1], cross: null };
  }
  // Lights along a way: where one stops for each and which of its two streets one is on.
  lights(w) {
    const o = w.cross = [], { R } = this.D, L = R.lit; if (!L) return o; const seen = new Map(), O = {}; for (let s = 0; s < w.len; s += 8) { this.at(w, s, O); if (O.dark) continue; const i = Math.floor(O.x / 40), j = Math.floor(O.z / 40); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of R.grid.get((i + a) * 4096 + j + b) ?? []) { const d = hyp(L.at[k * 2] - O.x, L.at[k * 2 + 1] - O.z); if (d > 17) continue; const q = seen.get(k); if (q && s - q.s < 60 ? d < q.d : true) { const c = { s, d, no: k, street: Math.abs(O.dx * L.d[k * 2] + O.dz * L.d[k * 2 + 1]) > 0.7 ? 0 : 1 }; if (q && s - q.s < 60) o[o.indexOf(q)] = c; else o.push(c); seen.set(k, c); } } } for (const q of o) q.line = this.line(w, q); return o.sort((a, b) => a.s - b.s);
  }
  // Where the lanes beside the track stop for this light, in metres along the way.
  line(w, q) {
    const { R } = this.D, L = R.lit, X = L.at[q.no * 2], Z = L.at[q.no * 2 + 1], O = {}; let best = q.s - LINE, low = 11; if (!this.nodes) { this.nodes = new Map(); for (let v = 0; v < R.n; v++) { const k = Math.floor(R.nx[v * 2] / 40) * 4096 + Math.floor(R.nx[v * 2 + 1] / 40), l = this.nodes.get(k); if (l) l.push(v); else this.nodes.set(k, [v]); } }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const v of this.nodes.get((Math.floor(X / 40) + a) * 4096 + Math.floor(Z / 40) + b) ?? []) for (let i = R.first[v]; i < R.first[v + 1]; i++) { const l = R.next[i] ^ 1; if (R.light(l)?.no !== q.no) continue; const p = R.lane(l, 0), [hx, hz] = R.heading(l, 1); if (!p) continue; const x = p.x[p.n - 1], z = p.z[p.n - 1]; for (let s = Math.max(0, q.s - 34); s < q.s + 2; s += 1.5) { this.at(w, s, O); if (O.dx * hx + O.dz * hz < 0.85 || Math.abs((x - O.x) * O.dx + (z - O.z) * O.dz) > 0.8) continue; const d = Math.abs((x - O.x) * O.dz - (z - O.z) * O.dx); if (d < low) { low = d; best = s - 0.6; } } } return best;
  }
  at(w, s, o) { const S = w.s; let a = 0, b = w.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const l = S[b] - S[a] || 1, u = (s - S[a]) / l; o.i = a; o.x = w.x[a] + (w.x[b] - w.x[a]) * u; o.z = w.z[a] + (w.z[b] - w.z[a]) * u; o.dx = (w.x[b] - w.x[a]) / l; o.dz = (w.z[b] - w.z[a]) / l; o.y = w.y[a] + (w.y[b] - w.y[a]) * clamp(u, 0, 1); o.dark = w.dark[a] & w.dark[b]; o.own = w.own[a] & w.own[b]; return o; }
  point(w, s) { const o = this.at(w, s, this.P ??= {}); return [o.x, o.z]; }
  spot(e, t) { this.go(e, t); return this.point(e.way, e.d); }

  // ---- by the timetable
  wake(t) {
    const { lines } = this.D, Q = lines.runs; if (!Q || !lines.lines || !this.d) return; if (this.chained !== Q) this.chain(); while (this.next < this.order.length && this.from.get(this.order[this.next]) <= t) this.begin(this.order[this.next++], t);
  }
  begin(r, t) { let e = this.byRun.get(r); if (e) return e; const { lines } = this.D, p = lines.runs.d.rp[r], line = lines.lines.d.pl[p], prev = this.before.get(r), w = prev === undefined ? this.way(p) : this.joined(lines.runs.d.rp[prev], p), end = lines.time(r, w.stops[w.stops.length - 1].i) + 25; e = { r, way: w, line, name: this.model(line, r), j: 0, d: 0, end, car: null, done: end <= t, prev }; this.byRun.set(r, e); if (!e.done) this.trips.push(e); return e; }
  // Which trip a vehicle makes after which, and from when on it is to be seen: since the end of the trip before where it can go on from there, otherwise four minutes before it starts.
  chain() {
    const { lines } = this.D, Q = lines.runs, by = new Map(), all = []; this.chained = Q; this.after = new Map(); this.before = new Map(); this.from = new Map(); this.odd = new Set(); /* trips on which the car that was built in front runs behind */ for (let r = 0; r < Q.n; r++) { const p = Q.d.rp[r], w = this.way(p); if (!w || w.stops.length < 2 || !this.model(lines.lines.d.pl[p], r)) continue; all.push(r); const v = Q.d.rv[r], a = by.get(v); by.set(v, r); this.from.set(r, Q.d.rs[r] / 10 - EARLY); const on = a === undefined ? null : this.joined(Q.d.rp[a], p); if (!on) continue; const end = lines.time(a, this.way(Q.d.rp[a]).stops.at(-1).i); if (Q.d.rs[r] / 10 - end > 3600) continue; if (this.odd.has(a) !== (on.kind === 1)) this.odd.add(r); this.after.set(a, r); this.before.set(r, a); this.from.set(r, Math.min(end + 5, this.from.get(r))); }
    this.order = all.sort((a, b) => this.from.get(a) - this.from.get(b));
  }
  // The trip is over: the vehicle goes on as its next one. The rails are the same, only counted from another beginning. null: somebody is still at the turning place.
  hand(c) {
    const e = c.e, r = this.after.get(e.r); if (r === undefined) return false; const n = this.begin(r, this.D.t); if (n.car || n.done) return false; if (n.way.first && !this.lock(this.vehicle(e), n.way)) return null; const w = n.way.first ?? n.way, s = c.s - e.way.len + w.tail; e.car = null; e.done = true; n.car = c;
    for (let q = c, k = 0; q; q = q.rear, k++) { q.e = n; q.rail = w; q.s = s - k * c.L; q.key = busKey(r) + k / 2; q.bus = { ...q.bus, e: n, r, way: n.way, j: 0, since: -1, door: 0, dwell: 0, left: -99, side: 0, hold: 0, shut: false, visit: null }; if (q.slot >= 0) this.D.out.signs.push([q.slot, q.key, this.D.lines.label(q)]); } this.D.folk?.rides?.next(c, e.r); return true;
  }
  // Where a trip should be at t: at a stop until it leaves, then steadily on to the next.
  go(e, t) { const { stops } = e.way, { lines } = this.D; let j = e.j; if (j && lines.time(e.r, stops[j - 1].i) > t) j = 0; while (j < stops.length && lines.time(e.r, stops[j].i) <= t) j++; e.j = j; if (!j) e.d = stops[0].at; else if (j >= stops.length) e.d = stops[j - 1].at; else { const a = lines.time(e.r, stops[j - 1].i), b = lines.time(e.r, stops[j].i); e.d = stops[j - 1].at + (stops[j].at - stops[j - 1].at) * clamp((t - a) / Math.max(5, b - a - 14), 0, 1); } }
  enter(t) {
    const { D } = this, O = {}; for (let i = 0; i < this.trips.length; i++) {
      const e = this.trips[i]; if (e.car) continue; this.go(e, t); if (e.done || t > e.end) { this.trips[i--] = this.trips[this.trips.length - 1]; this.trips.pop(); continue; } const w = e.way, z = size(e.name), long = z.L * (e.pairs ?? (e.pairs = this.pairs(e))) + 0.6; if (e.prev !== undefined && this.byRun.get(e.prev)?.car) continue; /* it is still on the way here */ let s = Math.max(e.d, 0.5); if (!e.j && w.tail !== undefined) while (s > Math.max(long, w.clear ?? 0) + 5 && this.ahead(w, s, long + 3, null)) s -= 5; /* others wait there already: behind them */ if (w.first && s < w.clear && this.taken(this.vehicle(e), w)) continue; if (e.past !== undefined && s < e.past + 12) continue; this.at(w, s, O); if (O.dark || hyp(O.x - D.x, O.z - D.z) > D.far(true) + 40) continue;
      // it comes out of a tunnel, or it was too far away until now
      const mouth = this.mouth(w, s); if (!D.quiet && !mouth && D.seen(O.x, O.z)) continue; if (this.ahead(w, s, long + 3, null) || this.behind(w, s, long)) continue; const v = Math.min(mouth ? 6 : e.j && e.j < w.stops.length ? Math.min(7, w.v[O.i]) : 0, FACTS[e.name].top ?? 99); if (w.first && s < w.clear) this.lock(this.vehicle(e), w); let front = null; for (let k = 0; k < e.pairs; k++) front = this.make(e, s - k * z.L, v, front, z);
    }
  }
  number(r, name, second) {
    const { lines } = this.D, Q = lines.runs; if (this.ranked !== Q) { this.ranked = Q; this.rank = new Map(); const seen = {}; for (let i = 0; i < Q.n; i++) { const v = Q.d.rv[i]; if (this.rank.has(v)) continue; const m = this.model(lines.lines.d.pl[Q.d.rp[i]], i); if (m) this.rank.set(v, seen[m] = (seen[m] ?? -1) + 1); } }
    const k = this.rank.get(Q.d.rv[r]) ?? 0; if (name === 'lrv') return { number: 2001 + (k * 2 + (second ? 1 : 0)) * 7 % 249, paint: 0 }; if (NUMBERS[name]) return { number: NUMBERS[name], paint: 0 }; const P = FACTS[name].paint, i = k % P.length; return { number: name === 'pcc' ? PCC[i] : P[i][1], paint: i };
  }
  pairs(e) { const l = this.D.lines.lines.list[e.line]; return e.name === 'lrv' && PAIRS.has(l.name) ? 2 : 1; }
  mouth(w, s) { const O = {}; for (let d = 6; d <= 40; d += 6) if (s - d > 0 && this.at(w, s - d, O).dark) return true; return false; }
  make(e, s, v, front, z) {
    const { D } = this, key = busKey(e.r) + (front ? 0.5 : 0), c = { e, key, rail: e.way, front, n: 0, k: 0, s, v, a: 0, L: z.L, W: z.W, wb: z.wb, fo: z.fo, tl: z.tl, hitch: z.hitch, run: 0, slot: -1, x: NaN, z: NaN, rx: NaN, rz: NaN, y: NaN, yr: NaN, tx: NaN, tz: NaN, ty: NaN, steer: 0, blink: 0, stuck: 0, gone: false, turn: null, top: FACTS[e.name].top ?? 0, own: null, piece: null, plan: [], locks: [], vehicle: -1 - D.model(e.name), paint: 0, lead: null, eyed: null, bus: { e, r: e.r, way: e.way, j: e.j, since: -1, door: 0, out: 0, dwell: 0, left: -99, side: 0, name: e.name, second: e.pairs > 1 && !!front !== this.odd.has(e.r) }, pulls: 0 };
    if (!front) e.car = c; else front.rear = c; D.cars.push(c); this.stats.came++; this.place(c); D.mark(c); return c;
  }
  // Metres along way w from s to the next vehicle that stands or drives on these rails, within far, and how fast it goes the same way: { d, v, c } or null. me: who asks; without it, whether there is room for something so long that ends at s.
  ahead(w, s, far, me) {
    const { D } = this, A = this.A ??= {}, long = this.long ??= []; long.length = 0; this.at(w, s, A); for (const c of D.cars) if ((c.rail || c.L > 14) && !c.gone && c !== me && !(me && (c.front === me || me.front === c)) && hyp(c.x - A.x, c.z - A.z) < far + 30) long.push(c);
    for (let d = me ? 0.6 : 3 - far; d < (me ? far : 4); d += 2.4) {
      if (me && s + d < 0 || s + d > w.len + (w.then ? 4 : 0)) continue; this.at(w, s + d, A); if (A.dark) continue; let go = null, who = null; for (const c of long) { if (A.own && !c.rail) continue; go = hits(A, c); if (go !== null) { who = c; break; } }
      if (go === null && !A.own) { const a = Math.floor(A.x / 12), b = Math.floor(A.z / 12); for (let i = -1; i <= 1 && go === null; i++) for (let j = -1; j <= 1 && go === null; j++) for (let k = D.head[(Math.imul(a + i, 73856093) ^ Math.imul(b + j, 19349663)) & 4095]; k >= 0; k = D.next[k]) { const c = D.marks[k]; if (c.gone || c.rail || c.L > 14) continue; go = hits(A, c); if (go !== null) { who = c; break; } } }
      if (go !== null) return { d: Math.max(0, d - 1.2), v: who.v * Math.max(0, go), c: who }; } return null;
  }
  behind(w, s, long) { const { D } = this; for (const c of D.cars) if (c.rail && !c.gone && c.rail.p !== undefined && hyp(c.x - this.at(w, s, this.B ??= {}).x, c.z - this.B.z) < long + 24 && (c.x - c.rx) * this.B.dx + (c.z - c.rz) * this.B.dz > 0 && Math.abs((c.x - this.B.x) * this.B.dz - (c.z - this.B.z) * this.B.dx) < 1.5) return true; return false; }

  // Where vehicles stand or drive on rails, for the cars (Driving.rails): x, z, direction and speed of a point every nine metres, as they were at moment at.
  points(t, at, out) { for (const c of this.D.cars) if (c.rail && !c.gone) { const n = Math.ceil(c.L / 9), O = this.O ??= {}, b = c.v * (t - at); for (let k = 0; k < n; k++) { this.at(c.rail, c.s - c.L * (k + 0.5) / n, O); if (!O.own) out.push(O.x - O.dx * b, O.z - O.dz * b, O.dx, O.dz, c.v); } } return out; }

  // ---- driving
  think(c, t, dt) {
    if (c.front) return; if (c.turn) { c.a = 0; c.lead = null; return; } const { D } = this, w = c.rail, b = c.bus, st = w.stops[b.j], v = c.v, to = (d, u = 0) => { const g = Math.max(0, d), s = Math.sqrt(u * u + 2 * BRAKE * g); return g < 0.25 && u < 0.1 ? -v / 0.4 : clamp((s - v) / 0.7, -HARD, GO); };
    let want = c.top || (w.dark[Math.max(0, this.at(w, c.s, O1).i)] ? OWN * 1.3 : STREET); if (w.then) want = Math.min(want, 4 + Math.max(0, w.len - c.s - 40) / 8); if (st) { const last = b.j === w.stops.length - 1, left = D.lines.time(b.r, st.i) - (last ? 3 : 14) - t; want = Math.min(want, left < 1 ? 99 : Math.max(last ? 3 : 6, (st.at - c.s) / left * 1.3)); } let a = clamp((want - v) / 1.2, -BRAKE, GO); c.lead = null;
    // curves
    for (let i = O1.i; i < w.n && w.s[i] - c.s < 50; i++) { const g = w.s[i] - c.s; if (g < -c.L) continue; const lim = Math.sqrt(w.v[i] ** 2 + 2 * BRAKE * Math.max(0, g)); if (v > lim) a = Math.min(a, clamp((lim - v) / 0.6, -HARD, 0)); else a = Math.min(a, (lim - v) / 0.6); }
    // to the turning place; or it has arrived and waits until that is free, or for good
    if (w.then) a = Math.min(a, to(w.len - c.s)); else if (!st) a = -v / 0.4; const on = w.then ? null : this.following(c.e); if (on?.gate) { const g = w.len - on.gate - c.s; if (g > -1 && g < 12 + v * v / (2 * BRAKE) * 1.3 && !this.lock(this.vehicle(c.e), on)) { a = Math.min(a, to(g)); c.lead = 'turn'; } }
    // the next stop: open the doors, wait until it is time, go. Before the first trip they stay shut until some minutes before it starts
    if (st) {
      const d = st.at - c.s; if (b.since < 0) { if (!b.j && w.tail !== undefined && D.lines.time(b.r, st.i) - t > EARLY) a = Math.min(a, to(d)); else if (d < -6) { D.lines.standing.delete(b.r * 128 + st.i); b.j++; } else if (d < 0.8 && v < 0.35) { b.since = t; b.side = st.side; const n = D.lines.runs.d.rx[D.lines.runs.first[b.r] + st.i]; b.dwell = 7 + Math.min(45, n * 1.3 / (e2(c) ? 2 : 1)); D.lines.standing.set(b.r * 128 + st.i, c); a = -v; } else if (d < 90) a = Math.min(a, to(d)); }
      else { a = -v / 0.4; const plan = D.lines.time(b.r, st.i), go = t - b.since > b.dwell + DOOR && t > plan - 2 && (!(b.hold > t) || t - b.since > LONGEST || b.shut); b.shut = go; b.door = clamp(b.door + (go ? -dt : dt) / DOOR, 0, 1); if (go && b.door <= 0) { const late = t - plan; this.stats.stops++; this.stats.late += Math.max(0, late); if (late > this.stats.most) this.stats.most = late; D.lines.standing.delete(b.r * 128 + st.i); b.since = -1; b.shut = false; b.left = t; b.j++; } }
    }
    // lights
    if (b.since < 0) { const L = w.cross ?? this.lights(w); for (const q of L) { const g = q.line - c.s; if (g < -1.5) continue; if (g > 70) break; const s = D.R.shows(q, t + D.off, SHOW); if (s === 0 || s === 1 && g > v * v / (2 * 1.7)) { if (g > -1.5) { a = Math.min(a, to(g)); c.lead = 'light'; } break; } } }
    // whoever is on the track
    const far = 10 + v * v / (2 * BRAKE) + v * 1.2, o = b.since < 0 || v > 0.1 ? this.ahead(w, c.s, Math.min(60, far), c) : null; if (o) { a = Math.min(a, to(o.d - 1.8, o.v)); c.lead = o.c.rail ? 'train' : 'car'; if (v < 0.2) this.stats.held += dt; }
    if (this.D.folk && !this.D.quiet && b.since < 0) { const g = this.folk(c, t); if (g < 30) { a = Math.min(a, to(g - 1.5)); c.lead = 'people'; } }
    c.a = clamp(a, -HARD, GO);
  }
  // Metres to somebody on foot on the rails in front; looked for four times a second.
  folk(c, t) { if (t < c.asked && c.folkD < 1e8) return Math.max(0.2, c.folkD - (c.run - c.folkRun)); if (t < c.asked) return 1e9; c.asked = t + 0.25; c.folkD = 1e9; c.folkRun = c.run; const F = this.D.folk.people, w = c.rail, A = this.C ??= {}, far = 6 + c.v * c.v / 2.2 + c.v; if (!F?.size || far < 7 && c.v < 0.3) { /* starting: only right in front */ } this.at(w, c.s + 3, A); const mx = A.x, mz = A.z; let near = null; for (const p of F.values()) { if (p.bus || p.ride || !(Math.abs(p.x - mx) < far + 6) || !(Math.abs(p.z - mz) < far + 6)) continue; (near ??= []).push(p); } if (!near) return 1e9; for (let d = 0.8; d < Math.min(28, far); d += 1.4) { this.at(w, c.s + d, A); if (A.own) break; for (const p of near) if (Math.abs((p.x - A.x) * A.dz - (p.z - A.z) * A.dx) < 1.35 && Math.abs((p.x - A.x) * A.dx + (p.z - A.z) * A.dz) < 0.9) { c.folkD = d; return d; } } return 1e9; }
  move(c, t, dt) {
    if (c.front) return; const { D } = this, w = c.rail, r = c.rear, b = c.bus, v1 = Math.max(0, c.v + c.a * dt), ds = (c.v + v1) / 2 * dt; c.v = v1; c.s += ds; c.run += ds; if (v1 < 0.2) c.stuck += dt; else c.stuck = 0; this.place(c); if (c.e.way.first && !w.then && c.s > c.e.way.clear) { const u = this.vehicle(c.e); if (this.busy.get(u) === c.e.way) this.busy.delete(u); }
    if (r) { r.v = v1; r.a = c.a; r.s = c.s - c.L; r.run = c.run; for (const k of ['j', 'door', 'since', 'side', 'left', 'shut']) r.bus[k] = b[k]; if (b.side & 32) r.bus.side = (b.side & ~32) | 64; this.place(r); }
    if (w.then) { const f = this.turn(c, t); if (f.rail !== w) { for (let q = f; q; q = q.rear) if (q.slot >= 0) D.tell(q, t); return; } } const O = this.at(w, c.s, this.O ??= {}), over = !w.then && b.j >= w.stops.length && b.since < 0, gone = O.dark && this.at(w, c.s - c.L * (r ? 2 : 1), this.O).dark; if (D.quiet) { const h = over && this.hand(c); if (h || h === null) return; if (gone || over) { D.leave(c, t); c.e.done ||= over; } return; }
    if (gone) { c.e.past = w.then ? undefined : c.s; D.leave(c, t); return; } const h = over && this.hand(c); if (h) { for (let q = c; q; q = q.rear) if (q.slot >= 0) D.tell(q, t); return; } const out = q => hyp(q.x - D.x, q.z - D.z) > D.far(true) + 90; if (out(c) && (!r || out(r)) || over && h !== null && !D.seen(c.x, c.z) && !(r && D.seen(r.x, r.z))) { c.e.done ||= over; D.leave(c, t); return; }
    for (let q = c; q; q = q.rear) { if (q.slot < 0) { q.slot = D.free.pop() ?? D.top++; D.out.come.push([q.slot, q.vehicle, q.paint, q.key, t]); D.out.buses.push(D.lines.label(q)); } D.tell(q, t); }
  }
  // At the turning place: the crew walks to the other end, or gets off and pushes the car round. → the car that is in front now; from then on it is on the way back.
  turn(c, t) {
    const w = c.rail, W = w.then, B = this.D.folk?.rides, r = c.rear, all = r ? [c, r] : [c]; let q = c.turn; if (!q) {
      if (w.len - c.s > 0.4 || c.v > 0.08) return c; c.v = c.a = 0; if (w.kind === 1) { c.turn = { t0: t, end: t + (r ? 50 : 25) }; B?.ends(c, t); } else {
        const s = c.s, m = () => [c.x - (c.x - c.rx) / c.wb * (c.L / 2 - c.fo), c.z - (c.z - c.rz) / c.wb * (c.L / 2 - c.fo), Math.atan2(c.x - c.rx, c.z - c.rz)], [x0, z0, h0] = m(); c.rail = W; c.s = W.nose; this.place(c); const [x1, z1, h1] = m(); c.rail = w; c.s = s; this.place(c);
        c.turn = q = { t0: t, t1: t + STEPS, t2: t + STEPS + SPIN, end: t + SPIN + 2 * STEPS, x0, z0, h0, x1, z1, dh: Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) }; B?.push(c, q); } return c; }
    if (w.kind === 1 && r) for (const o of all) { o.bus.side = 0; o.bus.door = clamp(Math.min((t - q.t0) / DOOR, (q.end - 0.5 - t) / DOOR), 0, 1); } // the way beside two cars leads out through a door and in again
    if (t < q.end) return c; const first = r ?? c, s = w.kind === 1 ? w.len - c.s + W.nose : W.nose; if (w.kind === 1) { for (const o of all) if (o.slot >= 0) this.D.tell(o, t); if (r) { r.front = null; r.rear = c; c.rear = null; c.front = r; r.e.car = r; } } // the old way round and the new one at the same moment
    c.turn = null; for (let o = first, k = 0; o; o = o.rear, k++) { o.rail = W; o.s = s - k * c.L; o.v = o.a = 0; o.key = busKey(o.e.r) + k / 2; o.bus = { ...o.bus, j: 0, since: -1, door: 0, dwell: 0, hold: 0, visit: null, shut: false }; this.place(o); if (r && o.slot >= 0) this.D.out.signs.push([o.slot, o.key, this.D.lines.label(o), t]); } B?.turned(first, t); return first;
  }
  leave(c, t) { const { D } = this, u = this.vehicle(c.e); if (!c.front && this.busy.has(u) && c.e.car === c) this.busy.delete(u); for (const k of [c.bus.r * 128 + (c.rail.stops[c.bus.j]?.i ?? 0)]) if (D.lines.standing.get(k) === c) D.lines.standing.delete(k); c.gone = true; if (c.e.car === c) c.e.car = null; if (c.slot >= 0) { D.out?.go.push([c.slot, t]); D.leaving.push([c.slot, t]); c.slot = -1; } if (c.rear && !c.rear.gone) this.leave(c.rear, t); }
  // Both ends of each section on the rails, each at its own height (NaN: on the ground).
  place(c) {
    const w = c.rail, O = this.O ??= {}, s = c.s - c.fo, q = c.turn; if (q?.t2) { const u = swing((this.D.t - q.t1) / (q.t2 - q.t1)), h = q.h0 + q.dh * u, dx = Math.sin(h), dz = Math.cos(h), x = q.x0 + (q.x1 - q.x0) * u, z = q.z0 + (q.z1 - q.z0) * u, a = c.L / 2 - c.fo; c.x = x + dx * a; c.z = z + dz * a; c.rx = x + dx * (a - c.wb); c.rz = z + dz * (a - c.wb); c.y = c.yr = NaN; return; }
    this.at(w, s, O); c.x = O.x; c.z = O.z; c.y = O.y; this.at(w, s - c.wb, O); c.rx = O.x; c.rz = O.z; c.yr = O.y; if (c.tl) { this.at(w, s - c.wb - c.hitch - c.tl, O); c.tx = O.x; c.tz = O.z; c.ty = O.y; }
  }
}
// How far a turntable has come after a share u of its time: pushed on gently and stopped gently.
export const swing = u => { const a = 0.12, k = 1 - a; return u <= 0 ? 0 : u >= 1 ? 1 : u < a ? u * u / (2 * a * k) : u > k ? 1 - (1 - u) ** 2 / (2 * a * k) : (u - a / 2) / k; };
const O1 = {}, e2 = c => !!c.rear;
// Is point A of the track, a train's half width on both sides, inside one of the bodies of c? Then how far c goes the way of the track, -1 to 1, else null.
const box = (A, fx, fz, bx, bz, over, half, back = over) => { const l = hyp(fx - bx, fz - bz) || 1, hx = (fx - bx) / l, hz = (fz - bz) / l, ex = A.x - (fx + bx) / 2, ez = A.z - (fz + bz) / 2, u = ex * hx + ez * hz, go = hx * A.dx + hz * A.dz; return u < l / 2 + over + 0.4 && u > -l / 2 - back - 0.4 && Math.abs(ex * hz - ez * hx) < half + (go < -0.5 ? 0.3 : 1.2) /* two that meet pass each other, even if it is tight */ ? go : null; };
const hits = (A, c) => box(A, c.x, c.z, c.rx, c.rz, c.fo, c.W / 2, c.tl ? c.fo : c.L - c.fo - c.wb) ?? (c.tl && c.tx === c.tx ? box(A, c.rx, c.rz, c.tx, c.tz, 3.9, c.W / 2) : null);
