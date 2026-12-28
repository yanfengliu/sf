// Where everybody is at a moment, as points on the ground: the record of the day (record.js) laid onto streets, tracks and places.
//   const w = new Where(view)
//   w.at(p, t)          → { x, z, dir, how, what, e, lead, trip } or null    how: 'foot' 'run' 'bike' 'car' on the way, 'line' in a vehicle of a line, 'open' in one place in the open, 'in' inside a building, 'far' out of town
//   w.near(x, z, r, t)  → everybody within r metres who can be seen from the street, the nearest first: [{ p, d, ...at }]
//   w.line(p, e)        → the way of one entry: { x, z, t } three lists, the corners with the second at which each is passed; from: when the part in the city begins, to: when it ends
// dir is the direction of movement, atan2(east, south). Whoever is led along by somebody is where that person is.
import { act } from './acts.js'; import { AT, locKind } from './world.js'; import { slow } from './lines.js'; import { TOWN } from './gates.js';
const KEEP = 20000; export const DRIVEN = new Set([act.car, act.cab, act.lift, act.van, act.fare, act.tofare, act.bringmeal, act.crooked]); const FOOT = new Map([[act.walk, 'foot'], [act.run, 'run'], [act.bike, 'bike']]);
// Kinds of places without a roof, and what is done in front of a door wherever that is.
export const AIR = new Set(['park', 'playground', 'dogpark', 'court', 'beach', 'sight', 'spot', 'market', 'carpark']), DOORSTEP = new Set([act.hail, act.bite, act.cone, act.stop, act.waitfor, act.perform, act.carline, act.air]);
// Sights under a roof: a market hall, a tower, a maze. Nobody sees from the street who is in there.
const ROOFED = /^(Fort Point|San Francisco Ferry Building|Magowan's Infinite Mirror Maze|Camera Obscura|Gregangelo Museum|Hamon Tower|McLaren Lodge|Mish House|Matter of Trust Eco-Home|South American Tropical Rainforest & Aviary|Transamerica Pyramid|Bank of Canton)$/;
export const openAir = (W, l) => { if (!(l >= 0 && l < AT.HOME) || !AIR.has(W.kind(l))) return false; W.roofed ??= new Set(Array.from({ length: W.nPlaces }, (_, i) => i).filter(i => W.kind(i) === 'sight' && ROOFED.test(W.placeName(i) ?? ''))); return !W.roofed.has(l); };
// Done in a car that stands: at the curb nearest to the door.
export const ATCURB = new Set([act.calls, act.pickup, act.handover, act.park]); const CITY = [-9900, -4400, 4900, 11100];
const between = (l, t) => { let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= t) a = m; else b = m; } return a; };
export class Where {
  constructor(view) { this.v = view; this.S = view.S; this.W = view.W; this.lines = new Map(); }
  open(l) { return openAir(this.W, l); }
  far(l) { return l >= AT.AWAY && l < AT.ROOM || l >= AT.STOP && l < AT.AWAY && !!this.W.transit.out[l - AT.STOP]; }
  curb(l) { const j = this.W.junction(l), D = this.W.drive; return j >= 0 ? [D.xz[j * 2], D.xz[j * 2 + 1]] : this.foot(l); }
  // The point at the sidewalk that belongs to a loc; for places in the open the place itself.
  foot(l) { const W = this.W, c = W.xz(l); if (this.far(l)) return c; const s = W.spot(l); if (!(s >= 0)) return c; const q = W.walk.at(s); return this.open(l) && Math.hypot(q[0] - c[0], q[1] - c[1]) < 25 ? c : q; } // the middle of a big park is no place to arrive at
  line(p, e) {
    const key = p * 65536 + (e.t >> 1), hit = this.lines.get(key); if (hit && hit.e.a === e.a && hit.e.b === e.b) return hit; const L = FOOT.has(e.what) && e.what !== act.bike ? this.#walk(p, e) : this.#drive(e); L.e = e; if (this.lines.size > KEEP) this.lines.clear(); this.lines.set(key, L); return L;
  }
  #add(L, pts, t0, t1) { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); let d = 0; pts.forEach((q, i) => { if (i) d += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); else if (L.x.length) return; L.x.push(q[0]); L.z.push(q[1]); L.t.push(t0 + (t1 - t0) * (len ? d / len : i / Math.max(1, pts.length - 1))); }); }
  #walk(p, e) {
    const L = { x: [], z: [], t: [], from: e.t, to: e.end }, way = this.W.path(p, e.a, e.b); if (!way?.length) { const [ax, az] = this.foot(e.a), [bx, bz] = this.foot(e.b); this.#add(L, [[ax, az], [bx, bz]], e.t, e.end); return L; }
    const all = way.reduce((s, q) => s + q.s, 0) || 1, k = (e.end - e.t) / all; let t = e.t; for (const q of way) { const u = t + q.s * k; this.#add(L, this.W.walk.points(q.edge, q.t0, q.t1), t, u); t = u; } return L;
  }
  // At the wheel. Who comes from or goes out of town is on the city's streets only for a part of the time: from or to the bridge or road that suits.
  // route(e) → { from, to (seconds), way: [{ edge, on: from a to b }] }, null when nothing of it is in the city
  route(e) {
    const W = this.W, out = l => l >= AT.AWAY && l < AT.ROOM, A = out(e.a), B = out(e.b), r = { from: e.t, to: e.end, way: null }; if (A && B) { const q = e.a === e.b ? null : W.through(e.a, e.b); if (!q) return null; const m = l => l === AT.FAR ? 75 : TOWN[l - AT.AWAY].minutes, all = e.end - e.t, city = Math.min(all, q[2] * 1.18 * slow(240 + e.t / 60) + 40); r.from = e.t + (all - city) * m(e.a) / (m(e.a) + m(e.b)); r.to = r.from + city; r.way = W.drive.path(W.mouth(q[0], false), W.mouth(q[1], true)); return r; }
    let a = A ? -1 : W.junction(e.a), b = B ? -1 : W.junction(e.b); if (A || B) { const g = W.gate(A ? e.a : e.b, A ? e.b : e.a); if (g < 0) return null; const j = W.mouth(g, B), min = 240 + e.t / 60, city = W.drive.time(A ? j : a, A ? b : j) * 1.18 * slow(min) + 40; if (A) { a = j; r.from = Math.max(e.t, e.end - city); } else { b = j; r.to = Math.min(e.end, e.t + city); } }
    r.way = a < 0 || b < 0 ? null : W.drive.path(a, b); return r;
  }
  #drive(e) {
    const W = this.W, L = { x: [], z: [], t: [], from: e.t, to: e.end }, out = l => l >= AT.AWAY && l < AT.ROOM, A = out(e.a), B = out(e.b), r = this.route(e); if (!r) { L.to = e.t; return L; } L.from = r.from; L.to = r.to;
    const way = r.way; if (!way?.length) { if (A && B) { L.to = e.t; return L; } const p = [W.xz(A ? e.b : e.a), W.xz(B ? e.a : e.b)]; this.#add(L, p, L.from, L.to); return L; } const D = W.drive, cost = e.what === act.bike ? q => D.len[q.edge] : q => q.on ? D.out[q.edge] : D.back[q.edge], all = way.reduce((s, q) => s + cost(q), 0) || 1, k = (L.to - L.from) / all; let t = L.from; for (const q of way) { const u = t + cost(q) * k; this.#add(L, D.points(q.edge, q.on ? 0 : 1, q.on ? 1 : 0), t, u); t = u; } return L;
  }
  on(L, t) { const n = L.t.length; if (!n) return null; const i = n < 2 ? 0 : between(L.t, t), j = Math.min(n - 1, i + 1), u = L.t[j] > L.t[i] ? Math.max(0, Math.min(1, (t - L.t[i]) / (L.t[j] - L.t[i]))) : 0, dx = L.x[j] - L.x[i], dz = L.z[j] - L.z[i]; return { x: L.x[i] + dx * u, z: L.z[i] + dz * u, dir: Math.atan2(dx, dz) }; }
  at(p, t, deep = 0) {
    const S = this.S, W = this.W, e = S.log.at(p, t); if (!e) return null; if (e.what === act.with) { if (deep > 6 || !(e.arg >= 0) || e.arg === p) return null; const r = this.at(e.arg, t, deep + 1); return r && { ...r, lead: r.lead ?? e.arg }; }
    if (e.what === act.aboard || e.what === act.drive || e.what === act.conduct) { const trip = e.arg, q = trip >= 0 ? W.transit.where(trip, t) : null; if (q) return { x: q.x, z: q.z, dir: q.dir, how: q.x > CITY[0] && q.x < CITY[2] && q.z > CITY[1] && q.z < CITY[3] ? 'line' : 'far', what: e.what, e, trip }; if (e.what !== act.aboard) { const [x, z] = W.xz(e.a); return { x, z, dir: 0, how: 'in', what: e.what, e }; } const l = AT.STOP + W.transit.place(e.a, t > e.t ? e.b >> 10 : e.b & 1023), [x, z] = W.xz(l); return { x, z, dir: 0, how: this.far(l) ? 'far' : 'line', what: e.what, e, trip }; }
    const foot = FOOT.get(e.what); if ((foot || DRIVEN.has(e.what)) && e.b >= 0 && e.a !== e.b) { const L = this.line(p, e), how = foot ?? 'car'; if (t < L.from || t > L.to || !L.t.length) { const [x, z] = W.xz(L.t.length && t < L.from || !L.t.length ? e.a : e.b); return { x, z, dir: 0, how: 'far', what: e.what, e }; } return { ...this.on(L, t), how: foot && (this.far(e.a) || this.far(e.b)) ? 'far' : how, what: e.what, e }; }
    const a = e.what === act.park && e.b >= 0 ? e.b : e.a >= 0 ? e.a : S.home[p]; if (a < 0) return null; const away = this.far(a); if (!away && ATCURB.has(e.what)) { const [x, z] = this.curb(a); return { x, z, dir: 0, how: 'car', still: true, what: e.what, e }; } const open = !away && (DOORSTEP.has(e.what) || this.open(a)), [x, z] = this.foot(a); return { x, z, dir: 0, how: away ? 'far' : open ? 'open' : 'in', what: e.what, e };
  }
  near(x, z, r, t) {
    const out = [], S = this.S, W = this.W; for (const p of this.v.day.who.keys()) {
      const e = S.log.at(p, t); if (!e) continue; let q = e, l = p; for (let k = 0; k < 6 && q?.what === act.with && q.arg >= 0; k++) { l = q.arg; q = S.log.at(l, t); } if (!q) continue;
      if (q.b >= 0 && (FOOT.has(q.what) || DRIVEN.has(q.what))) { if (q.a < AT.AWAY && q.b < AT.AWAY) { const [ax, az] = W.xz(q.a), [bx, bz] = W.xz(q.b); if (Math.hypot(ax - x, az - z) + Math.hypot(bx - x, bz - z) > 1.7 * Math.hypot(ax - bx, az - bz) + 2 * r + 300) continue; } } // nobody makes such a detour
      else if (q.a >= 0 && q.a < AT.STOP + 1e4 && q.what !== act.aboard && q.what !== act.drive && q.what !== act.conduct) { if (!DOORSTEP.has(q.what) && !this.open(q.a)) continue; const [ax, az] = W.xz(q.a); if (Math.hypot(ax - x, az - z) > r + 60) continue; }
      const w = this.at(p, t); if (!w || w.how === 'in' || w.how === 'far') continue; const d = Math.hypot(w.x - x, w.z - z); if (d <= r) out.push({ p, d, ...w });
    } return out.sort((a, b) => a.d - b.d);
  }
}
