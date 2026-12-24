// What the people round the camera do in the next seconds. Runs in the helper of the page (near.worker.js) and in Node for the tests; no three.js.
// The files of a sheet say who is in the open when, on which way and in which place (tools/bake/life/page.mjs). From that this makes motion: lanes, the wait for the light that is really shown, one after the other
// through a door, side by side on a wide sidewalk and in single file on a narrow one, a free spot to stand, a stroll to the next. It hands out pieces of motion a few seconds ahead of the clock.
//   const s = new Stream({ reach });  s.addNet(sheet, items);  s.addHour(sheet, hour, items);  s.setLights({ at, d, round, a, b, ahead, from }, clock)
//   s.jump(T)                         everybody goes to where they are at T (seconds after 04:00)
//   s.step(T, x, z)                   → { come: [[slot, id, body, tall, t]], go: [[slot, t]], pieces: [slot, move, x0, z0, y0, t0, x1, z1, y1, t1, dir] …, n }     y: metres above the sea at a door sill, otherwise NaN: the ground
//   s.near(x, z, r, T)                → [{ id, d, x, z, slot, act, why, party, until }], the nearest first
import { roll } from '../../life/rand.js'; import { ACT } from '../../life/acts.js'; import { WAY } from '../../life/way.js'; import { Net, END, VIEW, NONE, NOWHERE, WAIT } from './net.js'; import { M, PIECE, styleOf, form, moveOf } from './styles.js';
export const LEAD = 3.4; const HOUR = 3600, LONG = 25, REACH = 7, hyp = Math.hypot, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, YELLOW = 3.4, CLEAR = 1.2, R = (what, a, b = 0) => roll(7, what, a, b);
const styles = ACT.map(styleOf), CROSS = k => k === WAY.SIGNAL || k === WAY.MARKED || k === WAY.PLAIN;

// One hour of one sheet: columns, and where the turns and companions of each item begin.
export function open(items) {
  const of = n => Object.fromEntries(Object.entries(items.find(i => i.name === n).data).map(([k, v]) => [k, v.array ?? v])), P = of('people'), W = of('walks'), S = of('stays'), run = a => { const o = new Uint32Array(a.length + 1); for (let i = 0; i < a.length; i++) o[i + 1] = o[i] + a[i]; return o; };
  const f = { sheet: items[0].sheet, hour: items[0].hour, P, W, S, cf: run(W.wn), wf: run(W.wm), sf: run(S.sm), wi: 0, si: 0, by: new Map() }; // by: everything somebody takes part in here, stays as -1 - number
  const put = (row, v) => { const id = P.id[row], l = f.by.get(id); if (l === undefined) f.by.set(id, v); else if (typeof l === 'number') f.by.set(id, [l, v]); else l.push(v); }; for (let i = 0; i < W.wt.length; i++) { put(W.ww[i], i); for (let k = f.wf[i]; k < f.wf[i + 1]; k++) put(W.wq[k], i); } for (let i = 0; i < S.st.length; i++) { put(S.sw[i], -1 - i); for (let k = f.sf[i]; k < f.sf[i + 1]; k++) put(S.sq[k], -1 - i); } return f;
}

export class Stream {
  constructor({ reach = 1100, most = 12000 } = {}) { Object.assign(this, { reach, most, R: reach, nets: new Map(), files: new Map(), lit: null, T: 0 }); this.clear(); }
  clear() { this.people = new Map(); this.parties = new Set(); this.begun = new Map(); this.free = []; this.top = 0; this.leaving = []; this.busyAt = new Map(); this.moving = new Map(); this.swept = 0; this.late = []; }
  addNet(name, items) { const n = new Net(items); this.nets.set(name, { name, net: n, x: n.mid[0], z: n.mid[1], lights: new Map(), near: new Map() }); }
  addHour(name, hour, items) { const f = open(items); f.key = name + '/' + hour; f.name = name; this.files.set(f.key, f); if (this.live) this.catchUp(f); }
  drop(name, hour) { if (hour === undefined) { for (const k of [...this.files.keys()]) if (k.startsWith(name + '/')) this.files.delete(k); this.nets.delete(name); for (const g of [...this.parties]) if (g.sheet.name === name) this.end(g, this.T); } else this.files.delete(name + '/' + hour); }
  // The drawn traffic lights: at (x, z), d (direction of the busier street), length of a round and of both slots, seconds walkers go ahead, when the round begins. off: clock of the page minus T.
  setLights(L, off = 0) { this.lit = L; this.off = off; const g = this.lightGrid = new Map(); for (let i = 0; i < L.round.length; i++) { const k = Math.floor(L.at[i * 2] / 40) * 4096 + Math.floor(L.at[i * 2 + 1] / 40), l = g.get(k); if (l) l.push(i); else g.set(k, [i]); } for (const s of this.nets.values()) s.lights.clear(); }

  // ---- items: a walk or a stay of one hour file
  t0(it) { return it.walk ? it.f.W.wt[it.i] : it.f.S.st[it.i]; }
  // Its end. For a walk that is only known once its turns have been read.
  t1(it) { return it.walk ? this.t0(it) + this.lasts(it) : it.f.S.st[it.i] + it.f.S.sd[it.i]; }
  lasts(it) { const w = this.way(it); return w ? Math.max(1, it.free + it.f.W.wl[it.i]) : 1; }
  way(it) {
    if (it.way !== undefined) return it.way; const s = this.nets.get(it.f.name), n = s?.net, { W, cf } = it.f, i = it.i, k = W.wk[i], ka = k >> 1 & 3, kb = k >> 3 & 3; if (!n) return null; const back = k >> 5 & 1, e = ka === END.border ? W.wa[i] >> 1 : ka === END.door ? n.de[W.wa[i]] : n.ae[W.wa[i]], u0 = ka === END.door ? n.dt[W.wa[i]] / 255 : ka === END.area ? n.as[W.wa[i]] / 255 : -1, u1 = kb === END.door ? n.dt[W.wb[i]] / 255 : kb === END.area ? n.as[W.wb[i]] / 255 : -1;
    const way = e === NOWHERE ? null : n.read(e * 2 + back, u0, W.wc, cf[i], cf[i + 1], u1); it.free = way ? way.reduce((q, [a, b, c]) => q + n.time(a, b, c), 0) : 0; return it.way = way;
  }
  key(it) { const { P, W, S } = it.f; return (it.walk ? P.id[W.ww[it.i]] * 2 : P.id[S.sw[it.i]] * 2 + 1) * 131072 + this.t0(it); }
  ids(it) { const { P, W, S, wf, sf } = it.f, o = []; if (it.walk) { o.push(W.ww[it.i]); for (let k = wf[it.i]; k < wf[it.i + 1]; k++) o.push(W.wq[k]); } else { o.push(S.sw[it.i]); for (let k = sf[it.i]; k < sf[it.i + 1]; k++) o.push(S.sq[k]); } return o; } // rows of the hour's people, the leader first
  // What this person does next in the open: the first item of theirs in all files that begins at t or later and has not begun.
  after(id, t, until) { let best = null, low = until; for (const f of this.files.values()) { const l = f.by.get(id); if (l === undefined) continue; for (const v of typeof l === 'number' ? [l] : l) { const walk = v >= 0, i = walk ? v : -1 - v, a = walk ? f.W.wt[i] : f.S.st[i]; if (a < t || a >= low) continue; const it = { f, i, walk }; if (this.begun.has(this.key(it))) continue; low = a; best = it; } } return best; }

