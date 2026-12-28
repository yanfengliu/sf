// The houses south of the county line, in Daly City and Brisbane: what one sees from the city's southern hills and from above it. For tools/bake/city.mjs --south and houses/roofs.mjs --south -> public/world/homes/12.bin and 13.bin (SOUTH in src/world/town/record.js).
//   HOMES=.cache/south: city.mjs --south, roofs.mjs --south --only -8048,10380,5520,10740; then city.mjs --south once more, without HOMES
// No survey and no assessor's roll of that county is used here. Outlines, streets and the few known facts come from the open map. Heights and roofs are those of the laser scan as far as it reaches, 300 m past the line; every house beyond takes them from a scanned one of nearly the same plan. Age and kind follow from where a house stands.
import { load } from '../../data/index.mjs'; import { area2, bbox, hashStr, grid } from '../../build/geo.mjs'; import { clamp } from '../lib.mjs'; import { kindOf, moodOf } from './kinds.mjs'; import { T } from '../../../src/world/buildings/types.js';
import { sheetAt } from '../../../src/world/sheets.js';
let openScan; export const open = async () => { ({ openScan } = await import('./roofs.mjs')); }; // not at the top: roofs.mjs itself calls lend()
export const LINE = 10408, END = 11745, SEEN = 10726; // z of the county line, of the end of the ground, of the end of the scan
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }, mix = (a, b, k = 0) => { let h = Math.imul(Math.floor(a) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(Math.floor(b) + k * 7919 + 0x7F4A7C15 | 0, 0xC2B2AE35); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
// The quarters: which of the city's own looks most like it, the first and the last years of building, the depth of the front yards in metres. Westlake is by the builder of the Sunset.
const QUARTERS = [
  { name: 'Westlake', in: (x, z) => x < -4780 && x > -6500, like: 'Parkside', years: [1949, 1962], yard: 4.4 },
  { name: 'Westlake Palisades', in: x => x <= -6500, like: 'Lakeshore', years: [1956, 1968], yard: 4.8 },
  { name: 'Broadmoor', in: (x, z) => x < -3600 && z > 11330, like: 'Merced Manor', years: [1947, 1958], yard: 5 },
  { name: 'Daly City', in: x => x < -2900, like: 'Outer Mission', years: [1912, 1948], yard: 1.6 },
  { name: 'Crocker', in: x => x < -1500, like: 'Croker Amazon', years: [1926, 1951], yard: 2.4 },
  { name: 'Southern Hills', in: x => x < -500, like: 'Croker Amazon', years: [1948, 1966], yard: 3 },
  { name: 'Bayshore', in: (x, z) => z < 11150, like: 'Visitacion Valley', years: [1924, 1952], yard: 2.2 },
  { name: 'Brisbane', in: () => true, like: 'Visitacion Valley', years: [1922, 1968], yard: 2.6 }], quarterAt = (x, z) => QUARTERS.find(q => q.in(x, z));
// Houses of one street went up together: the year changes slowly from place to place, and by a little from house to house.
const slow = (x, z, g, k) => { const u = x / g, v = z / g, i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), n = (p, q) => mix(i + p, j + q, k); return (n(0, 0) * (1 - a) + n(1, 0) * a) * (1 - b) + (n(0, 1) * (1 - a) + n(1, 1) * a) * b; };

const DRIVEN = /^(residential|secondary|primary|tertiary|unclassified|living_street|trunk)$/;
export const ways = load('roads').filter(r => r.line?.some(p => p[1] > LINE - 120 && p[1] < END + 60));
const roads = ways.filter(r => DRIVEN.test(r.kind ?? '') && !r.bridge && !r.tunnel);
export const streets = () => roads.map(r => ({ line: 1, layer: '', p: r.line }));
const BUSY = roads.filter(r => /primary|secondary|trunk/.test(r.kind)).flatMap(r => r.line.slice(1).map((q, i) => [r.line[i], q])), busy = (x, z) => BUSY.some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 34; });

