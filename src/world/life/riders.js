// Everybody who rides in a bus or a streetcar, and how they get on and off: whoever waits at the stop steps in when the bus is really there with open doors, takes a seat or a place to stand, and comes out again where they want to go.
// Works between the people on foot (stream.js) and the driving (driving.js, lines.js) in the helper of the page and in Node; no three.js.
//   const B = new Riders(S, D);          S asks it (S.rides), D drives the buses
//   B.wanted(T) → numbers of the files needed around T;   B.add(k, items);   B.drop(k)                    public/world/life/lines/<day>/<k>.bin
//   B.forget()                           the clock has been turned (S.jump): nobody is anywhere;   B.reset()   just before the driving begins anew (D.jump)
//   B.step(T, x, z, zoom)                called by S.step: whoever gets on, off or over to a free seat now; shows those inside the buses near the camera
//   B.waits(g, p, t)                     somebody's time at the stop is over: true when their bus is still to come, they stay then
//   B.holds(it, t)                       a walk begins where a bus lets people out: true while that bus is not there yet (or the car that brings them), otherwise when they are on the sidewalk
//   B.ride(p) → { run, no, part, … }     which ride somebody in a bus is on, for the card
//   B.next(c, run), B.ends(c, t), B.push(c, turn), B.turned(c, t)   at the end of a line (rails.js): the vehicle goes on as another trip; whoever drives walks to the other end, or the crew gets off and pushes the car round on the turntable; the way round has changed
// Places inside are in the frame of the vehicle (assets/vehicles.js): x to the right of the driver, z backwards; the sections of the second car of a train follow those of the first, and nobody walks from one car to the other. Who sits where is worked out from the first stop on, so it is the same whenever one looks.
import { roll } from '../../life/rand.js'; import { FACTS } from './models.js'; import { besidePlatform, swing } from './rails.js'; import { END } from './net.js'; import { M, ROLE, moveOf } from './styles.js';
const hyp = Math.hypot, OPEN = 0.75 /* how far a door has to be open */, NEAR = 125 /* metres within which one sees who sits in a bus */, TRIPS = 256, FOREIGN = 5e9 /* numbers of drivers from outside the city, who are in no other file */, LATE = 900 /* seconds somebody waits for a bus that is late */, LOOK = 20 /* seconds they look around after getting off when the bus was early */, WALK = 1.15, STEP = 0.14 /* the curb */, DECK = 0.86 /* a high platform above the rails */, OUT = 2.0 /* from the middle of the bus to the first step on the sidewalk */, KNEES = 0.45 /* how far the knees of somebody who sits reach before the middle of the seat */, R = (what, a, b = 0) => roll(11, what, a, b);

