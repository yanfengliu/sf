// The files of a day, written as small as the habits of a city allow: how likely each number is, given what came before it, stands in tables made once from the whole day.
// One function for each kind of file goes through it from front to back. It is the same for counting, writing and reading, so that the three cannot disagree:
//   hour(io, U, at)      an hour of a sheet (stream.js): people one after the other, each with their ways and stays; at: { doors, areas, halves } → Often
//   folk(io, U, kids)    in which body everybody is on that day, how fast they walk, how old the children are
//   day(io, U, L, at)    the day of 512 people (cards.js); L: new Said(list), at: { places } → Often
//   io                   new Count() counts · new Write(tables) writes, .done() → bytes · new Read(bytes, tables) reads
//   Tables.of(count) → tables   .data() → columns for pack()   Tables.open(columns)        new Often(classes), classes = Often.of(how many use each door)
// The numbers go into one long number (range coding with tables, "rANS"): what turns up in p of all cases costs -log2 p bits.
const BITS = 15, FULL = 1 << BITS, LOW = 65536, RARE = -1, F = 1048576;

// A table: symbols s with the sums of their shares a (of FULL), q: where to begin looking for a share.
const shares = (s, freq) => { const n = s.length, a = new Uint16Array(n + 1), q = new Uint16Array(257); let sum = 0; for (let i = 0; i < n; i++) { a[i] = sum; sum += freq[i]; } a[n] = FULL; for (let b = 0, i = 0; b < 256; b++) { while (a[i + 1] <= b << 7) i++; q[b] = i; } q[256] = n - 1; return { s, a, q, at: null }; };
const table = l => {
  l.sort((x, y) => x[0] - y[0]); const n = l.reduce((s, e) => s + e[1], 0), freq = l.map(e => Math.max(1, Math.round(e[1] / n * FULL))), by = freq.map((_, i) => i).sort((x, y) => freq[y] - freq[x] || x - y); let over = freq.reduce((s, v) => s + v, 0) - FULL;
  for (let i = 0; over; i = (i + 1) % by.length) { const j = by[i], d = over < 0 ? -over : -Math.min(over, freq[j] >> 3 || 1, freq[j] - 1); freq[j] += d; over += d; } return shares(Int32Array.from(l, e => e[0]), freq);
};
const where = (t, v) => { if (!t.at) { t.at = new Map(); t.s.forEach((s, i) => t.at.set(s, i)); } return t.at.get(v); };
// A number: its size and the two digits (binary) after the first from the table, the rest as they are.
const codeOf = v => { const a = Math.abs(v), s = v < 0 ? 128 : 0; if (a < 8) return s + a; const b = 31 - Math.clz32(a); return s + 8 + (b - 3) * 4 + (a >> b - 2 & 3); };