// What city.mjs reads instead of the survey: the city's own houses along the line, which only stand in the way, then those of the south.
export function* stock(footprints, move, ground, added) {
  // The newer outlines kept by houses/stock.mjs already have city numbers.
  // Keep them here as neighbours and examples for height, never as a second house.
  const printed = new Set(added.map(o => o.id)); let same = 0;
  const own = []; for (const b of footprints()) { if (b.rings[0].every(p => p[1] < LINE - 90)) continue; const raw = move(b.rings)[0]; own.push([bbox(raw), raw]); yield { ...b, raw, city: 1 }; }
  const G = openScan([-8048, LINE - 40, 5520, SEEN + 10]), list = [], seen = [], tally = { city: 0, gone: 0, scan: 0, map: 0, alike: 0 };
  for (const o of load('outlines')) {
    if (o.part || !o.shape || o.z < LINE || o.z > END || o.x < -9400 || o.x > 5600 || /^(roof|carport|parking|bridge|tent|container|static_caravan)$/.test(o.kind ?? '')) continue; const ring = o.shape[0][0], A = Math.abs(area2(ring)) / 2; if (A < 24) continue;
    if (own.some(([b, r]) => o.x > b[0] - 1 && o.x < b[2] + 1 && o.z > b[1] - 1 && o.z < b[3] + 1 && (inside(r, o.x, o.z) || inside(ring, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2)))) { tally.city++; continue; }
    const [x0, z0, x1, z1] = bbox(ring); let lo = 1e9; for (const p of ring) lo = Math.min(lo, ground(...p)); const v = { id: 's' + o.id, o, ring, A, lo, q: quarterAt(o.x, o.z) };
    if (z1 < SEEN && x0 > -8040) { const l = []; for (let z = z0 + 0.3; z < z1; z += 0.6) for (let x = x0 + 0.3; x < x1; x += 0.6) if (inside(ring, x, z)) { const y = G.at(x, z); if (y === y) l.push(y - lo); } if (l.length > 14) { l.sort((a, b) => a - b); v.h = l[Math.floor(l.length * 0.55)]; v.peak = l[Math.floor(l.length * 0.97)]; if (v.h < 1.9) { tally.gone++; continue; } v.scanned = true; tally.scan++; seen.push(v); } }
    list.push(v); }
  const size = A => A < 60 ? 0 : A < 110 ? 1 : A < 190 ? 2 : A < 340 ? 3 : A < 900 ? 4 : A < 2500 ? 5 : 6, by = Array.from({ length: 7 }, () => []); for (const v of seen) by[size(v.A)].push(v.h); for (const l of by) l.sort((a, b) => a - b); // beyond the scan: neighbours are about equally high
  for (const v of list) {
    const { o, A, q, lo } = v, k = o.kind ?? '', main = A > 90 && busy(o.x, o.z), r = mix(o.x * 4, o.z * 4, 3); if (v.h === undefined) { const l = by[size(A)], t = clamp(slow(o.x, o.z, 90, 5) * 0.75 + 0.05 + 0.2 * r, 0, 0.98); if (o.height || o.floors) { v.h = o.height || o.floors * 3.1 + 0.6; tally.map++; } else { v.h = l[Math.floor(l.length * t)] ?? 5.5; tally.alike++; } v.peak = v.h; }
    // GENESIS Station. The map labels a tenant and gives nine levels,
    // but omits the use and height. Its owner reports 13 ft 6 in between
    // decks. Approximate the envelope until the scan reaches this block.
    // See docs/work/buildings.md for the building and construction records.
    const station = A > 3200 && Math.hypot(o.x + 4388.4, o.z - 11148.2) < 5;
    if (station && !v.scanned && !o.height) v.peak = v.h = 9 * 13.5 * 0.3048;
    const works = o.x > -700 && o.z > 11640 || o.x > 850 && o.z < 11300, year = Math.round(q.years[0] + (q.years[1] - q.years[0]) * clamp(slow(o.x, o.z, 170, 1) * 1.3 - 0.15 + (r - 0.5) * 0.12, 0, 1)), use = /^(apart|resid|house|detach|terrace|dorm|semi)/.test(k) ? (A > 330 ? 'MRES' : 'SRES') : /office/.test(k) ? 'COMO' : /hotel/.test(k) ? 'COMH' : /retail|commercial|supermarket/.test(k) ? 'COMR' : /indust|warehouse|storage|hangar/.test(k) ? 'IND' : /school|univ|college|hospital|public|civic|church|government|fire/.test(k) ? 'GOVT' : works && A > 190 ? 'IND' : main && (o.name || A > 230 || r < 0.35) ? 'COMR' : A < 330 ? 'SRES' : A > 1600 ? 'COMR' : 'MRES';
    const city = printed.has(o.id); if (city) same++;
    yield { city, id: v.id, blklot: '', gnd: lo, top: lo + v.h, h: v.h, hmax: Math.max(v.h, v.peak), raw: v.ring, more: { use: station ? 'COMO' : use, year: station ? 2001 : A > 900 ? year + 12 : year, units: station ? 0 : use === 'MRES' ? Math.max(3, Math.round(A * Math.max(1, Math.round(v.h / 3.1)) / 95)) : use === 'SRES' ? 1 : 0, facts: { ...(station ? { levels: 9, type: T.OFFICE_GLASS } : {}), scanned: v.scanned, ok: k || undefined, on: o.name ?? undefined, q: q.like, yard: q.yard } } }; }
  console.log('south:', list.length - same, 'houses,', same, 'already numbered by the city', JSON.stringify(tally));
}
// The kind of a house, by the rules for the quarter of the city it looks like. -> [kind, front yard in 0.4 m, mood of the paint], as in types.json
export function kindFor(b, fl, shops = 0) {
  const f = b.W.map((w, i) => [w, i]).filter(([w]) => w.kind === 0).sort((a, c) => c[0].l - a[0].l)[0]?.[0], all = b.W.reduce((s, w) => s + w.l, 0), us = b.P.map(p => p[0]), vs = b.P.map(p => p[1]), W = Math.max(...us) - Math.min(...us), D = Math.max(...vs) - Math.min(...vs), t = b.facts, x = Math.round(b.X * 4), z = Math.round(b.Z * 4), along = f ? -b.X * f.nz + b.Z * f.nx : b.X;
  const facts = { x: b.X, z: b.Z, along, turn: f && Math.abs(f.nx) > 0.7 ? 1 : 0, A: b.A, w: f?.l ?? 0, W, D, h: b.tall, fl, n: b.units, y: b.year, u: shops && b.use !== 'IND' ? 'COMM' : b.use, q: t.q, rf: b.roof?.kinds.some(k => k.p) ? 'g' : 'f', sd: b.W.filter(w => w.kind === 3 || w.kind === 4).reduce((s, w) => s + w.l, 0) / all, sh: shops, ar: {}, ok: t.ok, on: t.on, no: !f, yard: Math.round(t.yard / 0.4) };
  const kind = t.type ?? (b.use === 'IND' || !f && b.A < 70 ? T.SHED : kindOf(facts, k => mix(x * 8 + k, z), k => (along / 7.62 * 0.381966 + mix(Math.floor(b.X / 160) * 97 + Math.floor(b.Z / 160), k * 2 + facts.turn) + 1000) % 1)); return [kind, Math.min(15, facts.yard), moodOf(facts)];
}
// A laser return fixes the roof in world space. A roof borrowed from a
// neighbour instead follows the foundation. Older files have no source
// flag. The scan pass used the --only box above and rounded headings to
// 1e-5 radians in entryOf(). lend() kept the exact heading. Keep an
// ambiguous roof inside that box at the surveyed elevation.
export const lentTo = (S, x, z) => S[10] ?? (x < -8048 || x > 5520 || z < 10380 || z > 10740 || S[8] !== Math.round(S[8] * 1e5) / 1e5);
export function roofAt(S, x, z, foot) {
  if (!S) return S;
  const lent = lentTo(S, x, z);
  if (!lent || S[9] === foot) return S;
  const shifted = S.slice();
  shifted[9] = foot;
  return shifted;
}