// The places of a kind of vehicle: seats first, then where people stand, then closer together. floor(section, z): height of the floor.
// On cable cars some benches and the running boards face the street (out: on which side): one gets there from outside, along the board.
const rooms = new Map(), outward = (x, yaw) => Math.abs(x) > 0.5 && -Math.sin(yaw) * x > 0.5 * Math.abs(x) ? Math.sign(x) : 0;
export function room(name, cars = 1) {
  const key = name + cars; let q = rooms.get(key); if (q) return q; const F = FACTS[name], n = F.sections.length, P = [], all = l => Array.from({ length: cars }, (_, k) => (l ?? []).map(([s, ...r]) => [s + k * n, ...r])).flat(), stands = all(F.stands); for (const [s, x, y, z, yaw] of all(F.seats)) P.push({ s, x, y: y - 0.45, z, dir: yaw + Math.PI, seat: true, window: Math.abs(x) > 0.75 || !!outward(x, yaw), out: F.board ? outward(x, yaw) : 0, by: [] }); const seats = P.length; for (const [s, x, y, z, yaw, by = []] of stands) P.push({ s, x, y, z, dir: yaw + Math.PI, seat: false, out: F.board && Math.abs(x) > 1 ? Math.sign(x) : 0, by }); // by: seats close to this one, or whose knees are in the way of whoever stands here
  for (const [s, x, y, z, yaw] of stands) for (const [a, b] of [[0.06, 0.42], [-0.06, -0.42], [0.36, 0.1]]) if (P.every(p => p.seat || p.s !== s || hyp(p.x - x - a, p.z - z - b) > 0.37) && Math.abs(x + a) < 0.5) P.push({ s, x: x + a, y, z: z + b, dir: yaw + 2.2, seat: false, by: [] });
  for (const p of P.slice(seats + stands.length)) for (let j = 0; j < seats; j++) { const s = P[j], x = p.x - s.x, z = p.z - s.z, a = x * Math.sin(s.dir) + z * Math.cos(s.dir); if (s.s === p.s && a > -0.1 && a < KNEES && Math.abs(x * Math.cos(s.dir) - z * Math.sin(s.dir)) < 0.3) p.by.push(j); }
  for (let i = 0; i < seats; i++) for (let j = 0; j < seats; j++) if (i !== j && P[i].s === P[j].s && hyp(P[i].x - P[j].x, P[i].z - P[j].z) < 0.6) P[i].by.push(j);
  const floor = (s, z) => { let y = 0.36, low = 1e9; for (const p of stands) { if (F.board && Math.abs(p[1]) > 1) continue; const d = Math.abs(p[3] - z) + (p[0] === s ? 0 : 50); if (d < low) { low = d; y = p[2]; } } return y; }, steps = d => { const l = (d.leaves ?? []).filter(l => l.step).map(l => [Math.abs(l.open[0]), l.open[1]]).sort((a, b) => a[0] - b[0]); return l.length ? l : floor(d.section, d.z) > 0.6 ? [[1, 0.61], [1.2, 0.36]] : []; }, doors = Array.from({ length: cars }, (_, k) => (F.doors ?? []).map(d => ({ s: d.section + k * n, side: d.side, z: d.z, steps: d.steps ?? steps(d), bench: !!d.bench }))).flat(), at = q => q ? { s: q[0], x: q[1], y: q[2], z: q[3], dir: q[4] + Math.PI, seat: false, by: [] } : null; // halls: how far the aisle of each section goes, at a joint to the middle of the bellows
  const halls = Array.from({ length: cars }, () => F.sections.map((s, i, l) => { const gap = (a, b) => Math.max(0, a.guides[1] + (a.behind ?? 0) + (b.gap ?? 0) - b.guides[0] + b.ends[0] - a.ends[1]); return [i ? s.ends[0] - gap(l[i - 1], s) / 2 : s.ends[0], i < l.length - 1 ? s.ends[1] + gap(s, l[i + 1]) / 2 : s.ends[1]]; })).flat(); for (const p of P) p.car = p.s / n | 0; for (const d of doors) d.car = d.s / n | 0; rooms.set(key, q = { F, n, halls, stands: stands.length, P, seats, floor, doors, board: F.board, foot: F.foot ?? STEP, driver: F.driver ? { ...at(F.driver), y: F.driver[2] - 0.45, seat: !F.driverStands } : null, second: at(F.conductor) }); return q;
}
// Who has which place from stop to stop. riders: [{ id, a, z, w }] in the order they get on (w: belongs to the one before) → for each a list of [stop, place]; a place below zero: no room to be seen.
export function seating(riders, Q) {
  const n = riders.length, legs = riders.map(() => []), at = new Int32Array(n).fill(-1), has = new Int32Array(Q.P.length).fill(-1), on = new Map(), off = new Map(), put = (m, k, v) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); }; let last = 0; riders.forEach((r, k) => { put(on, r.a, k); put(off, r.z, k); last = Math.max(last, r.z); }); const lead = k => { while (k > 0 && riders[k].w) k--; return k; };
  const same = (k, p) => { const j = at[lead(k)]; return j < 0 || Q.P[j].car === p.car; }; // whoever travels together goes into the same car
  const kneed = j => { for (let b = Q.seats; b < Q.P.length; b++) if (has[b] >= 0 && Q.P[b].by.includes(j)) return true; return false; }; // somebody stands where the knees of this seat would be: not taken then, and nobody stands where knees are
  const seat = k => { let best = -1, top = -Infinity; const me = lead(k); for (let j = 0; j < Q.seats; j++) { if (has[j] >= 0 || kneed(j)) continue; const p = Q.P[j]; if (at[k] >= 0 && Q.P[at[k]].car !== p.car) continue; let v = R('seat', riders[k].id, j) * 0.7 + (p.window ? 0.35 : 0) - (same(k, p) ? 0 : 9); for (const b of p.by) if (has[b] >= 0) v += lead(has[b]) === me ? 3 : -0.75; if (v > top) { top = v; best = j; } } return best; };
  const stand = k => { for (const [a, b] of [[Q.seats, Q.seats + Q.stands], [Q.seats + Q.stands, Q.P.length]]) { let best = -1, top = -99; for (let j = a; j < b; j++) if (has[j] < 0 && !Q.P[j].by.some(b => has[b] >= 0)) { const v = R('stand', riders[k].id, j) - (same(k, Q.P[j]) ? 0 : 9); if (v > top) { top = v; best = j; } } if (best >= 0) return best; } return -1; }, take = (k, j, i) => { if (at[k] >= 0) has[at[k]] = -1; at[k] = j; if (j >= 0) has[j] = k; legs[k].push([i, j]); };
  for (let i = 0; i <= last; i++) { for (const k of off.get(i) ?? []) { if (at[k] >= 0) has[at[k]] = -1; at[k] = -2; } for (let k = 0; k < n && riders[k].a < i; k++) if (at[k] >= Q.seats && riders[k].z - i >= 2) { const j = seat(k); if (j >= 0) take(k, j, i); } for (const k of on.get(i) ?? []) { const near = riders[k].z - i <= 2 && R('stands', riders[k].id) < 0.3; let j = near ? stand(k) : seat(k); if (j < 0) j = near ? seat(k) : stand(k); take(k, j, i); } } return legs;
}

const fits = (D, q) => !D.bench || q?.out === D.side; // from the bench straight down to the street, everybody else at the steps
const within = c => room(c.bus.name, c.rear ? 2 : 1), sideOf = c => c.bus.side & 8 ? -1 : 1, highOf = c => (c.bus.side & 16) > 0; // the doors that open: on the side of the platform
const openDoor = (c, D, Q) => D.side === sideOf(c) && besidePlatform((D.car ? c.rear : c).bus.side, D.s % Q.n);