// ---- how often what turns up
export class Count {
  constructor() { this.t = new Map(); this.raw = new Map(); this.f = 0; }
  sym(f, c, v, esc) { const k = f * F + c; let q = this.t.get(k); if (!q) this.t.set(k, q = new Map()); q.set(v, (q.get(v) ?? 0) + 1); if (esc) esc(v); this.f = f; return v; }
  num(f, c, v) { const a = Math.abs(v); this.sym(f, c, codeOf(v)); if (a > 7) this.more(29 - Math.clz32(a)); return v; }
  bits(n, v) { this.more(n); return v; }
  pick(m, v) { this.more(Math.log2(Math.max(1, m))); return v; }
  often(o, v) { this.more(o.cost(v)); return v; }
  more(bits) { this.raw.set(this.f, (this.raw.get(this.f) ?? 0) + bits); }
  // Bytes per field: [field, bytes, contexts, pairs]. What stands as it is counts for the field before it.
  cost() { const o = new Map(), of = f => { let r = o.get(f); if (!r) o.set(f, r = [f, 0, 0, 0]); return r; }; for (const [k, q] of this.t) { const r = of(Math.floor(k / F)); let n = 0; for (const v of q.values()) n += v; for (const v of q.values()) r[1] -= v * Math.log2(v / n) / 8; r[2]++; r[3] += q.size; } for (const [f, b] of this.raw) of(f)[1] += b / 8; return [...o.values()].sort((a, b) => b[1] - a[1]); }
}
export class Tables {
  constructor() { this.f = []; }
  // What turned up less than `least` times goes together as RARE; a context with less than `few` cases gets no table.
  static of(count, least = 3, few = 8) { const T = new Tables(); for (const k of [...count.t.keys()].sort((a, b) => a - b)) { let rare = 0, n = 0; const l = [], q = count.t.get(k); for (const [v, c] of q) { n += c; if (c < least && q.size > 16) rare += c; else l.push([v, c]); } if (n < few) continue; l.sort((a, b) => b[1] - a[1] || a[0] - b[0]); while (l.length > FULL / 2) rare += l.pop()[1]; l.push([RARE, Math.max(rare, n / FULL)]); (T.f[Math.floor(k / F)] ??= [])[k % F] = table(l); } return T; }
  get(f, c) { return this.f[f]?.[c]; }
  data() { const A = [], C = [], N = [], S = [], Q = []; this.f.forEach((l, f) => { let last = 0; l.forEach((t, c) => { A.push(f); C.push(c - last); last = c; N.push(t.s.length); for (let i = 0; i < t.s.length; i++) { S.push(i ? t.s[i] - t.s[i - 1] : 0); Q.push(t.a[i + 1] - t.a[i]); } }); }); return { tf: Uint8Array.from(A), tc: Uint32Array.from(C), tn: Uint16Array.from(N), ts: Uint32Array.from(S), tq: Uint16Array.from(Q) }; }
  static open(d) { const T = new Tables(), [A, C, N, S, Q] = ['tf', 'tc', 'tn', 'ts', 'tq'].map(k => d[k].array ?? d[k]); let o = 0, c = 0; for (let i = 0; i < A.length; i++) { const n = N[i], s = new Int32Array(n); c = i && A[i] === A[i - 1] ? c + C[i] : C[i]; for (let j = 0, v = RARE; j < n; j++) { v += S[o + j]; s[j] = v; } (T.f[A[i]] ??= [])[c] = shares(s, Q.subarray(o, o + n)); o += n; } return T; }
}
// Doors, places, edges by how many use them: classes that each hold about twice as many users as the one before. First the class, then which one of it.
export class Often {
  static of(count) { return Uint8Array.from(count, c => c ? Math.min(20, 32 - Math.clz32(c)) : 0); }
  constructor(k) { const n = k.length, m = this.many = new Uint32Array(21), at = this.first = new Uint32Array(22); this.k = k; for (const c of k) m[c]++; for (let c = 0; c < 21; c++) at[c + 1] = at[c] + m[c]; const next = at.slice(); this.list = new Uint32Array(n); this.pos = new Uint32Array(n); for (let i = 0; i < n; i++) { const c = k[i], j = next[c]++; this.list[j] = i; this.pos[i] = j - at[c]; } const l = []; for (let c = 0; c < 21; c++) if (m[c]) l.push([c, m[c] * (c ? 1.4 * 2 ** (c - 1) : 0.0005)]); this.t = table(l.length ? l : [[0, 1]]); }
  cost(v) { const i = where(this.t, this.k[v]); return Math.log2(FULL / (this.t.a[i + 1] - this.t.a[i])) + Math.log2(this.many[this.k[v]]); }
}