// The walk and the foundation are fitted to each other in successive
// bakes. Use the original elevation sheets for these two decisions so
// moving a step does not in turn move a roof or a garage to another wall.
const terrain = new Map();
export function local(x, z, fallback) {
  const name = sheetAt(x, z);
  if (!name) return fallback(x, z);
  if (!terrain.has(name)) terrain.set(name, grid('dem_' + name));
  const tile = terrain.get(name);
  return tile.at(x, z);
}

// Leave room for a single storey on the high side of a hillside house.
// The roof of a house measured by the laser scan stays where it was found.
export function uphill(b, S, low, ground) {
  if (b.facts?.scanned || S && !lentTo(S, b.X, b.Z)) return 0;
  let high = -Infinity;
  for (const [u, v] of b.P) {
    const h = local(b.X + u, b.Z + v, ground);
    high = Math.max(high, h);
    low = Math.min(low, h);
  }
  return Math.ceil((high - low + 2.45) * 25) / 25;
}

// Roofs for the houses beyond the scan: each takes that of a scanned one with nearly the same plan on a like slope, moved to its own middle, from the strip along the line or from the city's southern quarters. Rows often have the same roof again and again, so neighbours choose alike. T, all: the houses of the south and their entries as in roofs.json, which this completes; C, of: those of the city.
export function lend([T, all], [C, of], record) {
  for (const S of Object.values(all)) S[10] = false; // the scan came first
  const key = (T, i) => `${T.o[i * 2]},${T.o[i * 2 + 1]}`, look = (T, i) => { const r = record(T, i), us = r.ring.map(p => p[0]), vs = r.ring.map(p => p[1]), a = Math.min(...us), b = Math.max(...us), c = Math.min(...vs), d = Math.max(...vs); return { k: key(T, i), a: r.a, y: r.y, x: r.o[0], z: r.o[1], w: b - a, d: d - c, u: (a + b) / 2, v: (c + d) / 2, n: r.ring.length, A: r.area, fall: Math.max(...r.g) - Math.min(...r.g), year: r.year }; };
  const have = [], want = [], good = S => S && S[7] >= 14 && S[6] < 0.9 && S[3].length < 6; for (let i = 0; i < T.n; i++) { const o = look(T, i), S = all[o.k]; if (!S) want.push(o); else if (good(S)) have.push({ ...o, S }); } for (let i = 0; i < C.n; i++) { if (C.o[i * 2 + 1] / 4 + C.z0 < 7000 || C.m[i * 4] > 14) continue; const S = of[key(C, i)]; if (good(S)) have.push({ ...look(C, i), S }); } let n = 0;
  for (const o of want) {
    const l = []; for (const g of have) { const dw = Math.abs(g.w - o.w), dd = Math.abs(g.d - o.d); if (dw > 0.9 + o.w * 0.03 || dd > 1.4 + o.d * 0.03 || Math.abs(g.fall - o.fall) > 2.2) continue; l.push([dw + dd * 0.6 + Math.abs(g.fall - o.fall) * 0.5 + Math.abs(g.year - o.year) / 14 + Math.abs(g.x - o.x) / 2600 + (g.n === o.n ? 0 : 0.5) + mix(g.x, g.z, 9) * 0.6, g]); } if (!l.length) continue; l.sort((a, b) => a[0] - b[0]);
    const g = l[Math.min(l.length - 1, Math.floor((mix(o.x / 70, o.z / 70, 11) * 3 + mix(o.x * 4, o.z * 4, 12) ** 2 * 5)))][1], [us, vs, cell, kinds, up, par, off, seen] = g.S, du = o.u - g.u, dv = o.v - g.v, dy = o.fall - g.fall;
    all[o.k] = [us.map(u => u + du), vs.map(v => v + dv), cell, kinds.map(k => k === null ? null : typeof k === 'number' ? k + dy : k.map(([a, b, y]) => [a, b, y - a * du - b * dv + dy])), up.map(([u, v, w, d, h, y]) => [u + du, v + dv, w, d, h, y === undefined ? y : y + dy]), par, off, seen, o.a, o.y, true]; n++; }
  console.log('south:', have.length, 'roofs of the scan lent to', n, 'of', want.length, 'houses'); return all;
}
