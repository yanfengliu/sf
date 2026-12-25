// The buses of a day as the page loads them: which trip runs when, with which operator, who rides in it from where to where. How they drive, src/world/life/driving.js works out.
//   await ridden(view, { wear, lead, say })   every ride of the simulated day, of all lines, as the day left it: data/work/life/rides/<day>.bin. page.mjs calls it
//   await runs(day, { dir, say })             the files of the page from that. Alone: node tools/bake/life/runs.mjs --day 179 [--dir folder], a few seconds; after lines.mjs
//   node tools/bake/life/runs.mjs --day 179 --sheet J3     lets the day happen for one sheet and writes both (for trying things out: few riders)
// public/world/life/lines/<day>.bin       runs { rp pattern (lines.bin), rs start (tenths of a second after 04:00), rf how much longer than planned everything takes (1/10000), rt row of its times, rv vehicle, rd operator (4294967295: from outside the city, not simulated), rg which body they have, rh how tall they are, rc conductor of a cable car (4294967295: none), rcb and rch their body and height,
//                                         rb people aboard when it leaves each stop of its pattern, rx people who get on or off there }
// public/world/life/lines/<day>/<k>.bin   riders of the trips k * 256 to k * 256 + 255 { nn how many each trip has, na the stop they get on at, nz the stop they get off at (numbers of the pattern), ni who, nw 1: belongs to the one before }, in the order they get on; their bodies stand in folk/<day>.bin
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { ROOT } from '../../data/lib.mjs'; import { pack, unpack } from '../pack.mjs'; import { act } from '../../../src/life/acts.js'; import { about } from './about.mjs';
const W7 = 7, LIFE = path.join(ROOT, 'public/world/life'), WORK = path.join(ROOT, 'data/work/life/rides'), NOBODY = 4294967295; export const TRIPS = 256;

// Who drives and who is the conductor of each trip of a list: by the duties of the day (crew.js). In the record of a day an operator is simply at work.
export function crewOf(view, list) { const K = view.day.life.K.crews, d = view.day.day, on = k => Uint32Array.from(list, n => { const c = K.of(d, n)?.[k]; return c >= 0 ? c : NOBODY; }); return [on(0), on(1)]; }
export async function ridden(view, { wear, lead, say = console.log }) {
  const { S, W } = view, T = W.transit, day = view.day, L = S.log.a, N = S.log.n, { end, party } = lead, list = [...T.list].sort((a, b) => T.start[a] - T.start[b]), row = new Map(list.map((n, i) => [n, i])), [driver, second] = crewOf(view, list), R = []; let lost = 0;
  for (let i = 0; i < N; i++) {
    const o = i * W7, what = L[o + 1] & 255, n = L[o + 4]; if (what !== act.aboard || n < 0) continue; const r = row.get(n); if (r === undefined) { lost++; continue; }
    const ix = T.ix[T.tpat[T.base(n)]], a = ix[L[o + 3] & 1023], b = ix[L[o + 3] >> 10], p = L[o + 6]; if (!(a >= 0) || !(b > a)) { lost++; continue; } party(p, (L[o] + end[i]) / 2, [p]).forEach((q, k) => { wear.dress(q); R.push([r, a, b, q, k ? 1 : 0]); });
  }
  const looks = (who, a) => Uint8Array.from(who, p => { if (p === NOBODY) return 0; wear.dress(p); return a[p]; }); R.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const U = (T, k) => T.from(R, v => v[k]), buf = pack([{ name: 'trips', day: day.day, words: day.life.K.date(day.day).words, data: { tp: Uint16Array.from(list, n => T.tpat[T.base(n)]), ts: Int32Array.from(list, n => Math.round(T.start[n] * 10)), tf: Uint16Array.from(list, n => Math.min(65535, Math.round(T.fac[n] * 1e4))), tt: Uint16Array.from(list, n => T.ttime[T.base(n)]), tv: Uint16Array.from(list, n => T.veh(n)), td: driver, tc: second, tb: looks(driver, wear.body), th: looks(driver, wear.tall), tcb: looks(second, wear.body), tch: looks(second, wear.tall) } },
    { name: 'rides', data: { rr: U(Uint32Array, 0), ra: U(Uint8Array, 1), rz: U(Uint8Array, 2), ri: U(Uint32Array, 3), rw: U(Uint8Array, 4) } }]);
  fs.mkdirSync(WORK, { recursive: true }); fs.writeFileSync(path.join(WORK, `${day.day}.bin`), buf); say(`${list.length} trips of all lines, ${R.length} rides, ${lost} left out; ${(buf.length / 1e6).toFixed(1)} MB in data/work/life/rides`); return R.length;
}