export class Write {
  constructor(T) { this.T = T; this.a = []; }
  op(start, freq) { this.a.push(start * 65536 + freq); }
  whole(v) { this.bits(9, v >> 15); this.bits(15, v & 32767); }
  // esc(v): how to write what the table does not know
  sym(f, c, v, esc) { const t = this.T.get(f, c), i = t && where(t, v), j = i ?? (t && where(t, RARE)); if (t) this.op(t.a[j], t.a[j + 1] - t.a[j]); if (i === undefined) { if (esc) esc(v); else this.whole(v); } return v; }
  num(f, c, v) { this.sym(f, c, codeOf(v)); const a = Math.abs(v); if (a > 7) { const n = 29 - Math.clz32(a), r = a & (1 << n) - 1; if (n > 15) { this.bits(n - 15, r >> 15); this.bits(15, r & 32767); } else this.bits(n, r); } return v; }
  bits(n, v) { this.op(v << BITS - n, 1 << BITS - n); return v; }
  pick(m, v) { if (!(v >= 0 && v < m)) throw new Error(`squeeze: ${v} of ${m}`); if (m < 2) return v; const k = Math.max(0, 24 - Math.clz32(m - 1)), r = (m - 1 >> k) + 1, h = v >> k, s = Math.floor(h * FULL / r); this.op(s, Math.floor((h + 1) * FULL / r) - s); if (k) this.bits(k, v & (1 << k) - 1); return v; }
  often(o, v) { const c = o.k[v], i = where(o.t, c); this.op(o.t.a[i], o.t.a[i + 1] - o.t.a[i]); this.pick(o.many[c], o.pos[v]); return v; }
  done() { const out = []; let x = LOW; for (let i = this.a.length - 1; i >= 0; i--) { const start = Math.floor(this.a[i] / 65536), freq = this.a[i] - start * 65536; if (x >= freq * 131072) { out.push(x % 65536); x = Math.floor(x / 65536); } x = Math.floor(x / freq) * FULL + x % freq + start; } out.push(x % 65536, Math.floor(x / 65536)); const b = new Uint8Array(out.length * 2); for (let i = 0, j = out.length - 1; j >= 0; i += 2, j--) { b[i] = out[j] & 255; b[i + 1] = out[j] >> 8; } return b; }
}
export class Read {
  constructor(b, T) { this.b = b; this.T = T; this.x = (b[0] | b[1] << 8) * 65536 + (b[2] | b[3] << 8); this.o = 4; this.reads = true; }
  next(freq, rest) { let x = freq * (this.x / FULL >>> 0) + rest; if (x < LOW) { const o = this.o; x = x * 65536 + (this.b[o] | this.b[o + 1] << 8); this.o = o + 2; } this.x = x; }
  from(t) { const { a, q } = t, slot = this.x % FULL, b = slot >> 7; let l = q[b], h = q[b + 1]; while (l < h) { const m = l + h + 1 >> 1; if (a[m] <= slot) l = m; else h = m - 1; } this.next(a[l + 1] - a[l], slot - a[l]); return t.s[l]; }
  whole() { return this.bits(9) << 15 | this.bits(15); }
  sym(f, c, _, esc) { const t = this.T.get(f, c), v = t ? this.from(t) : RARE; return v !== RARE ? v : esc ? esc() : this.whole(); }
  num(f, c) { const s = this.sym(f, c), e = s & 127; let a = e; if (e > 7) { const n = (e - 8 >> 2) + 1, top = 4 + (e - 8 & 3); a = n > 15 ? top * 2 ** n + this.bits(n - 15) * 32768 + this.bits(15) : (top << n) + this.bits(n); } return s > 127 ? -a : a; }
  bits(n) { const slot = this.x % FULL, v = slot >> BITS - n; this.next(1 << BITS - n, slot - (v << BITS - n)); return v; }
  pick(m) { if (m < 2) return 0; const k = Math.max(0, 24 - Math.clz32(m - 1)), r = (m - 1 >> k) + 1, slot = this.x % FULL; let h = Math.floor(slot * r / FULL), s = Math.floor(h * FULL / r), e = Math.floor((h + 1) * FULL / r); if (slot >= e) { h++; s = e; e = Math.floor((h + 1) * FULL / r); } this.next(e - s, slot - s); return k ? h << k | this.bits(k) : h; }
  often(o) { const c = this.from(o.t); return o.list[o.first[c] + this.pick(o.many[c])]; }
}
const room = (U, types) => { for (const [k, [T, n]] of Object.entries(types)) U[k] = new T(n); };