export class Riders {
  constructor(S, D) { Object.assign(this, { S, D, L: D.lines, parts: new Map(), by: new Map(), near: new Map(), on: new Map(), loose: new Map(), waiting: new Set(), todo: [], live: false, T: 0, now: 0, zoom: 1, stats: { on: 0, off: 0, seen: 0, dropped: 0 } }); S.rides = this; }
  // ---- files
  wanted(T) { const Q = this.L.runs; if (!Q) return []; const s = Q.d.rs, last = Math.floor((Q.n - 1) / TRIPS), out = []; for (let k = 0; k <= last; k++) if (s[Math.min(Q.n, (k + 1) * TRIPS) - 1] / 10 > T - 6600 && s[k * TRIPS] / 10 < T + 900) out.push(k); for (const r of this.on.keys()) { const k = Math.floor(r / TRIPS); if (!out.includes(k)) out.push(k); } /* a car that is already on its next trip */ return out; }
  add(k, [it]) { const d = Object.fromEntries(Object.entries(it.data).map(([q, v]) => [q, v.array ?? v])), n = d.nn.length, first = new Uint32Array(n + 1); for (let i = 0; i < n; i++) first[i + 1] = first[i] + d.nn[i]; const run = new Uint16Array(first[n]); for (let i = 0; i < n; i++) run.fill(i, first[i], first[i + 1]); this.parts.set(k, { k, d, first, run }); for (let i = 0; i < run.length; i++) { const l = this.by.get(d.ni[i]), v = k * 65536 + i; if (l === undefined) this.by.set(d.ni[i], v); else if (typeof l === 'number') this.by.set(d.ni[i], [l, v]); else l.push(v); } }
  drop(k) { const P = this.parts.get(k); if (!P) return; this.parts.delete(k); for (const id of P.d.ni) { const l = this.by.get(id); if (l === undefined) continue; const m = (typeof l === 'number' ? [l] : l).filter(v => (v >> 16) !== k); if (!m.length) this.by.delete(id); else this.by.set(id, m.length === 1 ? m[0] : m); } }
  // Another hour or place: nobody of before is in a bus any more. The stream has cleared the people itself, or they are cleared here when only the buses begin anew.
  forget() { this.live = false; for (const k of ['near', 'loose', 'on', 'waiting']) this[k].clear(); }
  reset() { const { S } = this, l = [...this.loose.keys(), ...[...this.near.values()].flatMap(A => [...A.who.values()])]; for (const p of l) { if (S.people.get(p.id) !== p || p.party) continue; S.people.delete(p.id); if (p.slot >= 0) { (S.left ??= []).push(p.slot); S.leaving.push([p.slot, S.T]); } } this.todo.length = 0; this.forget(); this.live = true; }
  // Somebody inside is needed elsewhere.
  lose(p) { p.bus?.who.delete(p.ride); p.bus = p.at = null; }
  missed(it) { return S0(this, it).some(p => this.loose.has(p)); }
  riders(r) { const P = this.parts.get(Math.floor(r / TRIPS)); if (!P) return null; const i = r % TRIPS, { d, first } = P, o = []; for (let k = first[i]; k < first[i + 1]; k++) o.push({ no: k, id: d.ni[k], a: d.na[k], z: d.nz[k], body: this.S.folk.body(d.ni[k]), tall: this.S.folk.tall(d.ni[k]), w: d.nw[k] }); return o; }
  // The ride of somebody that begins (get on) or ends (get off) about t.
  find(id, t, end, early, late) { const l = this.by.get(id); if (l === undefined) return null; let best = null, low = Infinity; for (const v of typeof l === 'number' ? [l] : l) { const P = this.parts.get(v >> 16), i = v & 65535, r = (v >> 16) * TRIPS + P.run[i], a = P.d.na[i], z = P.d.nz[i], s = this.L.time(r, end ? z : a) - t; if (s < -early || s > late || Math.abs(s) >= low) continue; low = Math.abs(s); best = { r, a, z, t: t + s, part: P.k, no: i }; } return best; }
  // The ride somebody is on at T, by the lists of the day, or the one they wait for: { r, a, z, line: 'the 45 bus', stop: where they get on }.
  aboard(id, T, waiting = false) {
    const l = this.by.get(id), { L } = this; if (l === undefined || !L.runs) return null; let best = null, low = Infinity; for (const v of typeof l === 'number' ? [l] : l) { const P = this.parts.get(v >> 16); if (!P) continue; const i = v & 65535, r = (v >> 16) * TRIPS + P.run[i], a = P.d.na[i], z = P.d.nz[i], s = L.time(r, a) - T, e = L.time(r, z) - T; if (waiting ? s < -LATE || s > 2400 : s > 30 || e < -240) continue; const far = Math.abs(waiting ? s : s + e); if (far < low) { low = far; best = { r, a, z }; } }
    if (!best) return null; const { d, list, name, stops } = L.lines, p = L.runs.d.rp[best.r]; return { ...best, line: list[d.pl[p]].words, stop: stops[d.sk[name[p] + best.a]] };
  }
  ride(p) { const A = p?.bus; if (!A) return null; if (p.ride < 0) return { c: A.c, run: A.r, driver: p.ride === -1, conductor: p.ride === -2 }; const r = Math.floor(A.r / TRIPS), q = A.R[p.ride]; return { c: p.at?.car && A.c.rear || A.c, run: A.r, part: r, no: q.no, to: q.z, w: A.R.filter((o, k) => k !== p.ride && this.same(A.R, k, p.ride)).map(o => o.id) }; }
  same(L, a, b) { const lead = k => { while (k > 0 && L[k].w) k--; return k; }; return lead(a) === lead(b); }

