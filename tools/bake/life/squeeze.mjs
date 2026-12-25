// Puts the hours of the page into the small form of src/world/life/squeeze.js: first counts how often what turns up in the whole day, then writes.
//   const H = new Hours({ day, people, seed, build, pace })      pace(id): how much longer than usual somebody takes, the others as src/world/life/bodies.js says
//   H.add(sheet, net, hour, P, W, S)                             an hour in the order of time (laid() of stream.js), net: new Net(…) of the sheet
//   H.write(dir, { n, body, slow, age })                         <sheet>/<day>/<hour>.bin and folk/<day>.bin; body: 1 + number of the body, 0 nobody
//   days(dir, day, head, blocks, places)                         the days of everybody in words (days.mjs): days/<day>.bin with head { list, off, lines, stops }, days/<day>/<k>.bin; a block { k, first, own, n, dn, df, dp … }; places: how many there are in the city
//   rowsOf(F, st, pace)                                          an opened hour → the columns of hour(), in the order of the people; st: a Stream with the footways of the sheet
//   classes(list, net)                                           how many use each door, place and edge in all hours of a sheet → { doors, areas, halves } for new Often()
import fs from 'node:fs'; import path from 'node:path'; import { pack } from '../pack.mjs'; import { Count, Often, Said, Tables, Write, day as lines, folk, hour } from '../../../src/world/life/squeeze.js'; import { END } from '../../../src/world/life/net.js'; import { paceOf } from '../../../src/world/life/bodies.js'; import { Stream, laid } from '../../../src/world/life/stream.js';
// The same edges in the same direction, but for pieces of no length.
const same = (a, b) => { for (let i = 0, j = 0; ; i++, j++) { while (i < a.length && Math.abs(a[i][1] - a[i][2]) < 1e-9) i++; while (j < b.length && Math.abs(b[j][1] - b[j][2]) < 1e-9) j++; if (i === a.length || j === b.length) return i === a.length && j === b.length; if (a[i][0] !== b[j][0] || (a[i][1] > a[i][2]) !== (b[j][1] > b[j][2])) return false; } };
export function rowsOf(F, st, pace) {
  const { P, W, S, cf, wf, sf } = F, n = P.id.length, net = st.nets.get(F.name).net, by = Array.from({ length: n }, () => []), legs = new Map(), own = r => { let k = legs.get(r); if (k === undefined) legs.set(r, k = pace(P.id[r])); return k; }; for (let i = 0; i < W.wt.length; i++) by[W.ww[i]].push([W.wt[i], 1, i]); for (let i = 0; i < S.st.length; i++) by[S.sw[i]].push([S.st[i], 0, i]);
  const U = { n, nw: W.wt.length, ns: S.st.length, h: F.hour * 3600, id: P.id, count: new Uint8Array(n), stat: { quick: 0, none: 0 } }; for (const k of ['is', 'wt', 'wl', 'wk', 'wa', 'wb', 'wn', 'wc', 'wm', 'wq', 'wx', 'wy', 'st', 'sd', 'sk', 'sp', 'sm', 'sq', 'sx', 'sy']) U[k] = [];
  for (let p = 0; p < n; p++) {
    const l = by[p].sort((a, b) => a[0] - b[0] || b[1] - a[1] || a[2] - b[2]); if (l.length > 255) throw new Error('more than 255 ways and stays of one person in an hour'); U.count[p] = l.length;
    for (const [t, w, i] of l) {
      U.is.push(w); if (!w) { U.st.push(t); U.sd.push(S.sd[i]); U.sk.push(S.sk[i]); U.sp.push(S.sp[i]); U.sm.push(S.sm[i]); for (let j = sf[i]; j < sf[i + 1]; j++) U.sq.push(S.sq[j] - p); U.sx.push(S.sx[i]); U.sy.push(S.sy[i]); continue; }
      const it = { f: F, i, walk: true }, way = st.way(it), k = W.wk[i], kb = k >> 3 & 3, others = []; for (let j = wf[i]; j < wf[i + 1]; j++) { others.push(own(W.wq[j])); U.wq.push(W.wq[j] - p); }
      let quick = W.wn[i] === 255, b = kb === END.border && !quick ? 0 : W.wb[i]; if (!way?.length) U.stat.none++; else if (!quick) { const z = way[way.length - 1], g = kb === END.border ? z[0] * 2 + (z[2] < z[1] ? 1 : 0) : b, r = net.quick(k, W.wa[i], g); if (r && same(r, way)) { quick = true; b = g; } } if (quick) U.stat.quick++;
      U.wt.push(t); U.wl.push(Math.round(it.free + W.wl[i] - it.free * paceOf(own(p), others, k & 1))); U.wk.push(quick && (k >> 1 & 3) !== END.border ? k & 31 : k); U.wa.push(W.wa[i]); U.wb.push(b); U.wn.push(quick ? 255 : W.wn[i]); if (!quick) for (let j = cf[i]; j < cf[i + 1]; j++) U.wc.push(W.wc[j]); U.wm.push(W.wm[i]); U.wx.push(W.wx[i]); U.wy.push(W.wy[i]);
    }
  } U.nc = U.wc.length; U.nq = U.wq.length; U.nr = U.sq.length; for (const k of ['wt', 'wl', 'wq', 'st', 'sd', 'sq']) U[k] = Int32Array.from(U[k]); for (const k of ['wa', 'wb', 'sp']) U[k] = Uint16Array.from(U[k]); for (const k of ['is', 'wk', 'wn', 'wc', 'wm', 'wx', 'wy', 'sk', 'sm', 'sx', 'sy']) U[k] = Uint8Array.from(U[k]); return U;
}
// Goes through a file as the others do and only looks at the doors, places and edges.
class Tally { sym(f, c, v) { return v; } num(f, c, v) { return v; } bits(n, v) { return v; } pick(m, v) { return v; } often(o, v) { if (!(v < o.length)) throw new Error(`there is no door, place or edge ${v} among ${o.length}`); o[v]++; return v; } }
export function classes(list, net) { const at = { doors: new Uint32Array(net.dt?.length ?? 0), areas: new Uint32Array(net.ae?.length ?? 0), halves: new Uint32Array(net.m * 2) }, io = new Tally(); for (const U of list) hour(io, U, at); return { doors: Often.of(at.doors), areas: Often.of(at.areas), halves: Often.of(at.halves) }; }
export class Hours {
  constructor(o) { Object.assign(this, o); this.st = new Stream(); this.sheets = new Map(); }
  add(name, net, h, P, W, S) { this.st.nets.set(name, { name, net }); let q = this.sheets.get(name); if (!q) this.sheets.set(name, q = { net, list: [] }); const f = laid(name, h, P, W, S); f.name = name; const U = rowsOf(f, this.st, this.pace); q.list.push(U); return U; }
  write(dir, who) {
    const C = new Count(), { day, people, seed, build } = this, kids = new Set(Object.keys(build.small).map(Number)), use = [], out = { bytes: 0, most: 0, folk: 0, sheets: [], walks: 0, quick: 0 }; folk(C, who, kids);
    for (const [name, q] of this.sheets) { const k = classes(q.list, q.net), at = q.at = Object.fromEntries(Object.entries(k).map(([n, v]) => [n, new Often(v)])); use.push({ name, data: k }); for (const U of q.list) { hour(C, U, at); out.walks += U.nw; out.quick += U.stat.quick; } }
    const T = Tables.of(C), one = new Write(T); folk(one, who, kids); for (const [name, q] of this.sheets) { const D = path.join(dir, name, String(day)); fs.mkdirSync(D, { recursive: true }); let bytes = 0, most = 0; for (const U of q.list) { const w = new Write(T); hour(w, U, q.at); const b = pack([{ name: 'hour', sheet: name, day, hour: U.h / 3600, data: { b: w.done() } }]); fs.writeFileSync(path.join(D, U.h / 3600 + '.bin'), b); bytes += b.length; most = Math.max(most, b.length); } out.bytes += bytes; out.most = Math.max(out.most, most); out.sheets.push({ name, bytes, most }); }
    const b = pack([{ name: 'folk', day, people, seed, build, data: { b: one.done() } }, { name: 'tables', data: T.data() }, ...use]); fs.mkdirSync(path.join(dir, 'folk'), { recursive: true }); fs.writeFileSync(path.join(dir, 'folk', day + '.bin'), b); out.folk = b.length; return out;
  }
}
export function days(dir, day, head, blocks, places) {
  const said = new Said(head.list), use = new Uint32Array(places), C = new Count(), D = path.join(dir, 'days', String(day)), out = { bytes: 0, most: 0, list: 0 }; for (const u of blocks) { for (const k of ['dq', 'sp']) for (const v of u[k]) use[v]++; for (let i = 1; i < u.dk.length; i += 2) use[u.dk[i]]++; } const k = Often.of(use), at = { places: new Often(k) }; for (const u of blocks) lines(C, u, said, at); const T = Tables.of(C); fs.mkdirSync(D, { recursive: true });
  for (const u of blocks) { const w = new Write(T); lines(w, u, said, at); const b = pack([{ name: 'day', first: u.first, own: u.own, data: { b: w.done() } }]); fs.writeFileSync(path.join(D, u.k + '.bin'), b); out.bytes += b.length; out.most = Math.max(out.most, b.length); } const b = pack([{ name: 'lines', day, ...head, data: { places: k } }, { name: 'tables', data: T.data() }]); fs.writeFileSync(D + '.bin', b); out.list = b.length; return out;
}