// ---- an hour of a sheet. U: columns in the order of the people, then of time (stream.js puts them in the order of time):
//   n people, nw ways, ns stays, nc turns, nq companions on ways, nr companions of stays; h: second at which the hour begins
//   id, count   per person       is: 1 a way, 0 a stay, in their order       wt wl wk wa wb wn wc wm wq wx wy, st sd sk sp sm sq sx sy: as in stream.js, companions as places in the list counted from their leader
//   wn 255: the quickest way through the net, no turns and no first direction; when it leaves the sheet wb is where: edge · 2 + direction
const H = { SIZE: 0, ID: 1, MANY: 2, IS: 3, EARLY: 4, BEFORE: 5, GAP: 6, FROM: 7, TO: 8, DIR: 9, WHY: 10, WHAT: 11, QUICK: 12, TURNS: 13, TURN: 14, SPARE: 15, WITH: 16, WHO: 17, LAST: 18, PLACE: 19, DOES: 20, CAUSE: 21, SOME: 22, GOAL: 24 };
export function hour(io, U, at) {
  for (const k of ['n', 'nw', 'ns', 'nc', 'nq', 'nr', 'h']) U[k] = io.num(H.SIZE, 0, U[k]); const { n, nw, ns } = U; if (io.reads) room(U, { id: [Uint32Array, n], count: [Uint8Array, n], is: [Uint8Array, nw + ns], wt: [Int32Array, nw], wl: [Int32Array, nw], wk: [Uint8Array, nw], wa: [Uint16Array, nw], wb: [Uint16Array, nw], wn: [Uint8Array, nw], wc: [Uint8Array, U.nc], wm: [Uint8Array, nw], wq: [Int32Array, U.nq], wx: [Uint8Array, nw], wy: [Uint8Array, nw], st: [Int32Array, ns], sd: [Int32Array, ns], sk: [Uint8Array, ns], sp: [Uint16Array, ns], sm: [Uint8Array, ns], sq: [Int32Array, U.nr], sx: [Uint8Array, ns], sy: [Uint8Array, ns] });
  const { id, count, is, wt, wl, wk, wa, wb, wn, wc, wm, wq, wx, wy, st, sd, sk, sp, sm, sq, sx, sy } = U, spot = (k, v) => { io.f = H.GOAL; return io.often(k === 0 ? at.doors : k === 1 ? at.areas : at.halves, v); }; let last = -1, m0 = 0, home = -1, seen = -99, e = 0, i = 0, s = 0, c = 0, q = 0, r = 0;
  for (let p = 0; p < n; p++) {
    const gap = io.num(H.ID, m0 ? 1 : 0, id[p] - last - 1), me = id[p] = last + 1 + gap, m = count[p] = io.sym(H.MANY, gap ? 0 : 1 + Math.min(2, m0), count[p]), near = home >= 0 && me - seen < 8 ? 1 : 0; last = me; m0 = m;
    let pk = 3, pb = -1, end = U.h, pt = 2, py = 0, k0 = 3, a0 = -1, mine = -1; // where the one before led to, when it ended, what it was (0 stay, 1 way, 2 none), why; where the way before began; the first door of this person
    for (let j = 0; j < m; j++, e++) {
      const w = is[e] = io.sym(H.IS, pt * 4 + pk, is[e]); let t = w ? wt[i] : st[s];
      if (pt === 2) { if (io.sym(H.EARLY, w, t < U.h ? 1 : 0)) t = U.h - io.num(H.BEFORE, w, U.h - t); else t = U.h + io.pick(3600, t - U.h); } else t = end + io.num(H.GAP, pt * 8 + pk * 2 + w, t - end);
      if (w) {
        wt[i] = t; const k = wk[i], ka1 = k >> 1 & 3, kb1 = k >> 3 & 3, f = io.sym(H.FROM, pk * 2 + near, pk < 2 && pk === ka1 && pb === wa[i] ? 3 : near && ka1 === 0 && wa[i] === home ? 4 : ka1), ka = f === 3 ? pk : f === 4 ? 0 : f, a = wa[i] = f === 3 ? pb : f === 4 ? home : spot(ka, wa[i]), y = wy[i] = io.sym(H.WHY, py * 3 + pt, wy[i]); wx[i] = io.sym(H.WHAT, y, wx[i]);
        const g = io.sym(H.TO, (y * 3 + ka) * 4 + near * 2 + (k0 < 2 ? 1 : 0), (k0 < 2 && kb1 === k0 && wb[i] === a0 ? 3 : near && kb1 === 0 && wb[i] === home ? 4 : kb1) * 2 + (k & 1)), h = g >> 1, kb = h === 3 ? k0 : h === 4 ? 0 : h, quick = io.sym(H.QUICK, kb, wn[i] === 255 ? 1 : 0), b = wb[i] = h === 3 ? a0 : h === 4 ? home : kb < 2 || quick ? spot(kb, wb[i]) : 0, d = ka === 2 ? a & 1 : quick ? 0 : io.sym(H.DIR, ka, k >> 5 & 1); wk[i] = g & 1 | ka << 1 | kb << 3 | d << 5;
        if (quick) wn[i] = 255; else { const m1 = wn[i] = io.sym(H.TURNS, kb, wn[i]); let c1 = 0, c2 = 0; for (let z = 0; z < m1; z++, c++) { const v = wc[c] = io.sym(H.TURN, c1 * 16 + c2, wc[c]); c2 = c1; c1 = v & 15; } }
        const o = wm[i] = io.sym(H.WITH, y, wm[i]); for (let z = 0; z < o; z++, q++) wq[q] = io.num(H.WHO, 0, wq[q]); wl[i] = io.num(H.SPARE, kb * 4 + (g & 1) * 2 + (o ? 1 : 0), wl[i]);
        k0 = ka < 2 ? ka : 3; a0 = ka < 2 ? a : -1; pk = kb; pb = kb < 2 ? b : -1; end = t; pt = 1; py = y; if (mine < 0) mine = ka === 0 ? a : kb === 0 ? b : -1; i++;
      } else {
        st[s] = t; const f = io.sym(H.PLACE, pt * 4 + pk, pk < 2 && pk === sk[s] && pb === sp[s] ? 3 : sk[s]), k = sk[s] = f === 3 ? pk : f, x = sx[s] = io.sym(H.DOES, py * 3 + pt, sx[s]); sp[s] = f === 3 ? pb : spot(k, sp[s]); sd[s] = io.num(H.LAST, x, sd[s]); py = sy[s] = io.sym(H.CAUSE, x, sy[s]);
        const o = sm[s] = io.sym(H.SOME, x, sm[s]); for (let z = 0; z < o; z++, r++) sq[r] = io.num(H.WHO, 1, sq[r]); pk = k; pb = sp[s]; end = t + sd[s]; pt = 0; s++;
      }
    } if (mine >= 0) { home = mine; seen = me; }
  } return U;
}

