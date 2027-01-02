// What the people round the camera do in the next seconds. Runs in the helper of the page (near.worker.js) and in Node for the tests; no three.js.
// The files of a sheet say who is in the open when, on which way and in which place (tools/bake/life/page.mjs). From that this makes motion: lanes, the wait for the light that is really shown, one after the other
// through a door, side by side on a wide sidewalk and in single file on a narrow one, a free spot to stand, a stroll to the next. It hands out pieces of motion a few seconds ahead of the clock.
//   const s = new Stream({ reach });  s.addNet(sheet, items);  s.addFolk(items);  s.addHour(sheet, hour, items);  s.setLights({ at, d, round, a, b, ahead, from }, clock)
//   s.jump(T)                         everybody goes to where they are at T (seconds after 04:00)
//   s.step(T, x, z)                   → { come: [[slot, id, body, tall, t]], go: [[slot, t]], pieces: [slot, move, x0, z0, y0, t0, x1, z1, y1, t1, dir, in] …, n }     y: metres above the sea at a door sill, otherwise NaN: the ground
//   s.keepFree([{ line, r, until }], [[x, z, from, until], …])      places a film keeps free, and where its own people are and when, whom everybody here goes round (kept.js); from the next jump on
//   s.near(x, z, r, T)                → [{ id, d, x, z, slot, act, why, party, until }], the nearest first
import * as Gate from './gate.js';
import { Kept } from './kept.js';
import { readSquares, atBoard, insertApproach, passChairs } from './squares.js';
import { PLAYS } from '../play/swing.js'; import { roll } from '../../life/rand.js'; import { ACT, act } from '../../life/acts.js'; import { WAY } from '../../life/way.js'; import { Net, END, VIEW, NONE, NOWHERE, WAIT } from './net.js'; import { AHEAD, LAWN, M, PIECE, ROLE, TREAD, SITS, LINGER, TURN, atTable, styleOf, form, moveOf, sitOf } from './styles.js'; import { Folk, paceOf } from './bodies.js'; import { Read, hour } from './squeeze.js';
import { PERIOD, PITCH } from '../../../regions/soma/entrances/rise.js';
export const LEAD = 3.4; const EARLY = 7 /* seconds of walking before a leap in time shows */, HOUR = 3600, LONG = 25, REACH = 7, hyp = Math.hypot, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, YELLOW = 3.4, CLEAR = 1.2, R = (what, a, b = 0) => roll(7, what, a, b);
const APART = 0.7 /* metres between strangers who wait at a curb */, STILL = ['mind', 0, 0, 8, 0.9] /* all the time in one place */, BALL = { tennis: [0, 7], pickle: [1], basket: [2, 3], hoops: [2, 3], soccer: [5], kick: [5], softball: ['ball'], volley: ['volley', 4], bowls: ['bowls', 'bocce', 'petanque'], skate: ['skate', 'bike'], fit: ['fit'], active: ['roll'], sport: null } /* the grounds each game is played on: `sport` in ../play/courts.js, or the kind of a spot in play.json */, styles = ACT.map(n => styleOf(BALL[n] ? 'sport' : n === 'board' ? 'onlook' : n)), CROSS = k => k === WAY.SIGNAL || k === WAY.MARKED || k === WAY.PLAIN;

// One hour of one sheet: columns, and where the turns and companions of each item begin.
// Whoever has called a car waits behind the door and comes to the curb a minute or two before it. Who waits for one in the street: see waits().
const CALL = act.hail; function calls(U) { for (let p = 0, e = 0, s = 0; p < U.n; p++) for (let j = 0; j < U.count[p]; j++) { if (U.is[e++]) continue; const i = s++; if (U.sx[i] !== CALL || U.sk[i] !== END.door) continue; const stay = Math.round(50 + 100 * R('comes out', U.id[p], U.st[i])), more = U.sd[i] - stay; if (more > 0) { U.st[i] += more; U.sd[i] = stay; } } return U; }
export function open(items, folk) {
  const q = items[0], U = calls(hour(new Read(q.data.b.array ?? q.data.b, folk.T), {}, folk.at(q.sheet))), { n, nw, ns } = U, byTime = t => { const o = new Uint32Array(t.length); for (let i = 0; i < o.length; i++) o[i] = i; return o.sort((a, b) => t[a] - t[b] || a - b); }, col = (a, o) => { const r = new a.constructor(o.length); for (let i = 0; i < o.length; i++) r[i] = a[o[i]]; return r; }, wo = byTime(U.wt), so = byTime(U.st);
  // Row numbers run from 0 to n - 1. Keep the signed companion deltas
  // until they have been added to the leader, then store absolute rows.
  const Row = n <= 65536 ? Uint16Array : Uint32Array, ww = new Row(nw), sw = new Row(ns);
  for (let p = 0, e = 0, i = 0, s = 0; p < n; p++) for (let j = 0; j < U.count[p]; j++) if (U.is[e++]) ww[i++] = p; else sw[s++] = p; { let k = 0; for (let i = 0; i < nw; i++) for (let j = 0; j < U.wm[i]; j++) U.wq[k++] += ww[i]; k = 0; for (let i = 0; i < ns; i++) for (let j = 0; j < U.sm[i]; j++) U.sq[k++] += sw[i]; }
  const ends = (m, all, o, Type = all.constructor) => { const at = new Uint32Array(m.length + 1), r = new Type(all.length); for (let i = 0; i < m.length; i++) at[i + 1] = at[i] + (m[i] === 255 ? 0 : m[i]); let k = 0; for (const i of o) for (let j = at[i]; j < at[i + 1]; j++) r[k++] = all[j]; return r; }, body = new Uint8Array(n), tall = new Uint8Array(n), pace = new Float64Array(n); for (let p = 0; p < n; p++) { const id = U.id[p]; body[p] = Math.max(0, folk.body(id)); tall[p] = folk.tall(id); pace[p] = folk.pace(id); }
  const some = (l, o) => Object.fromEntries(l.map(k => [k, col(U[k], o)]));
  const f = laid(q.sheet, q.hour, { id: U.id, body, tall, pace }, { ...some(['wt', 'wl', 'wk', 'wa', 'wb', 'wn', 'wm', 'wx', 'wy'], wo), ww: col(ww, wo), wc: ends(U.wn, U.wc, wo), wq: ends(U.wm, U.wq, wo, Row) }, { ...some(['st', 'sd', 'sk', 'sp', 'sm', 'sx', 'sy'], so), sw: col(sw, so), sq: ends(U.sm, U.sq, so, Row) });
  if (q.data.squares || q.data.approach) readSquares(q.data, f);
  return f;
}
// The final offset is the number of members, not the largest row.
const offsets = (length, count) => count < 65536 ? new Uint16Array(length + 1) : new Uint32Array(length + 1);

// Each person has one row in this hour, including companions. Store their
// walks first and stays as -1 - number, preserving the order of ties.
class Events {
  constructor({ P, W, S, wf, sf }) {
    const n = P.id.length, at = this.at = offsets(n, W.ww.length + W.wq.length + S.sw.length + S.sq.length);
    this.id = P.id;
    // Both columns are sorted by start time, including walks carried across the hour.
    this.first = Math.min(W.wt[0] ?? Infinity, S.st[0] ?? Infinity);
    this.last = Math.max(W.wt.at(-1) ?? -Infinity, S.st.at(-1) ?? -Infinity);
    for (const rows of [W.ww, W.wq, S.sw, S.sq]) for (let i = 0; i < rows.length; i++) at[rows[i] + 1]++;
    for (let row = 1; row <= n; row++) at[row] += at[row - 1];
    const Code = W.wt.length <= 32768 && S.st.length <= 32768 ? Int16Array : Int32Array;
    const list = this.list = new Code(at[n]);
    for (let i = 0; i < W.wt.length; i++) {
      list[at[W.ww[i]]++] = i;
      for (let k = wf[i]; k < wf[i + 1]; k++) list[at[W.wq[k]]++] = i;
    }
    for (let i = 0; i < S.st.length; i++) {
      list[at[S.sw[i]]++] = -1 - i;
      for (let k = sf[i]; k < sf[i + 1]; k++) list[at[S.sq[k]]++] = -1 - i;
    }
    at.copyWithin(1, 0, n);
    at[0] = 0;
    // The codec orders IDs by positive gaps. Narrow each search to one
    // interval of that range, with at most n intervals even for sparse IDs.
    const span = n ? P.id[n - 1] - P.id[0] + 1 : 1;
    const shift = this.shift = n ? Math.ceil(Math.log2(span / n)) : 0;
    const Count = n < 65536 ? Uint16Array : Uint32Array;
    const rows = this.rows = new Count(n + 1);
    for (let p = 0; p < n; p++) rows[((P.id[p] - P.id[0]) >>> shift) + 1]++;
    for (let p = 1; p < rows.length; p++) rows[p] += rows[p - 1];
  }
  row(id) {
    const a = this.id;
    if (!a.length || id < a[0] || id > a[a.length - 1]) return -1;
    const cell = (id - a[0]) >>> this.shift;
    let lo = this.rows[cell], hi = this.rows[cell + 1];
    while (lo < hi) {
      const mid = (lo + hi) >>> 1, x = a[mid];
      if (x === id) return mid;
      if (x < id) lo = mid + 1;
      else hi = mid;
    }
    return -1;
  }
  get(id) {
    const row = this.row(id);
    if (row < 0) return;
    const i = this.at[row], end = this.at[row + 1];
    if (i < end) return i + 1 === end ? this.list[i] : this.list.subarray(i, end);
  }
}

// The same from columns in the order of time: P people { id, body, tall, pace } in increasing ID order, W ways, S stays. wn 255: the quickest way, without turns.
export function laid(sheet, hour, P, W, S) {
  const run = (a, total) => { const o = offsets(a.length, total); for (let i = 0; i < a.length; i++) o[i + 1] = o[i] + (a[i] === 255 ? 0 : a[i]); return o; };
  const f = { sheet, hour, P, W, S, cf: run(W.wn, W.wc?.length), wf: run(W.wm, W.wq.length), sf: run(S.sm, S.sq.length), wi: 0, si: 0, by: null };
  f.by = new Events(f);
  return f;
}

const Q8 = [], CAST = {}; // a point on a footway, see along() in net.js; whose places those are where the people of a film stand
export class Stream {
  constructor({ reach = 1100, most = 12000 } = {}) { Object.assign(this, { reach, most, R: reach, nets: new Map(), files: new Map(), lit: null, kept: null, cast: [], off: 0, T: 0 }); this.clear(); }
  keepFree(list, cast = []) { this.kept = list.length ? new Kept(list) : null; this.cast = cast; }
  // Does this party come into a place that a film keeps free, while it lasts? Asked again when they have decided where to go next.
  barred(g) { const { kept } = this; if (!kept) return false; if (g.keptBy !== kept || g.keptAt !== g.segs.length) { g.keptBy = kept; g.keptAt = g.segs.length; g.barred = kept.bars(g.segs, this.T, this.off); } return g.barred; }
  clear() { this.guests = null; this.rides?.forget(); this.cabs?.forget(); this.people = new Map(); this.parties = new Set(); this.begun = new Map(); this.free = []; this.top = 0; this.leaving = []; this.busyAt = new Map(); this.moving = new Map(); this.doors = new Map(); this.sat = new Map(); this.swept = 0; this.late = []; this.play?.clear(); }
  // The playground where somebody stays, if there is something to play on (../play/playing.js; this.play).
  yard(sheet, it) { const { S } = it.f, i = it.i; if (!this.play || it.walk || S.sk[i] !== END.area || S.sp[i] >= sheet.net.tarea) return null; const n = sheet.net, m = n.yards ??= new Map(), A = S.sp[i]; let g = m.get(A); if (g === undefined) m.set(A, g = this.play.ground(n.aat[A * 2] + sheet.x, n.aat[A * 2 + 1] + sheet.z)); return g; }
  // The courts where somebody is to play a ball game, and what the party does there (../play/courts.js).
  pitch(sheet, it) { const { S } = it.f, i = it.i; if (!this.play || it.walk || S.sk[i] !== END.area || S.sp[i] >= sheet.net.tarea || BALL[ACT[S.sx[i]]] === undefined) return null; const n = sheet.net, m = n.pitches ??= new Map(), A = S.sp[i], own = BALL[ACT[S.sx[i]]]; let g = m.get(A); if (g === undefined) m.set(A, g = this.play.courts(n.aat[A * 2] + sheet.x, n.aat[A * 2 + 1] + sheet.z)); if (g && own) { const l = g.filter(q => own.includes(q.sport)); return l.length ? l : null; } return g; }
  gaming(sheet, it, l, t0, t1) {
    const { P } = it.f, rows = this.ids(it), late = this.T > t0 + 1, T = Math.max(t0, this.T), A = it.f.S.sp[it.i], g = this.play.pick(l, rows.length, T, P.id[rows[0]], sheet.net.aat[A * 2] + sheet.x, sheet.net.aat[A * 2 + 1] + sheet.z), at = rows.map(r => { const p = this.people.get(P.id[r]), known = p && p.x === p.x && (p.slot >= 0 || p.sent > T - 3) && hyp(p.x - g.x, p.z - g.z) < 60, a = known ? [p.x, p.z] : g.w((R('side', P.id[r]) - 0.5) * g.L * 0.6, (P.id[r] % 2 ? 1 : -1) * (g.W / 2 + 1.5)), k = (this.play.high?.[P.body[r]] ?? 1.78) * (P.tall[r] / 300 + 0.4) / 1.75; return { x: a[0], z: a[1], dir: p?.dir ?? 0, move: M.look, play: g.man(P.id[r], T, { f: !!this.play.slim?.[P.body[r]], at: a, dir: p?.dir, k, until: t1 - 1, fresh: late && !known }) }; });
    at.fixed = true; return { x: g.x - sheet.x, z: g.z - sheet.z, at };
  }
  // Everybody of a party at a playground: the children play, the grown-ups sit on a bench or watch from its edge.
  playing(sheet, it, g, t0, t1, count) {
    const { P } = it.f, rows = this.ids(it), kid = rows.map(r => !!this.kids?.has(P.body[r])), grown = rows.map((_, k) => k).filter(k => !kid[k]), key = P.id[rows[0]] * 37, late = this.T > t0 + 1, T = Math.max(t0, this.T), at = [], kids = [], where = r => { const p = this.people.get(P.id[r]); return p && p.x === p.x && (p.slot >= 0 || p.sent > T - 3) && hyp(p.x - g.x, p.z - g.z) < 40 ? p : null; };
    const seats = grown.length && t1 - t0 > 80 && R('sits', key, it.f.S.st[it.i]) < 0.42 ? this.bench(sheet, it, 0, null, t0, t1, count, key, 'playground') : null; rows.forEach((r, k) => { if (!kid[k]) return; const p = where(r), a = p ? [p.x, p.z] : g.open[Math.floor(R('corner', P.id[r]) * g.open.length)], q = this.play.kid(g, P.id[r], T, { small: P.tall[r] / 300 + 0.4 < 0.78, at: a, dir: p?.dir, until: t1 - 1, back: p || !late ? 0 : 8 + 24 * R('began', P.id[r]) }); kids.push(q); at[k] = { x: a[0], z: a[1], dir: p?.dir ?? 0, move: M.look, play: q }; });
    for (const k of grown) { const q = seats?.at[k]; if (q?.seat) { const u = R('minds', P.id[rows[k]], it.f.S.st[it.i]); q.seat.move = u < 0.6 ? M.watch : u < 0.75 ? M.rest : u < 0.9 ? grown.length > 1 ? M.sitlisten : M.watch : M.sitphone; at[k] = q; continue; } const r = rows[k], p = where(r), a = p ? [p.x, p.z] : g.edge[Math.floor(R('edge', P.id[r]) * g.edge.length)]; at[k] = { x: a[0], z: a[1], dir: p?.dir ?? 0, move: M.look, play: this.play.minder(g, P.id[r], T, { at: a, dir: p?.dir, until: t1 - 1, kids, known: !!p }) }; }
    at.fixed = true; return { x: g.x - sheet.x, z: g.z - sheet.z, at };
  }
  // How high a platform between the tracks lies at x, z; NaN where there is none.
  deck(x, z) { let low = 60, y = NaN; for (const { net: n, x: x0, z: z0 } of this.nets.values()) if (n.ramps) for (const a of n.ramps.keys()) { const d = hyp(n.aat[a * 2] - x + x0, n.aat[a * 2 + 1] - z + z0); if (d < low) { low = d; y = n.stands(a, x - x0, z - z0); } } return y; }
  addNet(name, items) { const n = new Net(items); this.nets.set(name, { name, net: n, x: n.mid[0], z: n.mid[1], lights: new Map(), near: new Map() }); }
  addFolk(items) { this.folk = new Folk(items); } // before the first hour of a day
  addHour(name, hour, items) { const f = open(items, this.folk); f.key = name + '/' + hour; f.name = name; this.files.set(f.key, f); if (this.live) this.catchUp(f, true); }
  drop(name, hour) { if (hour === undefined) { for (const [k, f] of [...this.files]) if (f.name === name) { this.files.delete(k); /* who was out there is out again when it comes back */ for (const walk of [true, false]) for (let i = 0, n = walk ? f.W.wt.length : f.S.st.length; i < n; i++) this.begun.delete(this.key({ f, i, walk })); } this.late = this.late.filter(it => it.f.name !== name); this.nets.delete(name); for (const g of [...this.parties]) if (g.sheet.name === name) this.end(g, this.T); for (const [k, l] of this.busyAt) { const m = l.filter(q => q[4]?.sheet?.name !== name /* the guests of a film belong to no sheet */); if (m.length) this.busyAt.set(k, m); else this.busyAt.delete(k); } for (const k of [...this.sat.keys()]) if (k.startsWith(name + ':')) this.sat.delete(k); } else this.files.delete(name + '/' + hour); }
  // The drawn traffic lights: at (x, z), d (direction of the busier street), length of a round and of both slots, seconds walkers go ahead, when the round begins. off: clock of the page minus T.
  setLights(L, off = 0) { this.lit = L; this.off = off; const g = this.lightGrid = new Map(); for (let i = 0; i < L.round.length; i++) { const k = Math.floor(L.at[i * 2] / 40) * 4096 + Math.floor(L.at[i * 2 + 1] / 40), l = g.get(k); if (l) l.push(i); else g.set(k, [i]); } for (const s of this.nets.values()) s.lights.clear(); }

  // ---- items: a walk or a stay of one hour file
  t0(it) { return it.walk ? it.f.W.wt[it.i] : it.f.S.st[it.i]; }
  // Its end. For a walk that is only known once its turns have been read.
  t1(it) { return it.walk ? this.t0(it) + this.lasts(it) : it.f.S.st[it.i] + it.f.S.sd[it.i]; }
  lasts(it) { const w = this.way(it), { P, W, wf } = it.f, i = it.i; if (!w) return 1; const others = []; for (let k = wf[i]; k < wf[i + 1]; k++) others.push(P.pace[W.wq[k]]); return Math.max(1, it.free * paceOf(P.pace[W.ww[i]], others, W.wk[i] & 1) + W.wl[i]); }
  // By when a walk is over at the latest, at a glance: twice the straight way and two minutes. Good enough for whoever set out long before somebody comes to look.
  glance(it) { const { W, P } = it.f, i = it.i, n = this.nets.get(it.f.name).net, k = W.wk[i], [e, u] = n.tip(k >> 1 & 3, W.wa[i], 0), [g, w] = n.tip(k >> 3 & 3, W.wb[i], 1); if (e === NOWHERE || g === NOWHERE) return -1; const a = n.at(e, u), b = n.at(g, w); return W.wt[i] + Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.6 * P.pace[W.ww[i]] + 120 + Math.max(0, W.wl[i]); }
  way(it) {
    if (it.way !== undefined) return it.way; const s = this.nets.get(it.f.name), n = s?.net, { W, cf } = it.f, i = it.i, k = W.wk[i], ka = k >> 1 & 3, kb = k >> 3 & 3; if (!n) return null; const back = k >> 5 & 1, e = ka === END.border ? W.wa[i] >> 1 : ka === END.door ? n.de[W.wa[i]] : n.ae[W.wa[i]], u0 = ka === END.door ? n.dt[W.wa[i]] / 255 : ka === END.area ? n.as[W.wa[i]] / 255 : -1, u1 = kb === END.door ? n.dt[W.wb[i]] / 255 : kb === END.area ? n.as[W.wb[i]] / 255 : -1;
    const way = e === NOWHERE ? null : W.wn[i] === 255 ? n.quick(k, W.wa[i], W.wb[i]) : n.follow(e, u0, back, W.wc, cf[i], cf[i + 1], kb === END.door ? n.de[W.wb[i]] : kb === END.area ? n.ae[W.wb[i]] : -1, u1); it.free = way ? way.reduce((q, [a, b, c]) => q + n.time(a, b, c), 0) : 0; return it.way = way;
  }
  key(it) { const { P, W, S } = it.f; return (it.walk ? P.id[W.ww[it.i]] * 2 : P.id[S.sw[it.i]] * 2 + 1) * 131072 + this.t0(it); }
  ids(it) { const { P, W, S, wf, sf } = it.f, o = []; if (it.walk) { o.push(W.ww[it.i]); for (let k = wf[it.i]; k < wf[it.i + 1]; k++) o.push(W.wq[k]); } else { o.push(S.sw[it.i]); for (let k = sf[it.i]; k < sf[it.i + 1]; k++) o.push(S.sq[k]); } return o; } // rows of the hour's people, the leader first
  // What this person does next in the open: the first item of theirs in all files that begins at t or later and has not begun.
  after(id, t, until) {
    let best = null, low = until;
    for (const f of this.files.values()) {
      const b = f.by;
      if (b.last < t || b.first >= low) continue;
      const row = b.row(id);
      if (row < 0) continue;
      for (let j = b.at[row]; j < b.at[row + 1]; j++) {
        const v = b.list[j], walk = v >= 0, i = walk ? v : -1 - v, a = walk ? f.W.wt[i] : f.S.st[i];
        if (a < t || a >= low) continue;
        const it = { f, i, walk };
        if (this.begun.has(this.key(it))) continue;
        low = a;
        best = it;
      }
    }
    return best;
  }