  // ---- the clock
  // Whoever is on the page goes, the others come; numbers on the page are used again only after a while.
  jump(T) { const used = [...this.people.values()].filter(p => p.slot >= 0).map(p => p.slot), { top, free, leaving } = this; this.clear(); this.top = top; this.free = free; this.leaving = [...leaving.map(q => [q[0], T]), ...used.map(s => [s, T])]; this.left = used; this.T = T; this.minute = Math.floor(T / 60); this.live = true; for (const f of this.files.values()) this.catchUp(f); }
  // A file has come while the clock runs: whoever is out now is there at once.
  catchUp(f) { const T = this.T; for (const walk of [true, false]) { const A = walk ? f.W.wt : f.S.st; for (let i = 0; i < A.length && A[i] <= T; i++) { const it = { f, i, walk }; if (this.begun.has(this.key(it))) continue; if (walk ? A[i] < T - 7200 : A[i] + f.S.sd[i] <= T) continue; if (this.t1(it) <= T) { if (walk) this.begun.set(this.key(it), this.t1(it)); continue; } this.begin(it, A[i], null); } if (walk) f.wi = 0; else f.si = 0; } }
  step(T, x, z) {
    this.T = T; this.x = x; this.z = z; const out = this.out = { come: [], go: [], n: 0, pieces: this.buffer ??= new Float32Array(PIECE * 4096) }, ahead = T + LEAD; if (!this.live) return out; if (this.left?.length) { for (const s of this.left) out.go.push([s, T]); this.left = null; }
    while (this.leaving.length && this.leaving[0][1] < T - 1.5) this.free.push(this.leaving.shift()[0]);
    for (const f of this.files.values()) { const W = f.W.wt, S = f.S.st; while (f.wi < W.length && W[f.wi] <= ahead) this.due({ f, i: f.wi++, walk: true }); while (f.si < S.length && S[f.si] <= ahead) this.due({ f, i: f.si++, walk: false }); }
    if (this.late.length) { const l = this.late; this.late = []; for (const it of l) this.due(it); }
    let seen = 0; for (const g of this.parties) this.emit(g, T, ahead); for (const p of this.people.values()) if (p.slot >= 0) seen++; if (T - this.swept > 2) { this.swept = T; for (const [k, l] of this.moving) { const m = l.filter(q => q[5] > T - 0.5); if (!m.length) this.moving.delete(k); else if (m.length < l.length) this.moving.set(k, m); } } this.seen = seen; if (seen > this.most) this.R = Math.max(250, this.R * 0.97); else if (seen < this.most * 0.85 && this.R < this.reach) this.R = Math.min(this.reach, this.R * 1.02);
    if (Math.floor(T / 60) !== this.minute) { this.minute = Math.floor(T / 60); this.tidy(T); } return out;
  }
  tidy(T) { for (const [k, t] of this.begun) if (t < T - 5400) this.begun.delete(k); for (const [k, l] of this.busyAt) { const m = l.filter(q => q[3] > T - 1); if (m.length) this.busyAt.set(k, m); else this.busyAt.delete(k); } }
  // An item whose time has come. Whoever is still under way to it begins it on arrival (next()).
  due(it) {
    const key = this.key(it); if (this.begun.has(key)) return; const t = this.t0(it); if (!it.walk && t + it.f.S.sd[it.i] < this.T) return; for (const row of this.ids(it)) { const p = this.people.get(it.f.P.id[row]), g = p?.party; if (g && g.until > t + 0.5 && t > this.T - 120) { this.late.push(it); return; } } this.begin(it, t, null);
  }
  begin(it, t, from) {
    this.begun.set(this.key(it), this.t1(it)); const { P } = it.f, rows = this.ids(it), who = []; for (const row of rows) { if (P.tall[row] === 0) continue; const id = P.id[row]; let p = this.people.get(id); if (!p) this.people.set(id, p = { id, body: P.body[row], tall: P.tall[row], slot: -1, sent: -1, party: null, k: 0, q: 0, x: NaN, z: NaN }); who.push(p); } if (!who.length) return null; const sheet = this.nets.get(it.f.name); if (!sheet) return null;
    const act = it.walk ? it.f.W.wx[it.i] : it.f.S.sx[it.i], g = { it, sheet, who, segs: [], act, why: it.walk ? it.f.W.wy[it.i] : it.f.S.sy[it.i], t0: t, until: this.t1(it), end: this.t1(it), hop: 0, base: null }; if (it.walk) { if (!this.walk(g, t, from)) { return null; } } else if (!this.stay(g, t, from)) return null;
    for (const [k, p] of who.entries()) { if (p.party) this.leave(p); p.party = g; p.k = k; p.q = 0; const s = g.segs[0]; if (p.slot >= 0 && s) { /* too far from where they were last seen: they go there and come here */ const A = s.stand ? s.at[k] ?? s.at[0] : { x: s.X[0], z: s.Z[0] }; if (!(p.x === p.x) || hyp(A.x - p.x, A.z - p.z) >= 12) { this.out?.go.push([p.slot, this.T]); this.leaving.push([p.slot, this.T]); p.slot = -1; p.sent = -1; p.x = NaN; } } } g.left = who.length; this.parties.add(g); return g;
  }
  leave(p) { const g = p.party; p.party = null; if (g && --g.left <= 0) this.parties.delete(g); }
  end(g, t) { for (const p of [...g.who]) if (p.party === g) this.gone(p, t); this.parties.delete(g); }
  gone(p, t) { this.leave(p); if (p.slot >= 0) { this.out?.go.push([p.slot, t]); this.leaving.push([p.slot, t]); p.slot = -1; } this.people.delete(p.id); }