// ---- everybody of a day. U: n, body 1 + number of the body (0: nobody meets them on that day), slow the class of their pace, age of the children
const K = { SIZE: 28, BODY: 29, SLOW: 30, AGE: 31 };
export function folk(io, U, kids) {
  U.n = io.num(K.SIZE, 0, U.n); if (io.reads) room(U, { body: [Uint8Array, U.n], slow: [Uint8Array, U.n], age: [Uint8Array, U.n] }); const { n, body, slow, age } = U; let b = 0, none = 0; for (let p = 0; p < n; p++) { const v = body[p] = io.sym(K.BODY, b * 2 + none, body[p]); none = v ? 0 : 1; if (!v) continue; b = v; slow[p] = io.sym(K.SLOW, v, slow[p]); if (kids.has(v - 1)) age[p] = io.sym(K.AGE, 0, age[p]); } return U;
}

// ---- the day of 512 people, in the columns of cards.js. A line is what somebody does or a way, from its time on; whoever lives or travels with the person before often does the same.
//   n people, dn lines of each, df why at home, dp sentence, d5 / dt time after the line before, dr place … as tools/bake/life/days.mjs says      own: the sentences only used here, known beforehand
const D = { SIZE: 40, OFF: 41, CAMP: 42, JOIN: 43, NEAR: 44, WHERE: 45, FIVE: 46, MIN: 47, ACT: 48, ECHO: 49, SAID: 50, SAYS: 51, OWN: 52, PLACE: 53, TOWN: 54, DOOR: 55, MATE: 56, NAME: 57, STOP: 58, LINE: 59, HOLES: 60, LONG: 61, HALTS: 62, ACTS: 63 }, SIZES = { dp: Uint16Array, dt: Uint16Array, d5: Uint8Array, dr: Uint8Array, dq: Uint16Array, dw: Uint8Array, dx: Int16Array, dy: Int16Array, da: Uint8Array, dc: Uint16Array, sn: Uint8Array, sf: Uint16Array, sp: Uint16Array, ss: Uint16Array, sl: Uint8Array, sd: Uint16Array, dk: Uint16Array }, HOLE = { N: 'sn', F: 'sf', P: 'sp', S: 'ss', C: 'ss', L: 'sl', D: 'sd' };
// What the list of sentences says about each of them: its kind (one number for what is done or how one gets there) and what its holes are filled with.
export class Said {
  constructor(list) { this.list = list; this.n = list.length; this.no = new Map(); this.kinds = new Uint8Array(this.n); this.holes = new Array(this.n); for (let i = 0; i < this.n; i++) { const k = list[i].slice(0, 2); let c = this.no.get(k); if (c === undefined) this.no.set(k, c = Math.min(255, this.no.size + 1)); this.kinds[i] = c; } }
  // of(own): the same for every number that a file uses
  of(own) { const { n, no, list, kinds, holes } = this, types = s => [...s.slice(2, s.indexOf('|', 2))].filter(c => HOLE[c]).join(''), mine = own.map(s => no.get(s.slice(0, 2)) ?? 0), its = own.map(types); return { kind: i => i < n ? kinds[i] : mine[i - n], holes: i => i < n ? holes[i] ??= types(list[i]) : its[i - n] }; }
}
const PART = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0]; // six parts of the day by the hour after 04:00
export function day(io, U, L, at) {
  const n = U.n = io.num(D.SIZE, 0, U.n), N = {}; for (const k of Object.keys(SIZES)) N[k] = io.num(D.SIZE, 1, U[k]?.length ?? 0); if (io.reads) room(U, { dn: [Uint8Array, n], df: [Uint8Array, n], ...Object.fromEntries(Object.entries(SIZES).map(([k, T]) => [k, [T, N[k]]])) });
  const S = L.of(U.own), { dn, df, dp, dt, d5, dr, dq, dw, dx, dy, da, dc, dk } = U, o = { dt: 0, d5: 0, dq: 0, dw: 0, dx: 0, sn: 0, sf: 0, sp: 0, ss: 0, sl: 0, sd: 0, dk: 0 }, place = v => io.often(at.places, v), any = v => io.sym(D.PLACE, 0, v, place); let i = 0, top = 0, had = 0, prev = [];
  for (let p = 0; p < n; p++) {
    df[p] = io.sym(D.OFF, 0, df[p]); { const has = io.sym(D.CAMP, had, o.dk < N.dk && dk[o.dk] === p ? 1 : 0); if (has) { dk[o.dk] = p; dk[o.dk + 1] = io.sym(D.CAMP, 2, dk[o.dk + 1], place); o.dk += 2; } had = has; }
    const mine = [], first = i; let t = 0, a1 = 0, r1 = 7, j = 0, joined = 0; // minutes after 04:00, kind and place of the line before, how far the person before has been compared
    for (; ; i++) {
      while (j < prev.length && prev[j].t < t - 4) j++; const q = prev[j], more = !io.reads && i - first < dn[p], start = more ? t + (dr[i] ? dt[o.dt] : d5[o.d5] * 5) : 0; let r = more ? dr[i] : 7, a = more ? S.kind(dp[i]) : 0, v = r === 7 ? 0 : r ? dt[o.dt] : d5[o.d5], x = 0;
      const like = more && q && q.a === a && q.r === r && Math.abs(q.t - start) < 5 && (r === 3 ? q.x === dq[o.dq] : r === 5 ? q.x === dw[o.dw] : r === 4 ? dx[q.x] === dx[o.dx] && dx[q.x + 1] === dx[o.dx + 1] && dy[q.x] === dy[o.dx] && dy[q.x + 1] === dy[o.dx + 1] && da[q.x / 2] === da[o.dx / 2] && dc[q.x / 2] === dc[o.dx / 2] : true), join = q ? io.sym(D.JOIN, q.a * 2 + joined, like ? 1 : 0) : 0;
      if (join) { a = q.a; r = q.r; const e = r ? Math.max(0, q.t - t) : Math.max(0, Math.floor((q.t - t) / 5)); v = e + io.num(D.NEAR, r ? 1 : 0, v - e); } else { r = io.sym(D.WHERE, (a1 * 8 + r1) * 3 + (t < 900 ? 0 : t < 1140 ? 1 : 2), r); if (r === 7) break; v = r ? io.num(D.MIN, a1, v) : io.sym(D.FIVE, a1 * 12 + (Math.min(23, Math.floor(t / 60)) >> 1), v); }
      if (r) { dt[o.dt++] = v; t += v; } else { d5[o.d5++] = v; t += v * 5; } dr[i] = r; const h = Math.min(23, Math.floor(t / 60)); if (!join) a = io.sym(D.ACT, (a1 * 8 + r) * 24 + h, a, w => io.sym(D.ACTS, a1, w));
      const no = dp[i], echo = join ? io.sym(D.ECHO, a, no === q.no ? 1 : 0) : 0; let s = echo ? q.no : io.sym(D.SAID, (a * 8 + r) * 6 + PART[h], no < L.n ? no : L.n, w => io.sym(D.SAYS, a * 8 + r, w)); if (!echo && s === L.n) { const b = io.num(D.OWN, 0, L.n + top - no); s = L.n + top - b; if (b === 0) top++; } dp[i] = s;
      if (r === 3) { x = dq[o.dq] = join ? q.x : io.sym(D.PLACE, 1 + a, dq[o.dq], any); o.dq++; } else if (r === 5) { x = dw[o.dw] = join ? q.x : io.sym(D.TOWN, 0, dw[o.dw]); o.dw++; }
      else if (r === 4) { x = o.dx; const y = x / 2; if (join) { for (const z of [0, 1]) { dx[x + z] = dx[q.x + z]; dy[x + z] = dy[q.x + z]; } da[y] = da[q.x / 2]; dc[y] = dc[q.x / 2]; } else { for (const z of [0, 1]) dy[x + z] = io.num(D.DOOR, z, dy[x + z]); for (const z of [0, 1]) dx[x + z] = io.pick(65536, dx[x + z] + 32768) - 32768; da[y] = io.pick(256, da[y]); dc[y] = io.pick(65536, dc[y]); } o.dx += 2; }
      const holes = S.holes(s), f = { ...o }; if (holes) {
        const g = echo ? { ...q.o } : null; let same = 0, m = 0, l = 0; if (g && /[^N]/.test(holes)) { let eq = 1; if (!io.reads) { const c = { ...o }, d = { ...g }; for (const z of holes) { const k = HOLE[z]; if (U[k][c[k]++] !== U[k][d[k]++] && z !== 'N') eq = 0; } } same = io.sym(D.HOLES, 0, eq); }
        for (const z of holes) { const k = HOLE[z], C = U[k], c = o[k]++, w = C[c], from = g ? g[k]++ : 0; C[c] = same && z !== 'N' ? C[from] : z === 'N' ? io.sym(D.MATE, Math.min(15, m), w) : z === 'L' ? io.sym(D.LINE, 0, w) : z === 'S' ? io.sym(D.STOP, l, w, b => io.sym(D.HALTS, 0, b)) : z === 'C' ? io.pick(65536, w) : z === 'P' ? any(w) : z === 'F' ? io.sym(D.NAME, 0, w) : io.num(D.LONG, 0, w); if (z === 'N') m = C[c] + 1; if (z === 'L') l = 1 + C[c]; }
      }
      if (join) j++; joined = join; mine.push({ t, a, r, x, no: s, o: f }); a1 = a; r1 = r;
    } dn[p] = i - first; if (mine.length) prev = mine;
  } return U;
}