  // ---- the clock
  // Whoever is on the page goes, the others come; numbers on the page are used again only after a while.
  jump(T, x, z) { const to = T; if (x !== undefined) T = Math.max(0, T - EARLY); const used = [...this.people.values()].filter(p => p.slot >= 0).map(p => p.slot).concat(this.cabs?.slots() ?? []), { top, free, leaving } = this; this.clear(); for (const [x, z, a, b] of this.cast) this.take(x, z, a - this.off, b - this.off, CAST); this.top = top; this.free = free; this.leaving = [...leaving.map(q => [q[0], T]), ...used.map(s => [s, T])]; this.left = used; this.T = T; this.minute = Math.floor(T / 60); this.live = true; for (const f of this.files.values()) this.catchUp(f);
    if (x !== undefined && to > T) { const come = new Map(), left = this.left, P = []; this.left = null; for (let t = T; t < to - 0.01; t += 0.5) { const o = this.step(t, x, z); for (const q of o.go) if (come.delete(q[0])) { let m = 0; for (const r of P) if (r[0] !== q[0]) P[m++] = r; P.length = m; } for (const q of o.come) come.set(q[0], q); for (let i = 0; i < o.n; i++) if (o.pieces[i * PIECE + 9] + this.zero > to) P.push(o.pieces.slice(i * PIECE, i * PIECE + PIECE)); } this.T = to; this.left = left; this.early = { come: [...come.values()].map(q => [q[0], q[1], q[2], q[3], Math.max(q[4], to)]), P: P.filter(q => come.has(q[0])) }; }
  }
  // A file has come while the clock runs: whoever is out now is there at once.
  catchUp(f, joining = false) {
    const T = this.T, bins = joining && f.name === 'E2' ? new Map() : null;
    for (const walk of [true, false]) {
      const A = walk ? f.W.wt : f.S.st;
      for (let i = 0; i < A.length && A[i] <= T; i++) {
        const it = { f, i, walk, joining };
        if (this.begun.has(this.key(it))) continue;
        if (walk ? A[i] < T - 7200 : A[i] + f.S.sd[i] <= T) continue;
        if (walk && f.W.wn[i] === 255 && A[i] < T - 200) {
          const over = this.glance(it);
          if (over <= T) { this.begun.set(this.key(it), over); continue; }
        }
        if (this.t1(it) <= T) { if (walk) this.begun.set(this.key(it), this.t1(it)); continue; }
        const g = this.begin(it, A[i], null);
        if (bins && walk && g) Gate.meeting(bins, g, T, LEAD);
      }
      if (walk) f.wi = 0; else f.si = 0;
    }
  }
  step(T, x, z, zoom = 1) {
    // A short history covers the fade, closing swing and small rewinds.
    if (this.guests) {
      const live = this.guests.filter(q => q[4] + 3 >= T);
      this.guests = live.length ? live : null;
    }
    this.priorTick = this.T;
    this.T = T; this.x = x; this.z = z; const out = this.out = { come: [], go: [], n: 0, pieces: this.buffer ??= new Float32Array(PIECE * 4096) }, ahead = T + LEAD; if (!this.live) return out; const left = this.left; this.left = null; if (this.early) { const { come, P } = this.early; this.early = null; out.come.push(...come); for (const q of P) this.push(q[0], q[1], q[2], q[3], q[4], q[5] + this.zero, q[6], q[7], q[8], q[9] + this.zero, q[10], q[11]); }
    while (this.leaving.length && this.leaving[0][1] < T - 1.5) this.free.push(this.leaving.shift()[0]); this.rides?.step(T, x, z, zoom); this.cabs?.step(T, x, z, zoom);
    for (const f of this.files.values()) { const W = f.W.wt, S = f.S.st; while (f.wi < W.length && W[f.wi] <= ahead) this.due({ f, i: f.wi++, walk: true }); while (f.si < S.length && S[f.si] <= ahead) this.due({ f, i: f.si++, walk: false }); }
    if (this.late.length) { const l = this.late; this.late = []; for (const it of l) this.due(it); }
    let seen = 0; for (const g of this.parties) this.emit(g, T, ahead); for (const p of this.people.values()) if (p.slot >= 0) seen++; if (T - this.swept > 2) { this.swept = T; for (const [k, l] of this.moving) { const m = l.filter(q => q[5] > T - 0.5); if (!m.length) this.moving.delete(k); else if (m.length < l.length) this.moving.set(k, m); } } this.seen = seen; if (seen > this.most) this.R = Math.max(250, this.R * 0.97); else if (seen < this.most * 0.85 && this.R < this.reach) this.R = Math.min(this.reach, this.R * 1.02);
    if (Math.floor(T / 60) !== this.minute) { this.minute = Math.floor(T / 60); this.tidy(T); }
    if (left?.length) {
      // During the seven seconds before a new view, a vacant slot can
      // already have a new occupant. Its former owner must not dismiss
      // that new arrival in the same message.
      const fresh = new Set(out.come.map(q => q[0]));
      for (const slot of left) if (!fresh.has(slot)) out.go.push([slot, T]);
    }
    return out;
  }
  tidy(T) { for (const [k, t] of this.begun) if (t < T - 5400) this.begun.delete(k); for (const [k, l] of this.busyAt) { const m = l.filter(q => q[3] > T - 1); if (m.length) this.busyAt.set(k, m); else this.busyAt.delete(k); } for (const [k, l] of this.sat) { const m = l.filter(q => q[1] > T - 1); if (m.length) this.sat.set(k, m); else this.sat.delete(k); } }
  // An item whose time has come. Whoever is still under way to it begins it on arrival (next()).
  due(it) {
    const key = this.key(it); if (this.begun.has(key)) return; let t = this.t0(it); if (this.rides) { const w = this.rides.holds(it, t); if (w === true) { this.late.push(it); return; } t = w; } if (!it.walk && this.t0(it) + it.f.S.sd[it.i] < this.T && !this.rides?.missed(it)) return; for (const row of this.ids(it)) { const p = this.people.get(it.f.P.id[row]), g = p?.party; if (g && g.until > t + 0.5 && t > this.T - (g.it.walk && p.slot >= 0 ? 900 /* out of a crowded door they came late: first to the end of that walk */ : 120)) { this.late.push(it); return; } if (p?.slot >= 0 && p.x === p.x && p.sent > t) t = Math.min(p.sent, this.T + LEAD); /* from where they are now */ } this.begin(it, t, null);
  }
  begin(it, t, from) {
    this.begun.set(this.key(it), this.t1(it)); const { P } = it.f, rows = this.ids(it), who = []; for (const row of rows) { if (P.tall[row] === 0) continue; const id = P.id[row]; let p = this.people.get(id); if (!p) this.people.set(id, p = { id, body: P.body[row], tall: P.tall[row], slot: -1, sent: -1, party: null, k: 0, q: 0, x: NaN, z: NaN }); who.push(p); } if (!who.length) return null; const sheet = this.nets.get(it.f.name); if (!sheet) return null;
    const act = it.walk ? it.f.W.wx[it.i] : it.f.S.sx[it.i], g = { it, sheet, who, segs: [], act, why: it.walk ? it.f.W.wy[it.i] : it.f.S.sy[it.i], t0: t, until: this.t1(it), end: this.t1(it), hop: 0, base: null }; if (it.walk) { if (!this.walk(g, t, from)) { return null; } } else if (!this.stay(g, t, from)) return null;
    for (const [k, p] of who.entries()) { this.free1(p, Math.max(t, this.T + 0.1)); if (p.bus) this.rides.lose(p); if (p.party) this.leave(p); p.party = g; p.k = k; p.q = 0; const s = g.segs[0]; if (p.slot >= 0 && s) { /* too far from where they were last seen: they go there and come here */ const A = s.stand ? s.at[k] ?? s.at[0] : { x: s.X[0], z: s.Z[0] }; if (!(p.x === p.x) || hyp(A.x - p.x, A.z - p.z) >= 12) { this.out?.go.push([p.slot, this.T]); this.leaving.push([p.slot, this.T]); p.slot = -1; p.sent = -1; p.x = NaN; } } } g.left = who.length; this.parties.add(g); return g;
  }
  // While somebody stands, a change of plan holds from t on; on the way it holds from the end of what they have been told.
  free1(p, t) { const l = p.trail, q = l?.[l.length - 1]; if (p.slot >= 0 && p.sent > t && q && q[0] === q[3] && q[1] === q[4] && q[2] <= t && q[5] >= p.sent - 0.01) p.sent = q[5] = t; }
  leave(p) { const g = p.party; p.party = null; if (g && --g.left <= 0) this.parties.delete(g); }
  end(g, t) { for (const p of [...g.who]) if (p.party === g) this.gone(p, t); this.parties.delete(g); }
  gone(p, t) { this.leave(p); if (p.slot >= 0) { this.out?.go.push([p.slot, t]); this.leaving.push([p.slot, t]); p.slot = -1; } this.people.delete(p.id); }

