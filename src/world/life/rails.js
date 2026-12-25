// Streetcars, light rail and cable cars by the timetable on their own tracks, among the cars of driving.js. Runs in the helper of the page and in Node; no three.js.
//   const T = new Rails(D);   T.add(items)          items: public/world/life/rails.bin (tools/bake/life/tracks.mjs); D: the Driving they are part of
//   T.wake(t)                         puts every trip that is under way into T.trips
//   T.enter(t)                        whoever is on a street near by now becomes a vehicle in D.cars, with c.rail = its way; away from tunnels and never in front of somebody's eyes
//   T.think(c, t), T.move(c, t, dt)   how hard it speeds up or brakes; one step along the rails
// A vehicle keeps to its track and its timetable: it waits at a stop until it is time, stops at red lights and behind whoever stands on the track, and slows down for curves. In a tunnel it is not to be seen.
import { FACTS } from '../assets/vehicles/facts.js'; import { busKey } from './lines.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, BRAKE = 1.15 /* m/s² for a stop that is no surprise */, HARD = 2.6, GO = 0.95 /* m/s² when starting */, SIDE = 0.75 /* m/s² sideways in a curve */, STREET = 11.2, OWN = 15.2 /* m/s: 25 and 34 miles an hour */, DOOR = 1.6, LONGEST = 80, EARLY = 240, LINE = 10.5 /* metres before the middle of a crossing it stops */, SHOW = {};
// Which model runs on which kind of line. coupled: how many cars make a train.
const has = n => FACTS[n]?.sections?.length > 0, MODEL = { historic: ['pcc'], metro: ['lrv'] }, PAIRS = new Set(['K', 'L', 'M', 'N']);
export const RAILS = ['pcc', 'milan', 'lrv'].filter(has);
const size = n => { const F = FACTS[n], a = F.sections[0], b = F.sections[1]; return { L: F.length, W: F.width, wb: a.guides[1] - a.guides[0], fo: a.guides[0] - a.ends[0], tl: b ? b.guides[1] - b.guides[0] : 0, hitch: b ? (a.behind ?? 0) + (b.gap ?? 0) : 0 }; };

