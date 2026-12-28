// The people of a day as the page loads them: for every sheet and hour who is in the open, on which way or in which place, in which body. Exact spots, lights and lanes are worked out by the helper of the page (src/world/life/stream.js).
//   node tools/bake/life/page.mjs --day 179 [--stage 5]   the whole city; with --stage the ground plans of all sheets are made again first, with room for the crowds of this day
//   --fitted <folder>   reuse the checked pair of roads.bin and parked.bin from curb-space.mjs
//   --check       test this day's record before packing. Keep the files for inspection, but return failure if a rule broke.
//   node tools/bake/life/page.mjs --day 179 --sheets J3    only that sheet: the day happens for the sheet alone (others may be added: J3,K3 lets it happen for the first one)
//   await bake(view, ['J3'], { dir, say })                 the same from a day that has happened already
// public/world/life/<sheet>/net.bin             the footways (stage.mjs)
// public/world/life/<sheet>/<day>/<hour>.bin    hour 0 begins at 04:00; whatever touches the hour is in it
// Who they are and what their day looks like: cards.mjs and days.mjs, written from the same day.
//   ways { wt, wl, wk, wa, wb, wn, wc, ww, wm, wq, wx, wy }    stays { st, sd, sk, sp, sw, sm, sq, sx, sy }          see laid() in src/world/life/stream.js; packed small by squeeze.mjs
// public/world/life/folk/<day>.bin              everybody of that day: body, height, pace, and what is needed to read the hours (src/world/life/bodies.js). It belongs to the hours of all sheets, so a bake of some sheets goes to a folder of its own (--dir)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { spawnSync } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import { ROOT, LIFE as FACTS } from '../../life/open.mjs'; import { pack, unpack } from '../pack.mjs'; import { boxOf } from '../../../src/world/sheets.js';
import { act, ACT, ACTS } from '../../../src/life/acts.js'; import { AT, locKind, roomPlace } from '../../../src/life/world.js'; import { ATCURB, DOORSTEP, DRIVEN, openAir } from '../../../src/life/where.js'; import { tradeOf } from '../../../src/life/trades.js'; import { ORIGIN } from '../../../src/life/origins.js';
import { Net, END } from '../../../src/world/life/net.js'; import { STYLE } from '../../../src/world/life/styles.js'; import { KEY, PEOPLED, joined, nets, roomsNear } from './stage.mjs'; import { GARDENS } from './spots.mjs'; import { week } from '../../../src/life/hours.js'; import { DECKS } from './platforms.mjs'; import { curbsFor } from './curbs.mjs'; import { Looks } from './looks.mjs'; import { about as aboutFile } from './about.mjs'; import { pier } from './pier.mjs'; import { Hours } from './squeeze.mjs'; import { tallOf } from '../../../src/world/life/bodies.js'; import { pace, slowOf } from '../../../src/life/pace.js'; import { roll } from '../../../src/life/rand.js'; import { seating } from './cafes.mjs';
export const OUT = path.join(ROOT, 'public/world/life'); const H = 3600, DAY = 86400, W7 = 7, RIDES = new Set([...DRIVEN, ...ATCURB, act.bike, act.run, act.walk, act.aboard, act.drive, act.conduct]);
// Columns of whole numbers that grow.
class Table { constructor(...names) { this.names = names; this.n = 0; this.room = 1024; for (const k of names) this[k] = new Int32Array(1024); } add(...v) { if (this.n === this.room) { this.room *= 2; for (const k of this.names) { const a = new Int32Array(this.room); a.set(this[k]); this[k] = a; } } this.names.forEach((k, i) => { this[k][this.n] = v[i]; }); return this.n++; } }
class List { constructor(T = Uint8Array) { this.T = T; this.a = new T(4096); this.n = 0; } push(v) { if (this.n === this.a.length) { const b = new this.T(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }

// When everything ends, and who is led along by whom: party(p, t, got) adds them to the list got.
export function leads(S) {
  const L = S.log.a, N = S.log.n, end = new Int32Array(N), next = new Int32Array(S.log.tail.length).fill(DAY), along = i => { const o = i * W7; return (L[o + 1] & 255) === act.with && L[o + 4] >= 0 && L[o + 4] !== L[o + 6] && end[i] - L[o] >= 5; }; let led = 0; for (let i = N - 1; i >= 0; i--) { const o = i * W7, p = L[o + 6]; end[i] = Math.max(next[p], L[o]); next[p] = L[o]; if (along(i)) led++; }
  const count = new Int32Array(S.log.tail.length + 1), who = new Int32Array(led); for (let i = 0; i < N; i++) if (along(i)) count[L[i * W7 + 4] + 1]++; for (let p = 1; p < count.length; p++) count[p] += count[p - 1]; { const at = count.slice(0, -1); for (let i = 0; i < N; i++) if (along(i)) who[at[L[i * W7 + 4]]++] = i; }
  const party = (p, t, got, deep = 0) => { for (let k = count[p]; k < count[p + 1]; k++) { const i = who[k], o = i * W7; if (L[o] <= t && end[i] > t && !got.includes(L[o + 6])) { got.push(L[o + 6]); if (deep < 3) party(L[o + 6], t, got, deep + 1); } } return got; }; return { end, party, led };
}
// The most people there are at the same time in every open place and at every stop: { number of the place or stop: people }. The ground plan (stage.mjs) makes room for them.
export function crowds(view, { end, party } = leads(view.S)) {
  const { S, W } = view, L = S.log.a, N = S.log.n, T = W.transit, by = new Map(), out = {}; for (let i = 0; i < N; i++) { const o = i * W7, what = L[o + 1] & 255; if (what === act.with || RIDES.has(what) || STYLE[ACT[what]] === null) continue; const p = L[o + 6], l = L[o + 2] >= 0 ? L[o + 2] : S.home[p], stop = l >= AT.STOP && l < AT.AWAY; if (l < 0 || (stop ? T.out[l - AT.STOP] || T.kind[l - AT.STOP] > 0 && T.kind[l - AT.STOP] < 4 : !openAir(W, l))) continue; const t0 = L[o], t1 = Math.min(DAY, end[i]); if (t1 - t0 < 2) continue; const key = stop ? KEY.stop(l - AT.STOP) : KEY.place(l), m = party(p, (t0 + t1) / 2, [p]).length; let q = by.get(key); if (!q) by.set(key, q = []); q.push([t0, m], [t1, -m]); }
  for (const [k, q] of by) { q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let c = 0, top = 0; for (const [, m] of q) { c += m; if (c > top) top = c; } if (top > 8) out[k] = top; } return out;
}

// Which body everybody has on this day: the same all day, in clothes for work on the days of work. dress(p), then body[p] and tall[p] (0: too small for any body there is), slow[p] and pace(p) (src/life/pace.js), age[p] up to 12.
export async function wardrobe(view) {
  const { S, W } = view, day = view.day, G = day.guests, L = S.log.a, N = S.log.n, cast = (await unpack(fs.readFileSync(path.join(ROOT, 'public/world/folk/cast.bin')))).map(c => ({ id: c.id, H: c.H })), looks = new Looks(W.seed, cast.map(c => c.id), cast.map(c => c.H)), build = looks.build(), body = new Int16Array(S.log.tail.length).fill(-1), tall = new Uint8Array(S.log.tail.length), slow = new Uint8Array(S.log.tail.length), age = new Uint8Array(S.log.tail.length), sporty = new Uint8Array(S.log.tail.length); for (let i = 0; i < N; i++) { const w = L[i * W7 + 1] & 255; if (w === act.run || w === act.gym || ACTS[ACT[w]]?.cat === 'sport' && w !== act.stroll && w !== act.dog && w !== act.taichi) sporty[L[i * W7 + 6]] = 1; }
  return { cast, build, body, tall, slow, age, pace: p => pace(W.seed, p, slow[p], p >= W.nPeople), dress: p => { if (body[p] >= 0) return; const own = p < W.nPeople, q = { key: p, sex: own ? W.sex(p) : G.sex(p), age: own ? W.age(p) : G.age(p), origin: ORIGIN[own ? W.origin(p) : G.q(p).origin ?? 0], trade: own ? tradeOf(W.get(p, 'occ')).group : '', visitor: !own }, duty = own ? day.life.K.duty(p, day.day) : null, b = looks.of(q, duty && duty.how !== 'home' ? 'work' : sporty[p] ? 'sport' : ''); body[p] = b; age[p] = Math.min(12, q.age); slow[p] = own ? day.life.H.slow(p) : slowOf(q.age); tall[p] = tallOf(build, W.seed, p, b, slow[p], q.age); } };
}

// also: people to be described besides those on foot, those at the wheel (drives.mjs) and in the buses (runs.mjs).
export async function bake(view, names = null, { dir = OUT, say = console.log, wear = null, lead = null } = {}) {
  if (names?.length && path.resolve(dir) === path.resolve(OUT)) throw new Error('some sheets alone go to a folder of their own (--dir): the file of everybody belongs to the hours of the whole city');
  const { S, W } = view, day = view.day, G = day.guests, T = W.transit, t00 = performance.now(), log = s => say(`${((performance.now() - t00) / 1000).toFixed(1).padStart(6)} s  ${s}`), stat = {}, note = (k, n = 1) => { stat[k] = (stat[k] ?? 0) + n; }, L = S.log.a, N = S.log.n;
  const J = await joined(W, PEOPLED()), { bytes: size, bare } = await nets(W, J, dir); if (bare.length) { log(`waiting places at the crossings of ${bare.length} sheets`); if (!await curbsFor(bare, dir)) log('some of them FAILED'); } const wanted = J.S.map(s => !names || names.includes(s.name)), few = names?.length ? J.S.filter((s, i) => wanted[i]) : J.S, net = []; for (const s of J.S) net.push(new Net(await unpack(fs.readFileSync(path.join(dir, s.name, 'net.bin'))))); log(`${J.S.length} sheets, ${(size / 1e6).toFixed(1)} MB of footways`);
  const out = J.S.map(() => ({ w: new Table('t0', 't1', 'late', 'flag', 'a', 'b', 'from', 'to', 'who', 'mate', 'mates', 'act', 'why', 'e'), c: new List(), s: new Table('t0', 't1', 'flag', 'p', 'who', 'mate', 'mates', 'act', 'why', 'e'), q: new List(Int32Array) }));

  // ---- when everything ends, and who is led by whom
  const { end, party, led } = lead ?? leads(S); log(`${N} things in the record, ${led} times somebody is led along`);

  // ---- where a loc touches the footways: a door, or a place in the open
  const far = l => l >= AT.AWAY && l < AT.ROOM || l >= AT.STOP && l < AT.AWAY && !!T.out[l - AT.STOP], open = l => openAir(W, l), keyOf = l => { const k = locKind(l); return k === 'place' ? KEY.place(l) : k === 'home' ? KEY.house(W.homeHouse[l - AT.HOME]) : k === 'hall' ? KEY.house(W.halls.hallhouse[l - AT.HALL]) : k === 'site' ? KEY.house(l - AT.SITE) : k === 'room' ? KEY.place(roomPlace(l)) : k === 'stop' ? KEY.stop(l - AT.STOP) : -1; };
  // Out of a station by the exit nearest to where somebody goes, into it by the one nearest to where they come from.
  const exits = new Map(), exit = (key, d, other) => { const s = other >= 0 ? W.spot(other) : -1; if (!(s >= 0)) return 0; const k = (key - KEY.stop(0)) * 1e9 + s; let i = exits.get(k); if (i === undefined) { let low = Infinity; i = 0; d.forEach((q, j) => { const r = J.door(q), t = W.walk.time(r.e * 256 + Math.round(r.t * 255), s); if (t < low) { low = t; i = j; } }); exits.set(k, i); } return i; };
  const touch = (l, p, other = -1) => { const key = keyOf(l), a = J.areas.get(key); if (a) { const r = J.area(a); return r.e >= 0 ? { kind: END.area, sheet: r.sheet, no: r.no, e: r.e, t: r.t } : null; } const d = J.byKey.get(key); if (!d) return null; const many = key >= KEY.stop(0) && d.length > 1, r = J.door(d[many ? exit(key, d, other) : (l >= AT.HOME && l < AT.HALL ? l - AT.HOME : p) % d.length]); return { kind: END.door, sheet: r.sheet, no: r.no, e: r.e, t: r.t, many }; };
  // Whoever takes a streetcar where there is a high platform waits up there and gets off there; riders of buses stand at the curb.
  const deck = new Map(DECKS.flatMap(d => { const s = T.names.indexOf(d.stop); if (!J.areas.has(KEY.deck(s))) return []; const q = J.areas.get(KEY.deck(s)), r = J.area(q); return [[AT.STOP + s, r.e >= 0 ? { line: d.line, kind: END.area, sheet: r.sheet, no: r.no, e: r.e, t: r.t } : null]]; })), rail = (a, run) => { const line = T.lineOf(run), want = deck.get(a).line; return line.type === 'metro' && (!want || line.name === want); }, up = new Set() /* entries whose stop is such a platform: twice their number for where they begin, one more for where they end */;
  if (deck.size) for (let i = 0; i < N; i++) { const o = i * W7, what = L[o + 1] & 255, a = L[o + 2], q = L[o + 5]; if (what === act.stop && deck.get(a) && rail(a, T.runOf(L[o + 4]))) { up.add(i * 2); if (q >= 0 && L[q * W7 + 3] === a) up.add(q * 2 + 1); } else if ((what === act.walk || what === act.run) && deck.get(a) && q >= 0 && (L[q * W7 + 1] & 255) === act.aboard && rail(a, L[q * W7 + 2])) up.add(i * 2); }
  const box = few.length > 20 ? null : few.reduce((b, s) => [Math.min(b[0], s.box[0]), Math.min(b[1], s.box[1]), Math.max(b[2], s.box[2]), Math.max(b[3], s.box[3])], [1e9, 1e9, -1e9, -1e9]), hits = (a, b) => { if (!box) return true; const [ax, az] = W.xz(a), [bx, bz] = W.xz(b), m = Math.hypot(ax - bx, az - bz) * 0.3 + 60; return Math.min(ax, bx) - m < box[2] && Math.max(ax, bx) + m > box[0] && Math.min(az, bz) - m < box[3] && Math.max(az, bz) + m > box[1]; };

  // ---- tables outside cafés: who sits there. As many as would like to and find a table free that is large enough; friends who sit down in the same moment share it. LIKE: how many would rather sit outside, by the hour: the few tables there fill first, but the evenings are cool
  const tabs = new Map(), GUEST = new Set([act.eat, act.coffee, act.drinks, act.ice, act.buffet]), LIKE = h => h < 7 || h >= 22.5 ? 0.06 : h < 11 ? 0.55 : h < 16.5 ? 0.72 : h < 19 ? 0.55 : 0.38; for (const t of seating()) { const q = J.areas.get(KEY.table(t.no)); if (!q) continue; const v = { sheet: q[0], no: q[1], n: t.seats.length, busy: [] }, l = tabs.get(t.shop); if (l) l.push(v); else tabs.set(t.shop, [v]); } let guests = 0, sat = null;
  const table = (i, t0, t1, what, a, p, n) => {
    const l = tabs.get(a); if (!l || t1 - t0 < 240) return null; if (sat && sat.a === a && sat.t === t0 && sat.what === what) { sat.at?.busy.push([t0, t1]); return sat.at; } for (let j = i + 1; j < N && j < i + 60; j++) { const o = j * W7; if (L[o] !== t0) break; if (L[o + 2] === a && (L[o + 1] & 255) === what) n += party(L[o + 6], (t0 + t1) / 2, [L[o + 6]]).length; }
    const at = roll(W.seed, 'sits outside', p, t0) < LIKE((t0 / H + 4) % 24) ? l.filter(q => q.n >= n && !q.busy.some(b => b[0] < t1 + 240 && b[1] + 240 > t0)).sort((x, y) => x.n - y.n)[0] ?? null : null; at?.busy.push([t0, t1]); sat = { a, t: t0, what, at }; return at;
  };

  // ---- who has the dog along: every walk from the door of the home until they are back, on an outing with the dog
  const leash = new Uint8Array(N), since = new Int32Array(S.home.length).fill(-1), dogs = new Uint8Array(S.home.length), tied = (p, from) => { for (let i = from; i >= 0 && i >= since[p]; i = L[i * W7 + 5]) if ([act.walk, act.run].includes(L[i * W7 + 1] & 255)) leash[i] = 1; };
  for (let i = 0; i < N; i++) { const o = i * W7, p = L[o + 6], what = L[o + 1] & 255; if (L[o + 3] < 0 && what === act.dog && !(L[o + 2] < 0 || L[o + 2] === S.home[p])) dogs[p] = 1; else if (L[o + 3] < 0 && what !== act.with && (L[o + 2] < 0 || L[o + 2] === S.home[p])) { if (dogs[p]) tied(p, L[o + 5]); dogs[p] = 0; since[p] = i; } }
  { const last = new Int32Array(S.home.length).fill(-1); for (let i = 0; i < N; i++) last[L[i * W7 + 6]] = i; for (let p = 0; p < dogs.length; p++) if (dogs[p]) tied(p, last[p]); }

  // ---- everything that happens in the open
  const paces = [0, 0, 0, 0, 0], ask = new Int32Array(ACT.length); let walks = 0, stays = 0, last = performance.now();
  const lay = (i, what, why, p, t0, t1, a, b, A, B) => {
      const sa = A ? A.e * 256 + Math.round(A.t * 255) : W.spot(a), sb = B ? B.e * 256 + Math.round(B.t * 255) : W.spot(b), way = W.walk.path(sa, sb, p * 2 + 1 + (a < b ? 1 : 0)); if (!way?.length) { note('walks without a way'); return; }
      // The day counts from the middle of a station. From an exit nearer to the goal the way is shorter: they come up later, or go down earlier.
      const all = way.reduce((s, q) => s + q.s, 0) || 1, short = A?.many || B?.many ? Math.min(1, all / Math.max(1, W.walk.time(W.spot(a), W.spot(b)))) : 1, from = A?.many ? t1 - (t1 - t0) * short : t0, to = A?.many ? t1 : t0 + (t1 - t0) * short; if (to - from < 2) return; const k = (to - from) / all, m = party(p, (t0 + t1) / 2, [p]); let t = from, any = false; const pace = W.walk.length(way) / Math.max(1, to - from); paces[pace < 0.5 ? 0 : pace < 0.8 ? 1 : pace < 1.7 ? 2 : pace < 2.2 ? 3 : 4]++;
      for (let j = 0; j < way.length;) {
        const s = J.sheetOf[way[j].edge]; let z = j, u = t; while (z < way.length && J.sheetOf[way[z].edge] === s) u += way[z++].s * k; if (s !== 255 && wanted[s]) {
          const R = out[s], n = net[s], first = j === 0 && A && A.sheet === s, final = z === way.length && B && B.sheet === s, list = way.slice(j, z).map(q => [J.local[q.edge], q.t0, q.t1]); const own = first && J.sheetOf[A.e] === s ? J.local[A.e] : -1; if (own >= 0 && list[0][0] !== own) list.unshift(A.t < 0.5 ? [own, 1e-6, 0] : [own, A.t, A.t]); /* a door right at a corner: its own edge comes first all the same */ const c = n.write(list); if (!c || c.turns.length > 250) note(c ? 'ways with too many turns' : 'ways that do not fit the net'); else {
            const ka = first ? A.kind : END.border, kb = final ? B.kind : END.border, from = R.c.n; for (const v of c.turns) R.c.push(v); const free = list.reduce((q, [e, u0, u1]) => q + n.time(e, u0, u1), 0), mate = R.q.n; for (let q = 1; q < m.length; q++) R.q.push(m[q]);
            R.w.add(Math.round(t), Math.round(u), Math.round(u - t - free), (what === act.run ? 1 : 0) | ka << 1 | kb << 3 | (c.from & 1) << 5, ka === END.border ? c.from : A.no, kb === END.border ? 0 : B.no, from, R.c.n, p, mate, m.length - 1, leash[i] ? act.dog : what, why, i); walks++; any = true; } }
        j = z; t = u;
      } if (any && !A) note('walks from nowhere'); if (any && !B) note('walks to nowhere');
  };
  // Whoever has to wait more than a few minutes for a taxi in the street, as after a ride on the bus, looks about, walks to a café, a shop or a hotel near by that is open and is fetched from its door.
  const room = roomsNear(W, J, day.life.K.date(day.day).wd), stand = (R, i, t0, t1, A, p, m, what, why) => { const mate = R.q.n; for (let q = 1; q < m.length; q++) R.q.push(m[q]); R.s.add(t0, t1, A.kind, A.no, p, mate, m.length - 1, what, why, i); stays++; };
  // Some gardens hold only so many: whoever comes when they are full is in the tea house, in a shop or a café beside it, from the way in to the way out.
  const via = new Map(), hid = new Map(); for (const g of GARDENS) {
    const l = Array.from({ length: W.nPlaces }, (_, i) => i).find(i => g.name.test(W.placeName(i))); if (l === undefined) continue; const [X, Z] = W.xz(l), wd = day.life.K.date(day.day).wd, rooms = []; for (let i = 0; i < W.nPlaces; i++) { if (g.rooms ? !g.rooms.test(W.placeName(i)) : !g.kinds?.test(W.kind(i))) continue; const [x, z] = W.xz(i); if (Math.hypot(x - X, z - Z) < (g.reach ?? 150)) for (const k of J.byKey.get(KEY.place(i)) ?? []) { const q = J.door(k); if (q.e >= 0) rooms.push({ w: week(W.hours(i))[wd] ?? [], B: { kind: 0, sheet: q.sheet, no: q.no, e: q.e, t: q.t } }); } }
    const of = new Map(), all = []; for (let i = 0; i < N; i++) { const o = i * W7, k = L[o + 5]; if ((L[o + 1] & 255) === act.with) continue; if (L[o + 2] === l && L[o + 3] < 0) { let v = of.get(k); if (!v) all.push(v = { p: L[o + 6], t0: L[o], before: k, list: [], after: -1 }); of.set(i, v); v.list.push(i); v.t1 = Math.min(DAY, end[i]); } else { const v = of.get(k); if (v && v.after < 0) v.after = i; } }
    let now = [], n = 0, most = 0, went = 0; const walk = i => i >= 0 && [act.walk, act.run].includes(L[i * W7 + 1] & 255); for (const v of all.sort((a, b) => a.t0 - b.t0)) { now = now.filter(q => q.t1 > v.t0 || (n -= q.n, false)); v.n = party(v.p, (v.t0 + v.t1) / 2, [v.p]).length; const m = 240 + v.t0 / 60, open = rooms.filter(r => r.w.some(([a, b]) => a <= m + 5 && b >= m + 20)); const cap = typeof g.most === 'function' ? g.most(m, wd > 4) : g.most; if (n + v.n <= cap || !open.length) { now.push(v); n += v.n; most = Math.max(most, n); continue; } const { B } = open[Math.floor(roll(W.seed, 'in the garden', v.p, v.t0) * open.length)]; went += v.n; for (const i of v.list) hid.set(i, B); if (walk(v.before) && L[v.before * W7 + 3] === l) via.set(v.before * 2 + 1, B); if (walk(v.after) && L[v.after * W7 + 2] === l) via.set(v.after * 2, B); }
    log(`${W.placeName(l)}: ${all.reduce((s, v) => s + v.n, 0)} people in the day, at most ${most} out at once, ${went} indoors when these were full; ${rooms.length} doors`);
  }
  for (let i = 0; i < N; i++) {
    const o = i * W7, t1 = Math.min(DAY, end[i]), t0 = L[o], what = L[o + 1] & 255, why = L[o + 1] >> 8 & 255, a = L[o + 2], b = L[o + 3], p = L[o + 6]; if (what === act.with || t1 - t0 < 2) continue; if (performance.now() - last > 15000) { last = performance.now(); log(`${Math.round(i / N * 100)} %`); }
    if ((what === act.walk || what === act.run) && b >= 0) {
      if (a === b || !(W.spot(a) >= 0) || !(W.spot(b) >= 0) || !hits(a, b)) continue; lay(i, what, why, p, t0, t1, a, b, via.get(i * 2) ?? (up.has(i * 2) ? deck.get(a) : touch(a, p, b)), via.get(i * 2 + 1) ?? (up.has(i * 2 + 1) ? deck.get(b) : touch(b, p, a))); continue;
    }
    if (a >= 0 && a < AT.HOME && GUEST.has(what) && tabs.has(a)) { const m = party(p, (t0 + t1) / 2, [p]), at = table(i, t0, t1, what, a, p, m.length); if (at) { guests += m.length; if (wanted[at.sheet]) { const R = out[at.sheet], mate = R.q.n; for (let q = 1; q < m.length; q++) R.q.push(m[q]); R.s.add(t0, t1, END.area, at.no, p, mate, m.length - 1, what, why, i); stays++; ask[what]++; } continue; } }
    if (hid.has(i)) { const B = hid.get(i); if (what === act.hail && wanted[B.sheet]) stand(out[B.sheet], i, t0, t1, B, p, party(p, (t0 + t1) / 2, [p]), what, why); continue; }
    const l = a >= 0 ? a : S.home[p]; if (l < 0 || RIDES.has(what) || far(l) || l >= AT.STOP && l < AT.AWAY && T.kind[l - AT.STOP] > 0 && T.kind[l - AT.STOP] < 4 || !(DOORSTEP.has(what) || open(l)) || STYLE[ACT[what]] === null) continue; const A = up.has(i * 2) ? deck.get(l) : touch(l, p); if (!A) { if (!box || hits(l, l)) note('stays without a place'); continue; }
    if (what === act.hail && A.kind === END.area && t1 - t0 > 260) { const q = room(l, A, p, t0, t1); if (q) { const m = party(p, (t0 + t1) / 2, [p]), seen = view.words.outside(what, l, m), go = Math.round(t0 + 10 + 35 * roll(W.seed, 'looks about', p, t0)), there = Math.round(go + q.s * 1.1); note('wait for a taxi indoors', m.length); if (wanted[A.sheet]) stand(out[A.sheet], i, t0, go, A, p, m, seen, why); lay(i, act.walk, why, p, go, there, l, l, A, q.B); if (wanted[q.B.sheet]) stand(out[q.B.sheet], i, there, t1, q.B, p, m, what, why); ask[what]++; continue; } note('wait for a taxi in the street', party(p, (t0 + t1) / 2, [p]).length); }
    if (!wanted[A.sheet]) continue; const R = out[A.sheet], m = party(p, (t0 + t1) / 2, [p]), mate = R.q.n; for (let q = 1; q < m.length; q++) R.q.push(m[q]); R.s.add(t0, t1, A.kind, A.no, p, mate, m.length - 1, view.words.outside(what, l, m), why, i); stays++; ask[what]++;
  } if (stat['ways that do not fit the net'] > walks / 1000) throw new Error(`${stat['ways that do not fit the net']} ways do not fit the net, only ${walks} do`); log(`${guests} guests at ${[...tabs.values()].reduce((n, l) => n + l.length, 0)} tables outside cafés`); log(`${walks} pieces of walks, ${stays} stays; paces under 0.5, 0.8, 1.7, 2.2 and more m/s: ${paces.join(', ')}`); log(Object.entries(stat).map(q => q.join(' ')).join(', ')); log(`${leash.reduce((a, b) => a + b, 0)} walks with a dog`); log('stays: ' + [...ask.keys()].filter(k => ask[k]).sort((a, b) => ask[b] - ask[a]).slice(0, 24).map(k => `${ACT[k]} ${ask[k]}`).join(', '));

  const { cast, build, body, slow, age, dress, pace: own } = wear ?? await wardrobe(view), hours = new Hours({ day: day.day, people: W.nPeople, seed: W.seed, build, pace: own });

  // ---- the files
  const seen = new Uint8Array(S.log.tail.length), about = []; let persons = 0; for (let s = 0; s < J.S.length; s++) {
    if (!wanted[s]) continue; const R = out[s], name = J.S[s].name, byTime = (Q, n) => Uint32Array.from({ length: n }, (_, i) => i).sort((x, y) => Q.t0[x] - Q.t0[y] || Q.who[x] - Q.who[y]), WO = byTime(R.w, R.w.n), SO = byTime(R.s, R.s.n); for (let h = 0; h < 24; h++) {
      const a = h * H, b = a + H, w1 = WO.filter(i => R.w.t0[i] < b && R.w.t1[i] > a), s1 = SO.filter(i => R.s.t0[i] < b && R.s.t1[i] > a), ids = new Set(); for (const [Q, l] of [[R.w, w1], [R.s, s1]]) for (const i of l) { ids.add(Q.who[i]); for (let k = 0; k < Q.mates[i]; k++) ids.add(R.q.a[Q.mate[i] + k]); } const I = Uint32Array.from(ids).sort(), row = new Map(Array.from(I, (p, i) => [p, i])); for (const p of I) { dress(p); if (!seen[p]) { seen[p] = 1; persons++; } }
      const wide = I.length > 65535 ? Uint32Array : Uint16Array, mates = (Q, l) => wide.from(Array.from(l).flatMap(i => Array.from({ length: Q.mates[i] }, (_, k) => row.get(R.q.a[Q.mate[i] + k])))), wc = []; for (const i of w1) for (let k = R.w.from[i]; k < R.w.to[i]; k++) wc.push(R.c.a[k]); const col = (Q, l, k, T) => T.from(l, i => Q[k][i]);
      hours.add(name, net[s], h, { id: I },
        { wt: col(R.w, w1, 't0', Uint32Array), wl: Int16Array.from(w1, i => Math.max(-32767, Math.min(32767, R.w.late[i]))), wk: col(R.w, w1, 'flag', Uint8Array), wa: col(R.w, w1, 'a', Uint16Array), wb: col(R.w, w1, 'b', Uint16Array), wn: Uint8Array.from(w1, i => R.w.to[i] - R.w.from[i]), wc: Uint8Array.from(wc), ww: wide.from(w1, i => row.get(R.w.who[i])), wm: col(R.w, w1, 'mates', Uint8Array), wq: mates(R.w, w1), wx: col(R.w, w1, 'act', Uint8Array), wy: col(R.w, w1, 'why', Uint8Array) },
        { st: col(R.s, s1, 't0', Uint32Array), sd: Uint32Array.from(s1, i => R.s.t1[i] - R.s.t0[i]), sk: col(R.s, s1, 'flag', Uint8Array), sp: col(R.s, s1, 'p', Uint16Array), sw: wide.from(s1, i => row.get(R.s.who[i])), sm: col(R.s, s1, 'mates', Uint8Array), sq: mates(R.s, s1), sx: col(R.s, s1, 'act', Uint8Array), sy: col(R.s, s1, 'why', Uint8Array) }); } about.push({ name, walks: R.w.n, stays: R.s.n });
  } log('counted'); const file = hours.write(dir, { n: body.length, body: Uint8Array.from(body, b => b + 1), slow, age }); for (const a of about) Object.assign(a, file.sheets.find(q => q.name === a.name)); about.sort((a, b) => b.bytes - a.bytes); log(`${persons} people in the open, ${(file.bytes / 1e6).toFixed(1)} MB for the day and ${Math.round(file.folk / 1000)} KB for everybody; ${(file.quick / file.walks * 100).toFixed(1)} % of the ways are the quickest; largest hour ${Math.round(Math.max(...about.map(a => a.most)) / 1000)} KB; ${about.slice(0, 12).map(a => `${a.name} ${a.walks}/${a.stays} ${(a.bytes / 1e6).toFixed(2)}`).join(', ')}`);
  const { floors } = await pier(); aboutFile(dir, o => { o.floors = floors; o.bodies = cast.map(c => c.id); o.people = W.nPeople; /* ids from here on are visitors */ const was = o.days[day.day]; o.days[day.day] = { ...was, words: day.life.K.date(day.day).words, sheets: [...new Set([...(was?.sheets ?? []), ...few.map(s => s.name)])].sort() }; }); return { J, net, out, about, stat };
}
// Measure strips against the unfitted survey only. Once curb-space has fitted the
// parking to these paths, measuring them again can put riders back inside parked cars.
export async function fittedLanes(dir, fit, read = fs.readFileSync) {
  if (typeof fit !== 'string' || !fit.trim()) throw Error('Give --fitted the folder with the paired roads.bin and parked.bin');
  const world = path.join(ROOT, 'public/world'), folder = path.resolve(fit);
  // A saved fit holds both files together. An installed world also has an
  // unrelated roads.bin at its root, so use the one under life in that layout.
  const roads = fs.existsSync(path.join(folder, 'life', 'roads.bin')) ? path.join(folder, 'life') : folder;
  function same(name, current, approved) {
    const bytes = read(path.join(current, name));
    if (!bytes.equals(read(path.join(approved, name)))) throw Error(name + ' differs from the parking fit');
    return bytes;
  }
  const bytes = same('roads.bin', dir, roads);
  same('parked.bin', world, folder);
  const { Paths } = await import('../../../src/world/life/roads.js');
  const items = await unpack(bytes), bikes = items.find(it => it.name === 'bikes')?.data;
  if (!bikes?.bo || !bikes.bg || !bikes.bl) throw Error('Missing or incomplete fitted bicycle paths');
  const B = new Paths(items);
  if (B.bo.length !== B.m * 2 || B.bg.length !== B.m || B.bl.length !== Math.ceil(B.m / 4)) {
    throw Error('Missing or incomplete fitted bicycle paths');
  }
  if (B.mark() !== B.stamp) throw Error('Bicycle turns differ from the street table');
  return B.stamp;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { open, box, args, memory } = await import('../../life/open.mjs');
  const dir = args.dir ? path.resolve(String(args.dir)) : OUT;
  if (args.fitted) await fittedLanes(dir, args.fitted);
  const { View } = await import('../../../src/life/view.js'), number = +(args.day ?? 179), list = args.sheets && args.sheets !== true ? String(args.sheets).split(',') : null, t0 = performance.now(), life = await open(+(args.seed ?? 1)), day = life.day(number, { box: list ? box(list[0]) : null, books: false }); console.log(`planned after ${((performance.now() - t0) / 1000).toFixed(0)} s; ${memory()}`); day.run(); console.log(`the day has happened after ${((performance.now() - t0) / 1000).toFixed(0)} s; ${memory()}`); const view = new View(day);
  if (args.check) {
    const { check } = await import('../../life/test.mjs');
    if (check(day, { sheet: list?.[0] ?? 'all', show: args.show ?? 0 })) process.exitCode = 1;
    console.log(memory());
  }
  // Room for as many as come: the crowds of this day are written down, and with --stage 5 the ground plans of all sheets are made again by five helpers before the files are written.
  if (!list) { const f = path.join(FACTS, 'crowds.json'), W = life.W, T = W.transit, old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, all = old.of === W.nPlaces ? old : { of: W.nPlaces, days: {} }, C = all.days[number] = crowds(view); fs.writeFileSync(f, JSON.stringify(all)); console.log('most people at once: ' + Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 50).map(([k, n]) => `${n} ${+k >= 2e6 ? 'at the stop ' + T.names[+k - 2e6] : W.placeName(+k) || W.kind(+k) + ' at ' + W.xz(+k).map(Math.round)}`).join(', '));
    if (args.stage) { const r = spawnSync(process.execPath, ['--max-old-space-size=6000', path.join(ROOT, 'tools/bake/life/stage.mjs'), '--jobs', String(args.stage), ...(args.dir ? ['--dir', String(args.dir)] : [])], { stdio: ['ignore', 'ignore', 'inherit'] }); console.log(`ground plans after ${((performance.now() - t0) / 1000).toFixed(0)} s, ${r.status ? 'some FAILED' : 'all well'}`); if (r.status) process.exit(1); } }
  // The trips by car come from the same day, so that nobody drives who is on foot at that moment.
  const { drives } = await import('./drives.mjs'), { ridden, runs } = await import('./runs.mjs'), { cards } = await import('./cards.mjs'), { days } = await import('./days.mjs'), { parked } = await import('./parked.mjs'); const cars = await drives(view, { dir }), wear = await wardrobe(view), lead = leads(day.S); for (const p of cars.who) wear.dress(p);
  const { bikes, strips } = await import('./bikes.mjs');
  // Check once more after the simulation, in case either input changed during the run.
  if (args.fitted) await fittedLanes(dir, args.fitted);
  else await strips({ dir });
  await bikes(view, { dir, wear, lead }); // those on bicycles stand in the same files, behind the cars
  // The buses and everybody in them; lines.bin (lines.mjs) has to fit the present table of streets.
  await ridden(view, { wear, lead }); await runs(number, { dir }); await bake(view, list, { dir, wear, lead }); console.log(memory()); if (args.hours) process.exit(process.exitCode ?? 0); // --hours: the footways and hours alone
  // Who they all are, and their whole day in words.
  await cards(life, { dir }); await days(view, { dir }); await parked(view, { dir }); // and whose car stands where along the curbs
  console.log(`all written after ${((performance.now() - t0) / 1000).toFixed(0)} s; ${memory()}`);
}