  // ---- handing out motion
  push(slot, move, x0, z0, y0, t0, x1, z1, y1, t1, dir, car = 0) { const o = this.out; let a = o.pieces; const i = o.n * PIECE; if (i + PIECE > a.length) { const b = new Float32Array(a.length * 2); b.set(a); a = o.pieces = this.buffer = b; } a[i] = slot; a[i + 1] = move; a[i + 2] = x0; a[i + 3] = z0; a[i + 4] = y0; a[i + 5] = t0 - this.zero; a[i + 6] = x1; a[i + 7] = z1; a[i + 8] = y1; a[i + 9] = t1 - this.zero; a[i + 10] = dir; a[i + 11] = car; o.n++; }
  // Only actual walks reach this point. Later arrivals can change the time
  // at which a walker reaches the gate. The segment already includes them.
  guest(sheet, s, k, until) {
    const i = s.i[k], door = i === 0 ? s.threshold.from : i === s.n - 2 ? s.threshold.to : undefined;
    if (door === undefined) return;
    const n = sheet.net;
    const row = [sheet.x + n.dxz[door * 2], this.sill(n, door),
      sheet.z + n.dxz[door * 2 + 1], this.when(s, k, i), until];
    if (n.dclear?.[door] && n.flights?.has(door)) row.push(true);
    (this.guests ??= []).push(row);
  }
  emit(g, T, ahead) {
    for (const p of g.who) {
      if (p.party !== g) continue; if (p.slot >= 0 && p.x === p.x && hyp(p.x - this.x, p.z - this.z) > this.R + 90) { this.out.go.push([p.slot, T]); this.leaving.push([p.slot, T]); p.slot = -1; p.sent = -1; p.x = NaN; continue; } let t = Math.max(p.sent, T, g.t0); if (t >= ahead) continue; let X = this.mine(g, p, t); if (X?.hid) { this.inside(p, X, t); t = X.until; if (t >= ahead) continue; X = this.mine(g, p, t); if (X?.hid) continue; } if (!X) { this.next(g, p, g.it.walk && p.k === 0 && p.sent > 0 ? Math.max(T, p.sent) /* there, whatever was reckoned with */ : Math.max(T, g.until, p.sent)); continue; }
      if (this.kept && (p.hid === this.kept || this.barred(g))) { // not shown, and not before they have been indoors, or they would turn up in the open later on; whoever is in sight already, because this way has only now become theirs, waits where they are
        if (p.slot < 0) { p.hid = this.kept; p.sent = -1; continue; }
        if (p.x === p.x) { const e = t + 2; this.push(p.slot, M.idle, p.x, p.z, p.y ?? NaN, t, p.x, p.z, p.y ?? NaN, e, p.dir ?? 0); this.take(p.x, p.z, t, e, g); p.sent = e; continue; }
      }
      const d = hyp(X.x - this.x, X.z - this.z); if (p.slot >= 0 && p.sent > 0 && t > p.sent + 0.03 && p.x === p.x) { this.push(p.slot, M.idle, p.x, p.z, p.y ?? NaN, p.sent, p.x, p.z, p.y ?? NaN, t, p.dir ?? 0); p.sent = t; } if (p.slot < 0) { if (d > this.R || X.soon) { p.sent = d <= this.R && p.x === p.x ? X.until : -1; continue; } if (p.x === p.x && Math.abs(p.sent - t) > 0.05) p.x = NaN; /* where they went in long ago is not where they are */ p.slot = this.free.pop() ?? this.top++; this.out.come.push([p.slot, p.id, p.body, p.tall, Math.max(t, T)]); } else if (d > this.R + 80) { this.out.go.push([p.slot, T]); this.leaving.push([p.slot, T]); p.slot = -1; p.sent = -1; continue; }
      if (g.it.joining && p.sent < 0 && p.x !== p.x && X.move === M.walk) X = this.joinWalk(g, p, X, g.segs[p.q], t) ?? X;
      let guard = 0, q = X; while (t < ahead && q && guard++ < 40) { const seg = g.segs[p.q]; let close; if (!q.belt && q.move === M.walk && !seg.stand && p.slot >= 0 && p.x === p.x && Math.abs(p.sent - t) < 0.05) close = this.dodge(g, p, q, seg); else if (!q.belt && !seg.stand && p.slot >= 0 && p.x === p.x) { const far = hyp(q.x - p.x, q.z - p.z); if (far < 0.3) { q.x = q.x1 = p.x; q.z = q.z1 = p.z; } else if (far < 25) { const dt = q.until - t; if (dt < far / 1.9) { const m = far / 1.5 - dt; this.later(g, seg, m, seg.rank[p.k]); q.until += m; } q.x1 = q.x; q.z1 = q.z; q.x = p.x; q.z = p.z; q.move = M.walk; q.dir = Math.atan2(q.x1 - q.x, q.z1 - q.z); q.until = Math.min(q.until, t + far / 1.1); } } else if (seg.stand && !seg.at[p.k]?.play && q.move !== M.walk && p.slot >= 0 && p.x === p.x) { /* held up on the way: they still have to walk to where they stand or sit now */ const far = hyp(q.x - p.x, q.z - p.z); if (far > 0.25 && far < 25) { q.x1 = q.x; q.z1 = q.z; q.y1 = q.y; q.x = p.x; q.z = p.z; q.y = p.y ?? NaN; q.on = 0; q.move = M.walk; q.dir = Math.atan2(q.x1 - q.x, q.z1 - q.z); q.until = t + far / 1.1; } }
        if (q.move === M.walk && g.sheet.name === 'E2') Gate.guide(q);
        if (seg.threshold && q.move === M.walk && q.until - t > 0.02) this.guest(g.sheet, seg, p.k, q.until);
        if (close?.length) {
          const via = this.pass(g, p, q, seg, t, close);
          if (via) {
            const [x, z, when] = via;
            this.goes(q.x, q.z, t, x, z, when, g, p);
            this.push(p.slot, q.move, q.x, q.z, q.y, t, x, z, NaN, when, Math.atan2(x - q.x, z - q.z), q.on);
            (p.trail ??= []).push([q.x, q.z, t, x, z, when]);
            q.x = x; q.z = z; q.dir = Math.atan2(q.x1 - x, q.z1 - z); t = when;
          }
        }
        const e = q.until, s = e - t; if (q.move === M.walk) this.goes(q.x, q.z, t, q.x1, q.z1, e, g, p); if (s > 0.02) { this.push(p.slot, q.move, q.x, q.z, q.y, q.on >= PLAYS && q.from < t ? q.from /* in the middle of a turn on the swing, not at its beginning */ : t, q.x1, q.z1, q.y1, e, q.dir, q.on); const l = p.trail ??= []; while (l.length && l[0][5] < T - 0.3) l.shift(); l.push([q.x, q.z, t, q.x1, q.z1, e]); } p.x = q.x1; p.z = q.z1; p.y = q.y1; p.dir = q.dir; t = e; p.sent = t; if (t < ahead) { q = this.mine(g, p, t); if (!q) { this.next(g, p, t); break; } if (q.hid) { this.inside(p, q, t); break; } } }
    }
  }
  // Through the door of a shop: out of sight until they come out again.
  inside(p, q, t) { if (p.slot >= 0) { this.out?.go.push([p.slot, t]); this.leaving.push([p.slot, t]); p.slot = -1; } p.sent = q.until; p.x = q.x; p.z = q.z; p.y = NaN; }
  // Where a member of a party is at t and where the piece of motion that begins there leads: { x, z, y, x1, z1, y1, until, move, dir }, or null when the party has nothing more for them.
  mine(g, p, t) {
    const o = this.piece(g, p, t), n = g.sheet.net; if (o && !o.hid && !g.it.walk && n.lift && o.y !== o.y) { const a = g.it.f.S.sp[g.it.i], { x, z } = g.sheet; o.y = n.stands(a, o.x - x, o.z - z); o.y1 = n.stands(a, o.x1 - x, o.z1 - z); } return o; // whoever stays on a bridge
  }
  piece(g, p, t) {
    for (;;) {
      let s = g.segs[p.q]; if (!s && !g.it.walk && this.hopOn(g, t)) s = g.segs[p.q]; if (!s) return null; const k = p.k, o = this.o ??= {}; o.soon = o.hid = o.belt = false; o.on = 0;
      if (s.stand) { const A = s.bus ? s.at[k] ??= { x: p.x, z: p.z, dir: p.dir ?? 0, move: moveOf(ROLE.wait, p.id, k) } : s.at[k] ?? s.at[0]; if (t >= s.t1 - 0.01) { p.q++; continue; } if (s.inside) { o.hid = true; o.x = o.x1 = A.x; o.z = o.z1 = A.z; o.y = o.y1 = NaN; o.until = s.t1; o.move = M.idle; o.dir = A.dir; return o; } const F = s.from?.[k]; if (F?.P && t < F.t) return this.round(F, t, o, p.dir ?? A.dir); if (F && t < F.t) { const u = clamp((t - F.t0) / (F.t - F.t0), 0, 1); o.x = F.x + (A.x - F.x) * u; o.z = F.z + (A.z - F.z) * u; o.x1 = A.x; o.z1 = A.z; o.y = o.y1 = NaN; o.until = F.t; o.move = M.walk; o.dir = Math.atan2(A.x - F.x, A.z - F.z); return o; } if (A.play) { const q = A.play.at(t, o); if (q.until > s.t1 && q.x === q.x1 && q.z === q.z1) q.until = s.t1; return q; } if (A.seat) { const q = this.sits(s, A, F, t, o); if (q) return q; } o.x = o.x1 = A.x; o.z = o.z1 = A.z; o.y = o.y1 = A.y ?? NaN; o.until = Math.min(s.t1, t + LONG); o.move = A.move; o.dir = A.dir; return o; }
      const n = s.n; if (!g.it.walk && s.i[k] === undefined && p.slot >= 0) { /* held up by the crowd on the way before: they walk this one all the same, only later */ const late = t - this.when(s, k, 0); if (late > 0.3) { const w = s.W[k] ??= Float64Array.from(s.T); for (let j = 0; j < n; j++) w[j] += late; } }
      let i = s.i[k] ?? 0; while (i < n - 1 && this.when(s, k, i + 1) <= t + 0.005) i++; s.i[k] = i; if (i >= n - 1) { p.q++; continue; } if (!i && t < this.when(s, k, 0) - 0.03) { const A = this.place(s, k, 0, OA); o.x = o.x1 = A[0]; o.z = o.z1 = A[1]; o.y = o.y1 = NaN; o.until = this.when(s, k, 0); o.move = M.idle; o.dir = p.dir ?? this.ahead(s, 0); o.soon = true; return o; }
      const a = this.when(s, k, i), b = this.when(s, k, i + 1), A = this.place(s, k, i, OA), B = this.place(s, k, i + 1, OB), u = clamp((t - a) / (b - a || 1), 0, 1), len = hyp(B[0] - A[0], B[1] - A[1]), still = len < 0.12 && b - a > 0.4 || s.wait[i + 1] && len < 0.4;
      // Keep a long flight in short pieces so a faster party can follow
      // a slower one without committing to several seconds of overlap.
      const reach = s.rail?.[i] ? 1.05 : REACH;
      let v = 1;
      if (!still && len * (1 - u) > reach) v = u + (1 - u) / Math.ceil(len * (1 - u) / reach); if (still && (b - t) > LONG) v = u + LONG / (b - a);
      o.x = A[0] + (B[0] - A[0]) * u; o.z = A[1] + (B[1] - A[1]) * u; o.x1 = A[0] + (B[0] - A[0]) * v; o.z1 = A[1] + (B[1] - A[1]) * v; const ya = s.Y[i], yb = s.Y[i + 1]; o.y = ya === ya || yb === yb ? this.rise(ya, yb, u) : NaN; o.y1 = ya === ya || yb === yb ? this.rise(ya, yb, v) : NaN; o.until = v < 1 ? a + (b - a) * v : b; o.belt = s.belt && i < 6; if (o.belt) o.on = TREAD; o.move = o.belt && i > 0 && i < 4 ? M.idle : still ? M.look : M.walk; const D = this.ahead(s, i); o.dir = still ? D : Math.atan2(B[0] - A[0], B[1] - A[1]); return o;
    }
  }
  // On a bench or on the ground: turn round, sit down, sit, get up again in time. null: it is not worth it any more.
  sits(s, A, F, t, o) {
    const { x, z, move, up } = A.seat, low = up === LAWN, a = Math.max(s.t0, F ? F.t : 0) + 0.4, b = a + (low ? 1.3 : 0.9), d = s.t1 - 0.2, c = d - (low ? 1.3 : 0.9); if (c < b + 6) return null; o.y = o.y1 = A.y ?? NaN; const meal = A.seat.act; o.dir = A.dir; o.on = -up; o.x = o.x1 = A.x; o.z = o.z1 = A.z;
    if (t < a - 0.01 || t >= d - 0.01) { o.move = M.idle; o.until = t < a - 0.01 ? a : s.t1; o.on = 0; return o; } const go = t < b - 0.01, back = t >= c - 0.01; if (!go) { o.x = x; o.z = z; } if (!back) { o.x1 = x; o.z1 = z; } o.move = back ? M.idle : A.seat.board ? move : meal ? this.plays(A.seat, t) : move;
    // The last two digits remain the seat height. A player reaches only
    // during a turn, after sitting down and before getting up.
    if (A.seat.board && !go && !back) o.on -= this.plays(A.seat, t);
    o.until = go ? b : back ? d : Math.min(c, meal ? (Math.floor(t / TURN + 0.001) + 1) * TURN : t + LONG); if (go || back) { const u = clamp(go ? (t - a) / (b - a) : (t - c) / (d - c), 0, 1); o.x += (o.x1 - o.x) * u; o.z += (o.z1 - o.z) * u; } return o;
  }
  // What somebody at a table outside a café is at: it depends on who else sits there.
  plays(q, t) {
    if (q.board) return atBoard(q, this.sat, t);
    const [name, a, b] = q.table; let n = 0, k = 0; for (let i = a; i < b; i++) if (this.sat.get(name + ':t' + i)?.some(v => v[0] <= t && v[1] > t)) { if (i < q.i) k++; n++; } return atTable(q.act, q.i * 131 + Math.round(q.from), k, n, Math.floor(t / TURN + 0.001)); }
  // A line with corners and times, round the tables between a door and a chair. y0, y1: heights at its ends, NaN: the ground.
  route(P, t, y0, y1, till) { let l = 0; for (let i = 1; i < P.length; i++) l += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const v = Math.max(1, l / Math.max(1, till - t)), L = []; P.forEach(([x, z], i) => { if (i) t += hyp(x - P[i - 1][0], z - P[i - 1][1]) / v; L.push([x, z, t]); }); return { P: L.filter((q, i) => !i || q[2] - L[i - 1][2] > 0.02), y0, y1, t }; }
  round(F, t, o, dir) {
    const { P } = F, n = P.length; let i = 0; while (i < n - 2 && P[i + 1][2] <= t + 0.005) i++; const A = P[i], B = P[i + 1] ?? A; if (t < A[2] - 0.02) { o.x = o.x1 = A[0]; o.z = o.z1 = A[1]; o.y = o.y1 = NaN; o.until = A[2]; o.move = M.idle; o.dir = dir; o.soon = true; return o; }
    const u = clamp((t - A[2]) / (B[2] - A[2] || 1), 0, 1), a = i ? NaN : F.y0, b = i >= n - 2 ? F.y1 : NaN, any = a === a || b === b; o.x = A[0] + (B[0] - A[0]) * u; o.z = A[1] + (B[1] - A[1]) * u; o.x1 = B[0]; o.z1 = B[1]; o.y = any ? this.rise(a, b, u) : NaN; o.y1 = any ? this.rise(a, b, 1) : NaN; o.until = Math.max(B[2], t + 0.01); o.move = M.walk; o.dir = Math.atan2(B[0] - A[0], B[1] - A[1]); return o;
  }
  // Heights near a door: the sill is known, the other end is ground. The page puts the ground in where it reads a height below -9000: share of the way up to the sill hidden in the number.
  rise(a, b, u) { if (a === a && b === b) return a + (b - a) * u; const sill = a === a ? a : b, w = a === a ? 1 - u : u; return w <= 0.001 ? NaN : w >= 0.999 ? sill : -10000 - Math.round(w * 999) * 1000 - (sill + 100); }
  ahead(s, i) { for (let k = i; k < s.n - 1; k++) { const dx = s.X[k + 1] - s.X[k], dz = s.Z[k + 1] - s.Z[k]; if (dx * dx + dz * dz > 0.04) return Math.atan2(dx, dz); } for (let k = i; k > 0; k--) { const dx = s.X[k] - s.X[k - 1], dz = s.Z[k] - s.Z[k - 1]; if (dx * dx + dz * dz > 0.04) return Math.atan2(dx, dz); } return 0; }
  // When member k passes corner i of a walk, and where: rows walk one behind the other, and through a door they go one by one. Nobody runs to keep their row.
  when(s, k, i) { return (s.W[k] ?? s.T)[i]; }
  pace(s, count) {
    s.W = []; const n = s.n, ends = s.D[n - 1]; for (let k = 0; k < count; k++) { const r = s.rank[k]; if (!r) { s.W[k] = s.T; continue; } const w = s.W[k] = new Float64Array(n), own = s.first?.[k]; for (let i = 0; i < n; i++) {
      const row = Math.floor(r / (s.wait[i] && s.Q?.[i] || s.C[i])), want = s.T[i] + (n > 2 && (i || !own) ? row * (s.wait[i] ? 0.45 : 0.72) : 0) + (s.inA ? r * 0.85 * Math.max(0, 1 - s.D[i] / 12) : 0) + (s.inB ? r * 0.7 * Math.max(0, 1 - (ends - s.D[i]) / 10) : 0); if (!i) { w[0] = want; continue; }
      this.place(s, k, i - 1, OA); this.place(s, k, i, OB); const d = hyp(OB[0] - OA[0], OB[1] - OA[1]), dt = s.T[i] - s.T[i - 1], v = dt > 0.05 ? Math.min(2.4, Math.max(1.3, 1.3 * hyp(s.X[i] - s.X[i - 1], s.Z[i] - s.Z[i - 1]) / dt)) : 1.6; w[i] = Math.max(want, w[i - 1] + d / v); } }
  }
  // An hour that arrives after a jump misses the walking warm-up. When
  // two parties enter side by side on the same path, let the second party
  // follow just behind on its own line, without changing its speed.
  joinWalk(g, p, q, s, t) {
    // A first delivery can start halfway across the street. Move only
    // unseen ground walks, clear of both curbs and their waits.
    const j = s.i?.[p.k];
    if (g.it.walk && !p.trail?.length && q.y !== q.y && q.y1 !== q.y1 && s.H?.[j] > .8
        && (s.land?.[j] !== undefined || s.land?.[j - 1] !== undefined && hyp(s.X[j] - s.X[j - 1], s.Z[j] - s.Z[j - 1]) < .5)
        && !s.wait[j + 1] && (q.until < this.when(s, p.k, j + 1) - 1 ||
            g.who.length === 1 && s.H[j + 1] >= .5 && q.until - t > 1)) {
      this.pass(g, p, q, s, t, this.around(q.x, q.z, q.x1, q.z1, t, q.until, g, p), true);
      return;
    }
    if (!g.it.walk || p.k || !Number.isFinite(q.y + q.y1) || q.belt || s.stand || s.approach || s.sig || t < g.t0 + 1 || q.until - t < 0.15 || g.who.some(a => a.party !== g || a.sent >= 0 || g.segs[a.q] !== s)) return;
    const i = s.i[0];
    let dx = q.x1 - q.x, dz = q.z1 - q.z, l = hyp(dx, dz);
    if (!i || i + 2 >= s.n || l < 0.15 || Math.abs(q.y1 - q.y) > 0.08 * l || s.H[i] < 0.38 || s.wait[i] || s.hold?.[i] || s.W.length < g.who.length) return;
    if (s.column || g.sheet.name === 'E2' && q.y > 61 && g.who.some(a => a.trail?.length || a !== p && a.slot >= 0)) return;
    const near = this.around(q.x, q.z, q.x, q.z, t, t + 0.02, g, p);
    // A file may arrive between two steps. Use its prediction only
    // at the first step, while the group is still invisible.
    const passing = g.passAt !== undefined && g.passAt === this.priorTick && t >= g.passAt && t - g.passAt <= .25
      && g.sheet.name === 'E2' && Gate.keepRight(s, t, near);
    if (passing) {
      g.passAt = undefined;
      q = this.mine(g, p, t);
      dx = q.x1 - q.x; dz = q.z1 - q.z; l = hyp(dx, dz);
    }
    if (g.sheet.name === 'E2' && near.length && Gate.inFile(s, q, t, near,
      (x, z, a, b, start, end) => this.around(x, z, a, b, start, end, g, p))) return this.mine(g, p, t);
    const point = (o, j) => o[j] + (o[j + 3] - o[j]) * ((t - o[2]) / (o[5] - o[2] || 1));
    if (!near.some(o => o[7] && o[2] <= t && Math.abs(q.y - o[7].y) < 1.6
      && hyp(q.x - point(o, 0), q.z - point(o, 1)) < 0.45
      // On the narrow bridge walk a much faster party catches up again
      // within a couple of strides. Let the passing rules handle it.
      && (g.sheet.name !== 'E2' || q.y < 61 || l / (q.until - t) <= hyp(o[3] - o[0], o[4] - o[1]) / (o[5] - o[2]) + .25)
      && dx * (o[3] - o[0]) + dz * (o[4] - o[1]) > 0.8 * l * hyp(o[3] - o[0], o[4] - o[1]))) return passing ? q : undefined;
    const earlier = (k, late) => {
      const u = t - late, W = s.W[k];
      if (!W) return false;
      let j = 1;
      while (j < s.n - 1 && W[j + 1] <= u + 0.005) j++;
      if (j + 2 >= s.n || W[j] > u || W[j + 1] - W[j] < 0.05) return false;
      for (let r = j; r < s.n; r++) {
        if (s.wait[r] || s.hold?.[r] || s.H[r] < 0.38 || !Number.isFinite(s.Y[r])) return false;
        if (W[r] > t + 0.005) break;
      }
      const a = this.place(s, k, j, OA), b = this.place(s, k, j + 1, OB);
      const f = (u - W[j]) / (W[j + 1] - W[j] || 1), x = a[0] + f * (b[0] - a[0]), z = a[1] + f * (b[1] - a[1]);
      const span = hyp(b[0] - a[0], b[1] - a[1]);
      if (hyp(x - q.x, z - q.z) > 2.5 || span < 0.12 || Math.abs(s.Y[j + 1] - s.Y[j]) > span * 0.08) return false;
      if (this.around(x, z, x, z, t, t + 0.02, g, p).some(o => o[2] <= t && hyp(x - point(o, 0), z - point(o, 1)) < 0.6)) return false;
      return j;
    };
    for (const late of [0.4, 0.55, 0.7, 0.85]) {
      const at = g.who.map(a => earlier(a.k, late));
      if (at.some(j => !j)) continue;
      for (let k = 0; k < at.length; k++) s.i[k] = at[k];
      this.later(g, s, late, 0);
      return this.mine(g, p, t);
    }
    if (passing) return q;
  }
  // The open area has no lane widths. Follow each leg of a detour
  // through the same cells used to choose standing places, leaving
  // 20 cm on each side. Some cells also contain a planted bank.
  plazaLine(net, area, x, z, a, b) {
    if (net.lakes && net.wet(x, z, a, b)) return false;
    const cells = this.cellsOf(net, area), steps = Math.max(1, Math.ceil(hyp(a - x, b - z) / .2));
    for (let i = 0; i <= steps; i++) {
      const u = x + (a - x) * i / steps, v = z + (b - z) * i / steps;
      if (net.unsuitable?.(u, v)) return false;
      const left = Math.floor((u - .2) / 1.2), right = Math.floor((u + .2) / 1.2);
      const low = Math.floor((v - .2) / 1.2), high = Math.floor((v + .2) / 1.2);
      for (let j = left; j <= right; j++) for (let k = low; k <= high; k++) {
        if (!cells.has(j * 65536 + k)) return false;
      }
    }
    return true;
  }
  // A straight line across a long piece can still pass right through
  // somebody even when both ends are clear. Try a bend within the path.
  // Keep both scheduled ends, the ground and the speed within a walk.
  pass(g, p, q, s, t, near, cold = false) {
    const i = s.i[p.k] ?? 0;
    const plaza = s.plaza !== undefined;
    if (!near.length || s.rail || (!plaza && Math.max(s.H[i], s.H[i + 1]) < .3) ||
        s.approach || s.belt ||
        g.sheet.name === 'E2' || q.y === q.y || q.y1 === q.y1) return;
    const dx = q.x1 - q.x, dz = q.z1 - q.z, l = hyp(dx, dz), dt = q.until - t;
    if (l < .7 || dt < .35) return;
    // Signed metres off the direct route at the nearest encounter.
    let fraction = .5, side = 0, standing = false, encounter;
    const clearance = (x0, z0, t0, x1, z1, t1, first, skip) => {
      let min = .6;
      const vx = (x1 - x0) / (t1 - t0), vz = (z1 - z0) / (t1 - t0);
      for (const o of near) {
        if (skip && o[7] === skip) continue;
        const a = Math.max(o[2], t0), b = Math.min(o[5], t1);
        if (a >= b) continue;
        const u = (o[3] - o[0]) / (o[5] - o[2]), v = (o[4] - o[1]) / (o[5] - o[2]);
        const x = x0 - o[0] + vx * (a - t0) - u * (a - o[2]);
        const z = z0 - o[1] + vz * (a - t0) - v * (a - o[2]);
        const ix = vx - u, iz = vz - v, m = ix * ix + iz * iz;
        const r = m > 1e-7 ? clamp(-(x * ix + z * iz) / m, 0, b - a) : 0;
        const sx = x + r * ix, sz = z + r * iz, d2 = sx * sx + sz * sz;
        if (d2 >= min * min) continue;
        min = Math.sqrt(d2);
        if (first) { encounter = o; standing = !o[7]; fraction = (a + r - t0) / dt; side = (sz * dx - sx * dz) / l; }
      }
      return min;
    };
    const before = clearance(q.x, q.z, t, q.x1, q.z1, q.until, true);
    if (cold ? before >= .31 : before >= .525 || fraction < .025 || fraction > .975) return;
    // Let dodge handle moving parties. On an open stroll, an extra
    // turn is only for a stationary visitor between the chosen places.
    if (plaza && !standing) return;
    const j = clamp(fraction, .2, .8);
    const ax = q.x + dx * j, az = q.z + dz * j;
    const tx = plaza ? dx : s.X[i + 1] - s.X[i], tz = plaza ? dz : s.Z[i + 1] - s.Z[i], span = hyp(tx, tz);
    if (span < .4 || tx * dx + tz * dz < .6 * l * span) return;
    if (cold) {
      // Measure both ends of the unseen step against the width of
      // the crossing there. Never move someone already in view.
      const nx = -tz / span, nz = tx / span;
      const a = (q.x - s.X[i]) * nz - (q.z - s.Z[i]) * nx, b = a + dx * nz - dz * nx;
      if (a < 1) return;
      const ca = (q.x - s.X[i]) * nx + (q.z - s.Z[i]) * nz, cb = ca + dx * nx + dz * nz;
      const slope = (s.H[i + 1] - s.H[i]) / span, { net, x, z } = g.sheet;
      // Near the far curb, shift the unseen start away from a walker
      // heading the same way. Narrow the gap gradually toward the exit
      // without delaying either person.
      if (a > span * .5 || b > span - 1.5) {
        if (g.who.length !== 1 || !encounter?.[7] || encounter[2] > t || encounter[6] === g ||
            dt < 1 || s.H[i + 1] < .5 || l > 2.1 * dt || Math.abs(cb) > s.H[i + 1] + .01) return;
        const vx = encounter[3] - encounter[0], vz = encounter[4] - encounter[1];
        if ((!vx && !vz) || dx * vx + dz * vz < .9 * l * hyp(vx, vz)) return;
        const mid = t + dt * .5, bx = q.x + dx * .5, bz = q.z + dz * .5;
        if (clearance(q.x, q.z, t, bx, bz, mid) > .36) return;
        for (let k = 0, sign = side < 0 ? -1 : 1; k < 2; k++, sign = -sign) {
          // Half the offset is left at the midpoint, so allow
          // twice the missing clearance when choosing the start.
          const room = s.H[i] + a * slope - ca * sign;
          const c = sign * Math.min(room - .03, .84, l * .35, 2 * (.42 - sign * side));
          if (room < .25 || Math.abs(c) < .22) continue;
          // If they meet right at the curb, allow 4 cm at the landing
          // too. Leave waiting places and linked crossings alone.
          const landing = i + 2 < s.n && !s.hold?.[i + 1] && s.land?.[i + 1] === undefined &&
            this.when(s, p.k, i + 1) === q.until && encounter[5] >= q.until &&
            before < .2 && fraction > .85 && sign * side > 0 ? sign * .04 : 0;
          const endX = q.x1 + nx * landing, endZ = q.z1 + nz * landing;
          if (Math.abs(cb + landing) > s.H[i + 1]) continue;
          if (landing && (net.barriers || net.lakes)) {
            const at = this.place(s, p.k, i + 2, OB);
            if (net.barriers && net.blocked(endX - x, endZ - z, at[0] - x, at[1] - z) ||
                net.lakes && net.wet(endX - x, endZ - z, at[0] - x, at[1] - z)) continue;
          }
          // Move the start along the strip too, to preserve the
          // original step length, speed and phase at the next curb.
          const across = cb + landing - ca - c;
          if (Math.abs(across) >= l) continue;
          const start = b - Math.sqrt(l * l - across * across), move = start - a;
          if (start < 1 || Math.abs(move) > .2 || Math.abs(ca + c) > s.H[i] + start * slope - .02) continue;
          const u = q.x + nx * c + nz * move, v = q.z + nz * c - nx * move;
          if (net.barriers && net.blocked(u - x, v - z, endX - x, endZ - z)) continue;
          if (net.lakes && net.wet(u - x, v - z, endX - x, endZ - z)) continue;
          if (clearance(u, v, t, (u + endX) * .5, (v + endZ) * .5, mid) < .42 ||
              clearance(u, v, t, endX, endZ, q.until) < before - 1e-7 ||
              clearance(u, v, t, endX, endZ, q.until, false, encounter[7]) < .42) continue;
          q.x = u; q.z = v; q.x1 = endX; q.z1 = endZ; q.dir = Math.atan2(endX - u, endZ - v);
          return;
        }
        return;
      }
      for (let k = 0, sign = side < 0 ? -1 : 1; k < 2; k++, sign = -sign) {
        const room = s.H[i] + Math.min(a * slope - ca * sign, b * slope - cb * sign);
        if (room < .12) continue;
        const c = sign * Math.min(room - .03, .8, .62 - sign * side), u = q.x + nx * c, v = q.z + nz * c;
        if (clearance(u, v, t, u + dx, v + dz, q.until) < .53) continue;
        if (net.barriers && net.blocked(u - x, v - z, u + dx - x, v + dz - z)) continue;
        p.d = c; p.ox = nx * c; p.oz = nz * c;
        q.x = u; q.z = v; q.x1 = u + dx; q.z1 = v + dz;
        break;
      }
      return;
    }
    const shift = ((az - s.Z[i]) * tx - (ax - s.X[i]) * tz) / span;
    const along = clamp(((ax - s.X[i]) * tx + (az - s.Z[i]) * tz) / (span * span), 0, 1);
    const width = s.H[i] + (s.H[i + 1] - s.H[i]) * along;
    const max = Math.min(.8, .60 * Math.min(j, 1 - j) * l);
    const preferred = side < -.02 ? -1 : 1;
    let best = before + .045, bend;
    for (let trial = 0; trial < 4; trial++) {
      // A full step aside can put us into the next person at the curb.
      // On a measured lane, try half the shift if both sides failed.
      if (trial === 2 && (plaza || bend || before > .42)) break;
      const half = trial >= 2, sign = trial % 2 ? -preferred : preferred;
      const room = plaza ? max : Math.min(max, width - sign * shift);
      if (room < .15) continue;
      const off = sign * Math.min(room, .62 - sign * side) * (half ? .5 : 1);
      if (half && Math.abs(off) < .1) continue;
      const x = ax - off * tz / span, z = az + off * tx / span;
      const { net, x: xo, z: zo } = g.sheet;
      if (net.barriers && (net.blocked(q.x - xo, q.z - zo, x - xo, z - zo) ||
          net.blocked(x - xo, z - zo, q.x1 - xo, q.z1 - zo))) continue;
      const left = hyp(x - q.x, z - q.z), right = hyp(q.x1 - x, q.z1 - z);
      if (left + right > Math.max(l, dt * 2.2) || left + right > l * 1.135) continue;
      const when = t + dt * left / (left + right);
      const first = clearance(q.x, q.z, t, x, z, when);
      if (first <= best) continue;
      const score = Math.min(first, clearance(x, z, when, q.x1, q.z1, q.until)) - .045 * Math.abs(off);
      // Keep more space when both walkers are moving.
      if (score <= best || half && score < (standing ? .2 : .3)) continue;
      if (plaza && (!this.plazaLine(net, s.plaza, x - xo, z - zo, q.x - xo, q.z - zo) ||
          !this.plazaLine(net, s.plaza, x - xo, z - zo, q.x1 - xo, q.z1 - zo))) continue;
      best = score;
      bend = [x, z, when];
    }
    return bend;
  }
  // Around others: a step aside from those who come or stand in the way, and back again. p.d: metres to the right of the lane of their own.
  dodge(g, p, q, s) {
    const dx = q.x1 - q.x, dz = q.z1 - q.z, l = hyp(dx, dz), i = s.i?.[p.k] ?? 0, had = p.d ?? 0, sx = p.x, sz = p.z; q.x = sx; q.z = sz; const end = i >= s.n - 2 && q.until >= this.when(s, p.k, s.n - 1) - 0.01;
    // The individual turns were measured against the chairs and railings.
    if (s.approach?.[i + 1]) {
      p.d = p.ox = p.oz = 0;
      if (l > .01) q.dir = Math.atan2(q.x1 - sx, q.z1 - sz);
      this.calm(g, p, q, s);
      return;
    }
    // Do not carry a step aside onto a stair or go around the rail.
    // Follow the walker in front and give the returning line its space.
    const fixed = s.rail && (s.rail[i + 1] || s.rail[i]);
    if (fixed) p.d = p.ox = p.oz = 0;
    if (fixed && s.rank[p.k]) {
      // A wait at a crossing can absorb all the time between people.
      // Leave a walking interval behind the person ahead on the stairs.
      const ahead = s.rank.indexOf(s.rank[p.k] - 1);
      const delay = this.when(s, ahead, i + 1) + .88 - this.when(s, p.k, i + 1);
      if (delay > .005) {
        this.later(g, s, delay, s.rank[p.k], p);
        q.until += delay;
      }
    }
    if (l < 0.3) { if (end) p.d = p.ox = p.oz = 0; q.x1 += p.ox ?? 0; q.z1 += p.oz ?? 0; this.calm(g, p, q, s); return; } const nx = -dz / l, nz = dx / l, t0 = p.sent; let t1 = q.until, best = 0, low = Infinity, slow = 0; let calm = !s.wait[i + 1] && !s.wait[i + 2] && !end, X1 = q.x1, Z1 = q.z1, far = l; const near = this.around(sx, sz, q.x1, q.z1, t0, t1 + 1.5, g, p);
    // What it costs to end c metres to the right and `late` seconds later: metres of overlap with everybody else on the way.
    const cost = (c, late) => {
      const ex = X1 + nx * c, ez = Z1 + nz * c, te = t1 + late; let v = Math.abs(c) * 0.5 + Math.abs(c - had) * 0.3 + late * 0.45;
      if (g.sheet.name === 'E2' && q.y1 > 61) {
        const b = Gate.fit(ex, ez, q.y1);
        if (b) v += 0.1 + 6.5 * hyp(ex - b[0], ez - b[1]);
      }
      // Scores only increase. A tie keeps the earlier choice, and a
      // slower walk has to improve the score by more than 0.3.
      const ceiling = late ? low - 0.3 : low;
      if (v >= ceiling) return v;
      for (const o of near) {
        const a = Math.max(t0, o[2]), b = Math.min(te, o[5]); if (b <= a) continue; const u = (a - t0) / (te - t0), ue = (b - t0) / (te - t0), all = o[5] - o[2] || 1, f = (a - o[2]) / all, fe = (b - o[2]) / all, ax = sx + (ex - sx) * u - o[0] - (o[3] - o[0]) * f, az = sz + (ez - sz) * u - o[1] - (o[4] - o[1]) * f, bx = sx + (ex - sx) * ue - o[0] - (o[3] - o[0]) * fe - ax, bz = sz + (ez - sz) * ue - o[1] - (o[4] - o[1]) * fe - az;
        const m = bx * bx + bz * bz, k = m > 1e-6 ? clamp(-(ax * bx + az * bz) / m, 0, 1) : 0;
        const x = ax + bx * k, z = az + bz * k, lim = fixed ? .42 : o[6] === g ? 0.46 : 0.62;
        if (Math.abs(x) >= lim || Math.abs(z) >= lim) continue;
        const d = hyp(x, z);
        if (d < lim) {
          v += (lim - d) * 6;
          if (v >= ceiling) return v;
        }
      }
      return v;
    };
    if (fixed) {
      // A follower should reach each step after the heels in front
      // leave it. A pass in the opposite direction has its own lane.
      let late = 0;
      const fx = dx / l, fz = dz / l;
      for (const o of near) {
        const x = o[3] - o[0], z = o[4] - o[1], d = x * fx + z * fz;
        if (d < .02 || d * d < .56 * (x * x + z * z) || o[5] <= o[2]) continue;
        const speed = d / (o[5] - o[2]), when = Math.max(t0, o[2]);
        if (speed < .28) continue;
        const behind = (q.x1 - o[0]) * fx + (q.z1 - o[1]) * fz;
        if (behind < -.6 || behind > d + .2) continue;
        const u = clamp(behind / d, 0, 1);
        if (Math.abs((q.x1 - o[0] - x * u) * nx + (q.z1 - o[1] - z * u) * nz) > .34) continue;
        if (l - behind + speed * (when - o[2]) <= .015 + l * (when - t0) / (t1 - t0)) continue;
        late = Math.max(late, o[2] + (behind + .56) / speed - t1);
      }
      // At a crossing, yield if another path cuts across this one.
      if (near.length) {
        const score = cost(0, late);
        if (score > .24) {
          let least = score;
          for (const wait of [.32, .6, .9]) {
            if (wait <= late) continue;
            const v = cost(0, wait);
            if (v < least - .1) { least = v; late = wait; }
          }
        }
      }
      // Give the oncoming walker time to clear the turn as well as
      // the step. Two heels cannot pass abreast at a tight return.
      if (s.L[i + 1] < .18 && s.L[i] > s.L[i + 1]) {
        if (late > .005) {
          if (near.some(o => (o[3] - o[0]) * fx + (o[4] - o[1]) * fz < -.2 &&
              hyp(o[3] - q.x1, o[4] - q.z1) < .48)) late = Math.max(late, 1.25);
        } else if (s.rail[i + 1] && !s.wait[i + 1] && !s.wait[i + 2] && !s.hold?.[i + 1]) {
          // Even when the step is clear now, an oncoming walker
          // may already be committed to the turn just beyond it.
          for (const o of near) if (o[5] > t1 &&
              (o[3] - o[0]) * fx + (o[4] - o[1]) * fz < -.2 &&
              hyp(o[3] - q.x1, o[4] - q.z1) < .42) late = Math.max(late, o[5] - t1 + 1.25);
        }
      }
      if (late > .005) {
        late = Math.min(1.8, late);
        this.later(g, s, late, s.rank[p.k], p); q.until += late;
      }
      q.dir = Math.atan2(q.x1 - sx, q.z1 - sz);
      this.calm(g, p, q, s);
      return;
    }
    const half = m => { X1 = sx + dx * m; Z1 = sz + dz * m; far = l * m; t1 = t0 + (q.until - t0) * m; calm = true; }, sides = () => { low = Infinity; best = 0; const w = (Math.min(s.C[i] || 1, g.who.length) - 1) * 0.33, h = s.H[i + 1] < 0.06 ? 0.8 : s.H[i + 1], L = s.L[i + 1] ?? 0, right = Math.max(0.3 - L, h - L - w + 0.1), left = Math.max(0.3 + L, h + L - w + 0.1), most = 0.22 + 0.22 * far; for (const c of [0, had, had * 0.5, had + 0.3, had - 0.3, had + 0.6, had - 0.6, 0.5, -0.5, 0.9, -0.9]) { if (Math.abs(c - had) > most || c > right || c < -left) continue; const v = cost(c, 0); if (v < low) { low = v; best = c; } if (v === 0) break; } if (low === Infinity) { best = clamp(had, -left, right) * 0.5; low = cost(best, 0); } };
    if (near.length) {
      if (calm) sides(); else low = cost(0, 0); if (low > 0.9 && l > 1.5) { const was = [low, best, calm]; half(0.5); sides(); if (low > was[0] - 0.3) { [low, best, calm] = was; X1 = q.x1; Z1 = q.z1; t1 = q.until; far = l; } else { q.x1 = X1; q.z1 = Z1; q.until = t1; if (q.y1 === q.y1 || q.y === q.y) q.y1 = this.rise(s.Y[i], s.Y[i + 1], clamp((t1 - this.when(s, p.k, i)) / (this.when(s, p.k, i + 1) - this.when(s, p.k, i) || 1), 0, 1)); } }
      if (low > 0.9) { const was = best; for (const late of [0.35, 0.8, 1.4, 2.2]) for (const c of had !== was && calm ? [was, had] : [was]) { const v = cost(c, late); if (v < low - 0.3) { low = v; slow = late; best = c; } } if (slow) { this.later(g, s, slow, s.rank[p.k]); q.until = t1 += slow; } } // no room beside them: slower, behind the one ahead
    }
    if (low > 0.6 && calm) { const [bx, bz, back] = this.press(near, X1, Z1, best, t1, dx / l, dz / l, g, p, s, i, far); best = bx; if (back) { q.x1 += dx / l * back; q.z1 += dz / l * back; if (back < 0) this.later(g, s, -back / Math.max(0.5, far / (t1 - t0)), s.rank[p.k]); } void bz; }
    p.d = best; p.ox = nx * best; p.oz = nz * best; q.x1 += nx * best; q.z1 += nz * best; q.dir = Math.atan2(q.x1 - sx, q.z1 - sz); this.calm(g, p, q, s);
    return near;
  }
  // Nobody runs because a place has moved: they come later.
  calm(g, p, q, s) { const d = hyp(q.x1 - q.x, q.z1 - q.z), dt = q.until - p.sent, top = g.it.walk && g.it.f.W.wk[g.it.i] & 1 ? 4.6 : 2.2; if (d < (s.rail ? .15 : .018) || d <= dt * top) return; const m = d / (top * 0.85) - dt; this.later(g, s, m, s.rank[p.k]); q.until += m; }
  // Pushed apart in a crowd: where the piece ends instead, as metres beside the way and along it.
  press(near, X1, Z1, c, te, fx, fz, g, p, s, i, far) {
    const nx = -fz, nz = fx, w = (Math.min(s.C[i] || 1, g.who.length) - 1) * 0.33, h = s.H[i + 1] < 0.06 ? 0.8 : s.H[i + 1], L = s.L[i + 1] ?? 0, right = Math.max(0.3 - L, h - L - w + 0.2), left = Math.max(0.3 + L, h + L - w + 0.2); let a = 0; for (let r = 0; r < 8; r++) {
      const x = X1 + nx * c + fx * a, z = Z1 + nz * c + fz * a; let mx = 0, mz = 0; for (const o of near) { if (o[2] > te || o[5] < te - 0.01) continue; const u = clamp((te - o[2]) / (o[5] - o[2] || 1), 0, 1), lim = o[6] === g ? 0.46 : 0.6; let ux = x - o[0] - (o[3] - o[0]) * u, uz = z - o[1] - (o[4] - o[1]) * u, d = hyp(ux, uz); if (d >= lim) continue; if (d < 0.02) { const v = R('gives way', p.id, r) * TAU; ux = Math.sin(v) * 0.02; uz = Math.cos(v) * 0.02; d = 0.02; } mx += ux / d * (lim - d); mz += uz / d * (lim - d); }
      if (!mx && !mz) break; a = clamp(a + (mx * fx + mz * fz) * 0.7, -0.4 * far, 0.15 * far); c = clamp(c + (mx * nx + mz * nz) * 0.7, -left, right); } return [c, 0, a];
  }
  // This member of the party and those behind get everywhere some tenths of a second later. A wait at the curb swallows it; when the light has changed by then they wait for the next one.
  later(g, s, late, rank, only) {
    let most = 0; for (const p of g.who) { if (only && p !== only || p.party !== g || g.segs[p.q] !== s || s.rank[p.k] < rank) continue; const w = s.W[p.k], i = s.i[p.k] ?? 0; let d = late; for (let j = Math.max(1, i); j < s.n && d > 0; j++) { if (!s.rail && p.sent >= w[j] - .005) continue; if (s.wait[j] && j > i) { const come = w[j - 1], old = w[j], sig = s.sig?.[j]; let go = Math.max(old, come + 0.1); if (sig && go > old + 0.05) { go += this.red(sig[0], go, sig[1]); if (go - come > 0.8 && j - 1 > i && !(Math.abs((s.again?.[j] ?? -99) - go) < 4)) { (s.again ??= {})[j] = go; this.g = g; this.curb(s, j, g.who.length, come, go, g.who[0].id, s.land?.[j] ?? 0); } } d = go - old; } w[j] += d; } most = Math.max(most, d); } if (g.it.walk) g.until += most;
  }
  // Everybody else's motion near a line, as [x0, z0, t0, x1, z1, t1].
  around(x0, z0, x1, z1, t0, t1, g, p) {
    const out = [], n = Math.max(1, Math.ceil(hyp(x1 - x0, z1 - z0) / 2));
    let lastX, lastZ;
    for (let i = 0; i <= n; i++) {
      const a = Math.floor((x0 + (x1 - x0) * i / n) / 2), b = Math.floor((z0 + (z1 - z0) * i / n) / 2);
      if (a === lastX && b === lastZ) continue;
      // On a straight segment neither grid coordinate reverses. A cell
      // seen before and still in reach was also in the last 3 by 3 square.
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
        const x = a + u, z = b + v;
        if (i && Math.abs(x - lastX) <= 1 && Math.abs(z - lastZ) <= 1) continue;
        const key = x * 65536 + z, walking = this.moving.get(key), still = this.busyAt.get(key);
        if (walking) for (const q of walking) if (q[5] > t0 && q[2] < t1 && q[7] !== p) out.push(q);
        if (still) for (const q of still) if (q[2] < t1 && q[3] > t0 && q[4] !== g) out.push([q[0], q[1], q[2], q[0], q[1], q[3]]);
      }
      lastX = a;
      lastZ = b;
    }
    return out;
  }
  goes(x0, z0, t0, x1, z1, t1, g, p) { const q = [x0, z0, t0, x1, z1, t1, g, p], n = Math.max(1, Math.ceil(hyp(x1 - x0, z1 - z0) / 2)); let last = NaN; for (let i = 0; i <= n; i++) { const key = Math.floor((x0 + (x1 - x0) * i / n) / 2) * 65536 + Math.floor((z0 + (z1 - z0) * i / n) / 2); if (key === last) continue; last = key; const l = this.moving.get(key); if (l) l.push(q); else this.moving.set(key, [q]); } }
  place(s, k, i, o) {
    const step = s.approach?.[i]?.[k];
    if (step) { o[0] = step[0]; o[1] = step[1]; return o; }
    const own = i === 0 ? s.first?.[k] : i === s.n - 1 ? s.last?.[k] : null; if (own) { o[0] = own.x; o[1] = own.z; return o; } k = s.rank[k]; const w = s.hold ? s.hold[i] : 0, n = s.who; if (w) { const q = s.Q[w], row = Math.floor(k / q), back = s.B[w] + row * 0.66; if (s.D[w] - s.D[i] <= back + 0.02 || i >= (s.from?.[w] ?? w)) { const m = Math.min(q, n - row * q), side = s.L[w] + (k % q - (m - 1) / 2) * 0.62 + (row & 1) * 0.12; o[0] = s.X[w] + s.NX[w] * side - s.NZ[w] * back; o[1] = s.Z[w] + s.NZ[w] * side + s.NX[w] * back; return o; } }
    const c = s.C[i], row = Math.floor(k / c), in2 = Math.min(c, n - row * c), side = s.L[i] + (k % c - (in2 - 1) / 2) * 0.66; o[0] = s.X[i] + s.NX[i] * side; o[1] = s.Z[i] + s.NZ[i] * side;
    if (s.column) Gate.column(s, k, i, o);
    return o;
  }
  // Somebody's party has nothing more to do: on to the next item, or out of sight.
  next(g, p, t) {
    const lead = p.k === 0 || !g.who[0].party || g.who[0].party !== g, it = lead ? this.after(p.id, g.end - 5, Math.max(g.end, t) + (g.crosses ? 90 : LEAD + 2)) : null; if (it) { const b = this.begin(it, g.crosses && it.walk ? t : Math.max(t, Math.min(this.t0(it), t + LEAD)), g); if (b) { if (p.party === g) this.gone(p, t); else this.emit(b, this.T, this.T + LEAD); return; } }
    if (this.rides?.waits(g, p, t) || g.it.walk && this.lingers(g, p, t) || !g.it.walk && this.goesBack(g, t)) return;
    if (!lead && g.who[0].party === g && t < this.T + LEAD) { p.sent = Math.max(p.sent, t); if (t < g.until + 30) return; } this.gone(p, t);
  }

  // From a table outside back through the door of the café, when nothing in the open follows.
  goesBack(g, t) {
    const { gate, door: D } = g.at ?? {}; if (!gate || !D || g.back) return false; g.back = true; const s = { stand: true, t0: t, t1: t + 0.1, at: [], from: [] }; for (const [k, p] of g.who.entries()) { s.at[k] = { x: D.x, z: D.z, dir: D.dir + Math.PI, move: M.idle }; if (p.party !== g || p.x !== p.x) continue; const F = s.from[k] = this.route([[p.x, p.z], gate, D.front, [D.x, D.z]], Math.max(t, p.sent) + k * 0.7, NaN, D.y, 1e9); s.t1 = Math.max(s.t1, F.t + 0.02); } g.segs.push(s); g.until = Math.max(g.until, s.t1); return true;
  }
  // A walk has led to a place from which the next one sets out some minutes later, with nothing said about the time between: a bus that did not come or was full. They stand there until then.
  lingers(g, p, t) {
    const { W } = g.it.f, i = g.it.i; if ((W.wk[i] >> 3 & 3) !== END.area || p.x !== p.x) return false; const it = this.after(p.id, g.end - 5, t + 900); if (!it?.walk || it.f.name !== g.it.f.name || (it.f.W.wk[it.i] >> 1 & 3) !== END.area || it.f.W.wa[it.i] !== W.wb[i]) return false;
    const until = this.t0(it); let w = g.segs[g.segs.length - 1]; if (!w?.bus) g.segs.push(w = { stand: true, bus: true, at: [], t1: until }); w.at[p.k] ??= { x: p.x, z: p.z, dir: p.dir ?? 0, move: moveOf(ROLE.wait, p.id, p.k) }; p.q = g.segs.length - 1; p.sent = Math.max(p.sent, t); this.take(p.x, p.z, t, until, g); g.until = Math.max(g.until, until); return true;
  }

  // ---- ways
  light(s, e) {
    let q = s.lights.get(e); if (q !== undefined) return q; q = null; const L = this.lit; if (L) { const n = s.net, c = n.at(e, 0.5), x = c[0] + s.x, z = c[1] + s.z; let low = 30; const i = Math.floor(x / 40), j = Math.floor(z / 40); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of this.lightGrid.get((i + a) * 4096 + j + b) ?? []) { const d = hyp(L.at[k * 2] - x, L.at[k * 2 + 1] - z); if (d < low) { low = d; const A = n.at(e, 0), ax = A[0], az = A[1], B = n.at(e, 1), l = hyp(B[0] - ax, B[1] - az) || 1; q = { no: k, street: Math.abs(((B[0] - ax) * L.d[k * 2] + (B[1] - az) * L.d[k * 2 + 1]) / l) > 0.7 ? 0 : 1 }; } } } s.lights.set(e, q); return q;
  }
  // With two crosswalks at a turn the line can end on the
  // sidewalk. Its lip lies ahead, with waiting space back to the line.
  turnCurb(sheet, prev, e, c, r) {
    if (prev?.[4] !== WAY.SIGNAL || c[2] < 1.1) return false;
    const x = r[0] - c[0], z = r[1] - c[1], ahead = x * r[2] + z * r[3];
    if (ahead <= 0 || r[8] < ahead + 1.5 || Math.abs(x * r[3] - z * r[2]) > .02) return false;
    if (Math.max(r[6], r[7]) < 1.4 || Math.min(r[6], r[7]) < .5) return false;
    const a = this.light(sheet, prev[5]), b = this.light(sheet, e);
    if (!a || !b || a.no !== b.no || a.street === b.street) return false;
    // Wait in the wider part of the measured rear row, within the
    // crossing. Leave the centre free when there is room for a file.
    const single = r[8] >= 5;
    const side = (r[6] > r[7] ? -1 : 1) * (single ? .9 : .45);
    r[0] -= r[2] * 1.5 + r[3] * side;
    r[1] -= r[3] * 1.5 - r[2] * side;
    r[4] = r[5] = r[6] = r[7] = single ? 0 : .65;
    r[8] = single ? r[8] - 1.5 : Math.min(2.4, r[8] - 1.5);
    return true;
  }
  // Seconds to wait at a light until one may set out: while it says walk, or while the countdown leaves enough time.
  red(q, t, need) { const L = this.lit, k = q.no, round = L.round[k], a = L.a[k], b = L.b[k], u = (((t + this.off - L.from[k]) % round) + round) % round, own = q.street ? u - a : u, stop = (q.street ? b : a) - YELLOW - CLEAR; return own >= 0 && own <= stop - need ? 0 : own < 0 ? -own : round - own; }
  // Seconds for what comes behind the first half of a wide street with an island in it, as long as one light rules both.
  beyond(s, sheet, legs, no, q, speed) { let more = 0, far = 0; for (let m = no + 1; m < legs.length; m++) { const [a, b, , , kind, e, d] = legs[m]; let j = a + 1; while (j < b && !s.wait[j]) j++; const on = CROSS(kind) && s.bare?.[j]; if (on) { more += far + d; far = 0; } else if (kind === WAY.SIGNAL) { const o = this.light(sheet, e); if (!o || o.no !== q.no || o.street !== q.street) break; more += far + d; far = 0; } else { far += d; if (far > 9 || CROSS(kind)) break; } } const L = this.lit, green = (q.street ? L.b[q.no] : L.a[q.no]) - YELLOW - CLEAR; return Math.min(more / speed, Math.max(0, green * 0.6 - 16)); }
  // Leave an empty tread between people. The trip begins under the street,
  // where one can wait for the next tread or take the ordinary stairs.
  boardSteps(key, path, t, until, n, way, stop) {
    if (!path) return null;
    const at = Math.max(Math.ceil((t + 0.75) / PERIOD) * PERIOD, this.doors.get(key)?.[0] ?? 0);
    const length = hyp(path[1][0] - path[4][0], path[1][1] - path[4][1]);
    const seconds = Math.round(length / PITCH) * PERIOD;
    if (at > t + 3 || until < at + seconds + 5) return null;
    // A late rider takes the ordinary stair. Allow for the way beyond the
    // landing, including signals, slopes and the turn into the next doorway.
    const [x, z] = path.at(-1), first = n.at(way[0][0], way[0][1]);
    let onward = Math.max(3, hyp(first[0] - x, first[1] - z) / 1.45);
    for (const [e, a, b] of way) {
      const part = Math.abs(b - a), wait = (WAIT[n.kind[e]] ?? 0) * part;
      onward += wait + Math.max(n.len[e] * part / 1.7, 0.82 * (n.time(e, a, b) - wait));
    }
    if (stop) {
      const [e, , u] = way.at(-1), p = n.at(e, u);
      onward += hyp(stop[0] - p[0], stop[1] - p[1]) / 1.45;
    }
    if (at + seconds + 1.5 + onward > until) return null;
    this.doors.set(key, [at + 2 * PERIOD, 0, 0]);
    return { path, board: at, seconds };
  }
  // Keep a single file straight through a narrow opening and past its grille.
  approach(n, door, add) {
    const a = n.ddir[door] / 256 * TAU, l = n.dclear[door] / 50;
    add(n.dxz[2 * door] + Math.sin(a) * l, n.dxz[2 * door + 1] + Math.cos(a) * l, NaN, 0.06);
  }
  // Turns a way into corners with times. from: the party they come from, so that nobody jumps.
  walk(g, t, from) {
    const { it, sheet, who } = g, n = sheet.net, { W } = it.f, i = it.i, k = W.wk[i], ka = k >> 1 & 3, kb = k >> 3 & 3, lead = who[0], id = lead.id, run = k & 1, base = this.way(it); if (!base) return false; let way = base; this.g = g; g.crosses = kb === END.border;
    const here = lead.x === lead.x && (lead.slot >= 0 || lead.sent >= t - 6) ? [lead.x - sheet.x, lead.z - sheet.z] : null, nets = this.t0(it), hours = g.end;
    // From where they stand in the open, and to where they are going to stand.
    let start = ka === END.door ? [n.dxz[W.wa[i] * 2], n.dxz[W.wa[i] * 2 + 1], this.sill(n, W.wa[i])] : null, stop = kb === END.door ? [n.dxz[W.wb[i] * 2], n.dxz[W.wb[i] * 2 + 1], this.sill(n, W.wb[i])] : null;
    const visit = W.approach?.get(i), where = visit?.count === who.length ? visit.path.at(visit.enter ? -1 : 0)[0] : null;
    const assigned = where ? [where[0] - sheet.x, where[1] - sheet.z] : null;
    let up = null, down = null; if (ka === END.area) { const c = (!visit?.enter && assigned) || here || this.cell(n, W.wa[i], R('leaves', id, nets)); start = [c[0], c[1], NaN]; down = this.ramp(n, W.wa[i], way, c, true); if (down) { way = down.way; start[2] = down.y; } else { way = this.detour(n, way, c, true); start[2] = n.stands(W.wa[i], c[0], c[1]); } } else if (here && from && (!start || hyp(here[0] - start[0], here[1] - start[1]) < 30)) start = [here[0], here[1], NaN];
    if (kb === END.area) { const nx = this.after(id, hours - 6, hours + 6); let c = null; if (nx && !nx.walk && nx.f.name === it.f.name && nx.f.S.sk[nx.i] === END.area && nx.f.S.sp[nx.i] === W.wb[i]) { const till = nx.f.S.st[nx.i] + nx.f.S.sd[nx.i], s = this.leads(n, way, this.spot(sheet, nx, 0, null, hours, hours + 300, this.ids(nx).length, till), from => this.spot(sheet, nx, 0, from, hours, hours + 300, this.ids(nx).length, till)); if (s) { this.keep(s, id, hours - 5, till); for (const q of s.at) if (q) this.take(q.seat?.x ?? q.x, q.seat?.z ?? q.z, hours - 5, Math.min(till, hours + 300), g); /* theirs from the moment they set out for it */ g.then = s; c = [s.x, s.z]; } } if (visit?.enter && assigned) c = assigned; c ??= this.cell(n, W.wb[i], R('arrives', id, nets)); stop = [c[0], c[1], NaN]; up = this.ramp(n, W.wb[i], way, c, false); if (up) { way = up.way; stop[2] = up.y; } else { way = this.detour(n, way, c, false); stop[2] = n.stands(W.wb[i], c[0], c[1]); } }
    const rose = ka === END.door && !(here && from) ? n.flights?.get(W.wa[i]) : null, falls = kb === END.door ? n.flights?.get(W.wb[i]) : null; // up and down the stairs of a station
    const belt = rose && !here && !run && who.length === 1 && R('moving stair', id, nets) < 0.58 && this.boardSteps(sheet.name + ':up:' + W.wa[i], n.movers?.get(W.wa[i]), t, hours, n, way, stop);
    // Cut the first and last metres short, so that they turn into the way instead of walking up to its middle.
    way = way.filter(([e, a, b], j, l) => l.length === 1 || Math.abs(a - b) * n.len[e] > 0.05);
    if (!way.length) way = base.slice(0, 1);
    // A connector from an open area can join the scheduled route
    // before the chosen splice. Cancel only a retrace on the very
    // same pedestrian edge, keeping both destination fractions.
    if ((ka === END.area || kb === END.area) && !assigned && !rose && !falls && !down && !up) {
      for (let j = 1; j < way.length; j++) {
        const a = way[j - 1], b = way[j], e = a[0];
        if (e !== b[0] || a[2] !== b[1] || (a[2] - a[1]) * (b[2] - b[1]) >= 0 ||
            n.stairLanes?.has(e) || (n.kind[e] !== WAY.WALK && n.kind[e] !== WAY.PATH && n.kind[e] !== WAY.PLAZA)) continue;
        if (a[1] !== b[2]) way.splice(j - 1, 2, [e, a[1], b[2]]);
        else if (way.length > 2) way.splice(j - 1, 2);
        else break;
        j = Math.max(0, j - 2);
      }
    }
    way = way.map(q => [...q]);
    // Only move the end of the drawn path. Keep the cached route and cost.
    if (n.doorLinks) {
      if (ka === END.door) n.joinDoor(way, W.wa[i], false);
      if (kb === END.door) n.joinDoor(way, W.wb[i], true);
    }
    if (rose?.street !== undefined && way[0][0] === n.de[W.wa[i]]) way[0][1] = rose.street;
    if (falls?.street !== undefined && way.at(-1)[0] === n.de[W.wb[i]]) way.at(-1)[2] = falls.street;
    const trim = (q, first) => {
      const [e, u0, u1] = q, L = n.len[e] || 1;
      const d = Math.min(1.3, L * Math.abs(u1 - u0) / 3) / L * Math.sign(u1 - u0);
      if (n.barriers) {
        const at = first ? start : stop, end = n.at(e, first ? u0 + d : u1 - d);
        if (n.blocked(at[0], at[1], end[0], end[1])) return;
      }
      if (first) q[1] = u0 + d; else q[2] = u1 - d;
    };
    if (start) trim(way[0], true);
    if (stop) trim(way[way.length - 1], false);
    const s = { X: [], Z: [], Y: [], H: [], T: [], V: [], wait: [], inA: ka === END.door && !(here && from), inB: kb === END.door }, add = (x, z, y, h, wait = 0) => { const m = s.X.length - 1; if (m >= 0 && !wait && hyp(s.X[m] - x, s.Z[m] - z) < 0.04 && (y !== y || s.Y[m] !== s.Y[m] || Math.abs(y - s.Y[m]) < 0.05)) { s.H[m] = Math.min(s.H[m], h); if (y === y) s.Y[m] = y; return; } s.X.push(x); s.Z.push(z); s.Y.push(y); s.H.push(h); s.T.push(0); s.wait.push(wait); }; const legs = []; // legs: [first corner, last corner, natural speed, seconds the net allows for waiting, kind, edge]
    if (belt) {
      t = belt.board - 0.75; s.belt = true;
      for (const p of belt.path) add(...p, 0.05);
      // Turn towards the central stair only if the footway is on that
      // side of this entrance. Otherwise keep going out past the divider.
      const [x, z] = belt.path.at(-1), [u, v] = rose[0], p = n.at(way[0][0], way[0][1]);
      if ((p[0] - x) * (u - x) + (p[1] - z) * (v - z) > 0) add(...rose[0], 0.05);
      legs.push([0, 4, PITCH / PERIOD, 0, -3, -1], [4, s.X.length - 1, 1.1, 0, -1, -1]);
    } else if (start) {
      add(start[0], start[1], start[2], 0.05);
      const guide = s.inA && n.dclear?.[W.wa[i]];
      const c = n.at(way[0][0], way[0][1]), by = here && from?.at?.gate ? [from.at.gate] : here && from ? this.skirt(from.at?.bench, start[0] + sheet.x, start[1] + sheet.z, c[0] + sheet.x, c[1] + sheet.z) : [];
      if (down) for (const q of [down.top, down.foot]) add(q[0], q[1], q[2], 1.2);
      else if (rose) for (let j = rose.length - 1; j >= 0; j--) add(...rose[j], guide ? 0.06 : 0.6);
      else if (guide) {
        s.threshold = { from: W.wa[i] };
        this.approach(n, W.wa[i], add);
      }
      else for (const q of by) add(q[0] - sheet.x, q[1] - sheet.z, NaN, 0.1);
      // A short home flight has a level passage before the steps.
      // Open the door for that passage and slow only on actual treads.
      if (rose && guide && s.X.length > 2) {
        s.threshold = { from: W.wa[i] };
        legs.push([0, 1, 1.2, 0, -1, -1], [1, s.X.length - 1, 0.75, 0, -2, -1]);
      } else if (down || rose || by.length || guide) legs.push([0, s.X.length - 1, rose ? 0.75 : 1.2, 0, rose ? -2 : -1, -1]);
    } else { const c = n.at(way[0][0], way[0][1]); add(c[0], c[1], c[5], c[2]); }
    let dry = Infinity; // metres since the last crossing
    for (const [e, u0, u1, joined] of way) {
      const kind = n.kind[e], a = s.X.length - 1, w = (WAIT[kind] ?? 0) * Math.abs(u1 - u0), l = n.len[e] * Math.abs(u1 - u0);
      if (CROSS(kind)) {
        const c = n.at(e, u0);
        if (a > 0 || start) add(c[0], c[1], c[5], c[2]);
        add(c[0], c[1], c[5], c[2], 1);
        const back = u0 > u1;
        if (Math.abs(u0 - (back ? 1 : 0)) * n.len[e] < 1.5) {
          const r = n.rim(e, back);
          // Keep people leaving the new sidewalk inside their crossing.
          if (r && joined) {
            const room = Math.max(0, n.at(e, .5)[2] - .30);
            for (let j = 4; j <= 7; j++) r[j] = Math.min(r[j], room);
          }
          // Nobody can stand in the middle of a street crossed in two pieces.
          if (r && (Math.max(r[4] + r[5], r[6] + r[7], r[8]) < 0.3 || hyp(r[0] - c[0], r[1] - c[1]) > dry + 1 && !(dry === 0 && kind === WAY.SIGNAL && this.turnCurb(sheet, legs.at(-1), e, c, r)))) (s.bare ??= {})[s.X.length - 1] = true;
          else if (r) { r[0] += sheet.x; r[1] += sheet.z; (s.rim ??= {})[s.X.length - 1] = r; }
        }
      }
      n.each(e, u0, u1, (x, z, h, _, y) => add(x, z, y, h));
      dry = CROSS(kind) ? 0 : dry + l;
      legs.push([a, s.X.length - 1, Math.max(0.4, l / Math.max(l / 2.6, n.time(e, u0, u1) - w, 0.05)), w, kind, e]);
    }
    if (stop) {
      const a = s.X.length - 1, narrow = falls && n.dclear?.[W.wb[i]];
      if (up) for (const q of [up.foot, up.top]) add(q[0], q[1], q[2], 1.2);
      else if (falls) for (const q of falls) add(...q, narrow ? 0.06 : 0.6);
      else if (s.inB && n.dclear?.[W.wb[i]]) {
        (s.threshold ??= {}).to = W.wb[i];
        this.approach(n, W.wb[i], add);
      }
      else for (const q of this.skirt(g.then?.bench, s.X[a] + sheet.x, s.Z[a] + sheet.z, stop[0] + sheet.x, stop[1] + sheet.z)) add(q[0] - sheet.x, q[1] - sheet.z, NaN, 0.1);
      add(stop[0], stop[1], stop[2], 0.05);
      if (narrow && s.X.length > a + 3) {
        (s.threshold ??= {}).to = W.wb[i];
        const b = s.X.length - 1;
        legs.push([a, a + 1, 1.2, 0, -1, -1], [a + 1, b - 1, 0.75, 0, -2, -1], [b - 1, b, 1.2, 0, -1, -1]);
      } else legs.push([a, s.X.length - 1, falls ? 0.75 : 1.2, 0, falls ? -2 : -1, -1]);
    }
    if (s.X.length < 2) return false;
    s.X = s.X.map(v => v + sheet.x); s.Z = s.Z.map(v => v + sheet.z); s.first = who.map(p => p.x === p.x && (p.slot >= 0 || p.sent >= t - 6) && hyp(p.x - s.X[0], p.z - s.Z[0]) < 12 ? { x: p.x, z: p.z } : null); if (g.then) s.last = g.then.at; else if (kb === END.area && who.length > 1) { s.last = []; form('ring', who.length, s.X[s.X.length - 1], s.Z[s.Z.length - 1], 0, 0.8, id, (k, a, b) => { s.last[k] = { x: a, z: b }; }); }
    if (ka !== END.door && !here) { const [a, side, many] = this.outOf(sheet.name + ka + ':' + W.wa[i], t, who.length, 9); t = a; if (many) s.side = side; } // off a bus: through its doors
    if (s.inB) { const off = this.into(sheet.name + W.wb[i], hours) * 0.62, m = s.X.length - 1, l = hyp(s.X[m] - s.X[m - 1], s.Z[m] - s.Z[m - 1]) || 1; if (off) { const ox = -(s.Z[m] - s.Z[m - 1]) / l * off, oz = (s.X[m] - s.X[m - 1]) / l * off; s.X[m] += ox; s.Z[m] += oz; } }
    if (s.inA && !belt) { let far = 0, room = 9; for (let j = 1; j < s.X.length && far < 9; j++) { far += hyp(s.X[j] - s.X[j - 1], s.Z[j] - s.Z[j - 1]); if (s.H[j] >= 0.06) room = Math.min(room, s.H[j]); } const [a, side, many] = this.outOf(sheet.name + W.wa[i], t, who.length, room), off = side * 0.62, l = hyp(s.X[1] - s.X[0], s.Z[1] - s.Z[0]) || 1; t = a; if (many) s.side = side; if (off) { const ox = -(s.Z[1] - s.Z[0]) / l * off, oz = (s.X[1] - s.X[0]) / l * off; s.X[0] += ox; s.Z[0] += oz; } }
    if (assigned) insertApproach(s, legs, visit);
    this.lanes(s, who, id);
    if (n.stairLanes) this.stairLanes(s, n, legs);
    if (sheet.name === 'E2') Gate.passing(s);
    else { this.fileRight(s); this.easeTurns(s); }
    if (s.last) this.arrange(s, s.last);
    // Time: the pace of this walk, a little faster or slower to be there when they should, and the wait for the light that is really shown.
    // While finding the total length, use the still-empty arrival
    // slots for exact segment lengths. Each arrival replaces its length.
    // A wait can move its corner and earlier steps. Recompute the
    // step leaving the corner, then reuse the unchanged lengths ahead.
    const long = (a, b, save = false) => {
      if (a >= b) return 0;
      this.place(s, s.front, a, OA);
      let x = OA[0], z = OA[1], sum = 0;
      for (let j = a + 1; j <= b; j++) {
        this.place(s, s.front, j, OA);
        const d = hyp(OA[0] - x, OA[1] - z);
        if (save) s.T[j] = d;
        sum += d;
        x = OA[0]; z = OA[1];
      }
      return sum;
    };
    let left = 0, hold = 0, now = t, land = 0;
    for (const l of legs) { l.push(long(l[0], l[1], true)); left += l[6] / l[2]; hold += l[3]; }
    const own = clamp((hours - nets - hold) / Math.max(1, left), run ? 0.3 : 0.68, 1.6), top = run ? 4.8 : 1.9; g.pace = own; s.T[0] = t;
    for (const [no, [a, b, v, w, kind, e, distance]] of legs.entries()) {
      if (kind === -3) {
        s.T[1] = belt.board; s.V[1] = long(0, 1) / 0.75;
        for (let i = 2; i <= b; i++) {
          s.T[i] = belt.board + (i === b ? belt.seconds : long(1, i) * PERIOD / PITCH);
          s.V[i] = PITCH / PERIOD;
        }
        left -= long(a, b) / v; now = s.T[b]; continue;
      }
      const f = clamp((hours - now - hold) / Math.max(1, left), own * 0.92, own * 1.15), speed = Math.min(kind === -2 ? run ? 1.6 : 1.1 : top, v / f); /* nobody races down the stairs */ let j = a; const nat = (s.hold?.[a] ? long(a, b) : distance) / v; if (CROSS(kind)) { let at = a + 1; while (at < b && !s.wait[at]) at++; if (s.wait[at]) {
        for (let q = a + 1; q < at; q++) { now += long(q - 1, q) / speed; s.T[q] = now; s.V[q] = speed; } const q = kind === WAY.SIGNAL ? this.light(sheet, e) : null, need = Math.min(long(at, b) / speed, 16) + (q ? this.beyond(s, sheet, legs, no, q, speed) : 0), on = s.bare?.[at] && land > 0 && long(land, at) < 14 /* still on the street: go on */, red = q ? this.red(q, now, need) : 0, wt = on ? 0 : q ? (red > 0.01 ? red + 0.3 + 1.2 * R('sets out', id, e) : 0) : kind === WAY.SIGNAL ? 12 * R('waits', id, e) : kind === WAY.MARKED ? 1.4 * R('looks', id, e) : 2.6 * R('looks', id, e); const go = now + (wt > 0.35 ? wt : 0); if (wt > 0.8) { let q = this.curb(s, at, who.length, now, go, id, land); for (; q < at; q++) if (q) s.T[q] = s.T[q - 1] + long(q - 1, q) / (s.V[q] || speed); now = s.T[at - 1]; } now = Math.max(go + (wt > 0.8 ? s.B[at] * 0.45 : 0), now + (wt > 0.8 ? 0.2 : 0)); s.T[at] = now; if (q && !on) (s.sig ??= {})[at] = [q, need]; (s.land ??= {})[at] = land; j = at; } land = b; }
      for (let q = j + 1; q <= b; q++) {
        now += (s.hold?.[q - 1] ? long(q - 1, q) : s.T[q]) / speed;
        s.T[q] = now;
        s.V[q] = speed;
      }
      left -= nat; hold -= w;
    }
    this.pace(s, who.length);
    if (s.approach) passChairs(this, s, visit);
    // At a narrow exit a companion can be another row behind. Keep
    // the lane free until the last companion clears the threshold.
    if (s.inA && !belt && who.length > 1) {
      const q = this.doors.get(sheet.name + W.wa[i]), lane = s.side === -1 ? 2 : s.side ?? 0;
      for (const w of s.W) q[lane] = Math.max(q[lane], w[0] + .85);
    }
    g.segs.push(s); g.until = now; return true;
  }
  // A free spot at the curb for those who wait there from a to b: beside the others, otherwise behind them. Strangers keep an arm's length (APART) as long as there is room for it, at most two rows farther back; on a full corner they stand closer, as far from each other as they can.
  curb(s, i, count, a, b, id, land) {
    // Three abreast at most, the others behind them. Where the sidewalk behind the crossing is known (s.rim) they stand on it, else along the way they came, never back onto the crossing they have just come over.
    let q = Math.min(count, 3); const rim = s.rim?.[i], deep = Math.max(0, s.D[i] - s.D[land]); s.hold ??= new Int16Array(s.n); for (let j = i; j >= land && s.D[i] - s.D[j] < 9; j--) s.hold[j] = i;
    if (rim) { s.X[i] = s.X[i - 1] = rim[0]; s.Z[i] = s.Z[i - 1] = rim[1]; s.NX[i] = s.NX[i - 1] = -rim[3]; s.NZ[i] = s.NZ[i - 1] = rim[2]; while (q > 1 && Math.max(rim[4] + rim[5], rim[6] + rim[7]) < (q - 1) * 0.62) q--; } (s.Q ??= new Uint8Array(s.n))[i] = q;
    const rows = Math.ceil(count / q), half = (q - 1) * 0.31, free = Math.max(0, Math.min(5.4, (rim ? rim[8] : deep) - (rows - 1) * 0.66)), room = Math.max(0.15, s.H[i] - half + 0.1), wide = room + 1.2;
    // From where to where beside the middle the leader may stand in that row.
    const span = back => { if (!rim) return [-wide, wide]; const u = Math.min(1, back / 1.5), l = rim[4] + (rim[6] - rim[4]) * u - half, r = rim[5] + (rim[7] - rim[5]) * u - half; return l + r < 0 ? [(r - l) / 2, (r - l) / 2] : [-l, r]; }; let best = null, top = -1, row = 0, col = 0, tight = 1e9; const turn = R('column', id, i);
    for (let j = 0; j < 110; j++) {
      let back, side; if (j < 16) { back = Math.min(free, Math.floor(j / 4) * 0.6 + 0.15 * R('behind', id, j)); const [l, r] = span(back), m = Math.min(1.3, (r - l) / 2), mid = clamp(0, l + m, r - m); side = mid + m * (R('curb', id, i * 64 + j) * 2 - 1); }
      else { /* a full corner: row by row, the first gap */ if (row && (row - 1) * 0.6 > free) break; back = Math.min(free, row * 0.6 + 0.06 * R('behind', id, j)); const [l, r] = span(back), cols = Math.max(1, Math.floor((r - l) / 0.63) + 1); side = Math.min(r, l + ((col + Math.floor(turn * cols)) % cols) * 0.63 + (row & 1) * 0.2); if (++col >= cols) { col = 0; row++; } }
      s.L[i] = s.L[i - 1] = side; s.B[i] = s.B[i - 1] = back; let gap = 9; for (let k = 0; k < count && gap > top; k++) { this.place(s, k, i, OA); gap = Math.min(gap, this.gap(OA[0], OA[1], a, b)); } if (gap > top) { top = gap; best = [side, back]; } if (gap >= APART || row > tight + 1) break; if (j > 15 && gap >= 0.55) tight = Math.min(tight, row); }
    s.L[i] = s.L[i - 1] = best[0]; s.B[i] = s.B[i - 1] = best[1]; for (let k = 0; k < count; k++) { this.place(s, k, i, OA); this.take(OA[0], OA[1], a, b, this.g); } let j = i - 1; while (j > land && (s.D[i] - s.D[j] <= best[1] + 0.02 || rim && s.D[i] - s.D[j] < 9 && (s.X[j] - rim[0]) * rim[2] + (s.Z[j] - rim[1]) * rim[3] > -best[1] - 0.1)) j--; (s.from ??= {})[i] = j + 1; /* corners out on the asphalt are left out */ return j + 1;
  }
  // Metres to the nearest one who stands there in that time, 9 when nobody does.
  gap(x, z, t0, t1) {
    if (this.play?.over(x, z)) return 0; // Nobody settles on a tennis court.
    if (this.kept?.holds(x, z)) return 0;
    const i = Math.floor(x / 2), j = Math.floor(z / 2);
    let low = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const rows = this.busyAt.get((i + a) * 65536 + j + b);
      if (!rows) continue;
      for (const q of rows) if (q[2] < t1 && q[3] > t0) {
        const dx = q[0] - x, dz = q[1] - z;
        if (Math.abs(dx) >= low || Math.abs(dz) >= low) continue;
        const d = hyp(dx, dz);
        if (d < low) low = d;
      }
    }
    return low;
  }
  // Through a door one after the other, side by side when many come at once (a train has arrived, a film is over): when they can come out, and how far beside the middle.
  outOf(key, t, count, room) { let q = this.doors.get(key); if (!q) this.doors.set(key, q = [0, 0, 0]); let l = 0; if (room > 0.55) for (const m of [1, 2]) if (q[l] > t + 0.6 && q[m] < q[l]) l = m; const many = q.some(v => v > t - 3), a = Math.max(t, q[l]); q[l] = a + count * 0.85; return [a, [0, 1, -1][l], many]; }
  // Into a busy door: beside whoever arrives at the same moment.
  into(key, t) { let q = this.doors.get(key + '<'); if (!q) this.doors.set(key + '<', q = []); let m = 0; for (const o of q) if (o[0] > this.T - 2) q[m++] = o; q.length = m; let best = 0, low = Infinity; for (const l of [0, 1, -1, 2, -2]) { let n = 0; for (const o of q) if (o[1] === l && Math.abs(o[0] - t) < 0.8) n++; if (n < low) { low = n; best = l; } if (!n) break; } q.push([t, best]); return best; }
  sill(n, d) { return n.dy[d] === NONE ? NaN : n.dy[d] / 50; }
  // Side offsets: to the right of the middle, two abreast where there is room for it.
  // Each direction keeps its own lane. Apply the small offset of
  // the measured centre from its path in both directions. Keep the
  // surveyed spots at crossings, landings and door thresholds.
  // Near a tight corner an offset through two differently oriented
  // points can put the next point behind the walker. Keep the row
  // apart and turn it together, along the short link instead.
  easeTurns(s) {
    if (s.rail || s.approach || s.belt || s.column) return;
    const { n, X, Z, Y, D, H, C, L, NX, NZ, wait, who } = s;
    for (let i = 1; i + 2 < n; i++) {
      const j = i + 1, d = D[j] - D[i];
      if (d < .05 || d > .58 || H[i] < .12 || H[j] < .12 || C[i] !== C[j] ||
          wait[i - 1] || wait[i] || wait[j] || wait[j + 1] ||
          Y[i] === Y[i] || Y[j] === Y[j]) continue;
      const x = (X[j] - X[i]) / d, z = (Z[j] - Z[i]) / d;
      const a = x * NX[i] + z * NZ[i], b = x * NX[j] + z * NZ[j];
      const edge = (Math.min(who, C[i]) - 1) * .33;
      if (d + b * L[j] - a * L[i] >= Math.abs(b - a) * edge) continue;
      NX[i] = NX[j] = -z;
      NZ[i] = NZ[j] = x;
      L[i] = L[j] = Math.min(L[i], L[j]);
    }
  }
  // Single files passing in opposite directions. The line may give
  // only 12 cm to the centre of the file. Take up to another 10 cm
  // of the space used by dodge, gradually on the short pieces.
  fileRight(s) {
    if (s.rail || s.n < 5 || s.approach || s.belt) return;
    const { n, Y, H, L, C, D, wait } = s;
    for (let i = 1; i + 1 < n; i++) {
      if (H[i] < .12 || H[i] > .24 || C[i] !== 1 || L[i] < 0 || Y[i] === Y[i] ||
          wait[i - 1] || wait[i] || wait[i + 1] ||
          H[i - 1] >= .3 && H[i + 1] >= .3) continue;
      const length = Math.min(D[i] - D[i - 1], D[i + 1] - D[i]);
      if (length > .65) L[i] = Math.max(L[i], Math.min(.224, H[i] + .1, length * .27));
    }
  }
  stairLanes(s, n, legs) {
    for (const [a, b, , , , e] of legs) {
      const shift = n.stairLanes.get(e);
      if (shift === undefined) continue;
      const fixed = s.rail ??= new Uint8Array(s.n);
      for (let j = Math.max(0, a); j <= b; j++) {
        fixed[j] = 1;
        if (s.wait[j] || s.wait[j + 1]) continue;
        const side = s.NZ[j];
        let offset = .228 + shift * side;
        for (const [x, z, radius, right, left] of n.stairLimits) {
          if ((s.X[j] - x) ** 2 + (s.Z[j] - z) ** 2 < radius ** 2) {
            offset = side > 0 ? right : left;
            break;
          }
        }
        s.L[j] = offset;
      }
    }
  }
  lanes(s, who, id) {
    const n = s.n = s.X.length, count = s.who = who.length, u = R('lane', id), NX = s.NX = new Float32Array(n), NZ = s.NZ = new Float32Array(n), L = s.L = new Float32Array(n), C = s.C = new Uint8Array(n), D = s.D = new Float32Array(n); s.B = new Float32Array(n); s.i = []; for (let i = 1; i < n; i++) D[i] = D[i - 1] + hyp(s.X[i] - s.X[i - 1], s.Z[i] - s.Z[i - 1]);
    let px = 0, pz = 0; for (let i = 0; i < n; i++) { let ax = 0, az = 0, bx = 0, bz = 0; for (let j = i; j > 0; j--) { ax = s.X[i] - s.X[j - 1]; az = s.Z[i] - s.Z[j - 1]; if (ax * ax + az * az > 0.01) break; } for (let j = i; j < n - 1; j++) { bx = s.X[j + 1] - s.X[i]; bz = s.Z[j + 1] - s.Z[i]; if (bx * bx + bz * bz > 0.01) break; } const la = hyp(ax, az), lb = hyp(bx, bz); let dx = (la ? ax / la : 0) + (lb ? bx / lb : 0), dz = (la ? az / la : 0) + (lb ? bz / lb : 0), l = hyp(dx, dz); if (l < 0.2) { dx = lb ? bx / lb : la ? ax / la : px; dz = lb ? bz / lb : la ? az / la : pz; l = 1; } NX[i] = -dz / l; NZ[i] = dx / l; px = dx / l; pz = dz / l; if (i && D[i] === D[i - 1]) { NX[i] = NX[i - 1]; NZ[i] = NZ[i - 1]; } }
    const wide = i => count > 1 && s.H[i] >= 0.62 ? count > 2 && s.H[i] >= 1.5 && R('abreast', id) < 0.5 ? 3 : 2 : 1; for (let i = 0; i < n; i++) C[i] = s.H[i] < 0.06 ? 0 : wide(i); for (let i = 0; i < n; i++) if (!C[i]) C[i] = C[i ? i - 1 : 1] || C[Math.min(n - 1, i + 1)] || 1; for (let i = 0; i < n; i++) for (let j = i + 1; j < n && D[j] - D[i] < 9; j++) if (C[j] < C[i]) { C[i] = C[j]; break; } for (let i = n - 1; i >= 0; i--) for (let j = i - 1; j >= 0 && D[i] - D[j] < 9; j--) if (C[j] < C[i]) { C[i] = C[j]; break; }
    for (let i = 1; i < n; i++) if (D[i] === D[i - 1]) C[i] = C[i - 1] = Math.min(C[i], C[i - 1]); for (let i = 0; i < n; i++) { const w = (Math.min(C[i], count) - 1) * 0.33, h = Math.max(0, s.H[i] - w - 0.02); L[i] = s.wait[i] || s.wait[i + 1] ? h * (R('curb', id, Math.round(s.X[i])) * 1.7 - 0.85) : s.H[i] < 0.06 ? 0 : h * (0.28 + 0.5 * u); if (s.side !== undefined && D[i] < 60 && s.H[i] >= 0.06 && !s.wait[i] && !s.wait[i + 1]) { const w = Math.min(1, D[i] / 60); L[i] += (h * clamp(0.28 + s.side * 0.5 + (u - 0.5) * 0.4, -1, 1) - L[i]) * (1 - w * w); } } for (let i = 1; i < n; i++) if (D[i] === D[i - 1]) L[i] = L[i - 1];
    s.rank = who.map((_, k) => k); if (count > 1 && s.first) { let j = 1; while (j < n - 1 && D[j] < 1.5) j++; const dx = s.X[j] - s.X[0], dz = s.Z[j] - s.Z[0], f = k => s.first[k] ? s.first[k].x * dx + s.first[k].z * dz : -1e12 - k; [...s.rank].sort((a, b) => f(b) - f(a)).forEach((k, r) => { s.rank[k] = r; }); } s.front = s.rank.indexOf(0); return s;
  }
  // The places of the group at the end of a way: the first to arrive goes to the farthest one.
  arrange(s, at) { if (at.fixed) return at; const n = s.n, m = Math.min(s.who, at.length); if (m < 2) return at; let j = n - 2; while (j > 0 && s.D[n - 1] - s.D[j] < 1.5) j--; const dx = s.X[n - 1] - s.X[j], dz = s.Z[n - 1] - s.Z[j], P = at.slice(0, m).sort((a, b) => (b.x - a.x) * dx + (b.z - a.z) * dz); for (let k = 0; k < m; k++) at[k] = P[Math.min(m - 1, s.rank[k])]; return at; }
  // On which side of its footways the houses stand: above 0 to the right of the way an edge runs, below 0 to the left, 0 where no door opens onto it.
  walls(n) { if (n.wallOf) return n.wallOf; const w = n.wallOf = new Float32Array(n.m), o = []; for (let d = 0; d < n.doors; d++) { const e = n.de[d]; if (e === NOWHERE) continue; n.at(e, n.dt[d] / 255, o); w[e] += Math.sign((n.dxz[d * 2 + 1] - o[1]) * o[3] - (n.dxz[d * 2] - o[0]) * o[4]); } return w; }
  // The footways along the houses of the same block, as far as one gets from an edge without crossing a street: [edge, entered at its end a, metres to there].
  block(n, e0) {
    const M = n.blocks ??= new Map(), known = M.get(e0); if (known) return known; const W = this.walls(n), dist = new Map([[n.a[e0], 0], [n.b[e0], 0]]), todo = [n.a[e0], n.b[e0]], seen = new Set(), l = [];
    while (todo.length) { todo.sort((a, b) => dist.get(b) - dist.get(a)); const v = todo.pop(), d = dist.get(v); if (d > 130) break; for (let i = n.nf[v]; i < n.nf[v + 1]; i++) { const e = n.ne[i]; if (CROSS(n.kind[e]) || n.kind[e] === WAY.ROAD) continue; const w = n.a[e] === v ? n.b[e] : n.a[e], far = d + n.len[e]; if (far < (dist.get(w) ?? Infinity)) { dist.set(w, far); todo.push(w); } if (!seen.has(e) && n.kind[e] === WAY.WALK && W[e]) { seen.add(e); l.push([e, n.a[e] === v, d]); } } } M.set(e0, l); return l;
  }
  // The way between a point in the open and the next corner but one of a way.
  // In a large park the spot may be so far from the end of the way that no footway leads there in time: then one near its end instead, never straight across everything.
  leads(n, way, s, again) {
    if (!s) return s; const w = this.detour(n, way, [s.x, s.z], false), e = w[w.length - 1], p = n.at(e[0], e[2]); if (hyp(p[0] - s.x, p[1] - s.z) < 62 && !n.wet(p[0], p[1], s.x, s.z)) return s; const f = way[way.length - 1], q = n.at(f[0], f[2]); return again({ x: q[0], z: q[1], near: 60 }) ?? s;
  }
  // Can a spot of a place be reached without going through a pond, from the footways by which people come to it?
  ashore(n, area, c, x, z) { if (!n.lakes.some(({ b }) => x > b[0] - 60 && x < b[2] + 60 && z > b[1] - 60 && z < b[3] + 60)) return true; const m = n.shod ??= new Map(); let v = m.get(c); if (v === undefined) { v = false; const no = new Set(); for (let i = 0; i < 5 && !v; i++) { const q = n.near(x, z, 60, e => !CROSS(n.kind[e]) && !no.has(e) && (n.ae[area] === NOWHERE || n.part[e] === n.part[n.ae[area]])); if (!q) break; const p = n.at(q[0], q[1]); v = !n.wet(p[0], p[1], x, z); no.add(q[0]); } m.set(c, v); } return v; }
  detour(n, way, c, first) {
    const P = n.part, own = P[way[0][0]], no = new Set(); let q = null; for (let i = 0; i < 5; i++) { q = n.near(c[0], c[1], 60, e => P[e] === own && n.kind[e] !== WAY.SIGNAL && n.kind[e] !== WAY.MARKED && n.kind[e] !== WAY.PLAIN && !no.has(e)); if (!q || !n.lakes) break; const p = n.at(q[0], q[1]); if (!n.wet(p[0], p[1], c[0], c[1])) break; no.add(q[0]); q = null; /* not through a pond */ } if (!q) return way; const j = first ? Math.min(2, way.length - 1) : Math.max(0, way.length - 3), g = way[j], p = first ? n.path(q[0], q[1], g[0], g[2], 3000) : n.path(g[0], g[1], q[0], q[1]); if (!p) return way; return first ? [...p, ...way.slice(j + 1)] : [...way.slice(0, j), ...p];
  }

  // The way to a spot on a high platform, or from it: along the footways as far as the foot of the nearer ramp. { way, foot, top, y } or null where the place has no ramps or the spot does not lie up there.
  ramp(n, area, way, c, first) {
    const l = n.ramps?.get(area), y = l ? n.stands(area, c[0], c[1]) : NaN; if (!(y > -9000)) return null; let best = null, low = Infinity;
    for (const { foot, top } of l) { const w = this.detour(n, way, foot, first), [e, a, b] = first ? w[0] : w[w.length - 1], o = n.at(e, first ? a : b); let d = hyp(c[0] - top[0], c[1] - top[1]) + 3 * hyp(o[0] - foot[0], o[1] - foot[1]); for (const [q, u, v] of w) d += n.len[q] * Math.abs(u - v); if (d < low) { low = d; best = { way: w, foot, top, y }; } } return best;
  }

  // ---- staying in one place
  // A cell of a place in the open; where there is water, one that can be reached dry-shod.
  cell(n, area, u) { let c = this.oneOf(n, area, u); if (n.lakes) for (let k = 0; k < 12 && !this.ashore(n, area, `${c[0]},${c[1]}`, c[0], c[1]); k++) c = this.oneOf(n, area, u = (u * 7.31 + 0.37) % 1); return c; }
  oneOf(n, area, u) { const a = n.afirst[area], b = n.afirst[area + 1]; if (b <= a) return [n.aat[area * 2], n.aat[area * 2 + 1]]; const c = a + Math.min(b - a - 1, Math.floor(u * (b - a))); return [n.cxz[c * 2], n.cxz[c * 2 + 1]]; }
  busy(x, z, t0, t1, r) { if (this.kept?.holds(x, z)) return true; const i = Math.floor(x / 2), j = Math.floor(z / 2); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of this.busyAt.get((i + a) * 65536 + j + b) ?? []) if (q[2] < t1 && q[3] > t0 && hyp(q[0] - x, q[1] - z) < r) return true; return false; }
  take(x, z, t0, t1, g = null) { const k = Math.floor(x / 2) * 65536 + Math.floor(z / 2), l = this.busyAt.get(k), q = [x, z, t0, t1, g]; if (l) l.push(q); else this.busyAt.set(k, [q]); return q; }
  // A row of four can reach over a metre beyond its centre. Before
  // dispatch, move anyone blocking a through path up to one short
  // step aside, leaving the group's destination in place.
  clearLane(sheet, area, group, t0, t1) {
    const n = sheet.net;
    for (const p of group) {
      const x = p.x - sheet.x, z = p.z - sheet.z, near = n.near(x, z, .42);
      if (!near) continue;
      const [e, at, distance] = near, kind = n.kind[e];
      if (kind !== WAY.PATH && kind !== WAY.WALK) continue;
      const q = n.at(e, at, Q8);
      if (distance > q[2]) continue; // already outside the measured lane
      const push = Math.min(.62, .72 - distance);
      const a = x + push * (distance > .001 ? (x - q[0]) / distance : -q[4]);
      const b = z + push * (distance > .001 ? (z - q[1]) / distance : q[3]);
      // Stay in the same ground cell, away from doors and other paths.
      const X = a + sheet.x, Z = b + sheet.z;
      if (Math.floor(X) !== Math.floor(p.x) || Math.floor(Z) !== Math.floor(p.z)) continue;
      if (n.de?.includes(e)) continue;
      if (!this.plazaLine(n, area, x, z, a, b) || n.barriers && n.blocked(x, z, a, b)) continue;
      if (n.near(a, b, .45)) continue;
      if (this.gap(X, Z, t0, t1) < .65 || group.some(other => p !== other && hyp(X - other.x, Z - other.z) < .62)) continue;
      p.x = X; p.z = Z;
    }
  }
  // A free spot for hop number h of a stay: { x, z, at: [{ x, z, dir, move }] } (x, z from the middle of the sheet, `at` in the city). from: not farther than reach from there.
  spot(sheet, it, h, from, t0, t1, count, till = t1) {
    const n = sheet.net, { S, P } = it.f, i = it.i, rows = this.ids(it), id = P.id[rows[0]], style = styles[S.sx[i]] ?? styles[0], how = S.sx[i] === CALL && h === 1 ? 'view' : style[0], reach = style[3] ?? 6, key = id * 37 + h, u = (w, j = 0) => R(w, key, S.st[i] * 64 + j), place = (x, z, face, room) => { const at = []; form(how, count, x + sheet.x, z + sheet.z, face, room, key, (k, a, b, dir, role) => { at[k] = { x: a, z: b, dir, move: moveOf(role, P.id[rows[k]] ?? id, h) }; });
      if (count > 1 && sheet.name === 'E2' && S.sk[i] === END.area && Gate.lookout(sheet, S.sp[i])) Gate.atRail(x + sheet.x, z + sheet.z, at);
      return at;
    };
    if (S.sk[i] === END.door) { // in front of a door: at the wall beside it, or at the curb to look out for a car
      const d = S.sp[i], x = n.dxz[d * 2], z = n.dxz[d * 2 + 1], e = n.de[d], a = n.ddir[d] / 256 * TAU; if (e === NOWHERE) return null; const c = n.at(e, n.dt[d] / 255), curb = how === 'row', far = hyp(c[0] - x, c[1] - z) || 1, hand = Math.sign((z - c[1]) * c[3] - (x - c[0]) * c[4]) || 1; let best = null; for (let j = 0; j < 44; j++) {
        // the first ones close by, the others farther along the walk and around the corner: then they stand at its edge, on the side of the houses or of the curb
        const s = (0.9 + (1.5 + (j < 14 ? 0.35 : 1) * j) * u('side', j)) * (u('which', j) < 0.5 ? -1 : 1), q = j < 43 ? n.along(e, n.dt[d] / 255, s, Q8) : null; if (!q && (j < 43 || best)) continue; const own = !q || q[7] === e, p = q ?? c, out = curb ? far + Math.max(0.1, c[2] - 0.35) : 0.35 + (0.5 + 0.06 * Math.min(j, 31)) * u('out', j), side = hand * (s < 0 ? -1 : 1), wx = own ? 0 : -p[6] * p[4] * side, wz = own ? 0 : p[6] * p[3] * side, r = Math.max(0, p[2] - 0.35 - 0.4 * u('out', j)) * (curb ? -1 : 1), px = own ? x + (c[0] - x) / far * out + p[0] - c[0] : p[0] + wx * r, pz = own ? z + (c[1] - z) / far * out + p[1] - c[1] : p[1] + wz * r;
        best = { x: px, z: pz, at: place(px, pz, (own ? curb ? Math.atan2(c[0] - x, c[1] - z) : a : Math.atan2(-wx, -wz)) + (curb ? 0 : (u('face', j) - 0.5) * 1.2), 0.8) }; if (best.at.every(v => !this.busy(v.x, v.z, t0, t1, 0.6))) return best; } if (S.sx[i] === CALL) return null; /* no room at the curb: out of the door into the car */ return !curb && !from && this.aside(sheet, -1 - d, x, z, u, place, t0, t1) || best;
    }
    // A car is awaited along the curb, some way up and down the block, not in the shelter of the buses; as long as it is far off, at the wall of a house anywhere along the block (h = 1: see waits).
    if (S.sx[i] === CALL && S.sk[i] === END.area && S.sp[i] < n.tarea) {
      const A = S.sp[i], q = n.near(n.aat[A * 2], n.aat[A * 2 + 1], 30, e => n.kind[e] === WAY.WALK), way = q ? this.block(n, q[0]) : [], W = this.walls(n), far = h === 1;
      if (way.length) for (let j = 0; j < 44; j++) { const s = far ? 8 + 125 * u('along', j) : 1 + 2.6 * j * (0.4 + u('along', j) * 0.6), l = way.filter(([e, , d]) => s > d + 1 && s < d + n.len[e] - 1); if (!l.length) continue; const [e, a, d] = l[Math.floor(u('which', j) * l.length)], v = (s - d) / n.len[e], p = n.at(e, a ? v : 1 - v, Q8), wall = Math.sign(W[e]), side = far ? wall : -wall, wx = -p[4] * side, wz = p[3] * side, r = Math.max(0, p[2] - 0.4), px = p[0] + wx * r, pz = p[1] + wz * r, at = place(px, pz, far ? Math.atan2(-wx, -wz) : Math.atan2(wx, wz), 0.8); if (at.every(v => !this.busy(v.x, v.z, t0, t1, far && j < 24 ? 2.5 : j < 28 ? 1.1 : 0.7))) return { x: px, z: pz, at }; }
    }
    const squares = S.squares?.get(i);
    if (squares) {
      const at = squares.slice(); at.fixed = true;
      return { x: at[0].x - sheet.x, z: at[0].z - sheet.z, at };
    }
    if (S.sp[i] >= n.tarea) return this.table(sheet, it, t0, till, rows, id); { const g = this.yard(sheet, it); if (g) return this.playing(sheet, it, g, t0, till, count); const c = this.pitch(sheet, it); if (c) return this.gaming(sheet, it, c, t0, till); } { const s = this.sitting(sheet, it, h, from, t0, till, count, key); if (s) return s; } const A = S.sp[i], a = n.afirst[A], m = n.afirst[A + 1] - a, view = n.aview[A], vx = n.aat[A * 2], vz = n.aat[A * 2 + 1]; if (!m) return null; const need = count === 1 ? 0.35 : how === 'ring' ? Math.max(0.46, 0.36 / Math.sin(Math.PI / count)) + 0.2 : how === 'row' ? count * 0.33 : Math.min(1.3, 0.35 + count * 0.16), loose = how !== 'row'; let best = null, top = -Infinity, found = 0, tight = null, wideGap = 0; const usual = Math.min(m, n.an?.[A] || m); for (let j = 0; j < 90 && found < (j < 44 ? 5 : 1); j++) {
      const wide = j < 16 ? usual : j < 26 ? Math.min(m, usual * 2.5) : m, c = a + Math.min(m - 1, Math.floor(u('cell', j) * wide)), x = n.cxz[c * 2], z = n.cxz[c * 2 + 1], room = n.cside[c] / 100; if (n.lakes && !this.ashore(n, A, c, x, z)) continue; const apart = j < 12 ? loose ? 2 : 0.75 : j < 30 ? loose ? 1.6 : 0.75 : j < 44 ? loose ? 1.1 : 0.62 : 0.62; /* a metre or two from others as long as there is room */ { const gap = this.gap(x + sheet.x, z + sheet.z, t0, t1); if (gap < apart) { if (gap > wideGap) { wideGap = gap; tight = [x, z]; } continue; } } /* the usual ground first, farther out when it is full */ if (from) { const d = hyp(x - from.x, z - from.z); if (from.near ? d > from.near || n.wet(from.x, from.z, x, z) : j < 30 && (d > reach * 1.4 || d < Math.min(2, reach * 0.2))) continue; } const face = view === VIEW.point ? Math.atan2(vx - x, vz - z) : view === VIEW.in ? Math.atan2(vx - x, vz - z) : view === VIEW.out ? Math.atan2(x - vx, z - vz) : u('face', j) * TAU, at = place(x, z, face + (loose ? (u('turned', j) - 0.5) * (how === 'photo' ? 1.5 : 0.9) : 0), Math.max(room, 0.4));
      // A group taking a picture should leave the narrow lanes and
      // their landings clear, on either side of the rail.
      if (n.stairLanes && j < 72 && at.some(q => {
        const near = n.near(q.x - sheet.x, q.z - sheet.z, .8);
        return near && (n.stairLanes.has(near[0]) || n.at(near[0], near[1])[2] <= .7 && near[2] < .64);
      })) continue;
      if (n.unsuitable && at.some(q => n.unsuitable(q.x - sheet.x, q.z - sheet.z))) continue;
      if (j < 36 && count > 1 && at.some(q => !this.stands(n, A, q.x - sheet.x, q.z - sheet.z) || n.lakes && n.deep(q.x - sheet.x, q.z - sheet.z) > 0.1 && !n.deep(x, z))) continue; const v = -Math.max(0, need - room) * 2 - (view === VIEW.point ? hyp(x - vx, z - vz) * 0.018 : 0) - Math.abs(room - 0.7) * (loose ? 0.12 : 0.25) + u('taste', j) * 0.7 - (from ? Math.abs(hyp(x - from.x, z - from.z) - reach * 0.5) / reach : 0); if (v < top) continue; if (at.some(q => this.busy(q.x, q.z, t0, t1, count > 1 ? Math.max(0.62, apart * 0.68) : apart))) continue; found++; top = v; best = { x, z, at }; }
    if (best && count > 3 && how === 'row' && t0 >= this.T && !from &&
        !n.stairLanes && !n.raised?.has(A) && !n.lift?.has(a) && !(sheet.name === 'E2' && Gate.lookout(sheet, A)))
      this.clearLane(sheet, A, best.at, t0, t1);
    if (!best && wideGap < (count > 1 ? 1.15 : 0.7) && !from && !n.lift?.has(a)) best = this.aside(sheet, A, vx, vz, u, place, t0, t1);
    if (!best) { const c = tight ?? this.cell(n, A, u('cell', 99)); best = { x: c[0], z: c[1], at: place(c[0], c[1], u('face', 99) * TAU, 0.4) }; } return best;
  }
  // At a table outside a café: chairs that nobody of another party has, opposite each other first. gate: the point on the free sidewalk before the table; door: where they come out and go in again.
  table(sheet, it, t0, t1, rows, me) {
    const n = sheet.net, { S } = it.f, j = S.sp[it.i] - n.tarea, a = n.tfirst[j], b = n.tfirst[j + 1], mine = [], P = (A, i) => [A[i * 2] + sheet.x, A[i * 2 + 1] + sheet.z]; for (const free of [true, false]) for (let i = a; i < b && mine.length < rows.length; i++) if (!mine.includes(i) && !(free && this.sat.get(sheet.name + ':t' + i)?.some(v => v[0] < t1 && v[1] > t0 && v[2] !== me))) mine.push(i);
    const y = n.ty[j] === NONE ? NaN : n.ty[j] / 50, at = rows.map((_, k) => { const i = mine[k % mine.length], [x, z] = P(n.tsxz, i), [u, w] = P(n.tstand, i); return { x: u, z: w, y, dir: n.tsdir[i] / 256 * TAU, move: M.idle, seat: { x, z, up: n.tsup[i], key: sheet.name + ':t' + i, act: ACT[S.sx[it.i]], table: [sheet.name, a, b], i, from: S.st[it.i] } }; }); at.fixed = true;
    const d = n.tdoor[j], gate = P(n.tgate, j), s = { x: at[0].x - sheet.x, z: at[0].z - sheet.z, at, gate }; if (d !== NOWHERE) { const [x, z] = P(n.dxz, d), h = n.ddir[d] / 256 * TAU, out = Math.max(0.5, (gate[0] - x) * Math.sin(h) + (gate[1] - z) * Math.cos(h)); s.door = { x, z, y: this.sill(n, d), dir: h, front: [x + Math.sin(h) * out, z + Math.cos(h) * out] }; } return s;
  }
  // Where a place is full: a free spot on the ground of another one near by, or null.
  aside(sheet, A, X, Z, u, place, t0, t1) { const n = sheet.net; for (const [b, k] of this.beside(n, A, X, Z)) for (let j = 0; j < 24; j++) { const c = k + Math.floor(u('beside', b * 32 + j) * (n.afirst[b + 1] - k)), x = n.cxz[c * 2], z = n.cxz[c * 2 + 1]; if (this.gap(x + sheet.x, z + sheet.z, t0, t1) < 1.1) continue; const at = place(x, z, u('face', j) * TAU, Math.max(n.cside[c] / 100, 0.4)); if (at.every(q => this.stands(n, b, q.x - sheet.x, q.z - sheet.z) && !this.busy(q.x, q.z, t0, t1, 0.75))) return { x, z, at }; } return null; }
  // Other free ground within a hundred metres of a place (a door: its number below zero), the nearest first: [place, its first cell].
  beside(n, A, x, z) { const m = n.besides ??= new Map(); let l = m.get(A); if (!l) { l = []; for (let b = 0; b < n.ae.length; b++) { const k = n.afirst[b]; if (b === A || n.afirst[b + 1] - k < 400 || n.lift?.has(k)) continue; const d = hyp(n.aat[b * 2] - x, n.aat[b * 2 + 1] - z); if (d < 100) l.push([b, k, d]); } l.sort((p, q) => p[2] - q[2]); l.length = Math.min(l.length, 3); m.set(A, l); } return l; }
  // For those who would rather sit: { x, z, at: [{ x, z, dir, move, seat: { x, z, move, up, key } }], bench }, or null when they stay on their feet. x and z of a place are where they stand before and after.
  sitting(sheet, it, h, from, t0, t1, count, key) { const { S } = it.f, name = ACT[S.sx[it.i]], how = SITS[name], n = sheet.net; if (!how || !n.sdir || S.sk[it.i] === END.door || t1 - t0 < 80 || R('sits', key, S.st[it.i]) > this.restful(n, it, name)[0]) return null; for (let j = 1; j < how.length; j++) { const s = how[j] === 'bench' ? this.bench(sheet, it, h, from, t0, t1, count, key, name) : this.lawn(sheet, it, h, from, t0, t1, count, key, name); if (s) return s; } return null; }
  bench(sheet, it, h, from, t0, t1, count, key, name) {
    const n = sheet.net, { P, S } = it.f, A = S.sp[it.i], rows = this.ids(it), me = P.id[rows[0]], E = from ? [from.x, from.z] : n.ae[A] === NOWHERE ? [n.aat[A * 2], n.aat[A * 2 + 1]] : n.at(n.ae[A], n.as[A] / 255), who = rows.map((_, k) => k), sit = name === 'playground' ? who.filter(k => !this.kids?.has(P.body[rows[k]])) : who; if (!sit.length) return null; let best = null, low = from ? (styles[S.sx[it.i]][3] || 20) * 1.5 : name === 'bench' ? 200 : 45;
    for (let q = n.abench[A]; q < n.abench[A + 1]; q++) { const b = n.bench[q], a = n.sfirst[b], z = n.sfirst[b + 1], free = []; let others = 0; for (let i = a; i < z; i++) if (this.sat.get(sheet.name + ':' + i)?.some(v => v[0] < t1 && v[1] > t0 && v[2] !== me)) others++; else free.push(i); if (!free.length || sit.length > free.length && (free.length < 2 || sit.length - free.length > 2 || name === 'stop')) continue; const d = hyp(n.sxz[a * 2] - E[0], n.sxz[a * 2 + 1] - E[1]) * (name === 'bench' ? 0.4 : 1) + others * (z - a > 2 ? 2 : 9) + R('which bench', key, b) * 9; if (d < low) { low = d; best = { b, a, z, free }; } }
    if (!best) return null; const { b, a, z, free } = best, at = [], place = i => { const x = n.sxz[i * 2] + sheet.x, y = n.sxz[i * 2 + 1] + sheet.z, dir = n.sdir[i] / 256 * TAU; return { x: x + Math.sin(dir) * AHEAD, z: y + Math.cos(dir) * AHEAD, dir, move: M.idle, seat: { x, z: y, up: n.sup[i], key: sheet.name + ':' + i } }; };
    // Friends side by side, strangers with a gap where there is one.
    const m = Math.min(sit.length, free.length), side = R('end', key, b) < 0.5; let f0 = 0; if (m < free.length) { const gap = j => { let g = 9; for (let i = a; i < z; i++) if (!free.includes(i)) for (let k = 0; k < m; k++) g = Math.min(g, Math.abs(free[j + k] - i)); return g; }; let top = -1; for (let j = 0; j + m <= free.length; j++) { const v = (free[j + m - 1] - free[j] === m - 1 ? 10 : 0) + gap(j) + (side ? j : 4 - j) * 0.1; if (v > top) { top = v; f0 = j; } } }
    for (let j = 0; j < m; j++) { const k = sit[j], q = place(free[f0 + j]); q.seat.move = sitOf(name, false, P.id[rows[k]], j, m, h); at[k] = q; } const dir = n.sdir[a] / 256 * TAU, s = Math.sin(dir), c = Math.cos(dir); let cx = sheet.x, cz = sheet.z; for (let i = a; i < z; i++) { cx += n.sxz[i * 2] / (z - a); cz += n.sxz[i * 2 + 1] / (z - a); }
    // Whoever has no seat stands in front of the others; children play near by.
    const rest = who.filter(k => !at[k]), m1 = n.afirst[A + 1] - n.afirst[A]; for (const [j, k] of rest.entries()) { const kid = this.kids?.has(P.body[rows[k]]), l = (j - (rest.length - 1) / 2) * 0.7; let x = cx + s * 1.35 + c * l, y = cz + c * 1.35 - s * l; if (kid) for (let i = 0; i < 30; i++) { const e = n.afirst[A] + Math.floor(R('near the bench', key + k, i) * m1), X = n.cxz[e * 2] + sheet.x, Z = n.cxz[e * 2 + 1] + sheet.z, d = hyp(X - cx, Z - cz); if (d > 1.6 && d < 3 + i * 0.4) { x = X; y = Z; break; } } else if (!this.stands(n, A, x - sheet.x, y - sheet.z)) return null; at[k] = { x, z: y, dir: Math.atan2(cx - x, cz - y), move: kid ? M.look : j % 2 ? M.listen : M.chat }; }
    at.fixed = rest.length > 0; return { x: at[0].x - sheet.x, z: at[0].z - sheet.z, at, bench: { x: cx, z: cz, dir, half: hyp(n.sxz[z * 2 - 2] - n.sxz[a * 2], n.sxz[z * 2 - 1] - n.sxz[a * 2 + 1]) / 2 + 0.45 } };
  }
  // At which share of their stops people sit down, and how many times as long as they would stand there. Who comes for a picture but has a quarter of an hour and more for a place that is mostly lawn (the Painted Ladies) sits in the grass for minutes in between.
  restful(n, it, name) { const { S } = it.f; return name === 'photo' && S.sd[it.i] >= 900 && this.green(n, S.sp[it.i]) ? LINGER : [SITS[name][0], 2.5]; }
  green(n, A) { const G = n.greens ??= new Map(); let g = G.get(A); if (g === undefined) { const a = n.afirst[A], b = n.afirst[A + 1]; let soft = 0; if (n.lawn) for (let c = a; c < b; c++) if (n.lawn[c]) soft++; G.set(A, g = b > a && soft > (b - a) * 0.4); } return g; }
  lawn(sheet, it, h, from, t0, t1, count, key, name) {
    const n = sheet.net, { P, S } = it.f, A = S.sp[it.i], a = n.afirst[A], m = n.afirst[A + 1] - a, reach = styles[S.sx[it.i]][3] || 30, view = n.aview[A], vx = n.aat[A * 2], vz = n.aat[A * 2 + 1], rows = this.ids(it), u = (w, j) => R(w, key, S.st[it.i] * 128 + j); if (!m || t1 - t0 < 200) return null; let best = null, top = -Infinity, found = 0;
    for (let j = 0; j < 70 && found < 5; j++) { const c = a + Math.min(m - 1, Math.floor(u('grass', j) * m)), soft = n.lawn[c]; if (!soft) continue; const x = n.cxz[c * 2], z = n.cxz[c * 2 + 1]; if (n.lakes && !this.ashore(n, A, c, x, z)) continue; if (this.gap(x + sheet.x, z + sheet.z, t0, t1) < (j < 40 ? 1.9 : 1.2)) continue; const d = from ? hyp(x - from.x, z - from.z) : 0; if (from && j < 40 && d > reach * 1.5) continue;
      const slope = soft >> 2, face = slope ? (slope - 1) / 32 * TAU : view === VIEW.point || view === VIEW.in ? Math.atan2(vx - x, vz - z) : view === VIEW.out ? Math.atan2(x - vx, z - vz) : u('face', j) * TAU, at = []; form(slope ? 'slope' : 'lawn', count, x + sheet.x, z + sheet.z, face, 1, key, (k, X, Z, dir) => { at[k] = { x: X, z: Z, dir, move: M.idle, seat: { x: X, z: Z, up: LAWN, move: sitOf(name, true, P.id[rows[k]] ?? key, k, count, h) } }; });
      if (count > 1 && at.some(q => !this.stands(n, A, q.x - sheet.x, q.z - sheet.z) || this.busy(q.x, q.z, t0, t1, 0.9))) continue; const v = u('taste', j) * 6 - (view === VIEW.point ? hyp(x - vx, z - vz) * 0.03 : 0) - d * 0.05; found++; if (v > top) { top = v; best = { x, z, at }; } }
    return best;
  }
  // The seats of a party are theirs for that time.
  keep(s, id, t0, t1) { for (const A of s?.at ?? []) { const key = A?.seat?.key; if (key === undefined) continue; const l = (this.sat.get(key) ?? []).filter(q => q[2] !== id); l.push([t0, t1, id]); this.sat.set(key, l); } }
  // Round a bench instead of through it: the corners beside it for a straight line from a to b.
  skirt(b, ax, az, bx, bz) {
    if (!b) return []; const s = Math.sin(b.dir), c = Math.cos(b.dir), F = (x, z) => (x - b.x) * s + (z - b.z) * c, S = (x, z) => (x - b.x) * c - (z - b.z) * s, f0 = F(ax, az), s0 = S(ax, az), f1 = F(bx, bz), s1 = S(bx, bz), wide = b.half + 0.25; let u0 = 0, u1 = 1; for (const [p, d, lo, hi] of [[f0, f1 - f0, -0.55, 0.3], [s0, s1 - s0, -wide, wide]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return []; continue; } const p0 = (lo - p) / d, p1 = (hi - p) / d; u0 = Math.max(u0, Math.min(p0, p1)); u1 = Math.min(u1, Math.max(p0, p1)); } if (u1 - u0 < 0.02) return [];
    const far = Math.abs(f0) > Math.abs(f1) ? s0 : s1, side = (far < -0.1 ? -1 : 1) * (b.half + 0.45), P = [[side, -0.6], [side, 0.45]].map(([l, f]) => [b.x + s * f + c * l, b.z + c * f - s * l]); return f0 < f1 ? P : P.reverse();
  }
  // Is there free ground of this place round a point? The free ground of a place is known as cells; here in squares of 1.2 m.
  stands(n, area, x, z) { return this.cellsOf(n, area).has(Math.floor(x / 1.2) * 65536 + Math.floor(z / 1.2)); }
  cellsOf(n, area) { const S = this.cellSets ??= new Map(), key = n.name + ':' + area; let g = S.get(key); if (!g) { g = new Set(); for (let c = n.afirst[area]; c < n.afirst[area + 1]; c++) g.add(Math.floor(n.cxz[c * 2] / 1.2) * 65536 + Math.floor(n.cxz[c * 2 + 1] / 1.2)); S.set(key, g); if (S.size > 80) S.delete(S.keys().next().value); } return g; }
  // The hops of a stay follow from who and when, so that one can come in at any moment: how long at the spot, then a stroll to the next.
  span(g, h) { const [, lo, hi = 0] = g.style; if (this.waits(g)) { const { S } = g.it.f, i = g.it.i, id = g.who[0].id, first = 15 + 45 * R('looks about', id, S.st[i]); return h === 0 ? first : h === 1 ? Math.max(30, S.sd[i] - first - 170 - 60 * R('comes out', id, S.st[i])) : Infinity; } if (!lo) return Infinity; if (this.goesIn(g, h)) return 200 + 640 * R('looks round', g.who[0].id, g.t0 * 64 + h); const { S } = g.it.f, name = ACT[S.sx[g.it.i]], id = g.who[0].id, rests = (name === 'outing' || name === 'grass' || name === 'beach' || name === 'event' || name === 'sight' || name === 'photo') && R('sits', id * 37 + h, S.st[g.it.i]) <= this.restful(g.sheet.net, g.it, name)[0]; return (lo + (hi - lo) * R('stays there', id, g.t0 * 64 + h)) * (rests ? this.restful(g.sheet.net, g.it, name)[1] : 1); }
  // Whoever strolls along shops goes into one every now and then: about every second stop, never at first or for the last minutes, and only where a shop is open near by. { x, z, at, inside } like a spot.
  goesIn(g, h) { return this.waits(g) ? h === 1 : h > 0 && ACT[g.act] === 'wander' && g.sheet.net.dshut && R('goes in', g.who[0].id, g.t0 * 64 + h) < 0.5; }
  // Whoever has to wait long for a car in the street looks about for a moment (h = 0), goes into a shop, a café or a hotel on the same block that is open or stands at a wall somewhere along it (h = 1), and comes to the curb a minute or two before the car (h = 2).
  waits(g) { const { S } = g.it.f, i = g.it.i; return S.sx[i] === CALL && S.sk[i] === END.area && S.sd[i] > 260 && R('waits indoors', g.who[0].id, S.st[i]) < 0.9; }
  shop(g, h, t) {
    const waits = this.waits(g); if (!this.goesIn(g, h) || g.end - t < (waits ? 180 : 300)) return null; if (waits) return this.room(g, t); const n = g.sheet.net, { x, z } = g.at?.x === g.at?.x && g.at ? g.at : this.home(g, g.who.length) ?? {}, q = (t / 3600 + 4) * 4; if (x === undefined) return null; const L = n.shopList ??= Array.from(n.dshut, (v, d) => v && n.de[d] !== NOWHERE ? d : -1).filter(d => d >= 0); let best = -1, low = 1;
    for (const d of L) { if (q < n.dopen[d] || q > n.dshut[d] - 1) continue; const far = hyp(n.dxz[d * 2] - x, n.dxz[d * 2 + 1] - z); if (far > 90) continue; const v = far / 160 + R('which shop', g.who[0].id * 37 + h, d) * 0.6; if (v < low) { low = v; best = d; } } if (best < 0) return null;
    const X = n.dxz[best * 2], Z = n.dxz[best * 2 + 1], dir = n.ddir[best] / 256 * TAU; return { x: X, z: Z, door: best, inside: true, at: g.who.map(() => ({ x: X + g.sheet.x, z: Z + g.sheet.z, dir, move: M.idle })) };
  }
  // The door of a café, a shop or a hotel on the same block that is open long enough: to wait for a car inside.
  room(g, t) {
    const n = g.sheet.net, s = g.at ?? this.home(g, g.who.length), q = (t / 3600 + 4) * 4; if (!n.wshut || !s) return null; const dry = e => !CROSS(n.kind[e]) && n.kind[e] !== WAY.ROAD, at = n.near(s.x, s.z, 40, dry); if (!at) return null; const L = n.roomList ??= Array.from(n.wshut, (v, d) => v && n.de[d] !== NOWHERE ? d : -1).filter(d => d >= 0), know = n.reached ??= new Map(), near = [];
    for (const d of L) { if (q < n.wopen[d] || q > n.wshut[d] - 1) continue; const far = hyp(n.dxz[d * 2] - s.x, n.dxz[d * 2 + 1] - s.z); if (far < 130) near.push([far / 130 + R('which room', g.who[0].id, d) * 0.5, d]); } near.sort((a, b) => a[0] - b[0]);
    for (const [, d] of near.slice(0, 5)) { const k = at[0] * 65536 + d; if (!know.has(k)) know.set(k, !!n.path(at[0], at[1], n.de[d], n.dt[d] / 255, 200, dry)); if (!know.get(k)) continue; const X = n.dxz[d * 2], Z = n.dxz[d * 2 + 1], dir = n.ddir[d] / 256 * TAU; return { x: X, z: Z, door: d, inside: true, at: g.who.map(() => ({ x: X + g.sheet.x, z: Z + g.sheet.z, dir, move: M.idle })) }; } return null;
  }
  stay(g, t, from) {
    const { it, sheet } = g, style = g.style = it.f.S.squares?.has(it.i) || this.yard(sheet, it) || this.pitch(sheet, it) ? STILL : styles[it.f.S.sx[it.i]]; if (!style) return false; g.t0 = this.t0(it); let h = 0, a = Math.max(t, g.t0); g.start = a; if (a > g.end - 0.3) return false; /* they come too late for it */ if (this.T > a) { while ((style[1] || this.waits(g)) && h < 400) { const s = this.span(g, h) * (1 + 0.15 * (style[3] ?? 0) / 60); if (a + s > this.T) break; a += s; h++; } } g.hop = h; const n = this.ids(it).length, b = Math.min(g.end, Math.max(a + this.span(g, h), this.T > a ? this.T + 12 + 50 * R('goes on', g.who[0].id, g.t0) : 0)) /* after a leap in time nobody gets up at once */, into = this.T > a - 1 && h ? this.shop(g, h, a) : null, last = g.end - b < 40 ? g.end : b; if (into) { g.at = into; g.segs.push({ stand: true, inside: true, t0: a, t1: last, at: into.at, from: [] }); g.t0 = Math.min(a, this.T); return true; } const s = from?.then && h === 0 ? from.then : this.spot(sheet, it, h, h ? this.home(g, n) : null, a, last, n); if (!s) return false; this.keep(s, g.who[0].id, a, last); g.base ??= s; g.at = s; g.segs.push(this.settle(g, s, a, last, true)); g.t0 = Math.min(a, this.T); return true;
  }
  home(g, n) { return g.base ??= this.spot(g.sheet, g.it, 0, null, g.t0, g.t0 + 60, n); }
  settle(g, s, a, b, fresh = false) { const seg = { stand: true, t0: a, t1: b, at: s.at, from: [] }; for (const [k, p] of g.who.entries()) { const A = s.at[k] ??= s.at[0]; if (A.play) continue; this.take(A.seat?.x ?? A.x, A.seat?.z ?? A.z, a, b, g); const known = p.x === p.x && (p.slot >= 0 || p.sent > a - 3), D = s.door, now = Math.max(a, this.T); if (fresh && s.gate) { /* out of the door of the café and round the tables */ if (!known && !(D && this.T < a + 1)) continue; const P = [known ? [p.x, p.z] : [D.x, D.z]]; if (D && hyp(P[0][0] - D.x, P[0][1] - D.z) < 1.5) P.push(D.front); P.push(s.gate, [A.x, A.z]); seg.from[k] = this.route(P, known ? p.sent > now + 9 ? now : Math.max(now, p.sent) : a + k * 0.8, known ? NaN : D.y, A.y, b - 3); continue; } if (fresh && !known) continue; const lx = fresh ? p.x : NaN, lz = fresh ? p.z : NaN; if (lx === lx) { const d = hyp(A.x - lx, A.z - lz); if (d > 0.06 && d < 12) { const t0 = Math.max(a, this.T, p.sent > Math.max(a, this.T) + 9 ? a : p.sent); if (t0 + d / 1.9 > b) s.at[k] = { x: lx, z: lz, dir: p.dir ?? A.dir, move: moveOf(ROLE.wait, p.id, k) }; /* no time left to go there: they stay where they are */ else seg.from[k] = { x: lx, z: lz, t0, t: Math.min(b, t0 + d / 1.05 + 0.1) }; } } } return seg; }
  // Has somebody else been given these places for that time?
  given(g, at, t0, t1) { for (const A of at) { if (!A) continue; const x = A.seat?.x ?? A.x, z = A.seat?.z ?? A.z, i = Math.floor(x / 2), j = Math.floor(z / 2); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of this.busyAt.get((i + a) * 65536 + j + b) ?? []) if (q[4] !== g && q[2] < t1 && q[3] > t0 && hyp(q[0] - x, q[1] - z) < 0.5) return true; } return false; }
  // They stay where they are for longer, and the place stays theirs.
  remain(g, prev, t1) { if (prev.inside) { g.segs.push({ stand: true, inside: true, t0: prev.t1, t1, at: prev.at, from: [] }); return true; } for (const [k] of g.who.entries()) { const A = prev.at[k] ?? prev.at[0]; this.take(A.seat?.x ?? A.x, A.seat?.z ?? A.z, prev.t1, t1, g); } this.keep({ at: prev.at }, g.who[0].id, prev.t0, t1); g.segs.push({ stand: true, t0: prev.t1, t1, at: prev.at, from: [] }); return true; }
  // On to the next spot: a stroll straight across, or along the footways, then a while there.
  hopOn(g, t, tries = 0) {
    const prev = g.segs[g.segs.length - 1]; if (!prev || prev.t1 >= g.end - 1 || t < prev.t1 - 0.02 || g.segs.length > 600) return false; const h = ++g.hop, { it, sheet, style } = g, n = sheet.net, count = this.ids(it).length, home = this.home(g, count), s = this.shop(g, h, prev.t1) ?? this.spot(sheet, it, h, home, prev.t1, prev.t1 + 60, count, Math.min(g.end, prev.t1 + 20 + this.span(g, h))), old = g.at; if (!s) return false; const area = it.f.S.sp[it.i], high = !!n.raised?.has(area), off = prev.inside ? this.outOf(sheet.name + old.door, prev.t1, count, 9)[0] : prev.t1; const pace = style[4] ?? 0.9, d = hyp(s.x - old.x, s.z - old.z); let X, Z, Hh, Y = null, stairs;
    // Each lookout edge is straight and continuous. A nearer path in
    // plan can be at the water below, more than fifty metres down.
    const deck = high && sheet.name === 'E2' && it.f.S.sk[it.i] === END.area && !prev.inside && !s.inside && Gate.lookout(sheet, area);
    if (deck || (d < 7 || this.across(n, it.f.S.sp[it.i], old, s)) && !(n.lakes && n.wet(old.x, old.z, s.x, s.z))
      && !(n.barriers && n.blocked(old.x, old.z, s.x, s.z))) {
      const by = [old.bench, s.bench].flatMap(b => this.skirt(b, old.x + sheet.x, old.z + sheet.z, s.x + sheet.x, s.z + sheet.z)); X = [old.x, ...by.map(q => q[0] - sheet.x), s.x]; Z = [old.z, ...by.map(q => q[1] - sheet.z), s.z]; Hh = X.map(() => 0.05);
    } else {
      const dry = e => !CROSS(n.kind[e]) && n.kind[e] !== WAY.ROAD, p = n.near(old.x, old.z, 60, dry), q = p && n.near(s.x, s.z, 60, e => dry(e) && n.part[e] === n.part[p[0]]), over = (v, o) => { const a = n.at(v[0], v[1]); return n.wet(a[0], a[1], o.x, o.z); }, way = p && q && !(n.lakes && (over(p, old) || over(q, s))) ? n.path(p[0], p[1], q[0], q[1], 400, dry) : null; /* nobody strolls across a street */ if (!way) { const b = Math.min(g.end, prev.t1 + this.span(g, h)); if (tries < 6 && this.given(g, prev.at, prev.t1, b)) return this.hopOn(g, t, tries + 1); return this.remain(g, prev, g.end - b < 40 ? g.end : b); } X = [old.x]; Z = [old.z]; Hh = [0.05]; Y = [high ? n.stands(area, old.x, old.z) : NaN]; for (const [e, a, b] of way) {
        const from = X.length;
        n.each(e, a, b, (x, z, r, l, y) => { if (hyp(x - X[X.length - 1], z - Z[Z.length - 1]) > 0.1) { X.push(x); Z.push(z); Hh.push(r); Y.push(y); } });
        if (n.stairLanes?.has(e)) (stairs ??= []).push([Math.max(1, from - 1), X.length - 1, 0, 0, 0, e]);
      }
      X.push(s.x); Z.push(s.z); Hh.push(0.05); Y.push(high ? n.stands(area, s.x, s.z) : NaN); }
    const w = this.lanes({ X: X.map(v => v + sheet.x), Z: Z.map(v => v + sheet.z), Y: Y ?? X.map(() => NaN), H: Hh, T: [off], wait: X.map(() => 0), first: prev.at, last: s.at }, g.who, g.who[0].id);
    // Only a direct stroll inside one open area can bend freely.
    // Doorways, benches and elevated routes have measured approaches.
    if (!Y && w.n === 2 && !high && !prev.inside && !s.inside && !old.bench && !s.bench &&
        it.f.S.sk[it.i] === END.area && area < n.tarea) w.plaza = area;
    if (stairs) this.stairLanes(w, n, stairs);
    if (sheet.name !== 'E2') { this.fileRight(w); this.easeTurns(w); }
    if (X.length > 2) this.arrange(w, s.at); else this.uncross(prev.at, s.at); for (let i = 1; i < X.length; i++) { this.place(w, w.front, i - 1, OA); this.place(w, w.front, i, OB); w.T.push(w.T[i - 1] + hyp(OB[0] - OA[0], OB[1] - OA[1]) / pace); } this.pace(w, g.who.length); const arrive = Math.max(...w.W.map(q => q[w.n - 1])); if (arrive > g.end - 5 || this.kept?.bars([w], this.T, this.off)) return this.remain(g, prev, g.end); if (off > prev.t1 + 0.05) prev.t1 = off; g.segs.push(w); const b = Math.min(g.end, arrive + this.span(g, h)), z = { stand: true, t0: arrive, t1: g.end - b < 40 ? g.end : b, at: s.at, from: [] }; if (s.inside) z.inside = true; else for (const [k] of g.who.entries()) { const A = s.at[k] ??= s.at[0]; this.take(A.seat?.x ?? A.x, A.seat?.z ?? A.z, z.t0, z.t1, g); } this.keep(s, g.who[0].id, z.t0, z.t1); g.at = s; g.segs.push(z); return true;
  }

  // Who takes which of the new places, so that nobody walks through a friend.
  uncross(A, B) { if (B.fixed) return; const d = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2; for (let r = 0; r < 4; r++) { let any = false; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (A[i] && A[j] && B[i] && B[j] && d(A[i], B[j]) + d(A[j], B[i]) < d(A[i], B[i]) + d(A[j], B[j]) - 0.01) { const q = B[i]; B[i] = B[j]; B[j] = q; any = true; } if (!any) break; } }
  // Is the straight way between two spots of an area free? Free ground is known as cells; every metre of the way must have one near by.
  across(n, area, a, b) {
    const g = this.cellsOf(n, area), d = hyp(b.x - a.x, b.z - a.z), m = Math.ceil(d); for (let i = 1; i < m; i++) { const x = Math.floor((a.x + (b.x - a.x) * i / m) / 1.2), z = Math.floor((a.z + (b.z - a.z) * i / m) / 1.2); if (!g.has(x * 65536 + z)) return false; } return true;
  }

  // ---- questions
  // Where somebody is seen: on the pieces already handed out, with every step aside.
  shown(p, T) { const l = p.trail; if (!l || p.slot < 0) return null; for (let i = l.length - 1; i >= 0; i--) { const q = l[i]; if (q[2] > T + 0.01 && i) continue; const u = clamp((T - q[2]) / (q[5] - q[2] || 1), 0, 1); return { x: q[0] + (q[3] - q[0]) * u, z: q[1] + (q[4] - q[1]) * u }; } return null; }
  near(x, z, r, T = this.T) { const out = []; for (const g of this.parties) for (const p of g.who) { if (p.party !== g) continue; const q = this.shown(p, T) ?? this.mine(g, { ...p }, Math.max(T, g.t0)); if (!q || q.hid) continue; const d = hyp(q.x - x, q.z - z); if (d <= r) out.push({ id: p.id, d, x: q.x, z: q.z, slot: p.slot, body: p.body, act: ACT[g.act], why: g.why, party: g.who.map(m => m.id), until: g.end }); } return out.sort((a, b) => a.d - b.d); }
}
const OA = [0, 0], OB = [0, 0]; Stream.prototype.zero = 0;
export { PIECE, HOUR };