  // ---- where a bus is on its way: the stop it stands at or goes to, as a number of its pattern
  index(c) { const { way, j } = c.bus, s = way.stops[j]; return s ? s.i : 1e9; }
  passed(c, i) { const k = this.index(c); return k > i || k === i && !!c.bus.shut; }
  open(c) { const b = c.bus; return b.since >= 0 && b.door > OPEN && !b.shut; }
  // A point of section s in the world. The front guide lies on the first axle, z runs to the second one.
  world(c, s, x, z) { const F = FACTS[c.bus.name], n = F.sections.length; if (s >= n) { c = c.rear ?? c; s -= n; } const A = F.sections[0], B = F.sections[s]; let ax = c.x, az = c.z, bx = c.rx, bz = c.rz; if (s) { const l = hyp(bx - ax, bz - az) || 1, q = (A.behind ?? 0) + (B.gap ?? 0); ax = bx + (bx - c.x) / l * q; az = bz + (bz - c.z) / l * q; bx = c.tx; bz = c.tz; } const l = hyp(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l, v = z - B.guides[0]; return [ax + dx * v + dz * x, az + dz * v - dx * x]; }
  visit(c, i) { const b = c.bus; if (b.visit?.i !== i) b.visit = { i, free: within(c).doors.map((_, d) => this.now + 0.15 * (d % 4)), done: new Set(), off: false }; return b.visit; }

  // ---- the clock
  step(T, x, z, zoom = 1) {
    const { D, S } = this; this.T = T; this.zoom = zoom; this.on.clear(); if (!this.live || !D.live || !this.L.runs) return; const now = this.now = Math.max(T + 0.05, D.t), far = c => { let d = hyp((c.x + c.rx) / 2 - x, (c.z + c.rz) / 2 - z); if (c.rear) d = Math.min(d, hyp((c.rear.x + c.rear.rx) / 2 - x, (c.rear.z + c.rear.rz) / 2 - z)); return d; }; for (const c of D.cars) if (c.bus && c.slot >= 0 && !c.front) this.on.set(c.bus.r, c); if (this.todo.length) for (const f of this.todo.splice(0)) f(); const reach = NEAR * Math.min(6, Math.max(1, zoom));
    for (const g of this.waiting) if (!g.wait || !S.parties.has(g)) this.waiting.delete(g); else if (!this.still(g.wait)) { const w = g.segs[g.segs.length - 1]; let t = now; for (const v of w.from ?? []) if (v > t) t = v; /* told to wait before they are there */ w.t1 = t; g.wait = null; this.waiting.delete(g); for (const p of g.who) if (p.party === g) p.sent = Math.min(p.sent, t); } // that bus has gone without them
    for (const [r, A] of this.near) if (this.on.get(r) !== A.c || far(A.c) > reach * 1.12) this.shut(A);
    for (const [r, c] of this.on) { let A = this.near.get(r); if (!A && far(c) < reach && this.parts.has(Math.floor(r / TRIPS))) A = this.board(c); if (this.open(c)) this.serve(c, A, c.bus.way.stops[c.bus.j].i); }
    for (const [p, t] of this.loose) if (p.party || p.bus || S.people.get(p.id) !== p) this.loose.delete(p); else if (now > t + LOOK) { this.loose.delete(p); S.gone(p, T); this.stats.dropped++; }
  }
  // A bus comes near: whoever is inside by the plan sits or stands in it.
  board(c) {
    const { S, L } = this, b = c.bus, r = b.r, Q = within(c), W = this.riders(r), A = { c, r, Q, R: W, legs: seating(W, Q), who: new Map() }, i = this.index(c), done = b.visit?.i === i; this.near.set(r, A); for (const [k, q] of W.entries()) { if (!(done ? q.a <= i && q.z > i : q.a < i && q.z >= i)) continue; if (done && q.a === i && !b.visit.done.has(k)) continue; const j = this.leg(A, k, done ? i : i - 1); if (j < 0 || !q.tall || S.people.has(q.id)) continue; this.show(A, k, q, Q.P[j]); }
    if (!c.turn) this.crew(A); return A;
  }
  // Whoever drives it, and the conductor of a cable car.
  crew(A) { const { S, L } = this, { r, Q } = A, d = L.runs.d, id = d.rd[r] === 4294967295 ? FOREIGN + r : d.rd[r]; if (Q.driver && d.rh?.[r] && !S.people.has(id)) this.show(A, -1, { id, body: d.rg[r], tall: d.rh[r] }, Q.driver); if (Q.second && d.rch?.[r] && d.rc[r] !== 4294967295 && !S.people.has(d.rc[r])) this.show(A, -2, { id: d.rc[r], body: d.rcb[r], tall: d.rch[r] }, Q.second); }
  leg(A, k, i) { let j = -1; for (const [s, p] of A.legs[k]) if (s <= i) j = p; return j; }
  show(A, k, q, place, t = this.now) { const { S } = this, p = { id: q.id, body: q.body, tall: q.tall, slot: S.free.pop() ?? S.top++, sent: t, party: null, k: 0, q: 0, x: NaN, z: NaN, bus: A, ride: k, at: place }; S.people.set(q.id, p); S.out.come.push([p.slot, p.id, k < 0 ? p.body + 128 /* in uniform */ : p.body, p.tall, t]); A.who.set(k, p); this.rest(p, A, place, t); this.stats.seen++; return p; }
  shut(A) { for (const p of A.who.values()) if (p.bus === A) { p.bus = null; if (this.S.people.get(p.id) === p) this.S.gone(p, this.T); } this.near.delete(A.r); }

  // ---- motion inside. car: which vehicle and section the numbers belong to (stream.js, push)
  car(A, s) { const { n } = A.Q; return (s >= n && A.c.rear ? A.c.rear : A.c).slot * 4 + s % n + 1; }
  rest(p, A, q, t) { const u = R('rides', p.id, p.ride), mate = p.ride >= 0 && (A.R[p.ride].w || A.R[p.ride + 1]?.w), m = p.ride < 0 ? q.seat ? M.sit : p.ride === -1 ? M.hold : M.idle : q.seat ? mate && u < 0.6 ? u < 0.3 ? M.sittalk : M.sitlisten : u < 0.36 ? M.sitphone : u < 0.58 ? M.sit : u < 0.76 ? M.watch : u < 0.88 ? M.rest : u < 0.95 ? M.read : M.nod : u < 0.62 ? M.hold : u < 0.85 ? M.phone : M.idle; p.at = q; p.sent = t; this.S.push(p.slot, m, q.x, q.z, q.y, t, q.x, q.z, q.y, t + 36000, q.dir, this.car(A, q.s)); }
  // Along points [section, x, y, z]; returns when they are there.
  go(p, A, pts, t, speed = WALK) { let [s, x, y, z] = pts[0]; for (const [s1, x1, y1, z1] of pts.slice(1)) { const d = hyp(x1 - x, z1 - z); if (s1 === s && d > 0.03) { const e = t + d / speed; this.S.push(p.slot, M.walk, x, z, y, t, x1, z1, y1, e, Math.atan2(x1 - x, z1 - z), this.car(A, s)); t = e; } s = s1; x = x1; y = y1; z = z1; } p.sent = t; return t; }
  // From a place along the aisle to a door: the last point is out on the sidewalk.
  path(Q, q, d, high = false) {
    const f = Q.floor, D = Q.doors[d], H = Q.halls, out = [[q.s, q.x, q.y, q.z]], hall = (s, z) => out.push([s, 0, f(s, z), z]); if (q.out) { this.along(Q, q, out, D.side, D.z); out.push([D.s, D.side * OUT, Q.foot, D.z]); return out; } hall(q.s, q.z); if (q.s < D.s) { hall(q.s, H[q.s][1]); hall(D.s, H[D.s][0]); } else if (q.s > D.s) { hall(q.s, H[q.s][0]); hall(D.s, H[D.s][1]); }
    // up or down the steps of the raised rear part
    const a = out[out.length - 1], y = f(D.s, D.z); if (Math.abs(a[2] - y) > 0.2) { let u = a[3], v = D.z; for (let i = 0; i < 9; i++) { const m = (u + v) / 2; if (Math.abs(f(D.s, m) - a[2]) < 0.1) u = m; else v = m; } const w = Math.sign(D.z - a[3]) * 0.3; out.push([D.s, 0, a[2], u - w], [D.s, 0, y, u + w]); } hall(D.s, D.z); if (high) { out.push([D.s, D.side * 1.05, y, D.z], [D.s, D.side * OUT, DECK, D.z]); return out; } out.push([D.s, D.side * (D.steps.length ? D.steps[0][0] - 0.28 : 1.05), y, D.z], ...D.steps.map(([x, y]) => [D.s, D.side * x, y, D.z]), [D.s, D.side * OUT, Q.foot, D.z]); return out;
  }
  // From an outer bench or the running board along the board to z on one side, through between the benches and the cabin when that is the other side.
  along(Q, q, out, side, z) {
    const [x, y] = Q.board; if (Math.abs(q.x) < x - 0.05) out.push([q.s, q.out * x, y, q.z]); if (side !== q.out) { const e = Q.doors.filter(D => !D.bench).reduce((b, D) => Math.abs(D.z - q.z) < Math.abs(b - q.z) ? D.z : b, 99); out.push([q.s, q.out * x, y, e], [q.s, q.out * (x - 0.3), Q.floor(q.s, e), e], [q.s, side * (x - 0.3), Q.floor(q.s, e), e], [q.s, side * x, y, e]); } if (Math.abs(out[out.length - 1][3] - z) > 0.02) out.push([q.s, side * x, y, z]); return out;
  }
  // The bus stands with open doors. First those who get off come out, then the others step in, one after the other through each door; the bus waits for them (b.hold, lines.js).
  serve(c, A, i) {
    const { S, L, now } = this, b = c.bus, Q = within(c), V = this.visit(c, i), nd = V.free.length, side = sideOf(c); if (!nd) return;
    if (!V.off) { V.off = true; if (A) {
      const out = []; for (const [k, p] of A.who) if (k >= 0 && A.R[k].z <= i) { const q = p.at; let d = 0, low = 1e9; Q.doors.forEach((o, j) => { if (!openDoor(c, o, Q) || o.car !== q.car || !fits(o, q)) return; const l = Math.abs(o.z - q.z) + (o.s === q.s ? 0 : 6) + (j === 0 && nd > 1 && nd < 5 ? 1.2 : 0); if (l < low) { low = l; d = j; } }); out.push([low, k, p, d]); }
      for (const [, k, p, d] of out.sort((u, v) => u[0] - v[0])) { const w = this.path(Q, p.at, d, highOf(c)); let l = 0; for (let j = 1; j < w.length - 1; j++) l += w[j][0] === w[j - 1][0] ? hyp(w[j][1] - w[j - 1][1], w[j][3] - w[j - 1][3]) : 0; const come = Math.max(now + 0.1 + l / WALK, V.free[d]); V.free[d] = come + 0.95; const t = this.go(p, A, w, come - l / WALK); this.out(p, c, d, t, A.R[k].z === i); A.who.delete(k); }
      for (const [k, p] of A.who) if (k >= 0) { const j = this.leg(A, k, i); if (j >= 0 && Q.P[j] !== p.at) this.shift(p, A, Q, Q.P[j], now + 1.2 + R('shift', p.id, i)); } } }
    const W = V.W ??= A?.R ?? this.riders(b.r); if (!W) return; const plan = L.time(b.r, i); for (const [k, q] of W.entries()) {
      if (q.a !== i || V.done.has(k)) continue; if (!q.tall) { V.done.add(k); continue; } const p = S.people.get(q.id); if (p?.bus || p && this.loose.has(p)) { V.done.add(k); continue; } const g = p?.party;
      if (p && g && p.slot >= 0 && p.x === p.x && (g.wait || !g.it.walk)) { const at = S.shown(p, now) ?? p, [x, z] = this.world(c, 0, side * OUT, Q.doors[0].z); if (hyp(at.x - x, at.z - z) < (c.rear ? 70 : 45)) { V.done.add(k); this.enter(p, at, c, A, Q, k, V); continue; } }
      if (!p && now > plan - 1.5) { V.done.add(k); if (A) this.pop(c, A, Q, k, q, V); } /* nobody has seen them wait: they are simply there */
    }
  }
  // Out on the sidewalk at time t. The walk that follows begins there (holds()).
  out(p, c, d, t, right) { const D = within(c).doors[d], [x, z] = this.world(c, D.s, D.side * OUT, D.z), [x0, z0] = this.world(c, D.s, 0, D.z); p.bus = null; p.at = null; p.x = x; p.z = z; p.sent = t; const y = p.y = highOf(c) ? this.S.deck(x, z) : NaN; p.dir = Math.atan2(x - x0, z - z0); p.trail = []; c.bus.hold = Math.max(c.bus.hold ?? 0, t - 0.6); this.stats.off++; this.S.push(p.slot, M.look, x, z, y, t, x, z, y, t + 6, p.dir); if (right) this.loose.set(p, t); else this.S.gone(p, t + 0.4); }
  // Over to another place, through the joint too.
  shift(p, A, Q, q, t) {
    const o = p.at; if (o.out || q.out) { // along the running board
      const e = Q.doors.filter(D => !D.bench).reduce((b, D) => Math.abs(D.z - o.z) < Math.abs(b - o.z) ? D.z : b, 99), way = (a, side, z) => { const l = [[a.s, a.x, a.y, a.z]]; return a.out ? this.along(Q, a, l, side, z) : l; }, w = o.out && q.out ? [...way(o, q.out, q.z), [q.s, q.x, q.y, q.z]] : o.out ? [...way(o, o.out, e), [o.s, 0, Q.floor(o.s, e), e], [q.s, 0, q.y, q.z], [q.s, q.x, q.y, q.z]] : [...way(q, q.out, e), [o.s, 0, Q.floor(o.s, e), e], [o.s, 0, o.y, o.z], [o.s, o.x, o.y, o.z]].reverse(); this.rest(p, A, q, this.go(p, A, w, t, 0.9)); return; }
    const w = [[o.s, o.x, o.y, o.z], [o.s, 0, o.y, o.z]]; if (o.s !== q.s) { const e = o.s < q.s ? 1 : 0; w.push([o.s, 0, o.y, Q.halls[o.s][e]], [q.s, 0, q.y, Q.halls[q.s][1 - e]]); } else if (Math.abs(o.y - q.y) > 0.2) { const m = (o.z + q.z) / 2; w.push([o.s, 0, o.y, m - Math.sign(q.z - o.z) * 0.3], [o.s, 0, q.y, m + Math.sign(q.z - o.z) * 0.3]); } w.push([q.s, 0, q.y, q.z], [q.s, q.x, q.y, q.z]); this.rest(p, A, q, this.go(p, A, w, t, 0.9));
  }
  // From where somebody stands at the stop (at) to a door, and in.
  enter(p, at, c, A, Q, k, V) {
    const { S, now } = this, j0 = A ? this.leg(A, k, V.i) : -1, car = j0 >= 0 ? Q.P[j0].car : -1, many = Q.doors.length > 4; let d = 0, best = Infinity, X = 0, Z = 0; Q.doors.forEach((D, j) => { if (!openDoor(c, D, Q) || car >= 0 && D.car !== car || !fits(D, Q.P[j0])) return; const [x, z] = this.world(c, D.s, D.side * OUT, D.z), t = Math.max(V.free[j], now + hyp(x - at.x, z - at.z) / 1.3) + (j && !many ? 1.1 : 0); if (t < best) { best = t; d = j; X = x; Z = z; } }); const l = hyp(X - at.x, Z - at.z), come = Math.max(V.free[d], now + 0.1 + l / 1.3), t0 = come - l / 1.3, dir = Math.atan2(X - at.x, Z - at.z); const yb = highOf(c) ? S.deck(X, Z) : NaN, ya = yb === yb && p.y > -9000 ? p.y : yb; V.free[d] = come + (d ? 1.05 : 1.35); if (t0 > now + 0.12) S.push(p.slot, moveOf(ROLE.wait, p.id, p.k), at.x, at.z, ya, now + 0.02, at.x, at.z, ya, t0, p.dir ?? dir); S.leave(p); if (l > 0.05) { S.push(p.slot, M.walk, at.x, at.z, ya, t0, X, Z, yb, come, dir); S.goes(at.x, at.z, t0, X, Z, come, null, p); } p.x = X; p.z = Z; p.y = yb; p.dir = dir; p.sent = come; this.stats.on++; c.bus.hold = Math.max(c.bus.hold ?? 0, come + 0.9);
    const j = A ? this.leg(A, k, V.i) : -1; if (!A || j < 0) { S.gone(p, come + 0.15); return; } p.bus = A; p.ride = k; p.x = p.z = NaN; p.trail = null; A.who.set(k, p); this.rest(p, A, Q.P[j], this.go(p, A, this.path(Q, Q.P[j], d, highOf(c)).reverse(), come));
  }
  pop(c, A, Q, k, q, V) { const j = this.leg(A, k, V.i); if (j < 0) return; const p = this.show(A, k, q, Q.P[j]); void p; }

  // ---- at the end of a line (told while the vehicles move, done at the next look at the people)
  next(c, was) { this.todo.push(() => this.hand(c, was)); }
  ends(c, t) { this.todo.push(() => this.walk(c, t)); }
  push(c, turn) { this.todo.push(() => this.shove(c, turn)); }
  turned(c, t) { this.todo.push(() => this.round(c, t)); }
  // The vehicle goes on as its next trip: the same crew stays, another one takes over in the same place.
  hand(c, was) {
    const A = this.near.get(was), r = c.bus.r, W = A?.c === c && !this.near.has(r) && this.riders(r); if (!W) return; const { S } = this, { Q } = A, d = this.L.runs.d, N = { c, r, Q, R: W, legs: seating(W, Q), who: new Map() }; this.near.set(r, N); for (const [k, id] of [[-1, d.rd[r] === 4294967295 ? FOREIGN + r : d.rd[r]], [-2, d.rc[r]]]) { const p = A.who.get(k); if (!p) continue; A.who.delete(k); if (p.id === id) { p.bus = N; N.who.set(k, p); } else { p.bus = null; S.gone(p, this.now); } } this.shut(A); this.crew(N);
  }
  // The train changes direction: the crew walks to the other end, through the car or, where two are coupled, beside them.
  walk(c, t) {
    const A = this.near.get(c.bus.r), { S } = this, n = c.rear ? 2 : 1; if (!A || !c.turn) return; const { Q } = A, last = Q.n * n - 1; for (const k of [-1, -2]) {
      const p = A.who.get(k), o = p?.at; if (!o) continue; const q = { ...o, s: last - o.s, x: -o.x, z: -o.z, dir: o.dir + Math.PI }; if (n > 1) {
        const near = s => Q.doors.reduce((b, D, j) => D.side === 1 && D.s === s && (b < 0 || Math.abs(D.z) > Math.abs(Q.doors[b].z)) ? j : b, -1), a = near(o.s), b = near(q.s); if (a < 0 || b < 0) continue; const from = this.world(c, o.s, OUT, Q.doors[a].z), to = this.world(c, q.s, OUT, Q.doors[b].z); let u = this.go(p, A, this.path(Q, o, a), t + 1.8); const v = u + hyp(to[0] - from[0], to[1] - from[1]) / 1.4; S.push(p.slot, M.walk, from[0], from[1], NaN, u, to[0], to[1], NaN, v, Math.atan2(to[0] - from[0], to[1] - from[1])); this.rest(p, A, q, this.go(p, A, this.path(Q, q, b).reverse(), v));
      } else if (Q.board) { const x = k === -1 ? 0.24 : -0.24, w = Math.sign(q.z - o.z) * 0.4; this.rest(p, A, q, this.go(p, A, [[0, o.x, o.y, o.z], [0, x, o.y, o.z + w], [0, x, o.y, q.z - w], [0, q.x, q.y, q.z]], t + 1)); } else this.shift(p, A, Q, q, t + 1); c.turn.end = Math.max(c.turn.end, p.sent + 1); }
  }
  // The car stands on the turntable: gripman and conductor step down, push at opposite corners and get on again. turn: when, where the middle is and how far it goes round (rails.js).
  shove(c, turn) {
    const A = this.near.get(c.bus.r); if (!A) return; const { S } = this, { Q } = A, way = turn.dh > 0 ? 1 : -1; for (const [k, side, z, x0] of [[-1, way, -3.75, 0], [-2, -way, 3.75, 0]]) {
      const p = A.who.get(k), o = p?.at; if (!o) continue; const e = Q.doors.filter(D => !D.bench).reduce((b, D) => Math.abs(D.z - o.z) < Math.abs(b - o.z) ? D.z : b, 99), [bx, by] = Q.board, x = c.W / 2 + 0.42, w = [[0, o.x, o.y, o.z], [0, x0 + side * 0.3, o.y, e], [0, side * bx, by, e], [0, side * x, Q.foot, e], [0, side * x, Q.foot, z]]; this.go(p, A, w, turn.t0 + 0.5, 1.2);
      const n = 14, at = i => { const u = swing(i / n), h = turn.h0 + turn.dh * u, dx = -Math.sin(h), dz = -Math.cos(h); return [turn.x0 + (turn.x1 - turn.x0) * u + dx * z + dz * side * x, turn.z0 + (turn.z1 - turn.z0) * u + dz * z - dx * side * x]; }; let a = at(0); for (let i = 1; i <= n; i++) { const b = at(i), t = turn.t1 + (turn.t2 - turn.t1) * (i - 1) / n; S.push(p.slot, M.walk, a[0], a[1], NaN, t, b[0], b[1], NaN, turn.t1 + (turn.t2 - turn.t1) * i / n, Math.atan2(b[0] - a[0], b[1] - a[1])); a = b; }
      this.rest(p, A, o, this.go(p, A, w.reverse(), turn.t2 + 0.2, 1.2)); }
  }
  // From now on c is the first car, and what was the other end is the front: whoever is inside has the same place in the world.
  round(c, t) { const A = this.near.get(c.bus.r); if (!A) return; const flip = A.c !== c || c.rail.kind === 1, last = A.Q.n * (c.rear ? 2 : 1) - 1; A.c = c; if (flip) for (const [k, p] of A.who) this.rest(p, A, k === -1 ? A.Q.driver : k === -2 ? A.Q.second : { ...p.at, s: last - p.at.s, x: -p.at.x, z: -p.at.z, dir: p.at.dir + Math.PI }, t); this.crew(A); }

  // ---- asked by the stream
  waits(g, p, t) {
    if (!this.on.size || p.x !== p.x) return false; const q = this.find(p.id, t, false, 600, LATE), c = q && this.on.get(q.r); if (!c || this.passed(c, q.a) || this.T > q.t + LATE) return false; const s = c.bus.way.stops.find(o => o.i === q.a); if (!s || s.deep /* in a station under ground */) return false;
    let w = g.segs[g.segs.length - 1]; if (!w?.bus) { w = { stand: true, bus: q, at: [], t1: Infinity }; g.segs.push(w); } w.at[p.k] = { x: p.x, z: p.z, dir: p.dir ?? 0, move: moveOf(ROLE.wait, p.id, p.k) }; p.q = g.segs.length - 1; p.sent = Math.max(p.sent, t); (w.from ??= [])[p.k] = p.sent; g.wait = q; this.waiting.add(g); this.S.take(p.x, p.z, t, t + 60, g); g.until = Math.max(g.until, t + 1); return true;
  }
  still(q) { const c = this.on.get(q.r); return !!c && !this.passed(c, q.a) && this.T < q.t + LATE; }
  holds(it, t) {
    if (this.T < t + 900) for (const row of this.S.ids(it)) { const c = this.D.carOf(it.f.P.id[row]); if (c && c.e.end < t + 120) return true; } // the car that brings them is still on its way
    if (it.walk && (it.f.W.wk[it.i] >> 1 & 3) !== END.area) return t; const { S, T } = this, { P } = it.f; let when = t; for (const row of S.ids(it)) {
      const id = P.id[row]; if (!P.tall[row] || !this.by.has(id)) continue; const p = S.people.get(id); if (p?.bus) return true; if (p && this.loose.has(p)) { if (p.sent > T + 3.2) return true; when = Math.max(when, p.sent); continue; } if (T > t + LATE) continue; const q = this.find(id, t, true, 75, 75), c = q && this.on.get(q.r); if (!c || this.passed(c, q.z)) continue; if (this.index(c) < q.z || !this.open(c)) return true;
      if (p) continue; // the bus stands there with open doors, too far away to see who sits in it: out through its doors
      const V = this.visit(c, q.z), Q = within(c), { doors } = Q, open = doors.flatMap((o, j) => openDoor(c, o, Q) && !o.bench ? [j] : []), d = open.length > 3 ? open[Math.floor(R('door', id) * open.length)] : open.length > 1 && R('door', id) < 0.7 ? open[1] : open[0], D = doors[d], [x, z] = this.world(c, D.s, D.side * OUT, D.z), out = V.free[d] = Math.max(this.now, V.free[d]) + 0.95, o = { id, body: P.body[row], tall: P.tall[row], slot: -1, sent: out, party: null, k: 0, q: 0, x, z, y: highOf(c) ? S.deck(x, z) : NaN, out }; S.people.set(id, o); this.loose.set(o, out); c.bus.hold = Math.max(c.bus.hold ?? 0, out - 0.5); when = Math.max(when, out); this.stats.off++; }
    return when;
  }
}
const S0 = (B, it) => B.S.ids(it).map(row => B.S.people.get(it.f.P.id[row])).filter(Boolean);