export class Rails {
  constructor(D) { this.D = D; this.d = null; this.ways = new Map(); this.row = new Map(); this.clear(); }
  clear() { this.trips = []; this.next = 0; this.stats = { came: 0, stops: 0, late: 0, most: 0, red: 0, held: 0 }; }
  add([it]) { const d = this.d = Object.fromEntries(Object.entries(it.data).map(([k, v]) => [k, v.array ?? v])), n = d.wp.length, sum = a => { const o = new Uint32Array(n + 1); for (let i = 0; i < n; i++) o[i + 1] = o[i] + a[i]; return o; }; this.pts = sum(d.wn); this.stp = sum(d.wm); this.row.clear(); this.ways.clear(); for (let i = 0; i < n; i++) this.row.set(d.wp[i], i); }
  // The model of trip r of a line, or null when it does not run on rails that are drawn here. Every fifth streetcar of the F line comes from Milan.
  model(line, r) { const l = this.D.lines.lines.list[line], m = MODEL[l.type]?.find(has); if (!m) return null; return m === 'pcc' && has('milan') && this.D.lines.runs.d.rv[r] % 5 === 2 ? 'milan' : m; }
  // The way of a pattern: its points with metres from the beginning, how fast one may go at each, where it is under ground, its stops and the lights it passes.
  way(p) {
    let w = this.ways.get(p); if (w !== undefined) return w; const i = this.row.get(p), { d } = this; if (i === undefined) { this.ways.set(p, null); return null; } const a = this.pts[i], n = d.wn[i], x = new Float32Array(n), z = new Float32Array(n), y = new Float32Array(n).fill(NaN), s = new Float32Array(n), v = new Float32Array(n), dark = new Uint8Array(n);
    for (let k = 0; k < n; k++) { const q = d.wv[a + k]; x[k] = d.tx[q] / 50; z[k] = d.tz[q] / 50; dark[k] = d.tv[q] & 1; if (d.ty && d.ty[q] !== -32768) y[k] = d.ty[q] / 50; if (k) s[k] = s[k - 1] + hyp(x[k] - x[k - 1], z[k] - z[k - 1]); }
    for (let k = 0; k < n; k++) { let R = 1e9; if (k && k < n - 1) { const ux = x[k] - x[k - 1], uz = z[k] - z[k - 1], vx = x[k + 1] - x[k], vz = z[k + 1] - z[k], l = Math.min(hyp(ux, uz), hyp(vx, vz)) || 1, turn = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)); if (turn > 0.02) R = l / turn; } v[k] = Math.max(2.8, Math.sqrt(SIDE * R)); }
    const stops = []; for (let k = 0; k < d.wm[i]; k++) stops.push({ i: d.wk[i] + k, at: d.ws[this.stp[i] + k] / 10 }); w = { p, rail: true, n, x, z, y, s, v, dark, stops, len: s[n - 1], cross: null }; this.ways.set(p, w); return w;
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
  at(w, s, o) { const S = w.s; let a = 0, b = w.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const l = S[b] - S[a] || 1, u = (s - S[a]) / l; o.i = a; o.x = w.x[a] + (w.x[b] - w.x[a]) * u; o.z = w.z[a] + (w.z[b] - w.z[a]) * u; o.dx = (w.x[b] - w.x[a]) / l; o.dz = (w.z[b] - w.z[a]) / l; o.y = w.y[a] + (w.y[b] - w.y[a]) * clamp(u, 0, 1); o.dark = w.dark[a] & w.dark[b]; return o; }

  // ---- by the timetable
  wake(t) {
    const { lines } = this.D, Q = lines.runs; if (!Q || !lines.lines || !this.d) return; while (this.next < Q.n && Q.d.rs[this.next] / 10 - EARLY <= t) { const r = this.next++, p = Q.d.rp[r], line = lines.lines.d.pl[p], w = this.way(p); if (!w || w.stops.length < 2) continue; const name = this.model(line, r); if (!name) continue; const end = lines.time(r, w.stops[w.stops.length - 1].i) + 25; if (end <= t) continue; this.trips.push({ r, way: w, line, name, j: 0, d: 0, end, car: null, done: false, pair: null }); }
  }
  // Where a trip should be at t: at a stop until it leaves, then steadily on to the next.
  go(e, t) { const { stops } = e.way, { lines } = this.D; let j = e.j; if (j && lines.time(e.r, stops[j - 1].i) > t) j = 0; while (j < stops.length && lines.time(e.r, stops[j].i) <= t) j++; e.j = j; if (!j) e.d = stops[0].at; else if (j >= stops.length) e.d = stops[j - 1].at; else { const a = lines.time(e.r, stops[j - 1].i), b = lines.time(e.r, stops[j].i); e.d = stops[j - 1].at + (stops[j].at - stops[j - 1].at) * clamp((t - a) / Math.max(5, b - a - 14), 0, 1); } }
  enter(t) {
    const { D } = this, O = {}; for (let i = 0; i < this.trips.length; i++) {
      const e = this.trips[i]; if (e.car) continue; this.go(e, t); if (e.done || t > e.end) { this.trips[i--] = this.trips[this.trips.length - 1]; this.trips.pop(); continue; } const w = e.way, z = size(e.name), long = z.L * (e.pairs ?? (e.pairs = this.pairs(e))) + 0.6; let s = Math.max(e.d, Math.min(w.len, long)); if (e.past !== undefined && s < e.past + 12) continue; this.at(w, s, O); if (O.dark || hyp(O.x - D.x, O.z - D.z) > D.radius + 40) continue;
      // it comes out of a tunnel, or it was too far away until now
      const mouth = this.mouth(w, s); if (!D.quiet && !mouth && D.seen(O.x, O.z)) continue; if (this.ahead(w, s, long + 3, null) || this.behind(w, s, long)) continue; const v = mouth ? 6 : e.j && e.j < w.stops.length ? Math.min(7, w.v[O.i]) : 0; let front = null; for (let k = 0; k < e.pairs; k++) front = this.make(e, s - k * z.L, v, front, z);
    }
  }
  pairs(e) { const l = this.D.lines.lines.list[e.line]; return e.name === 'lrv' && PAIRS.has(l.name) ? 2 : 1; }
  mouth(w, s) { const O = {}; for (let d = 6; d <= 40; d += 6) if (s - d > 0 && this.at(w, s - d, O).dark) return true; return false; }
  make(e, s, v, front, z) {
    const { D } = this, key = busKey(e.r) + (front ? 0.5 : 0), c = { e, key, rail: e.way, front, n: 0, k: 0, s, v, a: 0, L: z.L, W: z.W, wb: z.wb, fo: z.fo, tl: z.tl, hitch: z.hitch, run: 0, slot: -1, x: NaN, z: NaN, rx: NaN, rz: NaN, y: NaN, yr: NaN, tx: NaN, tz: NaN, steer: 0, blink: 0, stuck: 0, gone: false, own: null, piece: null, plan: [], locks: [], vehicle: -1 - D.model(e.name), paint: 0, lead: null, eyed: null, bus: { e, r: e.r, way: e.way, j: e.j, since: -1, door: 0, out: 0, dwell: 0, left: -99, name: e.name, second: !!front }, pulls: 0 };
    if (!front) e.car = c; else front.rear = c; D.cars.push(c); this.stats.came++; this.place(c); D.mark(c); return c;
  }
  // Metres along way w from s to the next vehicle that stands or drives on these rails, within far, and how fast it goes the same way: { d, v, c } or null. me: who asks; without it, whether there is room for something so long that ends at s.
  ahead(w, s, far, me) {
    const { D } = this, A = this.A ??= {}, long = this.long ??= []; long.length = 0; this.at(w, s, A); for (const c of D.cars) if ((c.rail || c.L > 14) && !c.gone && c !== me && !(me && (c.front === me || me.front === c)) && hyp(c.x - A.x, c.z - A.z) < far + 30) long.push(c);
    for (let d = me ? 0.6 : 3 - far; d < (me ? far : 4); d += 2.4) {
      if (s + d < 0 || s + d > w.len) continue; this.at(w, s + d, A); if (A.dark) continue; let go = null, who = null; for (const c of long) { go = hits(A, c); if (go !== null) { who = c; break; } }
      if (go === null) { const a = Math.floor(A.x / 12), b = Math.floor(A.z / 12); for (let i = -1; i <= 1 && go === null; i++) for (let j = -1; j <= 1 && go === null; j++) for (let k = D.head[(Math.imul(a + i, 73856093) ^ Math.imul(b + j, 19349663)) & 4095]; k >= 0; k = D.next[k]) { const c = D.marks[k]; if (c.gone || c.rail || c.L > 14) continue; go = hits(A, c); if (go !== null) { who = c; break; } } }
      if (go !== null) return { d: Math.max(0, d - 1.2), v: who.v * Math.max(0, go), c: who }; } return null;
  }
  behind(w, s, long) { const { D } = this; for (const c of D.cars) if (c.rail && !c.gone && c.rail.p !== undefined && hyp(c.x - this.at(w, s, this.B ??= {}).x, c.z - this.B.z) < long + 24 && (c.x - c.rx) * this.B.dx + (c.z - c.rz) * this.B.dz > 0 && Math.abs((c.x - this.B.x) * this.B.dz - (c.z - this.B.z) * this.B.dx) < 1.5) return true; return false; }

  // Where vehicles stand or drive on rails, for the cars (Driving.rails): x, z, direction and speed of a point every nine metres, as they were at moment at.
  points(t, at, out) { for (const c of this.D.cars) if (c.rail && !c.gone) { const n = Math.ceil(c.L / 9), O = this.O ??= {}, b = c.v * (t - at); for (let k = 0; k < n; k++) { this.at(c.rail, c.s - c.L * (k + 0.5) / n, O); if (!O.dark) out.push(O.x - O.dx * b, O.z - O.dz * b, O.dx, O.dz, c.v); } } return out; }

  // ---- driving
  think(c, t, dt) {
    if (c.front) { c.a = c.front.a; return; } const { D } = this, w = c.rail, b = c.bus, st = w.stops[b.j], v = c.v, to = (d, u = 0) => { const g = Math.max(0, d), s = Math.sqrt(u * u + 2 * BRAKE * g); return g < 0.25 && u < 0.1 ? -v / 0.4 : clamp((s - v) / 0.7, -HARD, GO); };
    let want = w.dark[Math.max(0, this.at(w, c.s, O1).i)] ? OWN * 1.3 : STREET; if (st) { const left = D.lines.time(b.r, st.i) - 14 - t; want = Math.min(want, left < 1 ? 99 : Math.max(6, (st.at - c.s) / left * 1.3)); } let a = clamp((want - v) / 1.2, -BRAKE, GO); c.lead = null;
    // curves
    for (let i = O1.i; i < w.n && w.s[i] - c.s < 50; i++) { const g = w.s[i] - c.s; if (g < -c.L) continue; const lim = Math.sqrt(w.v[i] ** 2 + 2 * BRAKE * Math.max(0, g)); if (v > lim) a = Math.min(a, clamp((lim - v) / 0.6, -HARD, 0)); else a = Math.min(a, (lim - v) / 0.6); }
    // the next stop: open the doors, wait until it is time, go
    if (st) {
      const d = st.at - c.s; if (b.since < 0) { if (d < -6) { D.lines.standing.delete(b.r * 128 + st.i); b.j++; } else if (d < 0.8 && v < 0.35) { b.since = t; const n = D.lines.runs.d.rx[D.lines.runs.first[b.r] + st.i]; b.dwell = 7 + Math.min(45, n * 1.3 / (e2(c) ? 2 : 1)); D.lines.standing.set(b.r * 128 + st.i, c); a = -v; } else if (d < 90) a = Math.min(a, to(d)); }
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
  folk(c, t) { if (t < c.asked && c.folkD < 1e8) return Math.max(0.2, c.folkD - (c.run - c.folkRun)); if (t < c.asked) return 1e9; c.asked = t + 0.25; c.folkD = 1e9; c.folkRun = c.run; const F = this.D.folk.people, w = c.rail, A = this.C ??= {}, far = 6 + c.v * c.v / 2.2 + c.v; if (!F?.size || far < 7 && c.v < 0.3) { /* starting: only right in front */ } this.at(w, c.s + 3, A); const mx = A.x, mz = A.z; let near = null; for (const p of F.values()) { if (p.bus || p.ride || !(Math.abs(p.x - mx) < far + 6) || !(Math.abs(p.z - mz) < far + 6)) continue; (near ??= []).push(p); } if (!near) return 1e9; for (let d = 0.8; d < Math.min(28, far); d += 1.4) { this.at(w, c.s + d, A); if (A.dark) break; for (const p of near) if (Math.abs((p.x - A.x) * A.dz - (p.z - A.z) * A.dx) < 1.35 && Math.abs((p.x - A.x) * A.dx + (p.z - A.z) * A.dz) < 0.9) { c.folkD = d; return d; } } return 1e9; }
  move(c, t, dt) {
    const { D } = this, w = c.rail; if (c.front) { if (c.front.gone) { D.leave(c, t); return; } const s = c.front.s - c.front.L; c.run += s - c.s; c.v = c.front.v; c.s = s; c.bus.j = c.front.bus.j; c.bus.door = c.front.bus.door; c.bus.since = c.front.bus.since; }
    else { const v1 = Math.max(0, c.v + c.a * dt), ds = (c.v + v1) / 2 * dt; c.v = v1; c.s += ds; c.run += ds; if (v1 < 0.2) c.stuck += dt; else c.stuck = 0; }
    this.place(c); const O = this.at(w, c.s, this.O ??= {}), over = c.bus.j >= w.stops.length && c.bus.since < 0, end = c.s > w.len - 0.5; if (D.quiet) { if (O.dark || over) { D.leave(c, t); c.e.done ||= over; } return; }
    const far = hyp(c.x - D.x, c.z - D.z) > D.radius + 90; if (O.dark && this.at(w, c.s - c.L, this.O).dark) { if (!c.front) c.e.past = c.s; D.leave(c, t); return; } if (far || over && (end || !D.seen(c.x, c.z) || c.stuck > 25)) { c.e.done ||= over; D.leave(c, t); return; }
    if (c.slot < 0) { c.slot = D.free.pop() ?? D.top++; D.out.come.push([c.slot, c.vehicle, c.paint, c.key, t]); D.out.buses.push(D.lines.label(c)); } D.tell(c, t);
  }
  leave(c, t) { const { D } = this; for (const k of [c.bus.r * 128 + (c.rail.stops[c.bus.j]?.i ?? 0)]) if (D.lines.standing.get(k) === c) D.lines.standing.delete(k); c.gone = true; if (c.e.car === c) c.e.car = null; if (c.slot >= 0) { D.out?.go.push([c.slot, t]); D.leaving.push([c.slot, t]); c.slot = -1; } }
  // Both ends of each section on the rails.
  place(c) { const w = c.rail, O = this.O ??= {}, s = c.s - c.fo; this.at(w, s, O); c.x = O.x; c.z = O.z; c.y = O.y; this.at(w, s - c.wb, O); c.rx = O.x; c.rz = O.z; c.yr = c.y === c.y ? O.y === O.y ? O.y : c.y : NaN; if (c.y !== c.y && O.y === O.y) c.y = O.y; if (c.tl) { this.at(w, s - c.wb - c.hitch - c.tl, O); c.tx = O.x; c.tz = O.z; } }
}
const O1 = {}, e2 = c => !!c.rear;
// Is point A of the track, a train's half width on both sides, inside one of the bodies of c? Then how far c goes the way of the track, -1 to 1, else null.
const box = (A, fx, fz, bx, bz, over, half) => { const l = hyp(fx - bx, fz - bz) || 1, hx = (fx - bx) / l, hz = (fz - bz) / l, ex = A.x - (fx + bx) / 2, ez = A.z - (fz + bz) / 2; return Math.abs(ex * hx + ez * hz) < l / 2 + over + 0.4 && Math.abs(ex * hz - ez * hx) < half + 1.2 ? hx * A.dx + hz * A.dz : null; };
const hits = (A, c) => box(A, c.x, c.z, c.rx, c.rz, c.fo, c.W / 2) ?? (c.tl && c.tx === c.tx ? box(A, c.rx, c.rz, c.tx, c.tz, 3.9, c.W / 2) : null);
