// Buses by the timetable among the cars of driving.js (streetcars and light rail: rails.js): which way each one takes, where and when it stops, how long it stands there with open doors. Runs in the helper of the page and in Node; no three.js.
//   const L = new Lines(D);   L.addLines(items);   L.addRuns(day, items);   L.dropRuns()          D: the Driving they are part of
//   L.wake(t)                         puts every trip that is under way into D.trips; a bus is there four minutes before it starts
//   L.go(e, t)                        where it should be by the timetable: e.k the link, e.d metres from the beginning of its way
//   L.halt(c, t, dt)                  metres to where the bus has to stand next, 1e9: nowhere near; opens and closes the doors and lets it go
//   L.pace(c, t), L.lane(c, n)        how fast it wants to go to be in time, and in which of n lanes
//   L.label(c)                        what the page needs to draw a bus: { model, sign, number, paint, part, title } (part: 1 first, 2 last car of a train); L.about(c): what a click tells
//   L.at(n, stop)                     → { x, z, dx, dz, open } while the bus of trip n stands at that stop of its pattern: for whoever wants to get on or off
// A bus that is early waits at the stop, one that is late only lets people on and off. Trips are numbered as in public/world/life/lines/<day>.bin; their way and stops come from lines.bin (tools/bake/life/lines.mjs, runs.mjs).
import { FACTS } from './models.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, EARLY = 240 /* seconds before the start it stands at the first stop */, DOOR = 1.5 /* seconds a door takes */, LEAN = 0.17 /* metres to the side for each metre ahead when pulling over */, LONGEST = 75 /* seconds it stands at most for people who are still getting in */, KEY = 1e7;
// Which model stands for each kind of vehicle of the timetable; the next best one while it is not built yet. What runs on rails: rails.js.
const MODEL = { small: ['cutaway', 'bus40'], bus: ['bus40'], long: ['bus60', 'bus40'], coach: ['coach', 'bus40'] }, TROLLEY = new Set('1 2 3 5 5R 6 14 14R 21 22 24 30 31 33 41 45 49'.split(' '));
const has = n => FACTS[n]?.sections?.length > 0, first = l => l.find(has) ?? null;
const OWNER = { samtrans: 'SamTrans', actransit: 'AC Transit', goldengate: 'Golden Gate Transit', presidio: 'the Presidio', parkshuttle: 'the shuttle of the park', missionbay: 'the Mission Bay shuttle' }; // whose drivers are not simulated
export const MODELS = [...new Set(['trolley40', 'trolley60', ...Object.values(MODEL).flat(), 'pcc', 'milan', 'lrv', 'calcar'])].filter(has); // every model that drives by the timetable, apart from the cable cars of Powell Street (assets/cablecar.js)
// Size of a vehicle for driving: length, width, metres between its first two axles, how far the bumper is ahead of the front one; for a jointed bus how far behind the second axle the joint is and the third axle behind that.
const size = name => { const F = FACTS[name], a = F.sections[0], b = F.sections[1]; return { L: F.length, W: F.width, wb: a.guides[1] - a.guides[0], fo: a.guides[0] - a.ends[0], go: 1.15, hitch: b ? (a.behind ?? 0) + (b.gap ?? 0) : 0, tl: b ? b.guides[1] - b.guides[0] : 0 }; };
export class Lines {
  constructor(D) { this.D = D; this.lines = null; this.runs = null; this.ways = new Map(); this.sizes = new Map(); this.next = 0; this.standing = new Map(); this.stats = { stops: 0, late: 0, wait: 0, passed: 0, most: 0 }; }
  addLines([it]) {
    if (it.stamp !== this.D.R.stamp) throw new Error('these bus lines were laid on another table of streets'); const d = Object.fromEntries(Object.entries(it.data).map(([k, v]) => [k, v.array ?? v])), n = d.pl.length, sum = f => { const o = new Uint32Array(n + 1); for (let i = 0; i < n; i++) o[i + 1] = o[i] + f(i); return o; };
    this.lines = { ...it, d, n, turn: sum(i => d.pd[i]), name: sum(i => d.pn[i]), stop: sum(i => d.pm[i]), time: sum(i => d.tn[i] * d.pn[i]) }; this.ways.clear();
  }
  addRuns(day, [it]) { if (it.stamp !== this.lines.stamp) throw new Error('these trips were made with other lines'); const d = Object.fromEntries(Object.entries(it.data).map(([k, v]) => [k, v.array ?? v])), n = d.rp.length, first = new Uint32Array(n + 1); for (let i = 0; i < n; i++) first[i + 1] = first[i] + this.lines.d.pn[d.rp[i]]; this.runs = { day, d, n, first, rank: null }; this.next = 0; }
  dropRuns() { this.runs = null; this.next = 0; }
  clear() { this.next = 0; this.standing.clear(); }
  model(line) { const l = this.lines.list[line]; if (l.model === undefined) { const w = TROLLEY.has(l.name) && l.agency === 'muni' ? { bus: ['trolley40'], long: ['trolley60'] }[l.type] ?? [] : []; l.model = first([...w, ...(MODEL[l.type] ?? [])]); if (l.model && !this.sizes.has(l.model)) this.sizes.set(l.model, size(l.model)); } return l.model; }
  // The way of a pattern: its links, how far along each one begins, its stops.
  way(p) {
    let w = this.ways.get(p); if (w) return w; const { R } = this.D, { d, turn, stop } = this.lines, n = d.pd[p] + 1, links = new Uint16Array(n), cum = new Float32Array(n + 1); (this.D.bridge?.coded ?? R).read(d.pe[p], d.pc, turn[p], turn[p + 1], links, 0); for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + R.len[links[i] >> 1];
    const stops = []; for (let i = 0; i < d.pm[p]; i++) { const q = stop[p] + i, k = d.st[q], m = d.sm[q] / 10; stops.push({ i: d.pk[p] + i, k, m, at: cum[k] + m, lane: d.sl[q], pull: d.so[q] / 100, s: new Map() }); } this.ways.set(p, w = { p, links, cum, stops, len: cum[n] }); return w;
  }
  // Seconds after 04:00 at which run r should leave stop i of its pattern.
  time(r, i) { const { d, time } = this.lines, q = this.runs.d, p = q.rp[r]; return q.rs[r] / 10 + d.tt[time[p] + q.rt[r] * d.pn[p] + i] * q.rf[r] / 1e4; }
  aboard(r, i) { return this.runs.d.rb[this.runs.first[r] + i]; }
  wake(t) {
    const Q = this.runs; if (!Q || !this.lines) return; while (this.next < Q.n && Q.d.rs[this.next] / 10 - EARLY <= t) {
      const r = this.next++, p = Q.d.rp[r], line = this.lines.d.pl[p]; if (!this.model(line)) continue; const w = this.way(p), last = w.stops[w.stops.length - 1], end = this.time(r, last.i) + 25; if (end <= t || w.stops.length < 2) continue; const e = { r, way: w, line, k: 0, d: 0, j: 0, n: w.links.length, end, car: null, done: false }; this.go(e, t); this.D.trips.push(e); }
  }
  // By the timetable: at stop j until it leaves, then a steady way to the next one.
  go(e, t) { const { stops, cum } = e.way; let j = e.j; if (j && this.time(e.r, stops[j - 1].i) > t) j = 0; while (j < stops.length && this.time(e.r, stops[j].i) <= t) j++; e.j = j; if (!j) e.d = stops[0].at; else if (j >= stops.length) e.d = stops[j - 1].at; else { const a = this.time(e.r, stops[j - 1].i), b = this.time(e.r, stops[j].i), u = clamp((t - a) / Math.max(4, b - a - 10), 0, 1); e.d = stops[j - 1].at + (stops[j].at - stops[j - 1].at) * u; } let k = e.k < e.n && cum[e.k] <= e.d ? e.k : 0; while (k < e.n - 1 && cum[k + 1] <= e.d) k++; e.k = k; }
  // Where on a lane a stop is, for the front bumper: never on the crossing before it, and with the whole bus out of the junction behind it.
  spot(w, st, p, L) { let s = st.s.get(p.lane); if (s === undefined) { const { R } = this.D, [x, z] = R.point(w.links[st.k], st.m); s = R.find(p, x, z); st.s.set(p.lane, s); } return clamp(s, Math.min(p.len - 0.4, L + 0.5), p.len - 0.4); }
  // What a bus needs besides what every car has.
  board(e, name, t) { const b = { e, r: e.r, way: e.way, j: e.j, since: -1, door: 0, out: 0, dwell: 0, left: -99, name }, s = e.way.stops[e.j]; if (e.j && !s) b.j = e.way.stops.length; void t; return b; }
  halt(c, t, dt) {
    const b = c.bus, st = b.way.stops[b.j], { R } = this.D; if (!st || c.own) { b.out = Math.max(0, b.out - c.v * dt * LEAN); return 1e9; }
    let d = 1e9; if (c.k > st.k) { this.miss(b); return 1e9; } if (!c.piece.curve && c.k === st.k) d = this.spot(b.way, st, c.piece, c.L) - c.s; else { let k = c.k, u = c.piece.len - c.s; for (const r of c.plan) { if (r.curve) k++; else if (k === st.k) { d = u + this.spot(b.way, st, r, c.L); break; } u += r.len; } }
    if (d < -4) { this.miss(b); return 1e9; } const over = d < 24 && (c.piece.curve || c.k !== st.k || c.piece.lane === st.lane) ? st.pull : 0, ds = c.v * dt * LEAN; b.out += clamp(over - b.out, -ds, ds); if (b.out > 0.3 || over) c.pulls = b.since >= 0 ? 0 : over ? 4 : 2; else c.pulls = 0;
    if (b.since < 0) { if (d < 1.1 && c.v < 0.45) { b.since = t; const n = this.runs.d.rx[this.runs.first[b.r] + st.i]; b.dwell = 5 + Math.min(40, n * 1.7); this.standing.set(b.r * 128 + st.i, c); } return Math.max(0.05, d); }
    const plan = this.time(b.r, st.i), go = t - b.since > b.dwell + DOOR && t > plan - 2 && (!(b.hold > t) || t - b.since > LONGEST || b.shut), last = b.j === b.way.stops.length - 1; b.shut = go; /* the doors are closing: nobody gets in any more */ b.door = clamp(b.door + (go ? -dt : dt) / DOOR, 0, 1);
    if (go && b.door <= 0) { const late = t - plan; this.stats.stops++; this.stats.late += Math.max(0, late); this.stats.wait += t - b.since; if (late > this.stats.most) this.stats.most = late; if (late > 90) this.stats.passed++; this.standing.delete(b.r * 128 + st.i); b.since = -1; b.shut = false; b.left = t; b.j++; if (last) { b.j = b.way.stops.length; } } return Math.max(0.05, d);
  }
  next1(c) { const b = c.bus, st = b.way.stops[b.j]; return !st || c.own ? 1e9 : b.since >= 0 ? 0 : st.k === c.k ? Math.max(0, st.at - b.way.cum[c.k] - c.s) : 1e9; } // metres to a stop on this street
  miss(b) { this.standing.delete(b.r * 128 + (b.way.stops[b.j]?.i ?? 0)); b.since = -1; b.shut = false; b.door = 0; b.j++; }
  pace(c, t) { const b = c.bus, st = b.way.stops[b.j]; if (!st || c.own) return 9; const left = this.time(b.r, st.i) - 9 - t, d = st.at - b.way.cum[c.k] - c.s; return left < 1 ? 99 : Math.max(5.5, d / left * 1.3); }
  lane(c, n) { const b = c.bus, st = b.way.stops[b.j]; if (b.since >= 0) return -1; if (st && st.k === c.k) return Math.min(n - 1, st.lane); const s = this.D.side(c.links, c.k, c.n); if (s !== 1) return s === 2 ? n - 1 : 0; return st && st.k - c.k < 4 && st.lane === 0 && !st.pull && this.D.R.lanes(b.way.links[st.k]) > 1 ? 0 : n - 1; }
  at(r, i) { const c = this.standing.get(r * 128 + i); return c ? { x: c.x, z: c.z, rx: c.rx, rz: c.rz, open: c.bus.door } : null; }
  // The number painted on the bus: the vehicles of a day that are of one model carry one after the other of its series.
  number(r, name) { const N = FACTS[name].numbers, Q = this.runs; if (!Q.rank) { Q.rank = new Map(); const seen = {}; for (let i = 0; i < Q.n; i++) { const v = Q.d.rv[i]; if (Q.rank.has(v)) continue; const m = this.model(this.lines.d.pl[Q.d.rp[i]]); Q.rank.set(v, seen[m] = (seen[m] ?? -1) + 1); } } const k = Q.rank.get(Q.d.rv[r]); return N ? N[0] + k * 7 % (N[1] - N[0] + 1) : k; }
  // The next stops of a bus: [{ name, t, x, z }], n at most. t: when it will leave them, as late as it is now.
  ahead(c, T, n) { const b = c.bus, w = b.way, { d, name, stops } = this.lines, late = b.left > 0 && b.j ? Math.max(0, b.left - this.time(b.r, w.stops[b.j - 1].i)) : 0; return w.stops.slice(b.j, b.j + n).map(s => { const [x, z] = w.rail ? this.D.tracks.point(w, s.at) : this.D.R.point(w.links[s.k], s.m); return { name: stops[d.sk[name[w.p] + s.i]], t: Math.round(Math.max(T, this.time(b.r, s.i) + late)), x, z }; }); }
  label(c) { const q = this.about(c); return { model: q.model, sign: `${q.agency} ${q.name} ${q.way}`, number: q.number, paint: q.paint, part: c.front ? 2 : c.rear ? 1 : 0, title: q.title }; }
  // For the card and for the test.
  about(c) { const b = c.bus, w = b.way, l = this.lines.list[b.e.line], { d, name } = this.lines, st = w.stops[Math.min(b.j, w.stops.length - 1)], no = v => v === 4294967295 ? -1 : v, prev = b.j ? w.stops[b.j - 1].i : -1; const words = l.words.replace(/^the /, ''), head = this.lines.heads[w.p]?.replace(/`/g, '’'); return { run: b.r, title: words[0].toUpperCase() + words.slice(1) + (head ? ' to ' + head : ''), ...(w.rail ? this.D.tracks.number(b.r, b.name, b.second) : { number: this.number(b.r, b.name) }), late: prev >= 0 && b.left > 0 ? Math.round(b.left - this.time(b.r, prev)) : null, last: b.j >= w.stops.length - 1, line: l.words, name: l.name, agency: l.agency, owner: OWNER[l.agency] ?? null, way: d.pw[w.p], head, next: b.j < w.stops.length ? this.lines.stops[d.sk[name[w.p] + st.i]] : null, stands: b.since >= 0, aboard: prev >= 0 ? this.aboard(b.r, prev) : 0, id: no(this.runs.d.rd[b.r]), model: b.name }; }
}
export const busKey = r => KEY + r, isBus = key => key >= KEY;