  // ---- handing out motion
  push(slot, move, x0, z0, y0, t0, x1, z1, y1, t1, dir) { const o = this.out; let a = o.pieces; const i = o.n * PIECE; if (i + PIECE > a.length) { const b = new Float32Array(a.length * 2); b.set(a); a = o.pieces = this.buffer = b; } a[i] = slot; a[i + 1] = move; a[i + 2] = x0; a[i + 3] = z0; a[i + 4] = y0; a[i + 5] = t0 - this.zero; a[i + 6] = x1; a[i + 7] = z1; a[i + 8] = y1; a[i + 9] = t1 - this.zero; a[i + 10] = dir; o.n++; }
  emit(g, T, ahead) {
    for (const p of g.who) {
      if (p.party !== g) continue; if (p.slot >= 0 && p.x === p.x && hyp(p.x - this.x, p.z - this.z) > this.R + 90) { this.out.go.push([p.slot, T]); this.leaving.push([p.slot, T]); p.slot = -1; p.sent = -1; p.x = NaN; continue; } let t = Math.max(p.sent, T, g.t0); if (t >= ahead) continue; const X = this.mine(g, p, t); if (!X) { this.next(g, p, Math.max(T, g.until)); continue; }
      const d = hyp(X.x - this.x, X.z - this.z); if (p.slot >= 0 && p.sent > 0 && t > p.sent + 0.03 && p.x === p.x) { this.push(p.slot, M.idle, p.x, p.z, NaN, p.sent, p.x, p.z, NaN, t, p.dir ?? 0); p.sent = t; } if (p.slot < 0) { if (d > this.R || X.soon) { p.sent = -1; continue; } p.slot = this.free.pop() ?? this.top++; this.out.come.push([p.slot, p.id, p.body, p.tall, Math.max(t, T)]); } else if (d > this.R + 80) { this.out.go.push([p.slot, T]); this.leaving.push([p.slot, T]); p.slot = -1; p.sent = -1; continue; }
      let guard = 0, q = X; while (t < ahead && q && guard++ < 40) { const e = q.until, s = e - t, seg = g.segs[p.q]; if (q.move === M.walk && !seg.stand && p.slot >= 0 && p.x === p.x && Math.abs(p.sent - t) < 0.05) this.dodge(g, p, q, seg); else if (!seg.stand && p.slot >= 0 && p.x === p.x && hyp(q.x - p.x, q.z - p.z) < 1.2) { q.x = q.x1 = p.x; q.z = q.z1 = p.z; } if (q.move === M.walk) this.goes(q.x, q.z, t, q.x1, q.z1, e, g); if (s > 0.02) { this.push(p.slot, q.move, q.x, q.z, q.y, t, q.x1, q.z1, q.y1, e, q.dir); const l = p.trail ??= []; while (l.length && l[0][5] < T - 0.3) l.shift(); l.push([q.x, q.z, t, q.x1, q.z1, e]); } p.x = q.x1; p.z = q.z1; p.dir = q.dir; t = e; p.sent = t; if (t < ahead) { q = this.mine(g, p, t); if (!q) { this.next(g, p, t); break; } } }
    }
  }
  // Where a member of a party is at t and where the piece of motion that begins there leads: { x, z, y, x1, z1, y1, until, move, dir }, or null when the party has nothing more for them.
  mine(g, p, t) {
    for (;;) {
      let s = g.segs[p.q]; if (!s && !g.it.walk && this.hopOn(g, t)) s = g.segs[p.q]; if (!s) return null; const k = p.k, o = this.o ??= {}; o.soon = false;
      if (s.stand) { const A = s.at[k] ?? s.at[0]; if (t >= s.t1 - 0.01) { p.q++; continue; } const F = s.from?.[k]; if (F && t < F.t) { const u = clamp((t - s.t0) / (F.t - s.t0), 0, 1); o.x = F.x + (A.x - F.x) * u; o.z = F.z + (A.z - F.z) * u; o.x1 = A.x; o.z1 = A.z; o.y = o.y1 = NaN; o.until = F.t; o.move = M.walk; o.dir = Math.atan2(A.x - F.x, A.z - F.z); return o; } o.x = o.x1 = A.x; o.z = o.z1 = A.z; o.y = o.y1 = NaN; o.until = Math.min(s.t1, t + LONG); o.move = A.move; o.dir = A.dir; return o; }
      const n = s.n; let i = s.i[k] ?? 0; while (i < n - 1 && this.when(s, k, i + 1) <= t + 0.005) i++; s.i[k] = i; if (i >= n - 1) { p.q++; continue; } if (!i && t < this.when(s, k, 0) - 0.03) { const A = this.place(s, k, 0, OA); o.x = o.x1 = A[0]; o.z = o.z1 = A[1]; o.y = o.y1 = NaN; o.until = this.when(s, k, 0); o.move = M.idle; o.dir = p.dir ?? this.ahead(s, 0); o.soon = true; return o; }
      const a = this.when(s, k, i), b = this.when(s, k, i + 1), A = this.place(s, k, i, OA), B = this.place(s, k, i + 1, OB), u = clamp((t - a) / (b - a || 1), 0, 1), len = hyp(B[0] - A[0], B[1] - A[1]), still = len < 0.12 && b - a > 0.4 || s.wait[i + 1] && len < 0.4; let v = 1; if (!still && len * (1 - u) > REACH) v = u + REACH / len; if (still && (b - t) > LONG) v = u + LONG / (b - a);
      o.x = A[0] + (B[0] - A[0]) * u; o.z = A[1] + (B[1] - A[1]) * u; o.x1 = A[0] + (B[0] - A[0]) * v; o.z1 = A[1] + (B[1] - A[1]) * v; const ya = s.Y[i], yb = s.Y[i + 1]; o.y = ya === ya || yb === yb ? this.rise(ya, yb, u) : NaN; o.y1 = ya === ya || yb === yb ? this.rise(ya, yb, v) : NaN; o.until = v < 1 ? a + (b - a) * v : b; o.move = still ? M.look : M.walk; const D = this.ahead(s, i); o.dir = still ? D : Math.atan2(B[0] - A[0], B[1] - A[1]); return o;
    }
  }
  // Heights near a door: the sill is known, the other end is ground. The page puts the ground in where it reads a height below -9000: share of the way up to the sill hidden in the number.
  rise(a, b, u) { if (a === a && b === b) return a + (b - a) * u; const sill = a === a ? a : b, w = a === a ? 1 - u : u; return w <= 0.001 ? NaN : w >= 0.999 ? sill : -10000 - Math.round(w * 999) * 1000 - (sill + 100); }
  ahead(s, i) { for (let k = i; k < s.n - 1; k++) { const dx = s.X[k + 1] - s.X[k], dz = s.Z[k + 1] - s.Z[k]; if (dx * dx + dz * dz > 0.04) return Math.atan2(dx, dz); } for (let k = i; k > 0; k--) { const dx = s.X[k] - s.X[k - 1], dz = s.Z[k] - s.Z[k - 1]; if (dx * dx + dz * dz > 0.04) return Math.atan2(dx, dz); } return 0; }
  // When member k passes corner i of a walk, and where: rows walk one behind the other, and through a door they go one by one. Nobody runs to keep their row.
  when(s, k, i) { return (s.W[k] ?? s.T)[i]; }
  pace(s, count) {
    s.W = [s.T]; const n = s.n, ends = s.D[n - 1]; for (let k = 1; k < count; k++) { const w = s.W[k] = new Float64Array(n), own = s.first?.[k]; for (let i = 0; i < n; i++) {
      const row = Math.floor(k / s.C[i]), want = s.T[i] + (i || !own ? row * (s.wait[i] ? 0.45 : 0.72) : 0) + (s.inA ? k * 0.85 * Math.max(0, 1 - s.D[i] / 12) : 0) + (s.inB ? k * 0.7 * Math.max(0, 1 - (ends - s.D[i]) / 10) : 0); if (!i) { w[0] = want; continue; }
      this.place(s, k, i - 1, OA); this.place(s, k, i, OB); const d = hyp(OB[0] - OA[0], OB[1] - OA[1]), dt = s.T[i] - s.T[i - 1], v = dt > 0.05 ? Math.min(2.4, Math.max(1.3, 1.3 * hyp(s.X[i] - s.X[i - 1], s.Z[i] - s.Z[i - 1]) / dt)) : 1.6; w[i] = Math.max(want, w[i - 1] + d / v); } }
  }
  // Around others: a step aside from those who come or stand in the way, and back again. p.d: metres to the right of the lane of their own.
  dodge(g, p, q, s) {
    const dx = q.x1 - q.x, dz = q.z1 - q.z, l = hyp(dx, dz), i = s.i?.[p.k] ?? 0, had = p.d ?? 0, sx = p.x, sz = p.z; q.x = sx; q.z = sz; const end = i >= s.n - 2 && q.until >= this.when(s, p.k, s.n - 1) - 0.01; if (l < 0.3) { if (end) p.d = p.ox = p.oz = 0; q.x1 += p.ox ?? 0; q.z1 += p.oz ?? 0; return; } const nx = -dz / l, nz = dx / l, t0 = p.sent, t1 = q.until; let best = 0, low = Infinity; if (!s.wait[i + 1] && !s.wait[i + 2] && !end) {
      const w = (Math.min(s.C[i] || 1, g.who.length) - 1) * 0.33, h = s.H[i + 1] < 0.06 ? 0.8 : s.H[i + 1], L = s.L[i + 1] ?? 0, right = Math.max(0.3 - L, h - L - w + 0.1), left = Math.max(0.3 + L, h + L - w + 0.1), most = 0.22 + 0.2 * l, near = this.around(sx, sz, q.x1, q.z1, t0, t1, g);
      for (const c of [0, had, had * 0.5, had + 0.3, had - 0.3, had + 0.6, had - 0.6, 0.5, -0.5]) {
        if (Math.abs(c - had) > most || c > right || c < -left) continue; const ex = q.x1 + nx * c, ez = q.z1 + nz * c; let v = Math.abs(c) * 0.5 + Math.abs(c - had) * 0.3; for (const o of near) {
          const a = Math.max(t0, o[2]), b = Math.min(t1, o[5]); if (b <= a) continue; const u = (a - t0) / (t1 - t0), ue = (b - t0) / (t1 - t0), all = o[5] - o[2] || 1, f = (a - o[2]) / all, fe = (b - o[2]) / all, ax = sx + (ex - sx) * u - o[0] - (o[3] - o[0]) * f, az = sz + (ez - sz) * u - o[1] - (o[4] - o[1]) * f, bx = sx + (ex - sx) * ue - o[0] - (o[3] - o[0]) * fe - ax, bz = sz + (ez - sz) * ue - o[1] - (o[4] - o[1]) * fe - az;
          const m = bx * bx + bz * bz, k = m > 1e-6 ? clamp(-(ax * bx + az * bz) / m, 0, 1) : 0, d = hyp(ax + bx * k, az + bz * k); if (d < 0.62) v += (0.62 - d) * 6; }
        if (v < low) { low = v; best = c; } if (v === 0) break; }
      if (low === Infinity) best = clamp(had, -left, right) * 0.5; }
    p.d = best; p.ox = nx * best; p.oz = nz * best; q.x1 += nx * best; q.z1 += nz * best; q.dir = Math.atan2(q.x1 - sx, q.z1 - sz);
  }
  // Everybody else's motion near a line, as [x0, z0, t0, x1, z1, t1].
  around(x0, z0, x1, z1, t0, t1, g) {
    const out = [], seen = new Set(), n = Math.max(1, Math.ceil(hyp(x1 - x0, z1 - z0) / 2)); for (let i = 0; i <= n; i++) { const a = Math.floor((x0 + (x1 - x0) * i / n) / 2), b = Math.floor((z0 + (z1 - z0) * i / n) / 2); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const key = (a + u) * 65536 + b + v; if (seen.has(key)) continue; seen.add(key); for (const q of this.moving.get(key) ?? []) if (q[5] > t0 && q[2] < t1 && q[6] !== g) out.push(q); for (const q of this.busyAt.get(key) ?? []) if (q[2] < t1 && q[3] > t0 && q[4] !== g) out.push([q[0], q[1], q[2], q[0], q[1], q[3]]); } } return out;
  }
  goes(x0, z0, t0, x1, z1, t1, g) { const q = [x0, z0, t0, x1, z1, t1, g], n = Math.max(1, Math.ceil(hyp(x1 - x0, z1 - z0) / 2)); let last = NaN; for (let i = 0; i <= n; i++) { const key = Math.floor((x0 + (x1 - x0) * i / n) / 2) * 65536 + Math.floor((z0 + (z1 - z0) * i / n) / 2); if (key === last) continue; last = key; const l = this.moving.get(key); if (l) l.push(q); else this.moving.set(key, [q]); } }
  place(s, k, i, o) { const own = i === 0 ? s.first?.[k] : i === s.n - 1 ? s.last?.[k] : null; if (own) { o[0] = own.x; o[1] = own.z; return o; } const c = s.C[i], n = s.who, back = s.B[i], row = Math.floor(k / c), in2 = Math.min(c, n - row * c), side = s.L[i] + (k % c - (in2 - 1) / 2) * 0.66; o[0] = s.X[i] + s.NX[i] * side - s.NZ[i] * back; o[1] = s.Z[i] + s.NZ[i] * side + s.NX[i] * back; return o; }
  // Somebody's party has nothing more to do: on to the next item, or out of sight.
  next(g, p, t) {
    const lead = p.k === 0 || !g.who[0].party || g.who[0].party !== g, it = lead ? this.after(p.id, g.end - 5, Math.max(g.end, t) + (g.crosses ? 90 : LEAD + 2)) : null; if (it) { const b = this.begin(it, g.crosses && it.walk ? t : Math.max(t, Math.min(this.t0(it), t + LEAD)), g); if (b) { if (p.party === g) this.gone(p, t); else this.emit(b, this.T, this.T + LEAD); return; } }
    if (!lead && g.who[0].party === g && t < this.T + LEAD) { p.sent = Math.max(p.sent, t); if (t < g.until + 30) return; } this.gone(p, t);
  }

  // ---- ways
  light(s, e) {
    let q = s.lights.get(e); if (q !== undefined) return q; q = null; const L = this.lit; if (L) { const n = s.net, c = n.at(e, 0.5), x = c[0] + s.x, z = c[1] + s.z; let low = 30; const i = Math.floor(x / 40), j = Math.floor(z / 40); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of this.lightGrid.get((i + a) * 4096 + j + b) ?? []) { const d = hyp(L.at[k * 2] - x, L.at[k * 2 + 1] - z); if (d < low) { low = d; const A = n.at(e, 0), ax = A[0], az = A[1], B = n.at(e, 1), l = hyp(B[0] - ax, B[1] - az) || 1; q = { no: k, street: Math.abs(((B[0] - ax) * L.d[k * 2] + (B[1] - az) * L.d[k * 2 + 1]) / l) > 0.7 ? 0 : 1 }; } } } s.lights.set(e, q); return q;
  }
  // Seconds to wait at a light until one may set out: while it says walk, or while the countdown leaves enough time.
  red(q, t, need) { const L = this.lit, k = q.no, round = L.round[k], a = L.a[k], b = L.b[k], u = (((t + this.off - L.from[k]) % round) + round) % round, own = q.street ? u - a : u, stop = (q.street ? b : a) - YELLOW - CLEAR; return own >= 0 && own <= stop - need ? 0 : own < 0 ? -own : round - own; }
  // Turns a way into corners with times. from: the party they come from, so that nobody jumps.
  walk(g, t, from) {
    const { it, sheet, who } = g, n = sheet.net, { W } = it.f, i = it.i, k = W.wk[i], ka = k >> 1 & 3, kb = k >> 3 & 3, lead = who[0], id = lead.id, run = k & 1, base = this.way(it); if (!base) return false; let way = base; this.g = g; g.crosses = kb === END.border;
    const here = lead.x === lead.x && lead.sent >= t - 6 ? [lead.x - sheet.x, lead.z - sheet.z] : null, nets = this.t0(it), hours = g.end;
    // From where they stand in the open, and to where they are going to stand.
    let start = ka === END.door ? [n.dxz[W.wa[i] * 2], n.dxz[W.wa[i] * 2 + 1], this.sill(n, W.wa[i])] : null, stop = kb === END.door ? [n.dxz[W.wb[i] * 2], n.dxz[W.wb[i] * 2 + 1], this.sill(n, W.wb[i])] : null;
    if (ka === END.area) { const c = here ?? this.cell(n, W.wa[i], R('leaves', id, nets)); start = [c[0], c[1], NaN]; way = this.detour(n, way, c, true); } else if (here && from && (!start || hyp(here[0] - start[0], here[1] - start[1]) < 30)) start = [here[0], here[1], NaN];
    if (kb === END.area) { const nx = this.after(id, hours - 6, hours + 6); let c = null; if (nx && !nx.walk && nx.f.name === it.f.name && nx.f.S.sk[nx.i] === END.area && nx.f.S.sp[nx.i] === W.wb[i]) { const s = this.spot(sheet, nx, 0, null, hours, hours + 300, this.ids(nx).length); if (s) { g.then = s; c = [s.x, s.z]; } } c ??= this.cell(n, W.wb[i], R('arrives', id, nets)); stop = [c[0], c[1], NaN]; way = this.detour(n, way, c, false); }
    // Cut the first and last metres short, so that they turn into the way instead of walking up to its middle.
    way = way.filter(([e, a, b], j, l) => l.length === 1 || Math.abs(a - b) * n.len[e] > 0.05); if (!way.length) way = base.slice(0, 1); way = way.map(q => [...q]); const trim = (q, first) => { const [e, u0, u1] = q, L = n.len[e] || 1, d = Math.min(1.3, L * Math.abs(u1 - u0) / 3) / L * Math.sign(u1 - u0); if (first) q[1] = u0 + d; else q[2] = u1 - d; }; if (start) trim(way[0], true); if (stop) trim(way[way.length - 1], false);
    const s = { X: [], Z: [], Y: [], H: [], T: [], V: [], wait: [], inA: ka === END.door && !(here && from), inB: kb === END.door }, add = (x, z, y, h, wait = 0) => { const m = s.X.length - 1; if (m >= 0 && !wait && y !== y && hyp(s.X[m] - x, s.Z[m] - z) < 0.04) { s.H[m] = Math.min(s.H[m], h); return; } s.X.push(x); s.Z.push(z); s.Y.push(y); s.H.push(h); s.T.push(0); s.wait.push(wait); }; const legs = []; // legs: [first corner, last corner, natural speed, seconds the net allows for waiting, kind, edge]
    if (start) add(start[0], start[1], start[2], 0.05); else { const c = n.at(way[0][0], way[0][1]); add(c[0], c[1], NaN, c[2]); }
    for (const [e, u0, u1] of way) { const kind = n.kind[e], a = s.X.length - 1, w = (WAIT[kind] ?? 0) * Math.abs(u1 - u0), l = n.len[e] * Math.abs(u1 - u0); if (CROSS(kind)) { const c = n.at(e, u0); if (a > 0 || start) { add(c[0], c[1], NaN, c[2]); } add(c[0], c[1], NaN, c[2], 1); } n.each(e, u0, u1, (x, z, h) => add(x, z, NaN, h)); legs.push([a, s.X.length - 1, l / Math.max(l / 2.6, n.time(e, u0, u1) - w, 0.05), w, kind, e]); }
    if (stop) { const a = s.X.length - 1; add(stop[0], stop[1], stop[2], 0.05); legs.push([a, s.X.length - 1, 1.2, 0, -1, -1]); } if (s.X.length < 2) return false;
    s.X = s.X.map(v => v + sheet.x); s.Z = s.Z.map(v => v + sheet.z); s.first = who.map(p => p.x === p.x && p.sent >= t - 6 && hyp(p.x - s.X[0], p.z - s.Z[0]) < 12 ? { x: p.x, z: p.z } : null); if (g.then) s.last = g.then.at; this.lanes(s, who, id);
    // Time: the pace of this walk, a little faster or slower to be there when they should, and the wait for the light that is really shown.
    const long = (a, b) => { let d = 0; for (let j = a + 1; j <= b; j++) { this.place(s, 0, j - 1, OA); this.place(s, 0, j, OB); d += hyp(OB[0] - OA[0], OB[1] - OA[1]); } return d; }; let left = 0, hold = 0, now = t; for (const l of legs) { l.push(long(l[0], l[1])); left += l[6] / l[2]; hold += l[3]; }
    const own = clamp((hours - nets - hold) / Math.max(1, left), run ? 0.3 : 0.68, 1.6), top = run ? 4.8 : 1.9; g.pace = own; s.T[0] = t;
    for (const [a, b, v, w, kind, e] of legs) {
      const f = clamp((hours - now - hold) / Math.max(1, left), own * 0.92, own * 1.15), speed = Math.min(top, v / f); let j = a; const nat = long(a, b) / v; if (CROSS(kind)) { let at = a + 1; while (at < b && !s.wait[at]) at++; if (s.wait[at]) {
        for (let q = a + 1; q < at; q++) { now += long(q - 1, q) / speed; s.T[q] = now; s.V[q] = speed; } const q = kind === WAY.SIGNAL ? this.light(sheet, e) : null, need = Math.min(long(at, b) / speed, 16), red = q ? this.red(q, now, need) : 0, wt = q ? (red > 0.01 ? red + 0.3 + 1.2 * R('sets out', id, e) : 0) : kind === WAY.SIGNAL ? 12 * R('waits', id, e) : kind === WAY.MARKED ? 1.4 * R('looks', id, e) : 2.6 * R('looks', id, e); const go = now + (wt > 0.35 ? wt : 0); if (wt > 0.8) { let q = this.curb(s, at, who.length, now, go, id); for (; q < at; q++) if (q) s.T[q] = s.T[q - 1] + long(q - 1, q) / (s.V[q] || speed); now = s.T[at - 1]; } now = Math.max(go, now + (wt > 0.8 ? 0.2 : 0)); s.T[at] = now; j = at; } }
      for (let q = j + 1; q <= b; q++) { this.place(s, 0, q - 1, OA); this.place(s, 0, q, OB); now += hyp(OB[0] - OA[0], OB[1] - OA[1]) / speed; s.T[q] = now; s.V[q] = speed; } left -= nat; hold -= w;
    }
    this.pace(s, who.length); g.segs.push(s); g.until = now; return true;
  }
  // A free spot at the curb for those who wait there from a to b: beside the others, otherwise behind them.
  curb(s, i, count, a, b, id) {
    const w = (Math.min(s.C[i], count) - 1) * 0.33, room = Math.max(0.15, s.H[i] - w - 0.05); for (let j = 0; j < 18; j++) { const back = Math.floor(j / 3) * 0.6 + 0.15 * R('behind', id, j); s.L[i] = s.L[i - 1] = room * (R('curb', id, i * 32 + j) * 2 - 1); s.B[i] = s.B[i - 1] = back; let free = true; for (let k = 0; k < count && free; k++) { this.place(s, k, i, OA); if (this.busy(OA[0], OA[1], a, b, 0.52)) free = false; } if (free) break; }
    for (let k = 0; k < count; k++) { this.place(s, k, i, OA); this.take(OA[0], OA[1], a, b, this.g); } const back = s.B[i]; let j = i - 2; for (; j > 0 && s.D[i] - s.D[j] < back; j--) s.B[j] = back - (s.D[i] - s.D[j]); return j + 1;
  }
  sill(n, d) { return n.dy[d] === NONE ? NaN : n.dy[d] / 50; }
  // Side offsets: to the right of the middle, two abreast where there is room for it.
  lanes(s, who, id) {
    const n = s.n = s.X.length, count = s.who = who.length, u = R('lane', id), NX = s.NX = new Float32Array(n), NZ = s.NZ = new Float32Array(n), L = s.L = new Float32Array(n), C = s.C = new Uint8Array(n), D = s.D = new Float32Array(n); s.B = new Float32Array(n); s.i = []; for (let i = 1; i < n; i++) D[i] = D[i - 1] + hyp(s.X[i] - s.X[i - 1], s.Z[i] - s.Z[i - 1]);
    let px = 0, pz = 0; for (let i = 0; i < n; i++) { let ax = 0, az = 0, bx = 0, bz = 0; for (let j = i; j > 0; j--) { ax = s.X[i] - s.X[j - 1]; az = s.Z[i] - s.Z[j - 1]; if (ax * ax + az * az > 0.01) break; } for (let j = i; j < n - 1; j++) { bx = s.X[j + 1] - s.X[i]; bz = s.Z[j + 1] - s.Z[i]; if (bx * bx + bz * bz > 0.01) break; } const la = hyp(ax, az), lb = hyp(bx, bz); let dx = (la ? ax / la : 0) + (lb ? bx / lb : 0), dz = (la ? az / la : 0) + (lb ? bz / lb : 0), l = hyp(dx, dz); if (l < 0.2) { dx = lb ? bx / lb : la ? ax / la : px; dz = lb ? bz / lb : la ? az / la : pz; l = 1; } NX[i] = -dz / l; NZ[i] = dx / l; px = dx / l; pz = dz / l; if (i && D[i] === D[i - 1]) { NX[i] = NX[i - 1]; NZ[i] = NZ[i - 1]; } }
    const wide = i => count > 1 && s.H[i] >= 0.62 ? count > 2 && s.H[i] >= 1.5 && R('abreast', id) < 0.5 ? 3 : 2 : 1; for (let i = 0; i < n; i++) C[i] = s.H[i] < 0.06 ? 0 : wide(i); for (let i = 0; i < n; i++) if (!C[i]) C[i] = C[i ? i - 1 : 1] || C[Math.min(n - 1, i + 1)] || 1; for (let i = 0; i < n; i++) for (let j = i + 1; j < n && D[j] - D[i] < 9; j++) if (C[j] < C[i]) { C[i] = C[j]; break; } for (let i = n - 1; i >= 0; i--) for (let j = i - 1; j >= 0 && D[i] - D[j] < 9; j--) if (C[j] < C[i]) { C[i] = C[j]; break; }
    for (let i = 1; i < n; i++) if (D[i] === D[i - 1]) C[i] = C[i - 1] = Math.min(C[i], C[i - 1]); for (let i = 0; i < n; i++) { const w = (Math.min(C[i], count) - 1) * 0.33, h = Math.max(0, s.H[i] - w - 0.02); L[i] = s.wait[i] || s.wait[i + 1] ? h * (R('curb', id, Math.round(s.X[i])) * 1.7 - 0.85) : s.H[i] < 0.06 ? 0 : h * (0.28 + 0.5 * u); } for (let i = 1; i < n; i++) if (D[i] === D[i - 1]) L[i] = L[i - 1]; return s;
  }
  // The way between a point in the open and the next corner but one of a way.
  detour(n, way, c, first) {
    const P = n.part, own = P[way[0][0]], q = n.near(c[0], c[1], 60, e => P[e] === own && n.kind[e] !== WAY.SIGNAL && n.kind[e] !== WAY.MARKED && n.kind[e] !== WAY.PLAIN); if (!q) return way; const j = first ? Math.min(2, way.length - 1) : Math.max(0, way.length - 3), g = way[j], p = first ? n.path(q[0], q[1], g[0], g[2]) : n.path(g[0], g[1], q[0], q[1]); if (!p) return way; return first ? [...p, ...way.slice(j + 1)] : [...way.slice(0, j), ...p];
  }

  // ---- staying in one place
  cell(n, area, u) { const a = n.afirst[area], b = n.afirst[area + 1]; if (b <= a) return [n.aat[area * 2], n.aat[area * 2 + 1]]; const c = a + Math.min(b - a - 1, Math.floor(u * (b - a))); return [n.cxz[c * 2], n.cxz[c * 2 + 1]]; }
  busy(x, z, t0, t1, r) { const i = Math.floor(x / 2), j = Math.floor(z / 2); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of this.busyAt.get((i + a) * 65536 + j + b) ?? []) if (q[2] < t1 && q[3] > t0 && hyp(q[0] - x, q[1] - z) < r) return true; return false; }
  take(x, z, t0, t1, g = null) { const k = Math.floor(x / 2) * 65536 + Math.floor(z / 2), l = this.busyAt.get(k), q = [x, z, t0, t1, g]; if (l) l.push(q); else this.busyAt.set(k, [q]); return q; }
  // A free spot for hop number h of a stay: { x, z, at: [{ x, z, dir, move }] } (x, z from the middle of the sheet, `at` in the city). from: not farther than reach from there.
  spot(sheet, it, h, from, t0, t1, count) {
    const n = sheet.net, { S, P } = it.f, i = it.i, rows = this.ids(it), id = P.id[rows[0]], style = styles[S.sx[i]] ?? styles[0], how = style[0], reach = style[3] ?? 6, key = id * 37 + h, u = (w, j = 0) => R(w, key, S.st[i] * 64 + j), place = (x, z, face, room) => { const at = []; form(how, count, x + sheet.x, z + sheet.z, face, room, key, (k, a, b, dir, role) => { at[k] = { x: a, z: b, dir, move: moveOf(role, P.id[rows[k]] ?? id, h) }; }); return at; };
    if (S.sk[i] === END.door) { // in front of a door: at the wall beside it, or at the curb to look out for a car
      const d = S.sp[i], x = n.dxz[d * 2], z = n.dxz[d * 2 + 1], e = n.de[d], a = n.ddir[d] / 256 * TAU; if (e === NOWHERE) return null; const c = n.at(e, n.dt[d] / 255), l = n.len[e], curb = how === 'row', far = hyp(c[0] - x, c[1] - z) || 1; let best = null; for (let j = 0; j < 32; j++) { const s = (0.9 + (1.5 + 0.35 * j) * u('side', j)) * (u('which', j) < 0.5 ? -1 : 1), q = n.at(e, clamp(n.dt[d] / 255 + s / l, 0, 1)), ox = (q[0] - x) - (c[0] - x), oz = (q[1] - z) - (c[1] - z), out = curb ? far + Math.max(0.1, c[2] - 0.35) : 0.35 + (0.5 + 0.06 * j) * u('out', j), px = x + (c[0] - x) / far * out + ox, pz = z + (c[1] - z) / far * out + oz; best = { x: px, z: pz, at: place(px, pz, curb ? Math.atan2(c[0] - x, c[1] - z) : a + (u('face', j) - 0.5) * 1.2, 0.8) }; if (best.at.every(v => !this.busy(v.x, v.z, t0, t1, 0.6))) break; } return best;
    }
    const A = S.sp[i], a = n.afirst[A], m = n.afirst[A + 1] - a, view = n.aview[A], vx = n.aat[A * 2], vz = n.aat[A * 2 + 1]; if (!m) return null; const need = count === 1 ? 0.35 : how === 'ring' ? Math.max(0.46, 0.36 / Math.sin(Math.PI / count)) + 0.2 : count * 0.33; let best = null, top = -Infinity, found = 0; const usual = Math.min(m, n.an?.[A] || m); for (let j = 0; j < 44 && found < 5; j++) {
      const wide = j < 16 ? usual : j < 26 ? Math.min(m, usual * 2.5) : m, c = a + Math.min(m - 1, Math.floor(u('cell', j) * wide)), x = n.cxz[c * 2], z = n.cxz[c * 2 + 1], room = n.cside[c] / 100, apart = j < 30 ? how === 'row' ? 0.75 : 1.05 : 0.62; if (this.busy(x + sheet.x, z + sheet.z, t0, t1, apart)) continue; /* the usual ground first, farther out when it is full */ if (from) { const d = hyp(x - from.x, z - from.z); if (j < 30 && (d > reach * 1.4 || d < Math.min(2, reach * 0.2))) continue; } const face = view === VIEW.point ? Math.atan2(vx - x, vz - z) : view === VIEW.in ? Math.atan2(vx - x, vz - z) : view === VIEW.out ? Math.atan2(x - vx, z - vz) : u('face', j) * TAU, at = place(x, z, face, Math.max(room, 0.4));
      const v = -Math.max(0, need - room) * 2 - (view === VIEW.point ? hyp(x - vx, z - vz) * 0.03 : 0) - Math.abs(room - 0.7) * 0.25 + u('taste', j) * 0.7 - (from ? Math.abs(hyp(x - from.x, z - from.z) - reach * 0.5) / reach : 0); if (v < top) continue; if (at.some(q => this.busy(q.x, q.z, t0, t1, count > 1 ? 0.62 : apart))) continue; found++; top = v; best = { x, z, at }; }
    if (!best) { const c = this.cell(n, A, u('cell', 99)); best = { x: c[0], z: c[1], at: place(c[0], c[1], u('face', 99) * TAU, 0.4) }; } return best;
  }
  // The hops of a stay follow from who and when, so that one can come in at any moment: how long at the spot, then a stroll to the next.
  span(g, h) { const [, lo, hi = 0] = g.style; return lo ? lo + (hi - lo) * R('stays there', g.who[0].id, g.t0 * 64 + h) : Infinity; }
  stay(g, t, from) {
    const { it, sheet } = g, style = g.style = styles[it.f.S.sx[it.i]]; if (!style) return false; g.t0 = this.t0(it); let h = 0, a = Math.max(t, g.t0); g.start = a; if (this.T > a) { while (style[1] && h < 400) { const s = this.span(g, h) * (1 + 0.15 * (style[3] ?? 0) / 60); if (a + s > this.T) break; a += s; h++; } } g.hop = h; const n = this.ids(it).length, b = Math.min(g.end, a + this.span(g, h)), last = g.end - b < 40 ? g.end : b, s = from?.then && h === 0 ? from.then : this.spot(sheet, it, h, h ? this.home(g, n) : null, a, last, n); if (!s) return false; g.base ??= s; g.at = s; g.segs.push(this.settle(g, s, a, last, true)); g.t0 = Math.min(a, this.T); return true;
  }
  home(g, n) { return g.base ??= this.spot(g.sheet, g.it, 0, null, g.t0, g.t0 + 60, n); }
  settle(g, s, a, b, fresh = false) { const seg = { stand: true, t0: a, t1: b, at: s.at, from: [] }; for (const [k, p] of g.who.entries()) { const A = s.at[k] ??= s.at[0]; this.take(A.x, A.z, a, b, g); if (fresh && !(p.x === p.x && (p.slot >= 0 || p.sent > a - 3))) continue; const lx = fresh ? p.x : NaN, lz = fresh ? p.z : NaN; if (lx === lx) { const d = hyp(A.x - lx, A.z - lz); if (d > 0.06 && d < 12) seg.from[k] = { x: lx, z: lz, t: Math.min(b, a + d / 1.05 + 0.1) }; } } return seg; }
  // On to the next spot: a stroll straight across, or along the footways, then a while there.
  hopOn(g, t) {
    const prev = g.segs[g.segs.length - 1]; if (!prev || prev.t1 >= g.end - 1 || t < prev.t1 - 0.02 || g.segs.length > 600) return false; const h = ++g.hop, { it, sheet, style } = g, n = sheet.net, count = this.ids(it).length, home = this.home(g, count), s = this.spot(sheet, it, h, home, prev.t1, prev.t1 + 60, count), old = g.at; if (!s) return false; const pace = style[4] ?? 0.9, d = hyp(s.x - old.x, s.z - old.z); let X, Z, Hh;
    if (d < 7 || this.across(n, it.f.S.sp[it.i], old, s)) { X = [old.x, s.x]; Z = [old.z, s.z]; Hh = [0.05, 0.05]; } else { const dry = e => !CROSS(n.kind[e]) && n.kind[e] !== WAY.ROAD, p = n.near(old.x, old.z, 60, dry), q = p && n.near(s.x, s.z, 60, e => dry(e) && n.part[e] === n.part[p[0]]), way = p && q ? n.path(p[0], p[1], q[0], q[1], 400, dry) : null; /* nobody strolls across a street */ if (!way) { const b = Math.min(g.end, prev.t1 + this.span(g, h)); g.segs.push({ stand: true, t0: prev.t1, t1: g.end - b < 40 ? g.end : b, at: prev.at, from: [] }); return true; } X = [old.x]; Z = [old.z]; Hh = [0.05]; for (const [e, a, b] of way) n.each(e, a, b, (x, z, r) => { if (hyp(x - X[X.length - 1], z - Z[Z.length - 1]) > 0.1) { X.push(x); Z.push(z); Hh.push(r); } }); X.push(s.x); Z.push(s.z); Hh.push(0.05); }
    const w = this.lanes({ X: X.map(v => v + sheet.x), Z: Z.map(v => v + sheet.z), Y: X.map(() => NaN), H: Hh, T: [prev.t1], wait: X.map(() => 0), first: prev.at, last: s.at }, g.who, g.who[0].id); for (let i = 1; i < X.length; i++) { this.place(w, 0, i - 1, OA); this.place(w, 0, i, OB); w.T.push(w.T[i - 1] + hyp(OB[0] - OA[0], OB[1] - OA[1]) / pace); } this.pace(w, g.who.length); const arrive = Math.max(...w.W.map(q => q[w.n - 1])); if (arrive > g.end - 5) { g.segs.push({ stand: true, t0: prev.t1, t1: g.end, at: prev.at, from: [] }); return true; } g.segs.push(w); const b = Math.min(g.end, arrive + this.span(g, h)), z = { stand: true, t0: arrive, t1: g.end - b < 40 ? g.end : b, at: s.at, from: [] }; for (const [k] of g.who.entries()) { const A = s.at[k] ??= s.at[0]; this.take(A.x, A.z, z.t0, z.t1, g); } g.at = s; g.segs.push(z); return true;
  }

  // Is the straight way between two spots of an area free? Free ground is known as cells; every metre of the way must have one near by.
  across(n, area, a, b) {
    const S = this.cellSets ??= new Map(), key = n.name + area; let g = S.get(key); if (!g) { g = new Set(); for (let c = n.afirst[area]; c < n.afirst[area + 1]; c++) g.add(Math.floor(n.cxz[c * 2] / 1.2) * 65536 + Math.floor(n.cxz[c * 2 + 1] / 1.2)); S.set(key, g); if (S.size > 80) S.delete(S.keys().next().value); } const d = hyp(b.x - a.x, b.z - a.z), m = Math.ceil(d); for (let i = 1; i < m; i++) { const x = Math.floor((a.x + (b.x - a.x) * i / m) / 1.2), z = Math.floor((a.z + (b.z - a.z) * i / m) / 1.2); if (!g.has(x * 65536 + z)) return false; } return true;
  }

  // ---- questions
  // Where somebody is seen: on the pieces already handed out, with every step aside.
  shown(p, T) { const l = p.trail; if (!l || p.slot < 0) return null; for (let i = l.length - 1; i >= 0; i--) { const q = l[i]; if (q[2] > T + 0.01 && i) continue; const u = clamp((T - q[2]) / (q[5] - q[2] || 1), 0, 1); return { x: q[0] + (q[3] - q[0]) * u, z: q[1] + (q[4] - q[1]) * u }; } return null; }
  near(x, z, r, T = this.T) { const out = []; for (const g of this.parties) for (const p of g.who) { if (p.party !== g) continue; const q = this.shown(p, T) ?? this.mine(g, { ...p }, Math.max(T, g.t0)); if (!q) continue; const d = hyp(q.x - x, q.z - z); if (d <= r) out.push({ id: p.id, d, x: q.x, z: q.z, slot: p.slot, body: p.body, act: ACT[g.act], why: g.why, party: g.who.map(m => m.id), until: g.end }); } return out.sort((a, b) => a.d - b.d); }
}
const OA = [0, 0], OB = [0, 0]; Stream.prototype.zero = 0;
export { PIECE, HOUR };