// → { trips, rides }
export async function runs(day, { dir = LIFE, say = console.log } = {}) {
  const file = [path.join(dir, 'lines.bin'), path.join(LIFE, 'lines.bin')].find(f => fs.existsSync(f)), [lines] = await unpack(fs.readFileSync(file)), pm = lines.data.pm.array, pn = lines.data.pn.array, A = i => Object.fromEntries(Object.entries(i.data).map(([k, v]) => [k, v.array ?? v])), [trips, rides] = await unpack(fs.readFileSync(path.join(WORK, `${day}.bin`))), t = A(trips), r = A(rides), all = t.tp.length, first = new Uint32Array(all + 1); for (const v of r.rr) first[v + 1]++; for (let i = 0; i < all; i++) first[i + 1] += first[i];
  const rf = [path.join(dir, 'rails.bin'), path.join(LIFE, 'rails.bin')].find(f => fs.existsSync(f)), rail = new Set(rf ? (await unpack(fs.readFileSync(rf))).find(i => i.name === 'rails').data.wp.array : []); /* streetcars and light rail run on tracks of their own */ const list = []; for (let i = 0; i < all; i++) if (pm[t.tp[i]] > 0 || rail.has(t.tp[i])) list.push(i); const rb = [], rx = []; let none = 0, riders = 0, most = 0;
  for (const i of list) { const m = pn[t.tp[i]], a = new Int32Array(m + 1), x = new Int32Array(m); for (let k = first[i]; k < first[i + 1]; k++) { a[r.ra[k]]++; a[r.rz[k]]--; x[r.ra[k]]++; x[r.rz[k]]++; } riders += first[i + 1] - first[i]; let s = 0; for (let j = 0; j < m; j++) { s += a[j]; most = Math.max(most, s); rb.push(Math.min(255, s)); rx.push(Math.min(255, x[j])); } if (t.td[i] === NOBODY) none++; }
  // The buses of the neighbours come with drivers who live outside the city and are not simulated: nobody's name, but somebody sits at the wheel, on every trip of a vehicle the same.
  const known = list.filter(i => t.td[i] !== NOBODY && t.th[i]), tb = t.tb.slice(), th = t.th.slice(); if (known.length) for (const i of list) if (t.td[i] === NOBODY) { const o = known[(t.tv[i] * 7919 + 13) % known.length]; tb[i] = t.tb[o]; th[i] = t.th[o]; }
  const of = (T, a) => T.from(list, i => a[i]), D = path.join(dir, 'lines', String(day)), buf = pack([{ name: 'runs', day, stamp: lines.stamp, size: TRIPS, data: { rp: of(Uint16Array, t.tp), rs: of(Int32Array, t.ts), rf: of(Uint16Array, t.tf), rt: of(Uint16Array, t.tt), rv: of(Uint16Array, t.tv), rd: of(Uint32Array, t.td), rg: of(Uint8Array, tb), rh: of(Uint8Array, th), rc: of(Uint32Array, t.tc), rcb: of(Uint8Array, t.tcb ?? []), rch: of(Uint8Array, t.tch ?? []), rb: Uint8Array.from(rb), rx: Uint8Array.from(rx) } }]);
  fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(D + '.bin', buf); let bytes = 0, big = 0;
  for (let k = 0; k * TRIPS < list.length; k++) {
    const part = list.slice(k * TRIPS, k * TRIPS + TRIPS), I = part.flatMap(i => Array.from({ length: first[i + 1] - first[i] }, (_, j) => first[i] + j)), col = (T, a) => T.from(I, j => a[j]), b = pack([{ name: 'riders', part: k, data: { nn: Uint16Array.from(part, i => first[i + 1] - first[i]), na: col(Uint8Array, r.ra), nz: col(Uint8Array, r.rz), ni: col(Uint32Array, r.ri), nw: col(Uint8Array, r.rw) } }]);
    fs.writeFileSync(path.join(D, `${k}.bin`), b); bytes += b.length; big = Math.max(big, b.length);
  }
  about(dir, o => { (o.days[day] ??= { words: trips.words, sheets: [] }).lines = lines.stamp; }); say(`${list.length} trips of buses and streetcars, ${none} without an operator, ${riders} rides, at most ${most} people in one; ${(buf.length / 1024).toFixed(0)} KB for the trips, ${(bytes / 1e6).toFixed(1)} MB for the riders (largest file ${(big / 1024).toFixed(0)} KB)`); return { trips: list.length, rides: riders };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { open, box, args, memory } = await import('../../life/open.mjs'), dir = args.dir ? path.resolve(String(args.dir)) : LIFE, number = +(args.day ?? 179);
  if (args.sheet) { const { View } = await import('../../../src/life/view.js'), { leads, wardrobe } = await import('./page.mjs'), t0 = performance.now(), life = await open(+(args.seed ?? 1)), day = life.day(number, { box: box(args.sheet), books: false }); day.run(); console.log(`the day has happened after ${((performance.now() - t0) / 1000).toFixed(0)} s; ${memory()}`); const view = new View(day); await ridden(view, { wear: await wardrobe(view), lead: leads(day.S) }); await runs(number, { dir }); console.log(memory()); }
  else await runs(number, { dir });
}
