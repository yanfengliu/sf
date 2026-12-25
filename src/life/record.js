// The record of the day: one entry for everything somebody begins, in the order it happened. All views (diary, positions, totals, tests) read this and nothing else.
//   an entry: { t, what, why, more, a, b, arg }
//     staying    a: where (loc)                         more: how many are together
//     walk, run, bike, car, cab    a, b: from and to (loc)
//     stop       a: the stop (loc), b: stops of the run (from | to << 10), arg: the trip waited for
//     aboard     a: run, b: from | to << 10, arg: trip
//     with       arg: who leads; where they are is in the leader's entries
const W = 7;
export class Log {
  constructor(n) { this.a = new Int32Array(W << 18); this.n = 0; this.tail = new Int32Array(n).fill(-1); this.notes = []; }
  add(p, t, what, why, more, a, b, arg) { if ((this.n + 1) * W > this.a.length) { const c = new Int32Array(this.a.length * 2); c.set(this.a); this.a = c; } const o = this.n * W, q = this.a; q[o] = t; q[o + 1] = what | why << 8 | more << 16; q[o + 2] = a; q[o + 3] = b; q[o + 4] = arg; q[o + 5] = this.tail[p]; q[o + 6] = p; this.tail[p] = this.n++; }
  same(i, what, a) { const o = i * W; return (this.a[o + 1] & 255) === what && this.a[o + 2] === a; }
  // Things that did not happen, and why.
  note(p, t, what, why, arg, how = 0) { this.notes.push({ p, t, what, why, arg, how }); }
  entry(i) { const o = i * W, q = this.a; return { t: q[o], what: q[o + 1] & 255, why: q[o + 1] >> 8 & 255, more: q[o + 1] >>> 16, a: q[o + 2], b: q[o + 3], arg: q[o + 4] }; }
  // Everything one person did, in order, each with its end.
  of(p, end = 86400) { const r = []; for (let i = this.tail[p]; i >= 0; i = this.a[i * W + 5]) r.push(this.entry(i)); r.reverse(); for (let i = 0; i < r.length; i++) r[i].end = i + 1 < r.length ? r[i + 1].t : Math.max(end, r[i].t); return r; }
  // What somebody is doing at a time.
  at(p, t) { let i = this.tail[p], end = Infinity; while (i >= 0 && this.a[i * W] > t) { end = this.a[i * W]; i = this.a[i * W + 5]; } if (i < 0) return null; const e = this.entry(i); e.end = end; return e; }
}
