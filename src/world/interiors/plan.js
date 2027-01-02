// From the hollow shell to homes, stairs, halls and rooms. Every floor is divided without gaps: each piece of it belongs to exactly one zone, zones share their border lines (the middle of a wall).
// Stairs, light shafts and halls stand above one another; the floor that is hardest to light is laid out first and the others follow it.
import { courtyard } from './court.js';
import { shellOf } from './shell.js';
import { factsOf, homeProgram } from './facts.js';
import { spine, WELL } from './spine.js';
import { Grid, area, box, cut, cutoff, holds, inset, join, minus, overlap, parts, rest, rest as left, deeper, less, within } from './shape.js';
import { rng } from '../buildings/geo.js';
import { fitOf } from './trades.js';
import { flush, porch, rejoin, stoop, under as undercut, NONE } from './stoop.js';
import { corner, garages, renumber, wayIn } from './wayin.js';
import { barred, climbs, common, homesOut, necks, severed, stranded } from './necks.js';

const FAR = 1e8, W1 = 1020, GO = 250, RISE = 0.185, LAND = 980, DOG = 2160, ROUND = 1600; // flight between walls, tread, riser, landing, both flights of a stair that turns
const treads = h => Math.max(2, Math.round(h / RISE) - 1), quad = q => [[[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]]], size = q => (q[2] - q[0]) * (q[3] - q[1]) / 1e6;
const clear = (loops, q) => size(q) < overlap(loops, q) + 0.004;
// Free stretches along x at a height z of the plan (or along z at x, with axis 1).
export function spans(loops, c, axis = 0) { const o = 1 - axis, xs = []; for (const p of loops) for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][o] > c) !== (p[k][o] > c)) xs.push((p[k][axis] - p[i][axis]) * (c - p[i][o]) / (p[k][o] - p[i][o]) + p[i][axis]); xs.sort((a, b) => a - b); const r = []; for (let i = 0; i + 1 < xs.length; i += 2) r.push([xs[i], xs[i + 1]]); return r; }
const spanAt = (loops, z, x) => { const s = spans(loops, z); return s.find(q => q[0] <= x && q[1] >= x) ?? s.sort((a, b) => b[1] - b[0] - a[1] + a[0])[0] ?? null; };
// Stretches of wall that two zones share: [{ a, b, len, n }], n points from p to q.
export function contacts(p, q) {
  const r = []; for (const l of p) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; for (const m of q) for (let j = 0; j < m.length; j++) { const c = m[j], d = m[(j + 1) % m.length]; if ((d[0] - c[0]) * tx + (d[1] - c[1]) * tz >= 0) continue; const e = (c[0] - a[0]) * tz - (c[1] - a[1]) * tx, f = (d[0] - a[0]) * tz - (d[1] - a[1]) * tx; if (Math.abs(e) > 4 || Math.abs(f) > 4) continue; const s0 = Math.max(0, (d[0] - a[0]) * tx + (d[1] - a[1]) * tz), s1 = Math.min(L, (c[0] - a[0]) * tx + (c[1] - a[1]) * tz); if (s1 - s0 > 1) r.push({ a: [a[0] + tx * s0, a[1] + tz * s0], b: [a[0] + tx * s1, a[1] + tz * s1], len: s1 - s0, n: [tz, -tx] }); } }
  const o = []; for (const s of r.sort((x, y) => y.len - x.len)) { const e = o.find(t => t.n[0] === s.n[0] && t.n[1] === s.n[1] && (Math.hypot(t.b[0] - s.a[0], t.b[1] - s.a[1]) < 3 || Math.hypot(t.a[0] - s.b[0], t.a[1] - s.b[1]) < 3)); if (!e) o.push(s); else { if (Math.hypot(e.b[0] - s.a[0], e.b[1] - s.a[1]) < 3) e.b = s.b; else e.a = s.a; e.len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]); } } return o.sort((x, y) => y.len - x.len);
}
export const touching = (p, q) => contacts(p, q).reduce((s, c) => Math.max(s, c.len), 0);

// The plan of a house. Where the number of homes does not come out as the records say, it is drawn again with larger or smaller homes; where one gets to some homes only through others, in other ways (way 1: flats around the stair instead of along a corridor or the other way round, 2: the corridor the other way across the house, 3: a ring of corridors). The best one is taken.
// Bays that begin well above the floor and in which a flight of stairs ended up: [level, loop].
const climbed = P => { const out = []; for (const s of P.stairs) for (const [k, q] of [[s.from, s.rect], [s.from, s.foot], [s.to, s.head]]) for (const b of (q && P.at.get(k)?.seats) ?? []) if (b.h > 90 && overlap([b.loop], q) > 0.05 && !out.some(o => o[1] === b.loop)) out.push([k, b.loop]); return out; };
export function planOf(r, ops, known = null) {
  const off = P => (P.F.kind === 'homes' && P.F.units > 2 && P.homes.length ? nth(P) / P.F.units : 1); let trim = r.o2?.approach?.planScale ?? 1, best = draw(r, ops, known, trim), q = off(best); for (let i = 0; i < 3 && Math.abs(q - 1) > 0.02 && best.wide; i++) { trim *= Math.max(0.6, Math.min(1.7, i ? (q > 1 ? 1.12 : 0.9) : q)); const P = draw(r, ops, known, trim), v = off(P); if (Math.abs(Math.log(Math.max(v, 0.01))) < Math.abs(Math.log(Math.max(q, 0.01)))) { best = P; q = v; } }
  const lost = P => (P.homes.length > 1 ? stranded(P).length / P.homes.length : 0), miss = P => Math.abs(Math.log(Math.max(off(P), 0.01))); let l = lost(best), s = miss(best) + l * 2; if (l > 0.015) for (const way of [1, 2, 3]) { const P = draw(r, ops, known, best.trim, way); if (P.way === undefined) continue; const u = lost(P), v = miss(P) + u * 2; if (v < s - 0.01) { best = P; s = v; l = u; } if (l < 0.015) break; }
  const shut = climbed(best); if (shut.length) { best = draw(r, ops, known, best.trim, best.way ?? 0, shut); l = lost(best); } // such a bay stays closed
  // The floor behind the street door may be a corner of its own that no stair leads out of, such as a strip of cellar beside the garage: then the steps behind the door lead straight up to the next floor, or down to the one below.
  let cut = best.homes.length ? severed(best) : 0; if (cut > 0.3) for (const k of [best.ent.k + 1, best.ent.k - 1]) { const P = draw(r, ops, known, best.trim, best.way ?? 0, shut, k); if (P.ent?.k !== k || P.notes.includes(NONE) || !P.homes.length) continue; const c = severed(P); if (c < cut - 0.2 && miss(P) < miss(best) + 0.3) { best = P; cut = c; l = lost(P); } }
  // Nobody gets from the street door to a stair: it is tried in other places.
  let bar = best.homes.length ? barred(best) : null; if (bar) { const avoid = []; for (let i = 0; i < 5 && bar; i++) { avoid.push(...bar); const P = draw(r, ops, known, best.trim, best.way ?? 0, shut, best.door, avoid); if (!P.stairs.length || !P.homes.length || miss(P) > miss(best) + 0.3 || severed(P) > cut + 0.05) break; bar = barred(P); if (!bar) { best = P; l = lost(P); } } }
  // The steps from the street can separate the lower and upper stairs.
  // Retry with one shaft, only for two flats over a shared basement.
  if (best.stoop && best.homes.length === 2 && best.stairs.length === 2 &&
      best.homes.every(h => h.kind === 'home' && h.floors.length === 1) &&
      best.stairs.every(s => s.owner < 0) && best.notes.includes('a shared stair without a hall')) {
    const P = draw(r, ops, known, best.trim, 4, shut, best.door);
    if (P.way === 4 && !P.notes.length && P.homes.length === 2 && P.homes.every((h, i) =>
        h.kind === 'home' && h.area >= 18 && h.floors.length === 1 && h.floors[0] === best.homes[i].floors[0]) &&
        !climbed(P).length && !stranded(P).length) {
      best = P; l = 0;
    }
  }
  // After repartitioning, old counts can describe much larger homes.
  // Keep the chosen entrances and home indices. Assign rooms to each
  // new footprint using its own area without replaying the stair search.
  const { F } = best;
  if (F.said !== undefined && F.said !== nth(best) && F.homes?.length) {
    for (const h of best.homes) if (h.kind === 'home' && F.homes[h.nth]) {
      h.prog = homeProgram(h.area, F.era, null, rng(r.seed * 13 + h.id));
    }
  }
  stairReturn(best);
  best.lost = l; return best;
}
// In a stepped house the stair may fit the narrow wing exactly,
// leaving a slit beside it as the only route to the windows. Move
// the whole private stack to the wider side of the same return.
function stairReturn(P) {
  const [home] = P.homes, [first] = P.stairs;
  if (P.homes.length !== 1 || home.kind !== 'home' || P.stairs.length < 2 || !first.rect || P.stoop || P.lift ||
      home.floors.length !== P.stairs.length + 1 || P.wells.length) return;
  const [a, b, A, B] = first.rect, mid = (a + A) / 2;
  const same = (p, q) => p?.every((v, i) => v === q[i]);
  if (A - a !== DOG || !P.stairs.every(s => s.dog && !s.round && s.owner === home.id &&
      same(s.rect, first.rect) && s.foot?.[1] === B && same(s.foot, s.head))) return;
  const levels = home.floors.map(k => P.at.get(k)), low = levels[0];
  const span = spanAt(low.loops, b + 20, mid);
  if (!span || Math.abs(span[0] - a) > 6 || span[1] - A > 580 || span[1] - A < 150) return;
  const corner = low.loops.flat().find(([u, v]) => u === span[1] && v > b + 60 && v < b + LAND);
  const next = corner && spanAt(low.loops, corner[1] + 20, mid);
  if (!next || a - next[0] < 400 || next[1] - span[1] < 600) return;
  const x = next[0], y = corner[1], X = x + DOG, Y = y + B - b;
  if (span[1] - X < 950 || X <= a) return;
  const solid = [x, y, X, Y], landing = [x, Y, X, Y + LAND], side = [X, B, A, Y];
  const changes = [];
  for (const l of levels) {
    const shell = l.loops, active = P.zones.filter(z => z.k === l.k);
    if (active.some(z => z.step || z.public || z.home !== home.id) || !clear(shell, solid) || !clear(shell, landing) ||
        !same(spanAt(shell, b + 20, mid), span) || !same(spanAt(shell, y + 20, mid), next) ||
        l.seats?.some(s => overlap([s.loop], solid) + overlap([s.loop], landing) > .01)) return;
    const stair = active.find(z => z.use === 'stair' && same(z.rect, first.rect));
    const wing = active.find(z => holds(z.loops, A - 150, b - 180));
    const hall = active.find(z => clear(z.loops, first.foot));
    if (!stair || !wing || !hall || wing === stair) return;
    // Take a short return all the way to the back wall. Set the
    // partition back from the end of the flight and its window.
    const pad = landing.slice();
    if (l === low && hall === wing) {
      const edge = hall.loops.flat().find(([u, v]) => Math.abs(u - A) < 40 && v === B + LAND);
      const end = box(hall.loops)[3];
      if (!edge || end < pad[3] || end - pad[3] > 550) return;
      pad[0] -= LAND / 2; pad[2] = edge[0]; pad[3] = end;
      if (!clear(shell, pad)) return;
    }
    const level = [];
    for (const z of active) {
      if (z === stair) { level.push([z, within(shell, solid)]); continue; }
      let loops = minus(z.loops, solid);
      if (z === wing) loops = join([loops, minus(stair.loops, solid)]);
      if (wing !== hall && z === hall) loops = minus(loops, side);
      if (wing !== hall && z === wing) loops = join([loops, within(hall.loops, side)]);
      loops = minus(loops, pad);
      if (z === hall) loops = join([loops, within(shell, pad)]);
      if (parts(loops).length !== 1 || area(loops) < Math.min(z.area - .001, 4.5)) return;
      level.push([z, loops]);
    }
    // No new partition through a door or window, even at one jamb.
    for (const w of [...l.wins, ...l.doors]) {
      const [u, v] = w.n, d = w.w * 500 - 10;
      if (!level.some(([z, loops]) => z !== stair && [-d, 0, d].every(r =>
        holds(loops, w.at[0] - u * 180 + v * r, w.at[1] - v * 180 - u * r)))) return;
    }
    if (Math.abs(level.reduce((n, [z, loops]) => n + area(loops) - z.area, 0)) > .005) return;
    changes.push(...level);
  }
  for (const [z, loops] of changes) {
    if (z.use === 'stair') z.rect = solid;
    z.loops = loops; z.area = area(loops);
  }
  P.keep = P.keep.map(q => same(q, first.rect) ? solid : same(q, first.foot) ? landing : q);
  for (const s of P.stairs) {
    s.rect = solid; s.foot = s.head = landing;
    s.path = s.path.map(([u, h, v]) => [u + x - a, h, v + y - b]);
  }
  home.stairReturn = true;
}
function draw(r, ops, known, trim, turn = 0, shut = [], door = null, avoid = []) { // door: the storey the street door is to lead to, if it is not to be the nearest one
  const S = shellOf(r, ops), F = factsOf(r, known, S), R = rng(r.seed * 13 + 40503), P = { r, S, F, R, trim, zones: [], stairs: [], homes: [], wells: [], ent: null, kind: F.kind, turn, door, avoid, notes: [], keep: [] }; if (!S.levels.length) return P; for (const [k, loop] of shut) { const l = S.levels.find(l => l.k === k), left = l && parts(less(l.loops, loop)).filter(p => area(p) > 3).flat(); if (left?.length) { l.loops = left; l.seats = l.seats.filter(b => b.loop.join() !== loop.join()); } }
  // High translucent lights belong to the rooms already on that side.
  // They admit daylight but cannot anchor a new room with a view.
  P.at = new Map(S.levels.map(l => [l.k, l])); for (const l of S.levels) { l.m2 = area(l.loops); l.light = l.wins.filter(w => !w.over && !(w.ribbed && w.unit === undefined && w.sill >= 1500)).map(w => ({ x: w.at[0], z: w.at[1], nx: -w.n[0], nz: -w.n[1], w: Math.min(2600, w.w * 1000) })); }
  for (const l of S.levels) for (const w of l.light) { const o = w.w / 2, x = w.x + w.nx * 300, z = w.z + w.nz * 300, ax = Math.abs(w.nz) * o + 300, az = Math.abs(w.nx) * o + 300; P.keep.push([x - ax, z - az, x + ax, z + az].map(Math.round)); } // no light shaft in front of a window of any floor
  P.ent = entrance(P); porch(P); if (F.kind === 'shed') flush(P); P.levels = S.levels.filter(l => l.m2 >= 12 && roomy(l.loops) || l.k === P.ent.k); if (!P.levels.length) P.levels = [S.levels[0]]; for (const l of S.levels) if (!P.levels.includes(l)) zone(P, l, -1, 'loft', l.loops, { public: true });
  const kinds = { homes, shop, office, hotel, hall, works, parking: works, shed }, plan = !['shop', 'works', 'shed'].includes(F.kind) && P.levels.some(l => l.fronts) && !P.levels.some(l => !l.fronts && l.m2 >= 28) ? shop : kinds[F.kind] ?? homes, cellar = S.split && P.ent.k === -1 && Math.abs(P.at.get(-1).y - P.ent.y) < 1.3 && !P.at.get(-1).fronts && (plan !== homes || living(P)[1].some(l => l.k === -1)); if (!twin(P, plan === homes)) { stoop(P, { hall: cellar }); plan(P); } for (const z of P.zones) if (z.use === 'loft') { z.loops = P.at.get(z.k).loops; z.area = area(z.loops); } lightShafts(P); stairZones(P); if (P.r.o2?.approach?.wingStair) shopFlights(P); gaps(P); wayIn(P, zone); garages(P, zone); strips(P); if (!P.notes.includes('no hall from the street door')) wayIn(P, zone); climbs(P, zone); common(P, zone); homesOut(P, zone); if (P.joined) strips(P); if (!P.stoop) rejoin(P, zone); corner(P, zone); necks(P, zone); { const n = P.mended ?? 0; homesOut(P, zone); if ((P.mended ?? 0) > n) { strips(P); necks(P, zone); } } if (P.stoop) rejoin(P, zone); strips(P, 600); return P;
}
// Two flats with a street door each: the steps belong to the lower one, whose door is the right one. If that does not work out, the house is planned like any other.
function twin(P, homes) { const { ent } = P; if (!homes || P.F.units !== 2 || ent.side || (ent.doors?.length ?? 0) < 2) return false; const [up, low] = living(P); if (up[0].fronts || up.length < 2 || ent.k !== up[0].k) return false; const undo = stoop(P, { one: 1 }); if (pair(P, up, low)) return true; undo?.(); return false; }
// Is a floor wide enough to live on, and not just a strip under a roof?
function roomy(loops) { const g = new Grid(loops, 250); let n = 0; for (let j = 4; j < g.h - 4; j++) for (let i = 4; i < g.w - 4; i++) if (g.a[j * g.w + i] && g.a[j * g.w + i + 4] && g.a[j * g.w + i - 4] && g.a[(j + 4) * g.w + i] && g.a[(j - 4) * g.w + i]) n++; return n > 24; }
function zone(P, l, home, use, loops, more = {}) { const z = { id: P.zones.length, k: l.k, home, use, loops, area: area(loops), y: l.y, h: l.h, ...more }; if (z.y !== l.y) z.h = l.y + l.h - z.y; P.zones.push(z); return z; }

// ---- the way in: the door that is drawn, or the likeliest place for one
// Size of the piece of a floor that holds a place.
function holding(l, x, z) { const p = parts(l.loops).find(p => holds(p, x, z)); return p ? area(p) : 0; }
// A door in a wall that runs at an angle to the street: where one stands behind it - as near to its middle as the walls allow - and how much farther back one end of it lies than the other.
function slant(P, g) { const p = g.doors.flatMap(d => [d.a, d.b]), zs = p.map(q => q[1]), n = g.doors[0].n, c = [0, 1].map(i => p.reduce((s, q) => s + q[i], 0) / p.length), more = Math.round(Math.max(...zs) - Math.min(...zs)), ring = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos(i * Math.PI / 4) * 430, Math.sin(i * Math.PI / 4) * 430]); for (const k of [g.k, g.k - 1, g.k + 1]) { const l = P.at.get(k); if (!l || Math.abs(l.y - g.y) > 2.7) continue; let best = null, bd = 1e9; for (let u = -900; u <= 900; u += 60) for (let v = 480; v <= 1260; v += 60) { const x = c[0] - n[0] * v - n[1] * u, z = c[1] - n[1] * v + n[0] * u, d = Math.abs(u) + Math.abs(v - 560) * 0.7; if (d < bd && ring.every(o => holds(l.loops, x + o[0], z + o[1]))) { bd = d; best = [x, z]; } } if (best) return { in: best.map(Math.round), more }; } return { in: [0, 1].map(i => Math.round(c[i] - n[i] * 620)), more }; }
function entrance(P) {
  const g0 = P.S.gate; if (g0?.askew && !g0.set) { const xs = g0.doors.flatMap(d => [d.a[0], d.b[0]]), s = slant(P, g0), m = s.in[0]; g0.in = s; g0.x0 = Math.round(Math.min(...xs, m - 440) - 60); g0.x1 = Math.round(Math.max(...xs, m + 440) + 60); g0.z = Math.round(Math.min(...g0.doors.flatMap(d => [d.a[1], d.b[1]]))); g0.set = true; } // where the leaf is, not where its recess opens // near: the storey the door belongs to by its height may only begin farther back, above a garage that stands in front of it
  const { S } = P, g = S.gate, runs = l => spans(l.loops, g.in ? g.in.in[0] : (g.x0 + g.x1) / 2, 1).filter(q => q[1] - q[0] > 700 && holding(l, g.in ? g.in.in[0] : (g.x0 + g.x1) / 2, (q[0] + q[1]) / 2) > Math.min(14, l.m2 * 0.25)), behind = (l, far) => l && runs(l).some(q => q[1] > g.z + 800 && q[0] < g.z + far), far = P.door === null ? 2.7 : 3.1, near = g && (P.door === null ? [g.k, g.k - 1, g.k + 1] : [P.door]).map(k => P.at.get(k)).find(l => behind(l, 1500) && Math.abs(l.y - g.y) < far && l.y + l.h - g.y > 1.95 /* room for a head under the ceiling behind the door */), l0 = g && (near ?? P.at.get(g.k)), floor = l0 && behind(l0, 9000); if (floor) { const s = runs(l0), z = g.deep ? g.z + 110 : s[0]?.[0] ?? g.z; const q = s.find(t => t[1] > z + 700), low = g.askew && q ? Math.min(...g.doors.flatMap(d => [d.a[0], d.b[0]]).map(x => spans(l0.loops, x, 1).find(t => t[1] > z + 700)?.[0] ?? 1e9)) : 1e9; return { k: l0.k, x0: g.x0, x1: g.x1, z: Math.min(low > z - 900 ? low : 1e9, q ? Math.max(q[0], Math.min(z, q[1] - 700)) : z), y: g.y, leaves: g.doors.length, drawn: true, doors: g.doors.map(d => [Math.min(d.a[0], d.b[0]), Math.max(d.a[0], d.b[0]), d.y1]), ...(g.askew ? g.in : {}) }; }
  const sg = S.sideGate, l1 = sg && P.at.get(P.door ?? sg.k); if (l1) { const ends = spans(l1.loops, (sg.z0 + sg.z1) / 2, 0).filter(q => q[1] - q[0] > 900).map(q => (sg.side > 0 ? q[1] : q[0])).filter(x => (sg.x - x) * sg.side > -60 && (sg.x - x) * sg.side < 1600).sort((a, b) => Math.abs(a - sg.x) - Math.abs(b - sg.x)); if (ends.length) return { k: l1.k, side: sg.side, x: Math.round(ends[0]), z0: sg.z0, z1: sg.z1, y: sg.y, leaves: sg.leaves, drawn: true }; }
  if (S.hall) { const l = P.at.get(S.kShop), d = l?.doors.filter(q => q.unit !== undefined).sort((a, b) => Math.abs(b.n[1]) - Math.abs(a.n[1]) || a.at[0] - b.at[0])[0]; if (d) { const e = l.edges[d.edge], o = d.w * 500, m = d.at, t = e.t, y = S.fronts.find(u => u.unit === d.unit).floor, x = [m[0] - t[0] * o, m[0] + t[0] * o].map(Math.round), z = [m[1] - t[1] * o, m[1] + t[1] * o].map(Math.round); return Math.abs(t[0]) > 0.7 ? { k: l.k, x0: Math.min(...x), x1: Math.max(...x), z: Math.max(...z), y, leaves: d.leaves ?? 1, drawn: true, sells: true, doors: [[Math.min(...x), Math.max(...x)]] } : { k: l.k, side: t[1] > 0 ? 1 : -1, x: Math.round(m[0]), z0: Math.min(...z), z1: Math.max(...z), y, leaves: d.leaves ?? 1, drawn: true, sells: true }; } }
  let best = null; const ks = P.door !== null ? [P.door] : S.split && P.at.has(-1) ? [-1] : [0, -1, 1]; for (const k of ks) { const l = P.at.get(k); if (!l) continue; for (const [ei, e] of l.edges.entries()) { const front = e.t[0] > 0.8, side = Math.abs(e.t[1]) > 0.8; if (e.L < 1100 || (!front && !side)) continue; const busy = [...l.wins, ...l.doors].filter(w => w.edge === ei).map(w => [w.s0 - 60, w.s1 + 60, w.kind]), sells = (l.fronts ?? []).map(u => { const s = u.faces.filter(f => f.n[0] * e.t[1] - f.n[1] * e.t[0] > 0.9).flatMap(f => [f.a, f.b].map(p => (p[0] - e.a[0]) * e.t[0] + (p[1] - e.a[1]) * e.t[1])); return [Math.min(...s), Math.max(...s), 'garage']; }).filter(q => Math.min(q[1], e.L) - Math.max(q[0], 0) > 200); busy.push(...sells); busy.sort((a, b) => a[0] - b[0]); for (let s = 90; s + 950 <= e.L - 90; s += 100) { const over = busy.reduce((a, b) => a + (b[2] === 'garage' ? 9 : 1.6) * Math.max(0, Math.min(b[1], s + 950) - Math.max(b[0], s)) / 950, 0), x = e.a[0] + e.t[0] * (s + 475), z = e.a[1] + e.t[1] * (s + 475), gy = S.ground(x, z), cost = over + (front ? 0 : 3) + Math.min(Math.abs(e.t[0]), Math.abs(e.t[1])) * 4 + Math.max(0, z) / 5000 + (z < -250 ? 3 : 0) + (front ? (x - S.spanX[0]) / 6000 : 0) + Math.abs(gy - l.y) * 1.2 + Math.abs(k) * 0.5; if (best && cost >= best.cost) continue; const room = [[700, 1.6], [1500, 1.6], [2600, 0.8]].reduce((a, [d, w]) => a + [-380, 380].reduce((b, u) => b + (holds(l.loops, x - e.t[1] * d + e.t[0] * u, z + e.t[0] * d + e.t[1] * u) ? 0 : w), 0), 0); if (!best || cost + room < best.cost) best = { cost: cost + room, l, e, x, z, s, front, gy }; } } if (best && best.cost < 2.5) break; } // with floor to walk on behind it
  const l = best?.l ?? P.at.get(0) ?? S.levels[0]; if (!best) { const p = l.loops[0][0]; return { k: l.k, x0: p[0], x1: p[0] + 950, z: p[1], y: l.y, leaves: 1, drawn: false, doors: [[p[0], p[0] + 950]] }; }
  const { e, s, front } = best; return front ? { k: l.k, x0: Math.round(best.x - 475), x1: Math.round(best.x + 475), z: Math.round(Math.min(e.a[1] + e.t[1] * s, e.a[1] + e.t[1] * (s + 950))), y: Math.abs(best.gy - l.y) > 1.2 ? l.y : Math.min(l.y, best.gy + 0.15), leaves: 1, drawn: false, doors: [[Math.round(best.x - 475), Math.round(best.x + 475)]] } : { k: l.k, side: e.t[1] > 0 ? 1 : -1, x: Math.round(best.x), z0: Math.round(best.z - 475), z1: Math.round(best.z + 475), y: l.y, leaves: 1, drawn: false };
}
// The floor just inside the street door, which a hall has to reach.
function mat(ent, deep = LAND) { return ent.side ? (ent.side > 0 ? [ent.x - deep, ent.z0, ent.x, ent.z1] : [ent.x, ent.z0, ent.x + deep, ent.z1]) : [ent.x0, ent.z, ent.x1, ent.z + deep + (ent.more ?? 0)]; }

// ---- stairs
// A straight flight against a wall, one above the other: foot at z0, head at z1. Served floors: levels from the bottom up.
function flightRects(q) { return { solid: [q.x0, q.z0, q.x1, q.z1], foot: q.dog ? (q.back ? [q.x0, q.z1, q.x1, q.z1 + LAND] : [q.x0, q.z0 - LAND, q.x1, q.z0]) : [q.x0, q.z0 - LAND, q.x1, q.z0], head: q.dog ? (q.back ? [q.x0, q.z1, q.x1, q.z1 + LAND] : [q.x0, q.z0 - LAND, q.x1, q.z0]) : [q.x0, q.z1, q.x1, q.z1 + LAND] }; }
function rises(served) { return served.slice(1).map((l, i) => l.y - served[i].y); }
// Every place where the stair has room on all the floors it serves.
function places(P, served, { dog = false, ent = null, regions = null, zMin = -FAR, zMax = FAR, sides = ['l', 'r', 'm'], climb = 0 } = {}) {
  const loops = served.map((l, i) => regions?.[i] ?? l.loops), rise = Math.max(climb, ...rises(served)), n = treads(rise), round = dog === 'round', w = round ? ROUND : dog ? DOG : W1, len = round ? ROUND : dog ? (Math.ceil((n + 1) / 2) - 1) * GO + 1060 : n * GO, out = [], B = loops.map(box), z0 = Math.max(zMin, ...B.map(b => b[1])), z1 = Math.min(zMax, ...B.map(b => b[3])), pad = 40;
  const zs = []; for (let z = z0 + LAND + pad; z + len + (dog ? 0 : LAND) <= z1; z += 450) zs.push(Math.round(z)); if (dog) for (let z = z0 + pad; z + len + LAND <= z1; z += 450) zs.push(-Math.round(z) - 1e7); // the turning stair may also be entered from behind
  for (const zz of zs) { const back = zz < -5e6, z = back ? -(zz + 1e7) : zz, a = back ? z : z - LAND, b = back || !dog ? z + len + LAND : z + len; let lo = -FAR, hi = FAR, ok = true; for (const L of loops) for (let q = a + 20; ; q += 300) { const c = Math.min(q, b - 20), s = spanAt(L, c, ent ? ent.x : (box(L)[0] + box(L)[2]) / 2); if (!s) { ok = false; break; } lo = Math.max(lo, s[0]); hi = Math.min(hi, s[1]); if (c >= b - 20) break; } if (!ok || hi - lo < w) continue;
    const xs = []; if (sides.includes('l')) xs.push(['l', Math.round(lo) - 5]); if (sides.includes('r')) xs.push(['r', Math.round(hi - w) + 5]); if (sides.includes('m') && ent) { xs.push(['m', ent.x + 60 + 530]); xs.push(['m', ent.x - 590 - w]); } for (const [side, x] of xs) { if (x < lo - 6 || x + w > hi + 6) continue; const q = { x0: x, x1: x + w, z0: z, z1: z + len, dog: !!dog, round, back, side, n: n + 1, w }; if (P.avoid.some(a => Math.abs(a[0] - x) < 500 && Math.abs(a[1] - z) < 500)) continue; if (served.every((l, i) => clear(loops[i], [Math.max(q.x0, lo), a, Math.min(q.x1, hi), b]))) out.push(q); } }
  return out;
}
// The same, over the whole width of the floors when there is no place in line with the street door.
function anywhere(P, set, opts) { const out = places(P, set, opts); if (out.length) return out; const B = set.map((l, i) => box(opts.regions?.[i] ?? l.loops)), a = Math.max(...B.map(b => b[0])), b = Math.min(...B.map(b => b[2])); for (let x = a + 450; x < b - 400; x += 1100) for (const q of places(P, set, { ...opts, ent: { x: Math.round(x) } })) if (!out.some(o => Math.abs(o.x0 - q.x0) < 60 && o.z0 === q.z0 && o.back === q.back)) out.push(q); return out; }
// How far a stair stands from the wall beside it, on the worst of its floors: a gap there is lost room.
function offWall(served, q) { let g = 0; for (const l of served) if (l.k >= 0) { const s = spanAt(l.loops, (q.z0 + q.z1) / 2, (q.x0 + q.x1) / 2); if (s) g = Math.max(g, Math.min(q.x0 - s[0], s[1] - q.x1)); } let shut = 0; for (const l of served) if (l.fronts) { const f = flightRects(q); shut += shades(l, f.solid) + shades(l, f.foot); } let car = 0; for (const l of served) if (drives(l)) { const f = flightRects(q); car += cars(l, f.solid) + cars(l, f.foot); } return (g < 80 ? 0 : 0.8 + g / 1000) + (shut > 0.3 ? 5 + shut * 2 : 0) + (car > 0.3 ? 4 + car : 0); }
const drives = l => l.doors.some(d => d.kind === 'garage');
// How much of the floor a car needs behind a garage door something takes, in m².
function cars(l, q) { const bays = l.bays ??= l.doors.filter(d => d.kind === 'garage').map(d => bayOf(d, 5200)); return bays.reduce((s, r) => s + Math.max(0, Math.min(r[2], q[2]) - Math.max(r[0], q[0])) * Math.max(0, Math.min(r[3], q[3]) - Math.max(r[1], q[1])), 0) / 1e6; }
export function bayOf(d, deep, more = 0) { const h = d.w * 500 + more, X = Math.abs(d.n[0]) > 0.7, [x, z] = d.at; return (X ? [Math.min(x, x - Math.sign(d.n[0]) * deep), z - h, Math.max(x, x - Math.sign(d.n[0]) * deep), z + h] : [x - h, Math.min(z, z - Math.sign(d.n[1]) * deep), x + h, Math.max(z, z - Math.sign(d.n[1]) * deep)]).map(Math.round); }
// How much of the floor right behind the shop windows something takes, in m²; d: how deep that floor is.
function shades(l, q, d = 3300) { if (!l.fronts) return 0; l.show ??= {}; const show = l.show[d] ??= l.fronts.flatMap(u => u.faces.map(({ a, b, n }) => { const x = [a[0], b[0], a[0] - n[0] * d, b[0] - n[0] * d], z = [a[1], b[1], a[1] - n[1] * d, b[1] - n[1] * d]; return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; })); return show.reduce((s, r) => s + Math.max(0, Math.min(r[2], q[2]) - Math.max(r[0], q[0])) * Math.max(0, Math.min(r[3], q[3]) - Math.max(r[1], q[1])), 0) / 1e6; }
// The stair whose floors come out best: a quick price for the floor that matters most.
function bestStair(P, served, cands, job, bias = () => 0) { let best = null; const bias0 = bias; bias = q => bias0(q) + offWall(served, q); const step = Math.max(1, Math.floor(cands.length / 9)); cands.sort((a, b) => bias(a) - bias(b)); for (const q of cands.slice(0, 5 * step).filter((_, i) => i % step === 0 || i < 4)) { const j = job(q), s = j && spine({ ...j, quick: true }), c = (s?.cost ?? 60) + bias(q); if (!best || c < best.c) best = { c, q }; } return best?.q ?? null; }
function addStair(P, q, served, owner) { // the path of each flight, for walking and for building it
  for (let i = 0; i + 1 < served.length; i++) { const a = served[i], b = served[i + 1], y0 = a.k === P.ent.k && i === 0 && (q.inHall !== undefined || P.raise) && Math.abs(P.ent.sill - a.y) < 3 ? P.ent.sill : a.y, H = b.y - y0, n = Math.max(3, Math.round(H / RISE)), id = P.stairs.length, xc = (q.x0 + q.x1) / 2; let path; if (q.round) { const r = q.w / 2 - 330, zc = (q.z0 + q.z1) / 2, s = q.back ? 1 : -1, zf = q.back ? q.z1 : q.z0; path = [[xc - 420, y0, zf]]; for (let i = 0; i <= 10; i++) { const t = Math.PI * (1.25 - i / 10 * 1.5); path.push([xc + Math.cos(t) * r, y0 + H * (i + 0.5) / 11, zc + s * -Math.sin(t) * r]); } path.push([xc + 420, b.y, zf]); path = path.map(p => p.map(Math.round)).map((p, i) => [p[0], y0 + H * Math.min(1, Math.max(0, (i - 0.5) / 11)), p[2]]); path[0][1] = y0; path.at(-1)[1] = b.y; } else if (!q.dog) path = [[xc, y0, q.z0], [xc, b.y, q.z1]]; else { const m = Math.ceil(n / 2), xa = q.x0 + q.w / 4, xb = q.x1 - q.w / 4, zf = q.back ? q.z1 : q.z0, zb = q.back ? q.z0 + 1000 : q.z1 - 1000, ym = y0 + H * m / n, mid = q.back ? q.z0 + 500 : q.z1 - 500; path = [[xa, y0, zf], [xa, ym, zb], [xa, ym, mid], [xb, ym, mid], [xb, ym, zb], [xb, b.y, zf]]; } P.stairs.push({ id, from: a.k, to: b.k, owner, dog: !!q.dog, round: !!q.round, w: q.round ? 700 : q.dog ? 1000 : W1 - 90, n, y0, y1: b.y, rect: [q.x0, q.z0, q.x1, q.z1], path, foot: flightRects(q).foot, head: flightRects(q).head, inHall: q.inHall }); }
  const f = flightRects(q); P.keep.push(f.solid, f.foot, f.head);
  return q;
}

// Floors that the main stair does not reach get a stair of their own, all together if there is room, else pair by pair. taken(l): the shape of a floor without what is in use there. -> [{ q, set }]
function connect(P, all, served, owner, taken, kinds = [true, false, 'round']) {
  const out = [], ent = P.ent, e = { x: ent.side ? ent.x - ent.side * 500 : (ent.x0 + ent.x1) / 2 }, mine = new Map(), free = l => { let s = taken(l); for (const q of mine.get(l) ?? []) s = minus(s, q); return s; };
  const put = (q, set) => { addStair(P, q, set, owner); out.push({ q, set }); const f = flightRects(q); for (const l of set) mine.set(l, [...mine.get(l) ?? [], f.solid, f.foot, ...(q.dog ? [] : [f.head])]); }, one = set => { const reg = set.map(free); for (const dog of kinds) { const c = anywhere(P, set, { dog, ent: e, regions: reg }); if (!c.length) continue; const lane = q => { if (ent.side || !set.some(l => l.k === ent.k && l.fronts)) return 0; const f = flightRects(q), w = [ent.x0 - 60, ent.z, ent.x1 + 60, ent.z + 9000]; return [f.solid, f.foot].reduce((s, r) => s + Math.max(0, Math.min(r[2], w[2]) - Math.max(r[0], w[0])) * Math.max(0, Math.min(r[3], w[3]) - Math.max(r[1], w[1])), 0) / 1e6 * 4; }, dark = q => lane(q) + set.reduce((s, l) => s + l.light.reduce((a, w) => a + (w.x > q.x0 - 300 && w.x < q.x1 + 300 && w.z > q.z0 - 300 && w.z < q.z1 + 300 ? 1 : 0), 0), 0) * 0.6 + offWall(set, q); c.sort((a, b) => dark(a) - dark(b)); put(c[0], set); return true; } return false; };
  const run = list => { if (list.length < 2) return; if (one(list.slice().sort((a, b) => a.k - b.k))) return; if (list.length === 2) { P.notes.push('floor ' + list[1].k + ' has no stair'); return; } one(list.slice(0, 2).sort((a, b) => a.k - b.k)) || P.notes.push('floor ' + list[1].k + ' has no stair'); run(list.slice(1)); };
  const lo = served[0], hi = served.at(-1); run([lo, ...all.filter(l => l.k < lo.k).sort((a, b) => b.k - a.k)]); run([hi, ...all.filter(l => l.k > hi.k).sort((a, b) => a.k - b.k)]); return out;
}
// Flights above each other need headroom: a flight of less than 2.3 m may only be the uppermost, floors below it get a stair of their own.
function stack1(set) { let from = 0; for (let i = 0; i + 2 < set.length; i++) if (set[i + 1].y - set[i].y < 2.3) from = i + 1; return from ? set.slice(from) : set; }
// What the stairs take from a floor, and the landings a hall or passage has to reach there.
function steps(l, list) { const solids = [], lands = []; for (const { q, set } of list) { const i = set.indexOf(l); if (i < 0) continue; const f = flightRects(q); solids.push(f.solid); if (q.dog) lands.push(f.foot); else { if (i > 0) lands.push(f.head); if (i < set.length - 1) lands.push(f.foot); } } return { solids, lands }; }
// Landings, and on the ground floor the street door, joined by passages. -> { pub, free }
function commons(P, l, solids, lands) {
  let free = l.loops; for (const q of solids) free = minus(free, q); if (!lands.length) lands = [mat(P.ent)]; let pub = within(free, lands[0]); free = minus(free, lands[0]); for (const t of lands.slice(1)) { const w = passage(P, l, free, t, lands[0], pub, 0); if (w) { pub = w.pub; free = w.free; } else { const p = within(free, t); if (p.length) { zone(P, l, -1, 'lobby', p, { public: true }); free = minus(free, t); } } }
  if (l.k === P.ent.k) { const w = passage(P, l, free, mat(P.ent), lands[0], pub, P.ent.side ? 0 : 1500); if (w) { pub = w.pub; free = w.free; } } const ps = parts(pub); for (const p of ps.slice(1)) zone(P, l, -1, 'lobby', p, { public: true }); return { pub: ps[0] ?? [], free };
}

// ---- one floor of one home
// touches: alternatives, each a list of places the hall must reach. -> the layout, or null
function lay(P, l, loops, { solids = [], touches = [[]], big = 13, least = 1, most = 5, hw = null, axes = null, dark = false, ends, shafts = true, homes = false, xs, run } = {}) {
  const wells = P.wells.filter(w => w.from <= l.k && within(loops, w.rect).length).map(w => w.rect), wins = l.light.filter(w => holds(loops, w.x + w.nx * 180, w.z + w.nz * 180)); for (const [x0, z0, x1, z1] of wells) wins.push({ x: x1, z: (z0 + z1) / 2, nx: 1, nz: 0, w: 900 }, { x: x0, z: (z0 + z1) / 2, nx: -1, nz: 0, w: 900 }, { x: (x0 + x1) / 2, z: z1, nx: 0, nz: 1, w: 900 }, { x: (x0 + x1) / 2, z: z0, nx: 0, nz: -1, w: 900 });
  const key = [loops.map(p => p.join(' ')).join('|'), solids.join(' '), touches.map(t => t.join(' ')).join('|'), homes, Math.round(big), hw, axes, xs].join('/'), seen = P.memo?.get(key); if (seen && suits(seen, l, loops)) return { ...seen, rooms: seen.rooms.map(r => ({ ...r })) };
  const b = box(loops), w = b[2] - b[0], d = b[3] - b[1], A = area(loops), ref = P.ref?.get(l.k) ?? P.lean, use = axes ?? (d > w * 1.7 && w < 9000 ? ['z'] : w > d * 1.7 && d < 9000 ? ['x'] : ['z', 'x']); let best = null; if (A < 3) return null;
  const tries = use.flatMap(axis => touches.map((touch, i) => { const same = ref && ref.axis === axis; return { axis, i, job: { loops, solids: [...solids, ...wells], wins, touch, hw: hw ?? (P.F.era === 'edwardian' ? 1050 : 980), big, least, most, ends, dark, axis, homes, xs, run, keep: P.keep, shafts: shafts && P.F.era !== 'modern' && !dark && !homes && P.levels.at(-1).k - l.k < 6, lean: same ? [ref.x0] : undefined, cuts: same ? ref.cuts : undefined, wet: ref?.wet } }; })); if (tries.length > 2) { for (const q of tries) { const s = spine({ ...q.job, quick: true }); q.cost = s?.cost ?? 1e9; if (s) q.job.xs = s.top; } tries.sort((p, q) => p.cost - q.cost); tries.length = 2; } for (const q of tries) { const s = q.cost === 1e9 ? null : spine(q.job); if (s && (!best || s.cost < best.cost)) best = { ...s, axis: q.axis, touch: q.i }; }
  if (best) { best.solids = wells; for (const r of best.rooms) r.lit = wins.some(w => holds(r.loops, w.x + w.nx * 180, w.z + w.nz * 180)); (P.memo ??= new Map()).set(key, best); return { ...best, rooms: best.rooms.map(r => ({ ...r })) }; } return null;
}
// Do the windows of this floor fall into the rooms of a layout made for another one?
function suits(s, l, loops) {
  const lit = s.rooms.map(() => 0); for (const w of l.light) { const x = w.x + w.nx * 180, z = w.z + w.nz * 180; if (!holds(loops, x, z)) continue; const at = (px, pz) => s.rooms.findIndex(r => holds(r.loops, px, pz)), i = at(x, z), o = w.w * 0.42, a = at(x - w.nz * o, z + w.nx * o), b = at(x + w.nz * o, z - w.nx * o); if (i < 0 && (a >= 0 || b >= 0)) return false; if (i >= 0 && (a !== i || b !== i)) return false; if (i >= 0) lit[i]++; }
  return s.rooms.every((r, i) => r.type !== 'big' || lit[i] > 0 || !r.lit);
}
// Writes a layout down as zones. What is left over in corners goes to the neighbour it touches most.
function put(P, l, home, s, more = {}) {
  const made = [zone(P, l, home, 'hall', s.hall, { rects: s.rects, axis: s.axis })]; for (const q of s.rooms) made.push(zone(P, l, home, q.type, q.loops, { end: q.end, through: q.through, col: q.col, suite: q.suite, ...more })); for (const w of s.wells) if (!P.wells.some(q => q.rect.join() === w.join())) P.wells.push({ rect: w, from: l.k });
  for (const p of [...s.over].sort((a, b) => area(b) - area(a))) { const A = area(p); let to = null, best = 0; for (const z of made) { const t = touching(z.loops, p) * (z.use === 'hall' && A > 1.5 ? 0.5 : 1); if (t > best) { best = t; to = z; } } const lit = l.light.some(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)); if (!to) { if (A > 0.3) made.push(zone(P, l, home, A > 6 ? 'big' : 'small', p, { through: true, lost: true })); continue; } const b = box(p); if (A > 5 && Math.min(b[2] - b[0], b[3] - b[1]) > 1500 && best > 900) made.push(zone(P, l, home, A > 8 && lit ? 'big' : 'small', p, { through: to.id })); else { to.loops = join([to.loops, p]); to.area = area(to.loops); } }
  P.ref ??= new Map(); if (!P.lean) P.lean = { axis: s.axis, x0: s.x0, cuts: made.flatMap(z => { const b = box(z.loops); return s.axis === 'x' ? [b[0], b[2]] : [b[1], b[3]]; }), wet: made.filter(z => z.use === 'small' && z.area > 2.6).map(z => box(z.loops)) }; return made;
}
const nth = P => P.homes.filter(h => h.kind === 'home' && !h.extra).length; // how many homes of the record there are already
// A home on its floors: [{ l, loops, solids, touches }], the first is the one it is entered on.
function home(P, floors, know = null, more = {}) {
  const id = P.homes.length, net = floors.reduce((a, f) => a + Math.max(0, area(f.loops) - (f.solids ?? []).reduce((s, q) => s + size(q), 0)), 0), prog = homeProgram(net, P.F.era, know, P.R), H = { id, floors: floors.map(f => f.l.k), area: net, prog, nth: more.extra ? -1 : nth(P), kind: more.kind ?? 'home', ...more }; P.homes.push(H);
  const order = floors.map((f, i) => i).sort((a, b) => floors[a].l.k - floors[b].l.k); // from the bottom up: a light shaft begun below goes on through every floor above
  for (const i of order) { const f = floors[i], A = area(f.loops) - (f.solids ?? []).reduce((s, q) => s + size(q), 0), rooms = floors.length === 1 ? prog.big : Math.max(1, Math.round(prog.big * A / net)), T = Math.max(9.5, Math.min(21, A * 0.74 / rooms)); one(P, f, id, T, prog, floors.length); } return H;
}
// The first layout and stair selection still use the existing landing.
// On the 900 mm pass reach the inside end of an oblique reveal before
// trying to connect a single landing in isolation.
function fittedContacts(P, l, touches) {
  const e = P.ent;
  if (!P.r.o2?.approach?.slide || !P.S.gate?.deep || !e.in || !Number.isFinite(e.at) || P.stoop || e.side || e.k !== l.k ||
      e.doors?.length !== 1 || touches.length !== 1 || touches[0].length !== 2) return touches;
  const [stairs, m] = touches[0];
  if (m[0] !== e.x0 || m[2] !== e.x1) return touches;
  const start = Math.round(Math.min(m[3] - 300, Math.max(m[1], e.at + 80)));
  if (start <= m[1] || start > e.in[1]) return touches;
  return [[stairs, [m[0], start, m[2], m[3]]]];
}
// When the only storey also takes a car, a late garage cut can
// consume both the bathroom and the living room. Plan this frontage
// together. Keep the pedestrian entrance and windows on one side, the
// entire vehicle opening on the other, and a bathroom behind the bay.
function garageStudio(P, l, loops, id, b, touches) {
  if (P.levels.length !== 1 || P.F.units !== 1 || P.kind !== 'homes' || l.k !== P.ent.k || l.doors.length !== 2) return;
  const gate = l.doors.find(d => d.kind === 'garage'), entry = l.doors.find(d => d.kind === 'door');
  if (!gate || !entry || gate.n[1] > -.999 || entry.n[1] > -.999 || gate.w < 2.4 || gate.w > 3.1) return;
  const [x, z] = gate.at, right = x > entry.at[0], depth = 5100;
  const line = Math.round(x + (right ? -1 : 1) * (gate.w * 500 + 300));
  const [left, front, far, back] = b;
  const [lo, hi] = right ? [line, far] : [left, line];
  const bay = [lo, front, hi, z + depth], rear = [lo, z + depth, hi, back];
  if (back - rear[1] < 1450 || back - rear[1] > 2300 || hi - lo < 3100) return;
  const main = minus(loops, [lo, front, hi, back]), car = within(loops, bay), bath = within(loops, rear);
  // The reserved entry steps can leave a sliver beside the jamb.
  // Check connectivity with that floor restored, as rejoin will do.
  const shell = P.stoop?.whole ?? loops;
  if (!main.length || parts(minus(shell, [lo, front, hi, back])).length !== 1 || parts(car).length !== 1 || parts(bath).length !== 1 ||
      area(main) < 16 || area(bath) < 3.4 || (right ? line - left : far - line) < 2800 ||
      touching(main, car) < 1300 || touching(main, bath) < 1150) return;
  if (l.wins.some(w => w.kind === 'window' && !w.over && Math.abs(w.at[0] - line) < w.w * 500 + 60 &&
      w.at[1] < z + 600)) return;
  if (!clear(car, [x - 1200, z, x + 1200, z + depth]) || !touches.flat().every(q => clear(main, q)) ||
      !l.light.some(w => holds(main, w.x + w.nx * 180, w.z + w.nz * 180))) return;
  return [
    zone(P, l, id, 'big', main, { single: true, garageSide: right ? 1 : -1 }),
    zone(P, l, id, 'small', bath),
    zone(P, l, id, 'garage', car, { cars: 1, bayDepth: depth })
  ];
}

function one(P, f, id, T, prog, n = 1) {
  const { l, loops, solids = [], touches = [[]] } = f, A = area(loops), b = box(loops);
  if (n === 1 && A <= 58 && !solids.length && drives(l)) {
    const studio = garageStudio(P, l, loops, id, b, touches);
    if (studio) return studio;
  }
  // Where a deep entry moves down the side of a long, single-storey
  // house, turn the hall across it. Keep both rooms at the far end.
  const shift = P.r.o2?.approach;
  const across = shift?.slide && !shift.flight && n === 1 && !solids.length && P.S.gate?.deep && !P.S.gate.askew && b[3] - b[1] > 1.7 * (b[2] - b[0]);
  let s = null; if (A > 26 || solids.length) s = lay(P, l, loops, { solids, touches, axes: across ? ['x'] : null, big: T, least: A > 30 ? (prog.baths > 1 && A > 85 ? 2 : 1) : 0, most: Math.max(2, Math.round(A / 24)), dark: f.dark, shafts: f.shafts }) ?? lay(P, l, loops, { solids, touches: fittedContacts(P, l, touches), big: T, least: 0, most: 9, dark: f.dark, shafts: false, axes: ['z', 'x'], hw: 900 }) ?? (touches[0]?.length > 1 ? lay(P, l, loops, { solids, touches: touches[0].map(t => [t]), big: T, least: 0, most: 9, dark: f.dark, shafts: false, axes: ['z', 'x'], hw: 900 }) : null);
  if (s && A > 26) return put(P, l, id, s); const made = studio(P, l, loops, id, solids, touches[0] ?? [], b); return made;
}
// A home of one room: entry, bath and closet on the inner side, the rest is the room.
function studio(P, l, loops, id, solids, touch, b) {
  let free = loops; for (const q of [...solids, ...P.wells.filter(w => w.from <= l.k).map(w => w.rect)]) free = minus(free, q); const ps = parts(free), made = [], main = ps[0]; if (!main) return made; const A = area(main), t = touch[0], bb = box(main); if (A > 13 && t) { // the bath takes the corner beside the door
    const inX = Math.abs(t[2] - t[0]) >= 0, opts = []; for (const [w, d] of [[1500, 2300], [2300, 1500], [1450, 1900], [1900, 1400]]) for (const cx of [bb[0], bb[2] - w, t[2] + 60, t[0] - 60 - w]) for (const cz of [bb[1], bb[3] - d, t[1], t[3] - d]) { const q = [cx, cz, cx + w, cz + d].map(Math.round), rest = parts(minus(main, q)); if (!clear(main, q) || rest.length !== 1) continue; if (touch.some(k => Math.min(k[2], q[2]) - Math.max(k[0], q[0]) > 20 && Math.min(k[3], q[3]) - Math.max(k[1], q[1]) > 20)) continue; const lit = l.light.reduce((a, v) => a + (holds(quad(q), v.x + v.nx * 180, v.z + v.nz * 180) ? 1 : 0), 0), edge = (q[0] <= bb[0] + 5 || q[2] >= bb[2] - 5 ? 0 : 2) + (q[1] <= bb[1] + 5 || q[3] >= bb[3] - 5 ? 0 : 1), away = Math.hypot((q[0] + q[2]) / 2 - (t[0] + t[2]) / 2, (q[1] + q[3]) / 2 - (t[1] + t[3]) / 2) / 1000; opts.push([lit * 3 + edge + away * 0.4 + Math.abs(size(q) - Math.min(3.6, A * 0.14)) * 0.5, q, rest[0]]); } void inX;
    opts.sort((x, y) => x[0] - y[0]); if (opts.length) { made.push(zone(P, l, id, 'big', opts[0][2], { single: true }), zone(P, l, id, 'small', within(main, opts[0][1]))); for (const p of ps.slice(1)) made.push(zone(P, l, id, area(p) > 6 ? 'big' : 'small', p, { through: true, lost: true })); return made; } }
  for (const p of ps) made.push(zone(P, l, id, 'big', p, { single: true })); return made;
}

// ---- houses and flats
// The floors people live on, and those below: the record tells how many storeys count; a storey more than that at the bottom is a basement, a storey less means that floors on the downhill side are homes too.
function living(P) {
  const all = P.levels, up = all.filter(l => l.k >= 0), low = all.filter(l => l.k < 0), fl = P.F.fl, most = Math.max(...all.map(l => l.m2)); if (!up.length) up.push(low.pop()); while (fl > 0 && up.length > fl && up.length > 1 && up.length > P.F.units && up[0].k === 0 && !low.some(l => l.wins.length > 1)) low.push(up.shift()); while (low.length && (fl > up.length || P.F.units > up.length * 2 && low.at(-1).light.length > 5)) { const l = low.at(-1); if (l.fronts || l.light.length < 2 || l.m2 < most * 0.42 || drives(l)) break; up.unshift(low.pop()); }
  while (up.length > 1 && drives(up[0]) && !up[0].fronts) low.push(up.shift());
  return [up, low];
}
function homes(P) {
  if (P.r.o2?.podium && courtyard(P, { zone, home, doorsOff, landing, turning })) return;
  const { ent } = P, [up, low] = living(P); { const flats = up.filter(l => !l.fronts), sum = flats.reduce((a, l) => a + l.m2, 0), wide = sum / Math.max(1, flats.length), each = sum * 0.84 / Math.max(1, P.F.units); if (flats.length > 1 && each > 190 && (wide > 500 || wide > 260 && each > 330 && P.F.units > 1)) { P.F.said = P.F.units; P.F.units = Math.round(sum * 0.84 / (P.r.o2?.approach?.flatArea ?? 118)); P.F.guess.units = true; P.notes.push('more homes than the record can mean'); } }
  const u = P.F.units, per = up.reduce((a, l) => a + l.m2, 0) / Math.max(1, u), mean = up.reduce((a, l) => a + l.m2, 0) / up.length;
  if (up[0].fronts && up.length > 1) { if (u / (up.length - 1) <= 2.01 && mean < 260) return walkUp(P, up, low, u + 1, 1); return corridor(P, up, low, u, { ground: true }); }
  if (u === 1) return house(P, up, low);
  let flats = u / up.length <= 2.01 && mean < 260 && per > 24 || mean < 95; if (P.turn === 1 && u / up.length < 4.01) { flats = !flats; P.way = 1; } return flats ? walkUp(P, up, low, u) : corridor(P, up, low, u);
}
// One household on all floors.
function house(P, up, low, opts = {}) {
  const { ent } = P, all = [...low, ...up], entL = P.at.get(ent.k), m = mat(ent), split = P.S.split && ent.k === -1; let served = all, q = null, more = [];
  // At an oblique fitted doorway the nearer corner of the leaf is
  // outside the floor. Run the rectangular hall from the inner jamb.
  if (ent.in && P.r.o2?.approach?.along && Number.isFinite(ent.at)) {
    m[1] = Math.round(Math.min(m[3] - 300, Math.max(m[1], ent.at + 80)));
  }
  // When a deep recess moves past a windowed return, start the
  // usable mat one jamb behind the leaf in the straight part of the hall.
  if (P.r.o2?.approach?.slide && P.S.gate?.deep && !ent.side && ent.doors?.length === 1) {
    const [a, b] = ent.doors[0], jamb = Math.min(a - m[0], m[2] - b);
    if (jamb > 0 && jamb <= 200) { m[1] += jamb; m[3] += jamb; }
  }
  const main = up.reduce((a, l) => (l.m2 > a.m2 * 1.05 ? l : a), up[0]), want = Math.max(11, Math.min(17, main.m2 * 0.72 / Math.max(3, Math.round(main.m2 / 21)))), job = q => { const f = flightRects(q), t = [f.head]; if (main !== served.at(-1)) t.push(f.foot); if (main === served[0]) t.shift(); if (main.k === ent.k) t.push(m); return { loops: main.loops, solids: [f.solid], touch: t, wins: main.light, big: want, axis: 'z' }; }, bias = q => (ent.side ? 0 : Math.abs((q.x0 + q.x1) / 2 - (ent.x0 + ent.x1) / 2) / 4000) + Math.max(0, q.z0 - (ent.side ? 0 : ent.z) - 1200) / 9000 + (q.dog ? 0.8 : 0);
  if (all.length > 1) { const e = { x: ent.side ? (ent.side > 0 ? ent.x - 500 : ent.x + 500) : (ent.x0 + ent.x1) / 2 }, zMin = ent.side || split === undefined ? -FAR : ent.z + (all.some(l => l.k === ent.k) ? 0 : -FAR); for (const s0 of [all, all.filter(l => l.k >= ent.k), up]) { const set = stack1(s0); if (set.length < 2) continue; served = set; for (const dog of [false, true]) { let c = (dog ? anywhere : places)(P, set, { dog, ent: e, zMin }); if (!c.length && dog && zMin > -FAR) c = anywhere(P, set, { dog, ent: e }); if (set.some(l => l.k === ent.k)) { const off = c.filter(q => { const s = flightRects(q).solid; return Math.min(s[2], m[2]) - Math.max(s[0], m[0]) < 20 || Math.min(s[3], m[3]) - Math.max(s[1], m[1]) < 20; }); if (off.length) c = off; } /* not where one comes in */ if (c.length) { q = bestStair(P, set, c, job, bias); if (q) break; } } if (q) break; }
    if (q) addStair(P, { ...q, fromStreet: split }, served, 0); else served = [P.at.get(up[0].k)]; more = q ? [{ q, set: served }] : []; const base = steps(served[0], more), top = steps(served.at(-1), more); more.push(...connect(P, all, served, 0, l => { let s = l.loops; const t = l === served[0] ? base : l === served.at(-1) ? top : null; if (t) for (const r of [...t.solids, ...t.lands]) s = minus(s, r); if (l.k === ent.k) s = minus(s, m); return s; }, [false, true, 'round'])); }
  const floors = []; for (const l of [...up, ...low.slice().reverse()]) { const { solids, lands: t } = steps(l, more); if (l.k === ent.k) t.push(m); floors.push({ l, loops: l.loops, solids, touches: [t] }); }
  const lived = floors.filter(f => up.includes(f.l)), cellar = floors.filter(f => !up.includes(f.l)); home(P, lived, P.F.homes?.[0], { door: { k: ent.k } }); for (const f of cellar) under(P, f, 0); return null;
}
// A floor below the living floors: garage, store, laundry, rooms towards the garden.
function under(P, f, owner) {
  if (f.l.fronts) { const c = commons(P, f.l, f.solids ?? [], f.touches[0]?.length ? f.touches[0] : [mat(P.ent)]); zone(P, f.l, owner, 'hall', c.pub, { entry: true }); stalls(P, f.l, c.free); return []; } // the way up to the home, shops beside it
  const { l, solids, touches } = f, { ent } = P, gar = l.doors.filter(d => d.kind === 'garage').map(d => ({ a: d.a, b: d.b, w: d.w, front: d.n[1] < -0.66, in: [d.at[0] - d.n[0] * 600, d.at[1] - d.n[1] * 600] })); let free = l.loops; for (const q of solids) free = minus(free, q);
  const t = touches[0] ?? [], m = l.k === ent.k ? mat(ent) : null, made = []; if (gar.length) { // hall between the street door and the stair, then the garage across the rest of the front
    let hallQ = null; if (m) { const near = solids[0]; const x0 = Math.min(m[0], near && near[3] < m[3] + 6500 ? near[0] : m[0]), x1 = Math.max(m[2], near && near[1] < m[3] + 2500 ? near[2] : m[2]), z1 = near && near[1] > m[1] ? Math.max(m[3], Math.min(near[1], m[3] + 1600)) : m[3]; hallQ = [x0 - 260, m[1] - 1400, x1 + 60, z1]; for (const g of gar) if (g.front) { const a = Math.min(g.a[0], g.b[0]) - 150, b = Math.max(g.a[0], g.b[0]) + 150; if (a < hallQ[2] && b > hallQ[0]) { if ((a + b) / 2 > (hallQ[0] + hallQ[2]) / 2) hallQ[2] = Math.max(m[2] - 200, a); else hallQ[0] = Math.min(m[0] + 200, b); } } hallQ = hallQ.map(Math.round); }
    const pieces = []; if (hallQ) { const h = parts(within(free, hallQ)); if (h.length) { const main = h.reduce((a, p) => (touching(p, solids[0] ? quad(solids[0]) : p) + (holds(p, (m[0] + m[2]) / 2, (m[1] + m[3]) / 2) ? 1e5 : 0) > touching(a, solids[0] ? quad(solids[0]) : a) + (holds(a, (m[0] + m[2]) / 2, (m[1] + m[3]) / 2) ? 1e5 : 0) ? p : a), h[0]); made.push(zone(P, l, owner, 'hall', main, { entry: true })); free = minus(free, hallQ); for (const p of h) if (p !== main) pieces.push(p); } }
    const b = box(free), g = gar.find(q => q.front) ?? gar[0], deepRow = Math.max(0, ...l.wins.filter(w => w.n[1] > 0.7).map(w => w.w)) > 0.5 ? 1 : 0, back = b[3] - b[1] > 9600 ? Math.min(b[3] - b[1] - 6200, deepRow ? Math.max(3300, Math.min(4800, (b[3] - b[1]) * 0.33)) : 0) : 0, zg = Math.round(b[3] - back); let car = free, rear = null; if (back > 0 && g.front) { car = cut(free, 1, zg, -1); rear = cut(free, 1, zg, 1); }
    const cp = parts(car), at = cp.findIndex(p => gar.some(q => holds(p, q.in[0], q.in[1]))), body = cp[Math.max(0, at)]; if (body) made.push(zone(P, l, owner, 'garage', body, { cars: gar.reduce((s, q) => s + (q.w > 3.6 ? 2 : 1), 0) })); for (const p of cp) if (p !== body) pieces.push(p); if (rear) { for (const p of parts(rear)) { const A = area(p); if (A < 9) { pieces.push(p); continue; } const e = touching(p, body), alts = []; const c = contacts(p, body)[0]; if (c && c.len > 1000) for (const k of [0.12, 0.5, 0.88]) { const x = Math.min(c.a[0], c.b[0]) + (c.len - 1000) * k; alts.push([[Math.round(x), zg, Math.round(x) + 1000, zg + LAND]]); } const s = A > 17 && e > 1000 ? lay(P, l, p, { touches: alts, big: Math.max(11, Math.min(18, A * 0.6)), least: 1, most: 3, ends: { front: 1, back: 1 }, shafts: false, dark: true }) : null; if (s && s.cost < 25) made.push(...put(P, l, owner, s, { cellar: true })); else made.push(zone(P, l, owner, A > 9 && l.light.some(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)) ? 'big' : 'small', p, { cellar: true, through: true })); } }
    for (const p of pieces) { const A = area(p); let to = null, best = 0; for (const z of made) { const c = touching(z.loops, p); if (c > best) { best = c; to = z; } } const bb = box(p); if (to && (A < 3 || Math.min(bb[2] - bb[0], bb[3] - bb[1]) < 1100)) { to.loops = join([to.loops, p]); to.area = area(to.loops); } else if (A > 0.4) made.push(zone(P, l, owner, 'small', p, { cellar: true, through: true })); } return made;
  }
  const A = area(free), lit = l.light.length, s = A > 24 ? lay(P, l, l.loops, { solids, touches: [t], big: lit > 2 ? 15 : 24, least: 0, most: lit > 2 ? 2 : 1, dark: true, shafts: false }) : null; if (s) return put(P, l, owner, s, { cellar: true }); for (const p of parts(free)) made.push(zone(P, l, owner, 'big', p, { cellar: true, through: made.length > 0 })); return made;
}
// Two flats with a street door each: the lower one behind the right door, a straight stair behind the left one up to the other.
function pair(P, up, low) {
  const { ent } = P, L0 = up[0], zs = ent.at ?? ent.z, xm = ent.doors.length > 1 ? Math.round((ent.doors[0][1] + ent.doors[1][0]) / 2) : null, all = up, e = { x: (ent.x0 + ent.x1) / 2 }; const s0 = spanAt(L0.loops, zs + 400, xm === null ? e.x : (ent.doors[0][0] + ent.doors[0][1]) / 2); if (!s0) return false; const wall = Math.round(s0[0]), xr = xm ?? Math.max(ent.x0, wall) + W1, mid = xr - wall > 1700, xl = mid ? xr - 1120 : wall; if (xr - xl < 900) return false; const H = up[1].y - (ent.sill ?? L0.y); let c = []; for (const k of H - (up[1].y - L0.y) > 0.3 ? [1, 0.86, 0] : [0]) { c = places(P, all, { dog: false, ent: { x: mid ? xl + 510 - 590 : xl + 500 }, zMin: zs, sides: [mid ? 'm' : 'l'], climb: H * k }).filter(q => q.x1 <= xr + 260 && q.x0 >= xl - 320); if (c.length) break; } if (!c.length) return false; // from the sill all the way up: long, or else steep
  c.sort((a, b) => a.z0 - b.z0); const lower = 0, upper = 1, tops = up.slice(1), typical = tops[0], ref = q => { const f = flightRects(q); return { loops: typical.loops, solids: [f.solid], touch: [f.head, ...(tops.length > 1 ? [f.foot] : [])], wins: typical.light, big: 13, axis: 'z' }; }, q = bestStair(P, all, c, ref, a => Math.abs(a.z0 - zs - (Math.abs(L0.y - (ent.sill ?? L0.y)) > 0.3 ? 1000 : 2100)) / 4000); if (!q) return false; q.x1 = Math.max(q.x1, xr); const f = flightRects(q), strip = [mid ? Math.min(xl, q.x0) : xl - 300, zs - 1500, q.x1, q.z1], own = minus(L0.loops, strip); if (parts(own).length !== 1 || area(own) < 24) return false;
  addStair(P, { ...q, fromStreet: true, inHall: L0.k }, up, upper); { const s = P.stairs.at(-1), [a, b] = [s.path[0], s.path[1]]; undercut(P, [mid ? f.solid[0] : wall - 600, xr], a[2] - zs, (b[1] - a[1]) / Math.max(1, b[2] - a[2])); } const ves = parts(within(L0.loops, strip)); for (const p of ves) zone(P, L0, upper, 'hall', p, { entry: true, stairway: true, y: ent.sill ?? L0.y }); const dx = ent.doors.length > 1 ? ent.doors[1] : [xr + 60, xr + 1010], t = [Math.round(Math.max(dx[0], q.x1 + 40)), ent.z, Math.round(Math.max(dx[1], q.x1 + 990)), ent.z + LAND]; const lowFloors = [{ l: L0, loops: own, touches: [[t]] }], downs = low.filter(l => l.m2 > 14); let set = null, dn = null;
  if (downs.length) { set = [...downs, L0]; const reg = set.map(l => l === L0 ? minus(own, t) : l.loops); for (const dog of [false, true]) { const c2 = places(P, set, { dog, ent: { x: t[0] + 500 }, regions: reg }); if (c2.length) { dn = c2[0]; addStair(P, dn, set, lower); break; } } if (dn) { const g = flightRects(dn); lowFloors[0].solids = [g.solid]; lowFloors[0].touches = [[t, g.head]]; } }
  home(P, lowFloors, P.F.homes?.[0], { door: { k: L0.k, leaf: 1 } }); home(P, tops.map((l, i) => ({ l, loops: l.loops, solids: [f.solid], touches: [[...(i < tops.length - 1 ? [f.foot] : []), f.head]] })), P.F.homes?.[1], { door: { k: L0.k, leaf: 0 } });
  for (const l of downs) { const g = dn && flightRects(dn), i = set.indexOf(l); under(P, { l, solids: g ? [g.solid] : [], touches: [g ? [...(i > 0 ? [g.head] : []), g.foot] : []] }, lower); } return true;
}
// Three homes or more on a common stair that turns, one or two to a floor.
function walkUp(P, up, low, u, ground = 0) {
  const { ent } = P, n = up.length, all = [...low.filter(l => l.k >= ent.k || l.m2 > 40), ...up], count = up.map(() => Math.max(1, Math.floor(u / n))); let rest = u - count.reduce((a, b) => a + b, 0); for (let i = n - 1; rest > 0; i = i > 0 ? i - 1 : n - 1) { if (up[i].m2 / (count[i] + 1) > 22 || count.every((c, j) => up[j].m2 / (c + 1) <= 22)) { count[i]++; } rest--; } if (ground && n > 1) { while (count[0] > 1) { count[0]--; count[1 + (count[0] % (n - 1))]++; } } let over = count.reduce((a, b) => a + b, 0) - u; // more floors than homes: the top home takes what is left
  const groups = []; for (let i = 0; i < n; i++) groups.push({ from: i, to: i, c: count[i] }); while (over > 0 && groups.length > 1) { const g = groups.pop(); groups.at(-1).to = g.to; over--; }
  const typical = up[Math.min(n - 1, 1)], two = Math.max(...count) > 1, m = mat(ent), sets = [all, all.filter(l => l.k >= Math.min(ent.k, up[0].k)), up]; let q = null, served = null; const need = groups.length > 1 || two || low.length;
  if (need) for (const s0 of sets) { const set = stack1(s0); if (set.length < 2) continue; const c = anywhere(P, set, { dog: true, ent: { x: ent.side ? (ent.side > 0 ? ent.x - 500 : ent.x + 500) : (ent.x0 + ent.x1) / 2 }, zMin: -FAR }); if (!c.length) continue; const b = box(typical.loops), zc = (b[1] + b[3]) / 2, job = q => { const f = flightRects(q), left = minus(minus(typical.loops, f.solid), f.foot); if (two) return null; const alts = doorsOff(typical, left, f.foot); return alts.length ? { loops: left, touch: [alts[0].t], wins: typical.light, big: 13, axis: 'z' } : null; }; const as = c => up.map((l, i) => (count[i] > 1) === c && !(ground && i === 0) ? l : null).filter(Boolean), ones = as(false), twos = as(true), mostly = list => (list.includes(typical) ? typical : list.reduce((a, l) => (l.m2 > (a?.m2 ?? 0) ? l : a), null)), T1 = mostly(ones) ?? typical, T2 = mostly(twos) ?? typical; // floors with one home stay in one piece, floors with two come apart into halves
    const bias = q => { const f = flightRects(q), z = (f.foot[1] + f.foot[3]) / 2, b1 = () => { const shut = cutoff(minus(minus(T1.loops, f.solid), f.foot), 700); return Math.max(0, ent.side ? Math.hypot(z - (ent.z0 + ent.z1) / 2, (f.foot[0] + f.foot[2]) / 2 - ent.x) - 1500 : z - ent.z) / 7000 + (q.back ? 0.6 : 0) + (shut > 3 ? 2 + Math.min(40, shut) * 0.12 : 0); }; if (!two) return b1(); const s = split2(T2, f), b2 = (s ? s.bad : 30) + Math.max(0, z - zc) / 4000; return ones.length ? (b1() * ones.length + b2 * twos.length) / (ones.length + twos.length) : b2; }, street = set.find(l => l.k === ent.k), way = q => { if (!street) return 0; const f = flightRects(q), w = passage(P, street, minus(minus(street.loops, f.solid), f.foot), m, f.foot, within(street.loops, f.foot)); if (!w) return 8; const ps = parts(w.free).map(area).filter(a => a > 4); const shut = two || ps.length !== 1 ? 0 : cutoff(w.free, 700); return w.bad * 0.06 + (ps.length > 1 && !(two && up.includes(street)) ? 2 + Math.min(40, ps[1]) * 0.12 : shut > 3 ? 2 + Math.min(40, shut) * 0.12 : 0); }; served = set; { const v = c.map(q => [bias(q) + offWall(set, q), q]).sort((x, y) => x[0] - y[0]), pool = [...v.slice(0, 10), ...v.slice(10).filter((_, i) => i % Math.ceil(v.length / 12) === 0)].map(([b, q]) => [b + way(q), q]).sort((x, y) => x[0] - y[0]); const costs = new Map(pool.map(([b, q]) => [q, b])); q = two ? pool[0][1] : bestStair(P, set, pool.slice(0, 8).map(x => x[1]), job, q => costs.get(q) - offWall(set, q)); } if (q) break; }
  if (!q && P.turn === 4 && !ground && !ent.side && P.stoop && low.length === 1 && up.length === 2 && ent.k === up[0].k) {
    // Keep the shared landing just short of the landing of the street
    // steps. Prefer the wall of the upper floor to a narrow gap beside it.
    const levels = stack1([...low, ...up]), gap = t => ent.z - t.z1 - LAND;
    const cost = t => gap(t) + offWall([up[1]], t) * 1000;
    const picks = levels.length === 3 ? places(P, levels, { dog: 'round' })
      .filter(t => t.back && gap(t) >= 0 && gap(t) < LAND / 2) : [];
    if (picks.length) {
      q = picks.sort((a, b) => cost(a) - cost(b))[0]; served = levels; P.way = 4;
    }
  }
  if (!q && up.length === 1 && u === 1) return house(P, up, low); if (q) addStair(P, { ...q, fromStreet: P.S.split }, served, -1); else if (all.length > 1) served = [all.find(l => l.k === ent.k) ?? up[0]]; else return stack(P, up, low, groups, count); const list = q ? [{ q, set: served }] : [], whole = [...new Set([...all, ...low])].sort((a, b) => a.k - b.k); list.push(...connect(P, whole, served, -1, l => { let s = l.loops; const t = steps(l, list.slice(0, q ? 1 : 0)); for (const r of [...t.solids, ...t.lands]) s = minus(s, r); if (l.k === ent.k) s = minus(s, m); return s; })); if (!list.length) return stack(P, up, low, groups, count); served = whole.filter(l => list.some(x => x.set.includes(l)));
  for (const l of served) { const t = steps(l, list), c = commons(P, l, t.solids, t.lands); l.pub = zone(P, l, -1, 'lobby', c.pub, { public: true }); l.free = c.free; }
  // The stair head can pass the gross floor test but have less than
  // a room left. Share a large floor below, keeping the last selector
  // for the displaced flat and keeping the stairs up to the store.
  const roof = up.at(-1);
  let divide;
  if (!ground && n === u && u === P.F.units && P.kind === 'homes' &&
      roof === P.S.levels.at(-1) && roof.k >= P.S.nf && !roof.wins.length && !roof.doors.length &&
      roof.free && area(roof.free) < 12 && P.stairs.some(s => s.owner < 0 && s.to === roof.k)) {
    for (let i = n - 2; i > 0; i--) {
      const l = up[i];
      if (!l.free || l.doors.length || area(l.free) < 100) continue;
      // Leave a 2.1 m vestibule to the front flat. The other door
      // uses the adjacent side of the landing.
      const [x, z] = box(l.pub.loops), end = z - 2100;
      const back = cut(l.free, 1, end, 1), entry = cut(back, 1, z, -1);
      const first = join([cut(back, 1, z, 1), cut(entry, 0, x, -1)]);
      const last = join([cut(l.free, 1, end, -1), cut(entry, 0, x, 1)]);
      if (Math.abs(area(first) + area(last) - area(l.free)) < .002 && area(first) > 70 &&
          [first, last].every(p => parts(p).length === 1 &&
          livable(l, p, 34) && doorsOff(l, p, l.pub.loops)[0].c) &&
          !P.keep.some(q => overlap(first, q) > .001 && overlap(last, q) > .001)) {
        divide = { l, first, last }; break;
      }
    }
  }
  groups.forEach((g, gi) => {
    if (divide && (up[g.from] === divide.l || up[g.from] === roof)) {
      const { l, first, last } = divide, loops = up[g.from] === roof ? last : first;
      home(P, [{ l, loops, touches: doorsOff(l, loops, l.pub.loops).map(d => d.t) }], P.F.homes?.[nth(P)], { door: { k: l.k } });
      if (up[g.from] === roof) commonFloor(P, roof, roof.free);
      return;
    }
    const ls = up.slice(g.from, g.to + 1).filter(l => served.includes(l)); if (!ls.length) return; if (ground && gi === 0) { for (const l of ls) stalls(P, l, l.free); return; } if (ls.length > 1) { home(P, ls.map((l, i) => ({ l, loops: l.free, touches: doorsOff(l, l.free, l.pub.loops).map(d => d.t) })), P.F.homes?.[nth(P)], { door: { k: ls[0].k }, stairInside: true }); return; } const l = ls[0]; if (g.c === 1) { const w = apart(l.free, l.pub.loops); home(P, [{ l, loops: w[0], touches: doorsOff(l, w[0], l.pub.loops).map(d => d.t) }], P.F.homes?.[nth(P)], { door: { k: l.k } }); for (const p of w.slice(1)) { if (livable(l, p, 38) && touching(p, l.pub.loops) > 900) home(P, [{ l, loops: p, touches: doorsOff(l, p, l.pub.loops).map(d => d.t) }], null, { door: { k: l.k }, extra: true }); else spare(P, l, p); } return; } // the other side of the stair is a flat of its own, even if no record knows it
    const regs = halves(P, l, g.c, l.pub.loops); for (const p of regs) { if (area(p) < 16 && regs.length > 1 || area(p) < 11) { spare(P, l, p); continue; } home(P, [{ l, loops: p, touches: doorsOff(l, p, l.pub.loops).map(d => d.t) }], P.F.homes?.[nth(P)], { door: { k: l.k } }); } });
  for (const l of served.filter(x => !up.includes(x))) commonFloor(P, l, l.free); for (const l of [...low, ...up].filter(x => !served.includes(x))) for (const p of parts(l.loops)) spare(P, l, p); return null;
}
// The way from the street door to the stair on the ground floor, cut out of the floor as a passage.
// Is there a way between two points of a floor that is nowhere narrower than 70 cm?
function walk(loops, a, b) {
  const g = new Grid(loops, 100), { w, h } = g, R = 3, sum = new Int32Array((w + 1) * (h + 1)), ok = new Uint8Array(w * h); for (let j = 0; j < h; j++) { let r = 0; for (let i = 0; i < w; i++) { r += g.a[j * w + i]; sum[(j + 1) * (w + 1) + i + 1] = sum[j * (w + 1) + i + 1] + r; } }
  for (let j = R; j < h - R; j++) for (let i = R; i < w - R; i++) if (sum[(j + R + 1) * (w + 1) + i + R + 1] - sum[(j - R) * (w + 1) + i + R + 1] - sum[(j + R + 1) * (w + 1) + i - R] + sum[(j - R) * (w + 1) + i - R] === (2 * R + 1) ** 2) ok[j * w + i] = 1;
  const near = p => { const i = g.col(p[0]), j = g.row(p[1]); let k = -1, d = 200; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (i + x >= 0 && j + y >= 0 && i + x < w && j + y < h && ok[(j + y) * w + i + x] && x * x + y * y < d) { d = x * x + y * y; k = (j + y) * w + i + x; } return k; }, s = near(a), e = near(b); if (s < 0 || e < 0) return false; const list = [s]; ok[s] = 2; while (list.length) { const k = list.pop(); if (k === e) return true; for (const q of [k - 1, k + 1, k - w, k + w]) if (ok[q] === 1) { ok[q] = 2; list.push(q); } } return false;
}
function passage(P, l, free, m, land, pub, pre = 1500) {
  const shapes = [], x0 = Math.min(m[0], land[0]), x1 = Math.max(m[2], land[2]), z0 = Math.min(m[1], land[1]), z1 = Math.max(m[3], land[3]); const w = Math.max(1150, Math.min(1400, m[2] - m[0])), a = [m[0], Math.min(m[1], land[1]) - (m[1] < land[1] ? pre : 0), m[0] + Math.max(w, m[2] - m[0]), Math.max(m[3], land[1])], ov = Math.min(a[2], land[2]) - Math.max(a[0], land[0]); if (ov >= 850) shapes.push([a]); // straight on
  const zs = new Set([m[1], land[1]]); if (l.fronts) for (let z = m[1] + 1500, end = box(l.loops)[3] - LAND; z < end; z += 900) zs.add(Math.round(z)); for (const zb of zs) shapes.push([[m[0], m[1] - pre, m[2], Math.max(m[3], zb + LAND)], [x0, zb, x1, zb + LAND], [land[0], Math.min(land[1], zb), land[2], Math.max(land[1], zb + 10)]]); void z0; void z1; const found = []; for (const s of shapes) { let f = free, bits = [], bad = 0; for (const q0 of s) { const q = q0.map(Math.round); if (q[2] - q[0] < 1 || q[3] - q[1] < 1) continue; const p = within(f, q); if (p.length) { bits.push(p); f = minus(f, q); } } const all = join([pub, ...bits]), ps = parts(all), hit = ps.find(p => holds(p, (m[0] + m[2]) / 2, m[1] + 500)), end = ps.find(p => holds(p, (land[0] + land[2]) / 2, (land[1] + land[3]) / 2)); if (!hit || hit !== end) continue; bad = area(all) + (parts(f).filter(p => area(p) > 2).length - 1) * 3 + (l.fronts ? s.reduce((v, q) => v + shades(l, q) * 2 + shades(l, q, 5000) * 0.6 + shades(l, q, 7000) * 0.5 + shades(l, q, 9500) * 0.3, 0) : 0); found.push({ bad, pub: hit, free: f }); } found.sort((a, b) => a.bad - b.bad); return found.find(q => walk(q.pub, [(m[0] + m[2]) / 2, m[1] + 500], [(land[0] + land[2]) / 2, (land[1] + land[3]) / 2])) ?? found[0] ?? null;
}
// Where a home can have its door on a landing or corridor: a square metre just inside, longest stretches first.
function doorsOff(l, loops, pub) {
  const out = [], one = pub.length && Array.isArray(pub[0]) && Array.isArray(pub[0][0]) ? pub : quad(pub); for (const c of contacts(loops, one)) { if (c.len < 900) continue; const flat = Math.abs(c.n[1]) > 0.7, lo = flat ? Math.min(c.a[0], c.b[0]) : Math.min(c.a[1], c.b[1]), sgn = flat ? -Math.sign(c.n[1]) : -Math.sign(c.n[0]), at = flat ? c.a[1] : c.a[0], ks = c.len > 3000 ? [0, 0.5, 1] : c.len > 1500 ? [0, 1] : [0.5]; for (const k of ks) { const p = lo + 10 + (c.len - 20 - Math.min(1000, c.len - 20)) * k, q = p + Math.min(1000, c.len - 20), t = (flat ? [p, sgn > 0 ? at : at - LAND, q, sgn > 0 ? at + LAND : at] : [sgn > 0 ? at : at - LAND, p, sgn > 0 ? at + LAND : at, q]).map(Math.round); if (clear(loops, t)) out.push({ t: [t], c }); } } return out.length ? out.slice(0, 5) : [{ t: [], c: null }];
}
// Front and back, or side by side: the cut that gives two (or more) homes a door each on the landing.
function split2(l, f) { const free = minus(minus(l.loops, f.solid), f.foot), r = tryCuts(l, free, quad(f.foot), 2); return r && { bad: r.bad }; }
function tryCuts(l, free, pub, n) {
  const b = box(free), A = area(free), pb = box(pub); let best = null; const c = (axis, v) => { const lo = parts(cut(free, axis, v, -1)), hi = parts(cut(free, axis, v, 1)); if (!lo.length || !hi.length) return; const al = area(lo[0]), ah = area(hi[0]), tl = touching(lo[0], pub), th = touching(hi[0], pub), spare = [...lo.slice(1), ...hi.slice(1)].reduce((s, p) => s + area(p), 0); let hitW = 0; for (const w of l.light) if ((axis === 0 ? Math.abs(w.nx) < 0.5 : Math.abs(w.nz) < 0.5) && Math.abs((axis === 0 ? w.x : w.z) - v) < w.w / 2 + 120) hitW++; const lit = [lo[0], hi[0]].map(p => l.light.reduce((s, w) => s + (holds(p, w.x + w.nx * 180, w.z + w.nz * 180) ? w.w / 1000 : 0), 0)), bad = Math.abs(al - ah) / A * 4 + (tl < 900 ? 9 : 0) + (th < 900 ? 9 : 0) + spare * 0.25 + hitW * 3 + lit.reduce((s, w) => s + (w < 1 ? 4 : 0), 0); if (!best || bad < best.bad) best = { bad, a: lo[0], b: hi[0], spare: [...lo.slice(1), ...hi.slice(1)] }; };
  void n; for (const v of [pb[1], pb[3], pb[1] + 950, pb[3] - 950, (pb[1] + pb[3]) / 2]) c(1, Math.round(v)); for (const v of [pb[0], pb[2], (pb[0] + pb[2]) / 2, pb[0] + 950, pb[2] - 950]) c(0, Math.round(v)); void b; return best;
}
// Is a piece of a floor large and light enough for a home?
function livable(l, p, least) { return area(p) > least && l.h > 2.15 && roomy(p) && l.light.filter(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)).length > 1; }
function halves(P, l, n, pub) { let regs = [l.free]; const first = parts(l.free); regs = [first[0]]; for (const p of first.slice(1)) (area(p) > 24 && touching(p, pub) > 900 ? regs : (spare(P, l, p), [])).push(p); while (regs.length < n) { regs.sort((a, b) => area(b) - area(a)); const s = tryCuts(l, regs[0], pub, 2); if (!s || s.bad > 12) break; regs.splice(0, 1, s.a, s.b); for (const p of s.spare) spare(P, l, p); } return regs; }
// A floor whose parts hang together by less than a doorway is two: cut where it is narrowest, the part with the way in first.
function apart(loops, pub, wide = 700) {
  const out = parts(loops); for (let i = 0; i < out.length && out.length < 6; i++) { const p = out[i]; if (area(p) < 8 || cutoff(p, wide) < 3) continue; let best = null; const seen = new Set(); for (const r of p) for (const c of r) for (const axis of [0, 1]) { const v = Math.round(c[axis]), id = axis + ' ' + v; if (seen.has(id)) continue; seen.add(id); const a = parts(cut(p, axis, v, -1)), b = parts(cut(p, axis, v, 1)); if (!a.length || !b.length) continue; let gs = [...a, ...b]; for (let x = 0; x < gs.length; x++) for (let y = x + 1; y < gs.length; y++) if (touching(gs[x], gs[y]) >= wide + 60) { const all = parts(join([gs[x], gs[y]])); if (all.length === 1) { gs[x] = all[0]; gs.splice(y, 1); y = x; } } gs = gs.filter(g => area(g) > 0.05); if (gs.length < 2) continue; const bad = gs.reduce((s, g) => s + cutoff(g, wide), 0) + gs.length * 0.8; if (!best || bad < best.bad - 0.01) best = { bad, gs }; } if (best && best.bad < cutoff(p, wide)) { out.splice(i, 1, ...best.gs); i--; } }
  return out.sort((a, b) => (touching(b, pub) >= 900) - (touching(a, pub) >= 900) || area(b) - area(a));
}
// A leftover piece of a common floor: store, meters, laundry.
function spare(P, l, p) { const A = area(p); if (A < 0.05) return null; let to = null, best = 0; if (A < 2.2) for (const z of P.zones) if (z.k === l.k) { const t = touching(z.loops, p); if (t > best) { best = t; to = z; } } if (to) { to.loops = join([to.loops, p]); to.area = area(to.loops); return to; } return zone(P, l, -1, 'store', p, { public: true, through: true }); }
// Basement of a house with several homes: garage, laundry, lockers.
function commonFloor(P, l, free, back = false) { if (l.fronts && !back) return stalls(P, l, free); const pub = l.pub, gar = l.doors.filter(d => d.kind === 'garage'); for (const p of parts(free)) { const A = area(p), g = gar.some(d => holds(p, d.at[0] - d.n[0] * 400, d.at[1] - d.n[1] * 400)); if (g) { const b = box(p), deep = b[3] - b[1], rearLit = l.light.some(w => w.nz < -0.7 && holds(p, w.x + w.nx * 180, w.z + w.nz * 180)); if (deep > 10500 && rearLit && gar.every(d => d.at[1] < b[1] + deep / 2)) { const zc = Math.round(b[3] - Math.min(4500, deep - 6300)), a = parts(cut(p, 1, zc, -1)), c = parts(cut(p, 1, zc, 1)); a.forEach((q, i) => (i === 0 ? zone(P, l, -1, 'garage', q, { public: true }) : spare(P, l, q))); for (const q of c) zone(P, l, -1, area(q) > 14 ? 'big' : 'store', q, { public: true, through: true, cellar: true }); } else zone(P, l, -1, 'garage', p, { public: true }); } else if (back && P.kind !== 'shop' && A > 24 && A < 170 && nth(P) < P.F.units && touching(p, pub.loops) > 900 && roomy(p) && l.light.filter(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)).length > 1) home(P, [{ l, loops: p, touches: doorsOff(l, p, pub.loops).map(d => d.t) }], P.F.homes?.[nth(P)], { door: { k: l.k } });
  // a flat towards the garden that no record knows, as under so many houses of the city
  else if (!back && P.F.kind === 'homes' && P.F.units < 7 && l.h > 2.15 && A > 26 && A < 200 && touching(p, pub.loops) > 900 && roomy(p) && l.light.filter(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)).length > 2 && (P.garden ??= P.R()) < 0.7) home(P, [{ l, loops: p, touches: doorsOff(l, p, pub.loops).map(d => d.t) }], null, { door: { k: l.k }, extra: true });
  else if (A > (P.F.year > 1800 && P.F.year <= 1950 ? 900 : 380)) zone(P, l, -1, 'garage', p, { public: true, through: true }); else if (A > 45 && touching(p, pub.loops) > 900) { const s = lay(P, l, p, { touches: doorsOff(l, p, pub.loops).map(d => d.t), big: Math.max(20, A / 7), least: 1, most: 6, dark: true, shafts: false }) ?? lay(P, l, p, { touches: doorsOff(l, p, pub.loops).map(d => d.t), big: 30, least: 0, most: 9, dark: true, shafts: false, hw: 1100 }); if (s) put(P, l, -1, s, { public: true, cellar: true }); else zone(P, l, -1, 'store', p, { public: true }); } else spare(P, l, p); } }
// No room for a common stair: each home gets a floor and a stair of its own outside (a rear stair, not drawn).
function stack(P, up, low, groups, count) { P.notes.push('no room for a stair'); up.forEach((l, i) => { const m = mat(P.ent), n = count[i]; let regs = [l.loops]; if (n > 1) { l.free = l.loops; const b = box(l.loops), long = b[3] - b[1] > b[2] - b[0] ? 1 : 0; regs = parts(l.loops); while (regs.length < n && area(regs[0]) > 26) { const q = box(regs[0]), v = Math.round((q[long] + q[long + 2]) / 2); regs.splice(0, 1, ...parts(cut(regs[0], long, v, -1)), ...parts(cut(regs[0], long, v, 1))); regs.sort((x, y) => area(y) - area(x)); } } for (const p of regs) { if (area(p) < 9) { spare(P, l, p); continue; } home(P, [{ l, loops: p, touches: [l.k === P.ent.k && clear(p, m) ? [m] : []] }], null, { door: { k: l.k, outside: true } }); } }); for (const l of low) for (const p of parts(l.loops)) spare(P, l, p); void groups; }

// ---- a corridor with homes on both sides
function corridor(P, up, low, u, opts = {}) {
  P.wide = !opts.room;
  const { ent } = P, m = mat(ent), lived = [...low.filter(l => !l.fronts && !drives(l) && (l.k > ent.k || l.light.length * 9 > l.m2 / 6 && l.k !== ent.k)), ...(opts.ground ? up.slice(1) : up)], dropped = [], known = (P.F.homes ?? []).map(h => h[3]).filter(a => a > 20), roomiest = Math.max(190, known.length ? known.reduce((a, b) => a + b, 0) / known.length * 1.25 : 0); while (!opts.room && lived.length > 1 && lived.reduce((a, l) => a + l.m2, 0) * 0.84 / Math.max(1, u) > roomiest) dropped.push(lived.shift()); const sum = lived.reduce((a, l) => a + l.m2, 0), T0 = opts.big ?? Math.max(24, sum * 0.84 / Math.max(1, u) * P.trim), widest = Math.max(...up.map(l => l.m2)), typical = up.length > 2 && up[1].m2 < widest * 0.7 ? up.find(l => l.m2 > widest * 0.85) : up[Math.min(up.length - 1, 1)]; const tall = up.length + low.length, run = opts.run ?? (tall > 3 ? 4600 : tall > 1 ? 2500 : 1200), wide = opts.hw ?? 1450, first1 = lay(P, typical, typical.loops, { homes: true, big: T0, hw: wide, run }), first = P.turn === 2 && first1 ? lay(P, typical, typical.loops, { homes: true, big: T0, hw: wide, run, axes: [first1.axis === 'x' ? 'z' : 'x'] }) ?? first1 : first1, rooms1 = first?.rooms.filter(q => q.type === 'big') ?? [], poor = rooms1.reduce((a, q) => { const b = box(q.loops), x = b[2] - b[0], z = b[3] - b[1], A = area(q.loops); return a + (A > T0 * 2.2 || Math.max(x, z) > Math.min(x, z) * 3.4 || Math.min(x, z) < 2400 ? A : 0); }, 0) / Math.max(1, rooms1.reduce((a, q) => a + area(q.loops), 0)); if (P.turn === 2 && first !== first1) P.way = 2; if (P.turn === 3) P.way = 3; if ((typical.m2 > 380 && (!first || poor > 0.22) || P.turn === 3) && ring(P, up, low, u, opts)) return null; if (!first) return opts.room ? house(P, up, low) : walkUp(P, up, low, Math.min(u, up.length * 2));
  // the stair and the lift stand beside the corridor, where the light is worst
  const X = first.axis === 'x', c0 = first.x0, c1 = first.x1, b = box(first.hall), a0 = X ? b[0] : b[1], a1 = X ? b[2] : b[3], served = [...new Set([...low, ...up])].sort((a, b) => a.k - b.k), rise = Math.max(0.1, ...rises(served)), n = treads(rise), deep = (Math.ceil((n + 1) / 2) - 1) * GO + 1060, slot = (side, s, w, d) => { const q = side ? [c1, s, c1 + d, s + w] : [c0 - d, s, c0, s + w]; return (X ? [q[1], q[0], q[3], q[2]] : q).map(Math.round); }; const dark = q => typical.light.reduce((s, w) => s + (holds(quad([q[0] - 900, q[1] - 900, q[2] + 900, q[3] + 900]), w.x, w.z) ? 1 : 0), 0) + served.reduce((s, l) => s + shades(l, q) + (drives(l) ? cars(l, q) * 2 : 0), 0) * 0.8, ex = ent.side ? ent.x : (ent.x0 + ent.x1) / 2, ez = ent.side ? ent.z0 : ent.z, find = (w, d, avoid, want) => { let best = null; for (const side of [0, 1]) for (let s = Math.round(a0); s + w <= a1; s += 300) { const q = slot(side, s, w, d); if (avoid.some(o => Math.min(o[2], q[2]) - Math.max(o[0], q[0]) > 1 && Math.min(o[3], q[3]) - Math.max(o[1], q[1]) > 1)) continue; if (!served.every(l => l.m2 < Math.max(30, widest * 0.35) || clear(l.loops, q) || l.k < 0)) continue; const bad = dark(q) * 2 + want(q); if (!best || bad < best.bad) best = { bad, q, side }; } return best; };
  const front = s => (X ? [s.q[0], c0, s.q[2], c1] : [c0, s.q[1], c1, s.q[3]]).map(Math.round), fits = (l, s) => clear(l.loops, s.q) && clear(l.loops, front(s)), near = q => Math.hypot((q[0] + q[2]) / 2 - ex, (q[1] + q[3]) / 2 - ez) / 5000, way = X && !ent.side ? [ent.x0 - 60, ent.z, ent.x1 + 60, Math.max(ent.z + LAND + (ent.more ?? 0), c0)] : m, free1 = find(DOG, deep, [way], near), st = free1 ?? find(DOG, deep, [], near); if (!st || !served.some(l => fits(l, st))) { P.notes.push('no room for a corridor stair'); return opts.room ? house(P, up, low) : walkUp(P, up, low, Math.min(u, up.length * 2)); } const solids = free1 ? [way, st.q] : [st.q], extra = []; const lift = served.length > 3 ? find(1900, 2000, solids, q => Math.hypot(q[0] + q[2] - st.q[0] - st.q[2], q[1] + q[3] - st.q[1] - st.q[3]) / 1500) : null; if (lift) { solids.push(lift.q); extra.push('lift'); } const far = a1 - a0 > 13000 && served.length > 2 ? find(DOG, deep, solids, q => 8 - Math.hypot((q[0] + q[2] - st.q[0] - st.q[2]) / 2, (q[1] + q[3] - st.q[1] - st.q[3]) / 2) / 3000) : null; if (far) solids.push(far.q);
  const turnStair = (s, own) => { const q = s.q, has = s.has = stack1(runOf(served.filter(l => fits(l, s)), up[0])); for (let i = 0; i + 1 < has.length; i++) { P.stairs.push(turning(P, has[i], has[i + 1], q, X, s.side, s.side ? c1 : c0, deep, own)); } }; turnStair(st, false); if (far) turnStair(far, true); if (lift) P.lift = { rect: lift.q, side: lift.side, axis: first.axis, levels: served.filter(l => fits(l, lift)).map(l => l.k) };
  const own = l => [st, far, lift].filter(s => s && (s === lift ? fits(l, s) : s.has.includes(l))), more = connect(P, served, st.has, -1, l => { let s = l.loops; for (const x of own(l)) s = minus(minus(s, x.q), front(x)); if (st.has.includes(l)) s = minus(s, (X ? [a0, c0, a1, c1] : [c0, a0, c1, a1]).map(Math.round)); if (l.k === ent.k) s = minus(s, m); return s; }), taken = l => { const t = steps(l, more); return { solids: [...own(l).map(s => s.q), ...t.solids], lands: [...own(l).map(front), ...t.lands] }; };
  const total = lived.reduce((a, l) => a + l.m2, 0); P.lean = null; for (const l of served) { if (!lived.includes(l)) continue; const want = Math.max(1, Math.round(u * l.m2 / total / (opts.big ? 1 : P.trim))), { solids: own, lands: t } = taken(l); if (l.k === ent.k) t.push(m); let s = null; for (const k of [1, 0.86, 1.18, 0.74, 0.62]) { const free = area(l.loops) - own.reduce((a, q) => a + size(q), 0), v = lay(P, l, l.loops, { homes: true, solids: own, touches: [t], big: Math.max(17, free * 0.87 / want * k), hw: wide, run: 900, axes: [first.axis], xs: [c0] }) ?? (k === 1 ? lay(P, l, l.loops, { homes: true, solids: own, touches: [t], big: Math.max(17, free * 0.87 / want), hw: wide, run: 900 }) ?? lay(P, l, l.loops, { homes: true, solids: own, touches: t.map(q => [q]), big: Math.max(17, free * 0.87 / want), hw: 1100 }) : null); if (!v) continue; const miss = Math.abs(v.rooms.filter(q => q.type === 'big').length - want) + v.cost * 0.02; if (!s || miss < s.miss) s = { ...v, miss }; if (miss < 0.7) break; }
    if (!s) { plain(P, l, taken(l), l.k === ent.k); continue; } let { hall, regs } = wing(P, l, s); regs = branches(P, l, regs, hall, opts.room ? T0 : Math.max(24, T0), opts.room ? Math.max(T0 * 2.1, 36) : Math.max(T0 * 2.3, 150), opts.room ? 1300 : wide);
    for (let go = !opts.room; go;) { go = false; const least = P.trim > 1.05 && regs.length > Math.round(u * l.m2 / total) ? Math.max(17, T0 / P.trim * 0.6) : 17, i = regs.findIndex(q => area(q.loops) < least || !roomy(q.loops)); if (i < 0) break; const q = regs.splice(i, 1)[0]; let to = null, best = 900; for (const o of regs) { const c = touching(o.loops, q.loops); if (c > best) { best = c; to = o; } } if (to) to.loops = join([to.loops, q.loops]); else spare(P, l, q.loops); go = true; }
    const keep = P.lean; for (const q of regs) { P.lean = null; if (opts.room && opts.big < 20 && !l.light.some(w => holds(q.loops, w.x + w.nx * 200, w.z + w.nz * 200))) spare(P, l, q.loops); else if (opts.room) opts.room(P, l, q.loops, q.hall ?? hall); else home(P, [{ l, loops: q.loops, touches: doorsOff(l, q.loops, (q.hall ?? hall).loops).map(d => d.t) }], P.F.homes?.[nth(P)], { door: { k: l.k } }); } P.lean = keep; }
  for (const l of served.filter(x => !lived.includes(x))) plain(P, l, taken(l), l.k === ent.k, opts.ground && l === up[0] || dropped.includes(l)); return null;
}
// ---- floors with wings and courts, or too deep for one corridor: rooms all along the outer walls; what lies deeper than one room is the corridor, and what is too wide for a corridor holds stairs, lift and stores
function ring(P, up, low, u, opts) {
  const { ent } = P, all = [...low, ...up].sort((a, b) => a.k - b.k), lived = up.filter(l => !(opts.ground && l === up[0])), W = opts.room ? 1500 : 1600, total = lived.reduce((a, l) => a + l.m2, 0), tiny = opts.room ? 17 : P.F.guess.units ? 28 : 20, T0 = opts.big ?? Math.max(30, total * 0.8 / Math.max(1, u) * P.trim), memo = new Map(), main = lived.reduce((a, l) => (l.m2 > (a?.m2 ?? 0) * 1.03 ? l : a), null); if (!main) return false;
  const thin = (loops, d) => parts(deeper(loops, d)).filter(p => area(p) > 6), width = d => Math.max(opts.room ? 3300 : 4600, T0 / d * 1e6), ways = opts.room ? [6300, 6900, 7500, 8200, 9000] : [7200, 8000, 8800, 9600, 10400], sum = list => list.reduce((a, p) => a + area(p), 0);
  // corridors of one floor for rooms of a given depth
  const rings = (l, d) => { const key = d + l.loops.map(p => p.join(' ')).join('|'); if (memo.has(key)) return memo.get(key); let r = null; const plainly = l.loops.reduce((a, p) => a + p.length, 0) > 300 && inset(l.outer, () => 250) || l.loops, mid = l.m2 > 260 ? thin(plainly, d) : []; if (mid.length && mid.length < 6) { const core = thin(plainly, d + W).filter(p => area(p) > 14), inner = core.flat(); let hall = inner.length ? mid.flatMap(m => rest(m, core.filter(c => holds(m, (c[0][0][0] + c[0][1][0]) / 2, (c[0][0][1] + c[0][1][1]) / 2)))) : mid, band = rest(l.loops, mid).flat(); hall = hall.filter(p => area(p) > 1.5); while (hall.length > 1) { const b = bridge(l.loops, hall, W); if (!b) break; const bits = b.rects.map(q => { const p = within(band, q); band = minus(band, q); return p; }).filter(p => p.length); hall = parts(join([...hall, ...bits])); if (bits.length < 1) break; } if (hall.length === 1) r = { hall: hall[0], core: inner, band }; } memo.set(key, r); return r; };
  // Around a court: the corridor keeps one room's depth from the outside only. Where the wing is thin it runs along the court with windows onto it, where it is thick there are rooms on the court side, too.
  const around = (l, d) => { const key = 'court' + d + l.loops.map(p => p.join(' ')).join('|'); if (memo.has(key)) return memo.get(key); let r = null; const out = l.loops.filter(p => area([p]) > 0), holes = l.loops.filter(p => area([p]) < 0), sub = loops => holes.reduce((a, h) => less(a, h), loops); if (holes.some(h => -area([h]) > 20)) { const m1 = sub(deeper(out, d)), m2 = parts(sub(deeper(out, d + W))).filter(p => area(p) > 0.3), thick = [], thin1 = []; for (const p of m2) { let left = p; for (const t of parts(deeper(p, 1700)).filter(t => area(t) > 1)) { const b = box(t), q = within(left, [b[0] - 1700, b[1] - 1700, b[2] + 1700, b[3] + 1700].map(Math.round)); if (!q.length) continue; thick.push(...parts(q)); left = rest(left, parts(q)).flat(); } if (left.length) thin1.push(...parts(left)); }
    const halls = parts(join([...rest(m1, m2), ...thin1])).filter(p => area(p) > 1.5), band = [...rest(l.loops, [m1]), ...thick].flat(); if (halls.length === 1) r = { hall: halls[0], core: [], band }; } memo.set(key, r); return r; };
  let deep = 0, least = 1e9, form = rings; for (const f of [rings, around]) for (const d of ways) { const r = f(main, d); if (!r) continue; const c = slices(main, r.band, r.hall, width(d), d), v = c.lost + Math.max(0, area(r.hall) - main.m2 * 0.12) * 0.7 + sum(parts(r.core)) * 0.05 + (d - ways[0]) / 1000 * main.m2 * 0.006; if (v < least) { least = v; deep = d; form = f; } } if (!deep || least > main.m2 * 0.4) return false;
  const R = l => form(l, deep), round = all.filter(l => (lived.includes(l) || l.k > ent.k && !up.includes(l)) && R(l)), served = all; if (!round.includes(main)) return false;
  // stairs and lift, best in the middle part, with their landing on the corridor
  const H = Math.max(0.1, ...rises(served)), n = treads(H), run = (Math.ceil((n + 1) / 2) - 1) * GO + 1060, ex = ent.side ? ent.x : (ent.x0 + ent.x1) / 2, ez = ent.side ? ent.z0 : ent.z, zoneOf = (l, s) => (s.belt ? R(l).band : R(l).core);
  const seats = (w, d) => { const out = []; for (const [loops, belt] of [[R(main).core, false], [R(main).hall, true]]) for (const p of loops) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], X = Math.abs(t[0]) > 0.94; if (L < w + 200 || !X && Math.abs(t[1]) < 0.94) continue; const A = X ? 0 : 1, C = 1 - A, plus = (X ? t[0] > 0 : t[1] < 0) !== belt, lo = Math.min(a[A], b[A]), hi = Math.max(a[A], b[A]), at = v => a[C] + (b[C] - a[C]) * (v - a[A]) / (b[A] - a[A]);
    for (let s = lo + 60; s + w <= hi - 60; s += 500) { const e = [at(s), at(s + w)], c = Math.round(plus ? Math.max(...e) + 5 : Math.min(...e) - 5), q = plus ? [s, c, s + w, c + d] : [s, c - d, s + w, c], f = plus ? [s, Math.min(...e) - 40, s + w, c] : [s, c, s + w, Math.max(...e) + 40], o = v => (X ? v : [v[1], v[0], v[3], v[2]]).map(Math.round); out.push({ q: o(q), front: o(f), X, side: plus ? 1 : 0, c, belt }); } } return out; };
  const hits = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1, fine = s => round.every(l => l.m2 < main.m2 * 0.4 || clear(zoneOf(l, s), s.q)), mid = q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), used = [], dark = s => (s.belt ? 6000 + main.light.reduce((a, w) => a + (hits([w.x - 900, w.z - 900, w.x + 900, w.z + 900], s.q) ? 4000 : 0), 0) : 0) + served.reduce((a, l) => a + shades(l, s.q) + (drives(l) ? cars(l, s.q) * 2 : 0), 0) * 3000;
  const choose = (w, d, bad) => { for (const s of seats(w, d).map(s => ({ ...s, v: bad(s) + dark(s) })).sort((a, b) => a.v - b.v)) { if (used.some(o => hits([o[0] - 100, o[1] - 100, o[2] + 100, o[3] + 100], s.q)) || !fine(s)) continue; used.push(s.q); return s; } return null; };
  used.push(mat(ent)); let st = choose(DOG, run, s => far(mid(s.q), [ex, ez])); if (!st) { used.length = 0; st = choose(DOG, run, s => far(mid(s.q), [ex, ez])); } if (!st) return false; // no stair right behind the street door
  const lift = served.length > 2 ? choose(1900, 2000, s => far(mid(s.q), mid(st.q))) : null, st2 = served.length > 1 ? choose(DOG, run, s => -far(mid(s.q), mid(st.q))) : null;
  const fits = (l, s) => (round.includes(l) ? clear(zoneOf(l, s), s.q) : clear(l.loops, s.q) && clear(l.loops, s.front)); for (const [s, own] of [[st, false], [st2, true]]) if (s) { const has = s.has = stack1(runOf(served.filter(l => fits(l, s)), main)); for (let i = 0; i + 1 < has.length; i++) P.stairs.push(turning(P, has[i], has[i + 1], s.q, s.X, s.side, s.c, run, own)); } if (lift) P.lift = { rect: lift.q, side: lift.side, axis: lift.X ? 'x' : 'z', levels: served.filter(l => fits(l, lift)).map(l => l.k) };
  const own = l => [st, st2, lift].filter(s => s && (s === lift ? fits(l, s) : s.has.includes(l))), more = connect(P, served, st.has, -1, l => { let s = !P.r.o2?.approach?.wingStair && round.includes(l) && R(l).core.length ? R(l).core : l.loops; for (const x of own(l)) s = minus(minus(s, x.q), x.front); if (l.k === ent.k) s = minus(s, mat(ent)); return s; }), what = l => { const t = steps(l, more); return { solids: [...own(l).map(s => s.q), ...t.solids], lands: [...own(l).map(s => s.front), ...t.lands] }; };
  const belt = round.reduce((a, l) => a + area(R(l).band), 0), T = opts.room ? T0 : Math.max(26, Math.min(T0 * 1.15, belt * 0.96 / Math.max(1, u) * P.trim)), wide = Math.max(opts.room ? 3300 : 4600, T / deep * 1e6), cap = opts.room ? Math.max(T * 2.1, 36) : Math.max(T * 2.3, 150);
  for (const l of [...served.filter(q => round.includes(q)), ...served.filter(q => !round.includes(q))]) {
    const w = what(l), street = l.k === ent.k; if (!round.includes(l)) { plain(P, l, w, street, opts.ground && l === up[0]); continue; } let { core, hall, band } = R(l); for (const f of w.lands) { const p = within(core, f), q = within(band, f); if (p.length || q.length) { hall = join([hall, p, q].filter(o => o.length)); core = minus(core, f); band = minus(band, f); } } for (const q of w.solids) { core = minus(core, q); band = minus(band, q); hall = minus(hall, q); }
    if (street) { const m = mat(ent), c = mid(m), q = (ent.side ? [c[0] - (ent.side > 0 ? deep + 1500 : 1500), c[1] - 1500, c[0] + (ent.side > 0 ? 1500 : deep + 1500), c[1] + 1500] : [c[0] - 1700, m[1] - 1500, c[0] + 1700, m[1] + deep + 1500]).map(Math.round), ps = parts(within(band, q)), p = ps.find(p => holds(p, c[0], c[1])) ?? ps[0]; if (p && touching(p, hall) > 900) { zone(P, l, -1, 'lobby', p, { public: true }); band = minus(band, q); } }
    const [first, ...others] = parts(hall), pub = zone(P, l, -1, 'corridor', first, { public: true }); for (const p of others) spare(P, l, p); const lean = P.lean, s = slices(l, band, first, wide, deep), regs = s.out.map(loops => ({ loops, type: 'big', hall: pub })); for (const p of parts(s.left).sort((a, b) => area(b) - area(a))) { const A = area(p), lit = l.light.some(w => holds(p, w.x + w.nx * 200, w.z + w.nz * 200)); if (A > 9 && touching(p, first) > 900 && roomy(p) && lit) { regs.push({ loops: p, type: 'big', hall: pub }); continue; } let to = null, best = 900; if (lit || A < 6) for (const q of regs) { const t = touching(q.loops, p); if (t > best) { best = t; to = q; } } if (to) to.loops = join([to.loops, p]); else spare(P, l, p); }
    for (const q of branches(P, l, regs, pub, Math.max(T0, tiny), cap, opts.room ? 1300 : 1450)) { P.lean = null; const A = area(q.loops); const seen = l.light.some(w => holds(q.loops, w.x + w.nx * 200, w.z + w.nz * 200)); if (!opts.room && A < 17 || !seen && !(opts.dark && A < 130)) spare(P, l, q.loops); else if (opts.room) opts.room(P, l, q.loops, q.hall ?? pub); else home(P, [{ l, loops: q.loops, touches: doorsOff(l, q.loops, (q.hall ?? pub).loops).map(d => d.t) }], P.F.homes?.[nth(P)], { door: { k: l.k } }); } P.lean = lean;
    for (const p of parts(core)) if (opts.dark && area(p) > 60) hallsOf(p, 420).forEach(q => opts.room(P, l, q, pub)); else if (area(p) > 150 && l.k > ent.k) zone(P, l, -1, 'void', p, { public: true }); else spare(P, l, p); }
  return true;
}
// A great floor cut across into halls of at most so many square metres, each of them against the corridor around it.
function hallsOf(p, most) { const b = box(p), X = b[2] - b[0] > b[3] - b[1] ? 0 : 1, n = Math.max(1, Math.ceil(area(p) / most)); let left = p; const out = []; for (let i = 1; i < n && left.length; i++) { const c = Math.round(b[X] + (b[X + 2] - b[X]) * i / n); out.push(...parts(cut(left, X, c, -1))); left = cut(left, X, c, 1); } out.push(...parts(left)); return out.filter(q => area(q) > 0.05); }
// The shortest way of up to three straight stretches between two parts of a corridor that lie apart.
function bridge(loops, hall, W) {
  const pts = p => { const o = []; for (const q of p) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 3000)); for (let j = 0; j < k; j++) o.push([a[0] + (b[0] - a[0]) * (j + 0.5) / k, a[1] + (b[1] - a[1]) * (j + 0.5) / k]); } return o; }, [first, ...others] = hall, A = pts(first), list = []; for (const h of others) for (const b of pts(h)) for (const a of A) list.push([Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), a, b]); list.sort((x, y) => x[0] - y[0]);
  for (const [, a, b] of list.slice(0, 160)) for (const turn of [0, 1]) { const c = turn ? [a[0], b[1]] : [b[0], a[1]], h = W / 2, r = (p, q) => [Math.min(p[0], q[0]) - h, Math.min(p[1], q[1]) - h, Math.max(p[0], q[0]) + h, Math.max(p[1], q[1]) + h].map(Math.round), rects = [r(a, c), r(c, b)]; if (rects.every(q => clear(loops, q))) return { rects }; }
  const b = box(loops), h = W / 2, r = (p, q) => [Math.min(p[0], q[0]) - h, Math.min(p[1], q[1]) - h, Math.max(p[0], q[0]) + h, Math.max(p[1], q[1]) + h].map(Math.round); let best = null; // round a court: out to a line that both ends can reach, along it and back
  for (const [, p, q] of list.filter((_, i) => i % Math.ceil(list.length / 400) === 0)) for (const A of [0, 1]) for (let v = b[1 - A] + h + 400; v < b[3 - A] - h - 400; v += 700) { const m = A ? [v, p[1]] : [p[0], v], n = A ? [v, q[1]] : [q[0], v], len = Math.abs(p[1 - A] - v) + Math.abs(q[1 - A] - v) + Math.abs(p[A] - q[A]); if (best && len >= best.len) continue; const rects = [r(p, m), r(m, n), r(n, q)]; if (rects.every(o => clear(loops, o))) best = { len, rects }; } return best;
}
// Rooms side by side along each stretch of outer wall; every one reaches the corridor, and no wall between two of them ends in a window. -> { out, left: what no room took, lost: m² of it }
// The walls of a floor as sides of the house: a front with its bays and the pieces of wall between them is one. -> [{ X: runs along x, lo, hi, c0, c1: where it stands, n: which way is in }], longest first
function sidesOf(l) {
  const s = l.edges.filter(e => e.L >= 300).map(e => { const X = Math.abs(e.t[0]) > Math.abs(e.t[1]), A = X ? 0 : 1, C = 1 - A, b = [e.a[0] + e.t[0] * e.L, e.a[1] + e.t[1] * e.L]; return { X, L: e.L, even: Math.max(Math.abs(e.t[0]), Math.abs(e.t[1])) > 0.96, lo: Math.min(e.a[A], b[A]), hi: Math.max(e.a[A], b[A]), n: Math.sign(X ? e.t[0] : -e.t[1]), c0: Math.min(e.a[C], b[C]), c1: Math.max(e.a[C], b[C]) }; }), out = [];
  for (const X of [true, false]) for (const n of [1, -1]) { let g = null; for (const e of s.filter(e => e.even && e.X === X && e.n === n && e.L >= 700).sort((a, b) => a.lo - b.lo)) { if (g && e.lo - g.hi < 1300 && e.lo - g.hi > -200 && Math.max(e.c1, g.c1) - Math.min(e.c0, g.c0) < 1300) { g.hi = Math.max(g.hi, e.hi); g.c0 = Math.min(g.c0, e.c0); g.c1 = Math.max(g.c1, e.c1); } else { g = { ...e }; out.push(g); } } } for (const e of s) if (!e.even && e.L > 2500) out.push(e);
  return out.filter(g => g.hi - g.lo >= 900).sort((a, b) => b.hi - b.lo - a.hi + a.lo);
}
function slices(l, band, hall, wide, deep) {
  const out = []; let left = band, behind = 0; for (const { X, lo, hi, c0, c1, n } of l.sides ??= sidesOf(l)) {
    const A = X ? 0 : 1, C = 1 - A, from = n > 0 ? c0 - 50 : c0 - deep * 1.12, to = n > 0 ? c1 + deep * 1.12 : c1 + 50, q = (X ? [lo, from, hi, to] : [from, lo, to, hi]).map(Math.round), ps = parts(within(left, q)).filter(p => area(p) > 9 && p.some(o => o.some(v => v[C] > c0 - 60 && v[C] < c1 + 60)) && touching(p, hall) > 1100); // what lies beyond the corridor belongs to the wall on that side
    for (const p of ps) {
      const cs = contacts(p, hall).filter(s => Math.abs(s.b[A] - s.a[A]) > 600), r0 = Math.min(...cs.flatMap(s => [s.a[A], s.b[A]])), r1 = Math.max(...cs.flatMap(s => [s.a[A], s.b[A]])); if (!(r1 - r0 > 1000)) continue; { const e = box(p), far = e[A + 2] - e[A] - (r1 - r0); if (far > 3500) behind += (far - 3500) * Math.min(deep, e[C + 2] - e[C]) / 1e6; } // floor that lies beside the end of the corridor
      const wins = l.light.filter(w => holds(p, w.x + w.nx * 200, w.z + w.nz * 200) && Math.abs(X ? w.nz : w.nx) > 0.6).map(w => [X ? w.x : w.z, w.w / 2 + 140]), k = Math.max(1, Math.round((r1 - r0) / wide)), at = []; for (let i = 1; i < k; i++) { const v = r0 + (r1 - r0) * i / k; let best = null; for (let o = 0; o <= 1100; o += 100) for (const s of [v - o, v + o]) { if (s < r0 + 1000 || s > r1 - 1000 || at.length && s - at.at(-1) < Math.min(2600, wide * 0.6)) continue; const c = (wins.some(w => Math.abs(w[0] - s) < w[1]) ? 5 : 0) + o / 1000; if (!best || c < best.c) best = { c, s }; } if (best) at.push(Math.round(best.s)); }
      let more = p; const took = []; for (const v of at) { const a = parts(cut(more, A, v, -1)); if (a[0]) took.push(a[0]); more = cut(more, A, v, 1); } const z = parts(more); if (z[0]) took.push(z[0]); const good = took.filter(t => touching(t, hall) > 850); out.push(...good); if (good.length) left = rest(left, good).flat(); } } return { out, left, lost: parts(left).reduce((a, p) => a + area(p), 0) + behind };
}
// One storey of a stair that turns, beside a corridor along x or z whose edge is at c; side 1: the stair lies beyond it.
function turning(P, A, B, q, X, side, c, deep, second, wide = DOG) { const e0 = wide / 4, H = B.y - A.y, k = Math.max(4, Math.round(H / RISE)), half = Math.ceil(k / 2), ym = A.y + H * half / k, pt = (across, along, y) => { const o = side ? c + across : c - across, e = (X ? q[0] : q[1]) + along; return X ? [e, y, o] : [o, y, e]; }; return { id: P.stairs.length, from: A.k, to: B.k, owner: -1, dog: true, w: Math.min(1000, wide / 2 - 80), n: k, y0: A.y, y1: B.y, rect: q, path: [pt(0, e0, A.y), pt(deep - 1000, e0, ym), pt(deep - 500, e0, ym), pt(deep - 500, wide - e0, ym), pt(deep - 1000, wide - e0, ym), pt(0, wide - e0, B.y)], foot: null, head: null, second }; }
// How long and how wide a stair is that turns, for this rise in metres.
export function landing(rise) { return { deep: (Math.ceil((treads(Math.max(0.1, rise)) + 1) / 2) - 1) * GO + 1060, wide: DOG }; }
landing.turning = turning;
// Writes down a corridor with what lies along it; corners and slivers go to their neighbours.
function wing(P, l, s) { const hall = zone(P, l, -1, 'corridor', s.hall, { public: true, rects: s.rects, axis: s.axis }), regs = s.rooms.filter(q => q.type === 'big').map(q => ({ ...q, hall })), rest = [...s.rooms.filter(q => q.type !== 'big').map(q => q.loops), ...s.over]; for (const p of rest.sort((a, b) => area(b) - area(a))) { const A = area(p), lit = l.light.some(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)), off = touching(p, hall.loops); if (lit && A > 17 && off > 900 && roomy(p)) { regs.push({ type: 'big', loops: p, hall }); continue; } let to = null, best = 0; for (const q of [hall, ...regs]) { if (lit && A > 5 && q === hall) continue; const c = touching(q.loops, p) * (q === hall && A > 2 ? 0.4 : 1); if (c > best) { best = c; to = q; } } if (to && (A < 5 || off < 900 || lit && best > 900)) { to.loops = join([to.loops, p]); to.area = area(to.loops); } else spare(P, l, p); } return { hall, regs }; }
// A part of the floor far too deep for one home or room gets a corridor of its own that leaves the first one.
function branches(P, l, regs, hall, big, cap, hw, deep = 0) {
  const out = []; for (const q of regs) { const from = q.hall ?? hall, ts = area(q.loops) > cap && deep < 3 ? doorsOff(l, q.loops, from.loops).filter(d => d.c).map(d => d.t).slice(0, 3) : []; let s = null; if (ts.length) { const keep = P.lean; P.lean = null; s = lay(P, l, q.loops, { homes: true, touches: ts, big, hw, run: 900 }); P.lean = keep; } if (!s || s.rooms.filter(r => r.type === 'big').length < 2) { out.push(q); continue; } const w = wing(P, l, s); out.push(...branches(P, l, w.regs, w.hall, big, cap, hw, deep + 1)); } return out;
}
// A floor without homes: lobby and passages, the rest is garage, stores or shops.
function plain(P, l, t, street, shops = false) { const c = commons(P, l, t.solids, street || t.lands.length ? t.lands : [[...box(l.loops)].map((v, i) => (i < 2 ? v : v - (i === 2 ? box(l.loops)[2] - box(l.loops)[0] : box(l.loops)[3] - box(l.loops)[1]) + 1200))]); l.pub = zone(P, l, -1, 'lobby', c.pub, { public: true }); if (l.fronts || shops && P.F.kind !== 'homes') stalls(P, l, c.free); else commonFloor(P, l, c.free); }
// The unbroken run of floors around one of them.
function runOf(list, mid) { if (!list.length) return list; let i = Math.max(0, list.indexOf(mid)), a = i, b = i; while (a > 0 && list[a - 1].k === list[a].k - 1) a--; while (b + 1 < list.length && list[b + 1].k === list[b].k + 1) b++; return list.slice(a, b + 1); }

// ---- other uses
function shed(P) { for (const l of P.levels) for (const p of parts(l.loops)) zone(P, l, -1, l.k > P.ent.k ? 'loft' : l.doors.some(d => d.kind === 'garage') ? 'garage' : 'store', p, { public: true }); } // the upper floor of a shed has a ladder
function shop(P) {
  const { ent, F } = P, up = P.levels.filter(l => l.k > ent.k), g = P.at.get(ent.k), low = P.levels.filter(l => l.k < ent.k); if (up.length && F.units > 0 && up.reduce((a, l) => a + l.m2, 0) / F.units < 320) return homes(P); if (up.length) { const all = [g, ...up], wide = Math.max(...up.map(l => l.m2)); if (wide > 230) corridor(P, all, low, Math.round(up.reduce((a, l) => a + l.m2, 0) * 0.8 / 30), { big: 30, ground: true, room: rooms('office') }); else walkUp(P, all, low, all.length, 1); const own = P.homes.some(h => h.kind === 'shop'); for (const h of P.homes) if (h.kind === 'home') h.kind = !own && h.floors.includes(g.k) ? 'shop' : 'office'; return null; } // the floors over a shop that has no homes are let as offices
  if (ent.sells) stalls(P, g, g.loops); else { const c = commons(P, g, [], [mat(ent)]); zone(P, g, -1, 'lobby', c.pub, { public: true }); stalls(P, g, c.free); } for (const l of low) for (const p of parts(l.loops)) spare(P, l, p); return null;
}
// ---- shops: each has the floor behind its own windows, between the party walls that its front shows
function stalls(P, l, free) {
  const U = l.fronts ?? [], groups = [], room = new Map(); if (!U.length) { for (const p of parts(free)) spare(P, l, p); return; }
  const gap = (u, f) => Math.min(1e9, ...l.doors.filter(d => d.unit === u.unit).map(d => { const v = [f.b[0] - f.a[0], f.b[1] - f.a[1]], k = Math.max(0, Math.min(1, ((d.at[0] - f.a[0]) * v[0] + (d.at[1] - f.a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2))); return Math.hypot(d.at[0] - f.a[0] - v[0] * k, d.at[1] - f.a[1] - v[1] * k); }));
  for (const u of U) for (const f of u.faces.slice().sort((a, b) => (gap(u, a) > 2500) - (gap(u, b) > 2500) || b.L - a.L).slice(0, 1)) { const X = Math.abs(f.n[0]) > Math.abs(f.n[1]) ? 0 : 1, s = f.n[X] > 0 ? -1 : 1, o = 1 - X; let g = groups.find(q => q.X === X && q.s === s); if (!g) groups.push(g = { X, s, L: 0, list: [] }); if (g.list.some(q => q.u === u)) continue; g.L += f.L; g.list.push({ u, f, lo: Math.min(f.a[o], f.b[o]), hi: Math.max(f.a[o], f.b[o]), at: (f.a[X] + f.b[X]) / 2 }); }
  groups.sort((a, b) => b.L - a.L); const main = groups[0]; let left = free; const clip = (v, a, b) => Math.max(a, Math.min(b, v));
  // how far the floor goes on behind a front
  const run = (q, g) => { let d = 0; for (const k of [0.25, 0.5, 0.75]) { const c = q.lo + (q.hi - q.lo) * k, s = spans(free, c, g.X).find(t => (g.s > 0 ? t[1] > q.at + 600 && t[0] < q.at + 2600 : t[0] < q.at - 600 && t[1] > q.at - 2600)); if (s) d = Math.max(d, g.s > 0 ? s[1] - q.at : q.at - s[0]); } return d; };
  // what every shop keeps behind its own front, whoever is served first at a corner; where the door of the neighbour round the corner is, a lane stays open for it
  const kept = new Map(); for (const g of groups) for (const q of g.list) { if (kept.has(q.u)) continue; const o = 1 - g.X, deep = clip(run(q, g) * 0.42, 3600, 6500); let { lo, hi } = q; for (const e of l.doors) if (e.unit !== undefined && Math.abs(e.n[o]) > 0.5) { const p = [e.at[0] - e.n[0] * 500, e.at[1] - e.n[1] * 500], t = (p[g.X] - q.at) * g.s; if (e.unit === q.u.unit || t < -300 || t > deep + 500 || p[o] < lo - 200 || p[o] > hi + 200) continue; if (e.n[o] < 0) lo = Math.max(lo, p[o] + 1200); else hi = Math.min(hi, p[o] - 1200); } for (const e of l.doors) if (e.unit === q.u.unit && Math.abs(e.n[g.X]) > 0.5) { lo = Math.min(lo, e.at[o] - e.w * 500 - 150); hi = Math.max(hi, e.at[o] + e.w * 500 + 150); } if (hi - lo < 900) continue; const r = [q.at - g.s * 2500, q.at + g.s * deep].sort((a, b) => a - b); kept.set(q.u, (g.X ? [lo, r[0], hi, r[1]] : [r[0], lo, r[1], hi]).map(Math.round)); }
  const take = (q, g, lo, hi, deep, least = 0) => { const a = q.at - g.s * 2500, b = q.at + g.s * deep, r = [Math.min(a, b), Math.max(a, b)], R = (g.X ? [lo, r[0], hi, r[1]] : [r[0], lo, r[1], hi]).map(Math.round), aside = []; let mine = within(left, R); for (const [u, k] of kept) { if (u === q.u || room.has(u) || !mine.length) continue; const p = within(mine, k); if (p.length) { aside.push(p); mine = minus(mine, k); } } const ps = parts(mine); if (!ps.length) return false; const m = [(q.f.a[0] + q.f.b[0]) / 2, (q.f.a[1] + q.f.b[1]) / 2]; let best = null, most = 0; for (const p of ps) { let n = 0; for (let i = 1; i < 12; i++) { const at = d => [q.f.a[0] + (q.f.b[0] - q.f.a[0]) * i / 12 - q.f.n[0] * d, q.f.a[1] + (q.f.b[1] - q.f.a[1]) * i / 12 - q.f.n[1] * d], a = at(450), b = at(1500); if (holds(p, a[0], a[1])) n += 2; else if (!holds(l.loops, a[0], a[1]) && holds(p, b[0], b[1])) n++; } if (n > most) { most = n; best = p; } } void m; if (!best || area(best) < 3) return false; if (area(best) < least) return false; room.set(q.u, { loops: best, X: g.X, s: g.s }); const others = [...ps.filter(p => p !== best), ...aside]; left = minus(left, R); if (others.length) left = join([left, ...others]); return true; };
  for (const g of groups.slice(1)) for (const q of g.list) { if (room.has(q.u) || main.list.some(o => o.u === q.u)) continue; const D = run(q, g), want = clip((q.hi - q.lo) * fitOf(q.u.trade).deep, 6500, 18000); const deep = D < 6500 ? D + 300 : Math.min(want, Math.max(D * (D > 14000 ? 0.5 : 0.6), Math.min(D - 2600, 7000))); take(q, g, q.lo, q.hi, deep, 18) || take(q, g, q.lo, q.hi, Math.min(D, deep * 1.5), 14) || take(q, g, q.lo, q.hi, D + 300); }
  { const list = main.list.sort((a, b) => a.lo - b.lo), b = box(free), o = 1 - main.X, D = list.map(q => run(q, main)), deep = Math.max(0, ...list.map((q, i) => { const w = clip((q.hi - q.lo) * fitOf(q.u.trade).deep, 13000, 32000); return D[i] > w * 1.45 ? w : D[i]; })); list.forEach((q, i) => { const p = list[i - 1], n = list[i + 1], lo = !p ? b[o] - 10 : q.lo - p.hi < 1500 ? (q.lo + p.hi) / 2 : q.lo, hi = !n ? b[o + 2] + 10 : n.lo - q.hi < 1500 ? (n.lo + q.hi) / 2 : q.hi; take(q, main, lo, hi, D[i] > deep * 1.08 ? deep : D[i] + 3000); }); }
  // what is left goes to the shop it lies beside, or stays with the house
  const behind = [], more = new Map(); for (const p of parts(left)) { const A = area(p); if (A < 0.05) continue; let to = null, best = 900, score = 0; for (const [u, r] of room) { const t = touching(r.loops, p), v = t * Math.max(0.5, Math.min(2.2, Math.sqrt(45 / area(r.loops)))); if (t > 900 && v > score) { score = v; best = t; to = u; } } const old = room.get(to), pb = box(p); if (to && A < Math.max(24, area(old.loops) * (U.length === 1 && !l.pub ? 1.6 : 0.5))) { if (A < 3.5 || Math.min(pb[2] - pb[0], pb[3] - pb[1]) < 1300 || best > Math.min(pb[2] - pb[0], pb[3] - pb[1]) * 0.9 && A < 14) old.loops = join([old.loops, p]); else { if (!more.has(to)) more.set(to, []); more.get(to).push(p); } } else behind.push(p); }
  { const L = U.filter(u => u.lobby && room.has(u)); if (L.length > 1) { const m = mat(P.ent), e = [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2], far = u => { const b = box(room.get(u).loops); return Math.hypot(Math.max(b[0] - e[0], 0, e[0] - b[2]), Math.max(b[1] - e[1], 0, e[1] - b[3])) - Math.sqrt(area(room.get(u).loops)) * 0.2; }; const best = L.reduce((a, u) => (far(u) < far(a) ? u : a)); for (const u of L) if (u !== best && area(room.get(u).loops) > 14) (l.let ??= new Set()).add(u); } }
  for (const u of U) { const r = room.get(u); if (r) trade(P, l, r.loops, u, r, more.get(u) ?? []); else (P.blocked ??= []).push(u.unit); }
  // what lies behind show windows of a shop that has its room elsewhere, beyond the hall, is a second room of that shop, entered from the hall
  const still = []; for (const p of behind) { const w = new Map(); for (const q of l.wins) if (q.unit !== undefined && holds(p, q.at[0] - q.n[0] * 450, q.at[1] - q.n[1] * 450)) w.set(q.unit, (w.get(q.unit) ?? 0) + q.w); const [n, m] = [...w].sort((a, b) => b[1] - a[1])[0] ?? [], u = U.find(q => q.unit === n); let q = p; if (m > 2 && u && area(p) > 60) { const c = [1e9, 1e9, -1e9, -1e9]; for (const w of l.wins) if (w.unit === n && holds(p, w.at[0] - w.n[0] * 450, w.at[1] - w.n[1] * 450)) for (const [a, d] of [[-1, -900], [1, -900], [-1, 6500], [1, 6500]]) { const x = w.at[0] - w.n[1] * a * w.w * 500 - w.n[0] * d, y = w.at[1] + w.n[0] * a * w.w * 500 - w.n[1] * d; c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y); } q = parts(within(p, c.map(Math.round))).sort((a, b) => area(b) - area(a))[0] ?? []; }
    if (!(m > 2) || !u || !room.has(u) || !l.pub || !q.length || area(q) < 9 || area(q) > 90 || touching(q, l.pub.loops) < 1100) { still.push(p); continue; } if (q !== p) for (const o of rest(p, [q])) still.push(o); const id = P.homes.length; P.homes.push({ id, floors: [l.k], area: area(q), prog: null, kind: 'shop', sells: u.trade, front: u, annex: true, door: { k: l.k } }); zone(P, l, id, 'big', q, { y: l.y, unit: u.unit, single: true, sales: true }); }
  if (still.length) { if (l.pub) commonFloor(P, l, still.flat(), true); else for (const p of still) spare(P, l, p); }
}
// One shop: the sales room at the street, behind it a store, a kitchen or treatment rooms and a toilet. way: which way it goes in from the street.
function trade(P, l, loops, u, way, more) {
  const { X, s } = way, o = 1 - X, A = area(loops), b = box(loops), D = b[X + 2] - b[X], fit = fitOf(u.trade), y = Math.abs(u.floor - l.y) < 0.03 ? l.y : u.floor, at = { y, unit: u.unit };
  if (fit.as === 'hotel' || u.lobby && !l.let?.has(u)) { l.lobbies = (l.lobbies ?? 0) + 1; zone(P, l, -1, 'lobby', loops, { public: true, desk: true, unit: u.unit }); for (const p of more) spare(P, l, p); return; } // the entrance of the house itself
  const id = P.homes.length, w = b[o + 2] - b[o]; P.homes.push({ id, floors: [l.k], area: A, prog: null, kind: 'shop', sells: u.trade, front: u, door: { k: l.k, street: true } });
  const cut2 = A < 24 || !fit.back ? null : backRooms(l, loops, u, X, s, fit, A), front = cut2 ? cut2.front : [loops], rear = cut2 ? cut2.rear : []; void D; void w;
  zone(P, l, id, 'big', front[0], { ...at, single: true, sales: true }); for (const p of front.slice(1)) zone(P, l, id, area(p) > 9 ? 'big' : 'small', p, { ...at, service: true, through: true });
  rear.forEach((p, i) => { const q = box(p); let done = false; if (!i && area(p) > 7) for (const v of [[q[0], q[1], q[0] + 1500, q[1] + 1900], [q[2] - 1500, q[1], q[2], q[1] + 1900], [q[0], q[3] - 1900, q[0] + 1500, q[3]], [q[2] - 1500, q[3] - 1900, q[2], q[3]]]) { const t = parts(minus(p, v)); if (!clear(p, v) || t.length !== 1 || touching(t[0], front[0]) < 1000) continue; zone(P, l, id, 'small', within(p, v), { ...at, wc: true }); suite(P, l, id, t[0], front[0], fit, X, at); done = true; break; } if (!done) suite(P, l, id, p, front[0], fit, X, at); });
  for (const p of more) zone(P, l, id, area(p) > 9 ? 'big' : 'small', p, { ...at, service: true, through: true });
}
// Where a shop is divided into sales room and back rooms: away from the street, out of sight of every show window and of the door. -> { front, rear } or null
function backRooms(l, loops, u, X, s, fit, A) {
  const seen = p => { let n = 0; for (const f of u.faces) for (let i = 1; i < 10; i++) if (holds(p, f.a[0] + (f.b[0] - f.a[0]) * i / 10 - f.n[0] * 450, f.a[1] + (f.b[1] - f.a[1]) * i / 10 - f.n[1] * 450)) n++; return n; }, show = u.faces.map(({ a, b, n }) => { const d = 3300, x = [a[0], b[0], a[0] - n[0] * d, b[0] - n[0] * d], z = [a[1], b[1], a[1] - n[1] * d, b[1] - n[1] * d]; return [Math.min(...x) - 60, Math.min(...z) - 60, Math.max(...x) + 60, Math.max(...z) + 60].map(Math.round); });
  const doors = l.doors.filter(d => d.unit === u.unit).map(d => [d.at[0] - d.n[0] * 700, d.at[1] - d.n[1] * 700]), b = box(loops), all = seen(loops), list = []; let best = null;
  for (const [ax, dir] of [[X, s], [1 - X, 1], [1 - X, -1]]) { const D = b[ax + 2] - b[ax], w = b[3 - ax] - b[1 - ax], own = ax === X; if (D < (own ? 5500 : 8200)) continue; let k = Math.max(2300, Math.min(fit.back > 0.4 ? 9000 : 6200, D * fit.back)); if ((D - k) * w / 1e6 > fit.most) k = Math.min(D * 0.6, D - fit.most * 1e6 / w); for (const m of [1, 0.82, 1.2]) list.push([ax, Math.round(dir > 0 ? b[ax + 2] - k * m : b[ax] + k * m), dir, null, own ? 0 : 1.6]); }
  if (b[X + 2] - b[X] < 7000) { const D = b[X + 2] - b[X], w = b[3 - X] - b[1 - X], k = Math.max(1700, Math.min(2300, D * 0.4)); for (const dir of [1, -1]) for (const m of [0.36, 0.5]) { const q = Math.max(2500, Math.min(7600, w * m)); if (D > 4200 && w > 5200) list.push([X, Math.round(s > 0 ? b[X + 2] - k : b[X] + k), s, [1 - X, Math.round(dir > 0 ? b[3 - X] - q : b[1 - X] + q), dir], 1]); } } // wide and shallow: a corner of the back wall
  const want = Math.max(A * Math.min(0.5, fit.back), A - fit.most);
  for (const [ax, c, dir, more, extra] of list) {
    let q = cut(loops, ax, c, dir); if (more) q = cut(q, ...more); if (seen(q)) for (const R of show) q = minus(q, R); const rear = parts(q).filter(p => { const e = box(p); return area(p) > 3.6 && Math.min(e[2] - e[0], e[3] - e[1]) > 1450; }); if (!rear.length) continue; let left = [loops]; for (const p of rear) left = left.flatMap(v => rest(v, [p])); const front = left.filter(p => area(p) > 0.05).sort((p, q) => seen(q) - seen(p) || area(q) - area(p)); if (!front.length || seen(front[0]) < all * 0.9 || doors.some(d => rear.some(p => holds(p, d[0], d[1])))) continue;
    const m = rear.reduce((a, p) => a + area(p), 0), off = rear.filter(p => touching(p, front[0]) < 900).length, bits = front.slice(1).reduce((a, p) => a + area(p), 0), far = more && doors.length ? Math.min(...rear.map(p => { const e = box(p); return Math.hypot((e[0] + e[2]) / 2 - doors[0][0], (e[1] + e[3]) / 2 - doors[0][1]); })) / 9000 : 0, bad = extra + Math.abs(m - want) / want * 1.5 + off * 4 + bits * 0.4 + (rear.length - 1) * 0.5 - far; if (!best || bad < best.bad) best = { bad, front, rear: rear.sort((p, q) => area(q) - area(p)) };
  } return best;
}
// The rooms behind a sales room: one, or where people are treated or sit at desks a few along a short passage.
function suite(P, l, id, loops, front, fit, X, at) {
  const A = area(loops), b = box(loops), o = 1 - X, w = b[o + 2] - b[o], d = b[X + 2] - b[X]; if (!/health|office|bank/.test(fit.as) || A < 26 || w < 4300 || d < 3600) { zone(P, l, id, A > 9 ? 'big' : 'small', loops, { ...at, service: true, through: true }); return; }
  const wide = 1150, side = w < 6200 ? 1 : 0, h0 = Math.round(side ? b[o] : b[o] + w / 2 - wide / 2), strip = X ? [h0, b[1], h0 + wide, b[3]] : [b[0], h0, b[2], h0 + wide], hall = parts(within(loops, strip))[0]; if (!hall || touching(hall, front) < 900) { zone(P, l, id, 'big', loops, { ...at, service: true, through: true }); return; } zone(P, l, id, 'hall', hall, at);
  for (const p of parts(minus(loops, strip))) { const q = box(p), n = Math.max(1, Math.round((q[X + 2] - q[X]) / 3000)); let rest = p; for (let i = 1; i <= n; i++) { const c = Math.round(q[X] + (q[X + 2] - q[X]) * i / n), piece = i === n ? rest : cut(rest, X, c, -1); for (const t of parts(piece)) zone(P, l, id, area(t) > 5 ? 'big' : 'small', t, { ...at, cell: true }); if (i < n) rest = cut(rest, X, c, 1); } }
}
// Rooms off a corridor that are not homes: guest rooms, offices, classes.
const rooms = kind => (P, l, loops, hall) => { const id = P.homes.length; P.homes.push({ id, floors: [l.k], area: area(loops), prog: null, kind, door: { k: l.k } }); const t = doorsOff(l, loops, hall.loops)[0]?.t ?? []; if (kind === 'guest' && area(loops) > 13) studio(P, l, loops, id, [], t, box(loops)); else for (const p of parts(loops)) zone(P, l, id, 'big', p, { single: true }); };
// One great room with small ones at its darkest end.
function great(P, up, low, kind) {
  for (const l of up) { const id = P.homes.length, b = box(l.loops), X = b[2] - b[0] > b[3] - b[1] ? 0 : 1; P.homes.push({ id, floors: [l.k], area: l.m2, prog: null, kind, door: { k: l.k } }); const ends = [[X, b[X] + 3600, -1], [X, b[X + 2] - 3600, 1]].map(([a, c, s]) => { const strip = parts(cut(l.loops, a, Math.round(c), s)), rest = parts(cut(l.loops, a, Math.round(c), -s)); return { strip, rest, a, lit: l.light.filter(w => strip.some(p => holds(p, w.x + w.nx * 180, w.z + w.nz * 180))).length + (l.k === P.ent.k && !P.ent.side && strip.some(p => holds(p, (P.ent.x0 + P.ent.x1) / 2, P.ent.z + 500)) ? 50 : 0) }; }).sort((x, y) => x.lit - y.lit)[0]; if (l.m2 < 90 || ends.rest.length !== 1) { for (const p of parts(l.loops)) zone(P, l, id, 'big', p, { single: true }); continue; } zone(P, l, id, 'big', ends.rest[0], { single: true, great: true }); for (const s of ends.strip) { const q = box(s), o = 1 - ends.a, n = Math.max(1, Math.round((q[o + 2] - q[o]) / 4200)); let left = s; for (let i = 1; i <= n; i++) { const c = Math.round(q[o] + (q[o + 2] - q[o]) * i / n), piece = i === n ? left : cut(left, o, c, -1); if (piece.length) for (const p of parts(piece)) zone(P, l, id, area(p) > 9 ? 'big' : 'small', p, { service: true }); if (i < n) left = cut(left, o, c, 1); } } } for (const l of low) for (const p of parts(l.loops)) spare(P, l, p);
}
// The floors that are used as the house is meant to be, and those below them: a cellar, or the shops at the street.
function storeys(P) { const up = P.levels.filter(l => l.k >= Math.min(0, P.ent.k, P.r.o2?.approach?.lowest ?? 0) && !l.fronts), low = P.levels.filter(l => !up.includes(l)); return up.length ? [up, low] : [low.splice(-1), low]; }
function office(P) { const [up, low] = storeys(P), wide = Math.max(...up.map(l => l.m2)), m2 = up.length > 7 && wide > 700 ? 210 : 26; /* the floors of a tower are open, a whole side of the house is two or three rooms */ if (P.F.units > 0 && up.length > 1) homes(P); else if (wide > 230) corridor(P, up, low, Math.round(up.reduce((a, l) => a + l.m2, 0) * 0.8 / m2), { big: m2, room: rooms('office'), dark: true }); else house(P, up, low); if (P.homes[0] && P.homes[0].kind === 'home') P.homes[0].kind = 'office'; }
function hotel(P) { const [up, low] = storeys(P); corridor(P, up, low, Math.max(P.F.units, Math.round(up.reduce((a, l) => a + l.m2, 0) * 0.8 / 21)), { big: 19, room: rooms('guest') }); }
function hall(P) { const large = /church|club|museum/.test(P.F.hall ?? ''), size = large ? 420 : P.r.o2?.approach?.classArea ?? 58, [up, low] = storeys(P); if (up.length > 1 && Math.max(...up.map(l => l.m2)) > 260) corridor(P, up, low, Math.round(up.reduce((a, l) => a + l.m2, 0) * 0.8 / size), { big: size, hw: 2300, room: rooms('class') }); else if (up.length === 1 && !low.some(l => l.fronts)) great(P, up, low, 'hall'); else house(P, up, low); if (P.homes[0]?.kind === 'home') P.homes[0].kind = 'hall'; }
function works(P) { const [up, low] = storeys(P); if (up.length === 1 && !low.some(l => l.fronts)) great(P, up, low, 'works'); else house(P, up, low); if (P.homes[0]?.kind === 'home') P.homes[0].kind = 'works'; }

// The box of each stair on every floor it passes.
// On a hill the shops sharing one storey have different floor levels.
// After dividing the stalls, start each service flight at the floor
// of the shop that actually opens onto its lower landing.
function shopFlights(P) {
  for (const s of P.stairs) {
    if (!s.dog || !P.at.get(s.from)?.fronts) continue;
    const [a, b] = s.path, dz = Math.sign(a[2] - b[2]) * 260;
    const room = P.zones.find(z => z.k === s.from && P.homes[z.home]?.kind === 'shop' && holds(z.loops, a[0], a[2] + dz));
    if (!room || Math.abs(room.y - s.y0) < 0.06) continue;
    const stair = P.zones.find(z => z.k === s.from && z.use === 'stair' && z.stair === s.id);
    if (!stair) continue;
    stair.h += stair.y - room.y;
    stair.y = room.y;
    const height = s.y1 - room.y;
    a[1] = s.y0 = room.y;
    s.n = Math.max(3, Math.round(height / RISE));
    for (const q of s.path.slice(1, -1)) q[1] = s.y0 + height * Math.ceil(s.n / 2) / s.n;
  }
}
// A shared stair still serves both landings. A walk-up sometimes has more
// floors than recorded flats. Only then try a second, straight private
// flight wholly inside the top flat, after all assignments and entrances.
function flightOptions(P, h, turn) {
  const [a, b] = h.floors, A = P.at.get(a), B = P.at.get(b);
  if (h.floors.length !== 2 || b !== a + 1 || !A?.free || !B?.free || A.y + 2.3 > B.y ||
      !P.stairs.some(f => f.owner < 0 && f.from === a && f.to === b) ||
      P.stairs.some(f => f.owner === h.id) || ![a, b].every(k => P.doors.some(d =>
        d.k === k && d.kind === 'front' && P.zones[d.a]?.home === h.id && P.zones[d.b]?.public))) return [];
  const rooms = [a,b].map(k => P.zones.filter(z => z.home === h.id && z.k === k && !z.public && !/stair|well|void|loft|lift/.test(z.use)));
  const open = rooms.map(rs => rs.filter(z => /^(hall|study|family|living|dining)$/.test(z.name)));
  const avoid = [], pad = (p,q,w) => avoid.push([Math.min(p[0],q[0])-w, Math.min(p[1],q[1])-w, Math.max(p[0],q[0])+w, Math.max(p[1],q[1])+w]);
  for (const d of P.doors) if (d.k === a || d.k === b) pad(d.p,d.q,370);
  for (const l of [A,B]) {
    for (const v of [...l.wins,...l.doors]) {
      const [x,z] = v.at, [u,w] = v.n, d = v.w * 500;
      pad([x-w*d,z+u*d], [x+w*d,z-u*d], 250);
    }
    for (const s of l.seats ?? []) if (s.h > 90) avoid.push(box([s.loop]));
  }
  const step = treads(B.y - A.y), len = step * GO, list = [], bounds = [A,B].map(l => box(l.free));
  const hits = (q,r) => q[0] < r[2] && q[1] < r[3] && q[2] > r[0] && q[3] > r[1];
  const landing = (i,r) => open[i].find(z => hits(z.b,r) && Math.abs(overlap(z.loops,r) - size(r)) < 1e-5);
  const along = (i,d) => {
    const lo = Math.max(...bounds.map(r => r[i])), hi = Math.min(...bounds.map(r => r[i+2])) - d, xs = new Set();
    // Sample the normal flight first. For a cross flight, fit between
    // door reveals with a half step across its width.
    for (let u = lo; u <= hi; u += turn && i === 1 ? 150 : 300) xs.add(u);
    for (const rs of rooms) for (const z of rs) for (const u of [z.b[i],z.b[i+2]]) for (const x of [u,u-d]) if (x >= lo && x <= hi) xs.add(x);
    return xs;
  };
  const w = turn ? len : W1, d = turn ? W1 : len, zs = along(1,d);
  for (const x of along(0,w)) for (const z of zs) {
    const rect = [x,z,x+w,z+d];
    if (avoid.some(r => hits(rect,r))) continue;
    const left = turn ? [x-LAND,z,x,z+d] : [x,z-LAND,x+w,z], right = turn ? [x+w,z,x+w+LAND,z+d] : [x,z+d,x+w,z+d+LAND];
    for (const back of [false,true]) {
      const foot = back ? right : left, head = back ? left : right;
      const lo = landing(0,foot), hi = lo && landing(1,head);
      if (!hi) continue;
      const touched = []; let cost = (lo.name === 'hall' ? 0 : 1) + (hi.name === 'hall' ? 0 : hi.name === 'family' ? .4 : 1);
      for (const row of rooms) {
        let total = 0;
        for (const r of row) if (hits(r.b,rect)) {
          const cut = overlap(r.loops,rect);
          if (cut < 1e-7) continue;
          const keep = /^(bed|living|guest|kitchen|bath|wc)$/.test(r.name);
          if (r.area - cut < (keep ? 8 : 2.7) || cut > r.area * .42) break;
          total += cut; touched.push(r.id);
          cost += .33 + (keep ? .7 + 5.4*cut/r.area : 3*cut/r.area);
        }
        if (Math.abs(total - size(rect)) > .00002) { cost = Infinity; break; }
      }
      if (cost < Infinity) list.push({rect,foot,head,back,turn,touched,cost,step,a:lo.id,b:hi.id});
    }
  }
  return list.sort((v,w) => v.cost - w.cost);
}
function privateFlight(P, h, t, relink) {
  for (const id of t.touched) {
    const q = P.zones[id], L = minus(q.loops,t.rect);
    if (parts(L).length !== 1 || cutoff(L,650) > cutoff(q.loops,650) + .08) return;
  }
  const { rect, foot, head, step, a, b } = t, [x,z,X,Z] = rect, [from,to] = h.floors;
  const y0 = P.at.get(from).y, y1 = P.at.get(to).y;
  const at = (start,y) => t.turn ? [start ? x : X, y, (z+Z)/2] : [(x+X)/2, y, start ? z : Z];
  const s = { id: P.stairs.length, from, to, owner: h.id, dog:false, round:false, w: W1-90, n: step+1, y0,y1,rect,foot,head,a,b,path:[at(!t.back,y0),at(t.back,y1)] };
  P.stairs.push(s); P.keep.push(rect,foot,head);
  for (const id of t.touched) {
    const q = P.zones[id];
    q.loops = minus(q.loops,rect); q.area = area(q.loops); q.b = box(q.loops);
  }
  for (const k of h.floors) zone(P,P.at.get(k),h.id,'stair',quad(rect),{name:'stair',stair:s.id,rect,b:rect,wins:[],lit:0,front:0,rear:0});
  for (const id of [...t.touched,P.zones.length-2,P.zones.length-1]) relink(P,P.zones[id]);
  h.area -= 2*size(rect);
  return s;
}
export function privateSteps(P, relink) {
  if (P.lack.length) return;
  homes: for (const h of P.homes) if (h.stairInside) {
    for (const turn of [false,true]) for (const t of flightOptions(P,h,turn)) if (privateFlight(P,h,t,relink)) continue homes;
  }
}

function stairZones(P) { const seen = new Set(); for (const s of P.stairs) for (const k of [s.from, s.to]) { const key = k + ':' + s.rect.join(); if (seen.has(key) || s.inHall === k) continue; seen.add(key); const l = P.at.get(k), p = within(l.loops, s.rect); if (p.length) zone(P, l, s.owner, 'stair', p, { stair: s.id, rect: s.rect }); } if (P.lift) for (const k of P.lift.levels) { const l = P.at.get(k), p = within(l.loops, P.lift.rect); if (p.length) zone(P, l, -1, 'lift', p, { rect: P.lift.rect }); } }
// Whatever no zone has claimed goes to its neighbour, or becomes a store.
function gaps(P) { for (const l of P.S.levels) for (const p of left(l.loops, P.zones.filter(z => z.k === l.k).map(z => z.loops))) { const A = area(p); let to = null, best = 0; for (const z of P.zones) if (z.k === l.k && !/well|stair|lift/.test(z.use)) { const t = touching(z.loops, p); if (t > best) { best = t; to = z; } } if (to && (A < 3.2 || best < 900)) { to.loops = join([to.loops, p]); to.area = area(to.loops); } else zone(P, l, to?.home ?? -1, 'small', p, { through: true, lost: true, public: to?.public }); } }
// Strips of a room too thin to stand in go to whoever lies beside them.
// A zone too thin for a room goes to the rooms along it, to each the length it lies beside; the halls come first.
function share(P, z, b) {
  const W = b[2] - b[0] < b[3] - b[1] ? 1 : 0; for (let guard = 0; guard < 24 && z.loops.length; guard++) {
    let to = null, best = 0, at = null; for (const o of P.zones) { if (o === z || o.k !== z.k || !o.loops.length || /stair|lift|well/.test(o.use)) continue; for (const c of contacts(z.loops, o.loops)) { if (Math.abs(c.n[W]) > 0.1) continue; const v = c.len * (/hall|lobby|corridor/.test(o.use) ? 1.6 : 1) * (o.home === z.home ? 1.2 : 1); if (v > best) { best = v; to = o; at = c; } } } if (!to || best < 300) return;
    const s = [at.a[W], at.b[W]].sort((a, b) => a - b).map(Math.round), R = W ? [b[0], s[0], b[2], s[1]] : [s[0], b[1], s[1], b[3]], ps = parts(within(z.loops, R)).filter(p => touching(to.loops, p) > 200); if (!ps.length) return; const left = ps.reduce((l, p) => minus(l, box(p)), z.loops); if (area(left) > area(z.loops) - 0.003) return; to.loops = join([to.loops, ...ps]); to.area = area(to.loops); z.loops = left; z.area = area(left); }
}
// Where two walls of a room, one of them at a slant, come closer than t: [the rectangle around it, how wide it is at most, how long, square metres], or null. A wall: [its place across, from, to, its place at the end if that is another one].
function wedge(e, f, w, t) {
  const lo = Math.max(Math.min(e[1], e[2]), Math.min(f[1], f[2])), hi = Math.min(Math.max(e[1], e[2]), Math.max(f[1], f[2])); if (hi - lo < 200) return null; const at = (g, s) => (g[3] === undefined ? g[0] : g[0] + (g[3] - g[0]) * (s - g[1]) / (g[2] - g[1])), d = s => at(f, s) - at(e, s), d0 = d(lo), k = (d(hi) - d0) / (hi - lo), cross = v => lo + (v - d0) / k; let a = lo, b = hi;
  if (d0 >= t || d0 < 0) { if (!k) return null; a = cross(d0 < 0 ? 0 : t); } if (d(hi) >= t || d(hi) < 0) { if (!k) return null; b = cross(d(hi) < 0 ? 0 : t); } a = Math.ceil(a); b = Math.floor(b); if (b - a < 200) return null; const x0 = Math.floor(Math.min(at(e, a), at(e, b))), x1 = Math.ceil(Math.max(at(f, a), at(f, b))); return [w ? [x0, a, x1, b] : [a, x0, b, x1], Math.max(d(a), d(b)), b - a, (d(a) + d(b)) / 2 * (b - a) / 1e6];
}
function strips(P, thin = 230, neck = 760) {
  for (const z of P.zones) { if (/stair|lift|well/.test(z.use) || !z.loops.length) continue; const b = box(z.loops); if (Math.min(b[2] - b[0], b[3] - b[1]) > (z.use === 'small' ? 420 : /hall|lobby|corridor/.test(z.use) ? 300 : 650)) continue; share(P, z, b); if (!z.loops.length) continue; let to = null, best = 0; for (const o of P.zones) if (o !== z && o.k === z.k && o.loops.length && !/stair|lift|well/.test(o.use)) { const t = touching(o.loops, z.loops) * (o.home === z.home ? 2 : 1); if (t > best) { best = t; to = o; } } if (to) { to.loops = join([to.loops, z.loops]); to.area = area(to.loops); z.loops = []; } }
  renumber(P);
  for (let round = 0; round < 3; round++) { let moved = 0; for (const z of P.zones) { if (/stair|lift|well/.test(z.use)) continue; const no = new Set(); for (let guard = 0; guard < 16; guard++) { // no: strips nobody can take
    let R = null, W = 0; const E = [[], []]; for (const p of z.loops) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; const x = Math.abs(b[0] - a[0]), y = Math.abs(b[1] - a[1]); if (!y) E[0].push([a[1], a[0], b[0]]); else if (!x) E[1].push([a[0], a[1], b[1]]); else if (y < x * 0.3) E[0].push([a[1], a[0], b[0], b[1]]); else if (x < y * 0.3) E[1].push([a[0], a[1], b[1], b[0]]); }
    for (const w of [0, 1]) for (const e of E[w]) { if (w ? e[2] >= e[1] : e[2] <= e[1]) continue; for (const f of E[w]) { if (w ? f[2] <= f[1] : f[2] >= f[1]) continue; if (e[3] !== undefined || f[3] !== undefined) { for (const t of [thin, 520, neck]) { const g = wedge(e, f, w, t); if (!g) continue; const [q, d, len, m2] = g, on = overlap(z.loops, q); if (on < m2 - 0.015 || on > m2 + 0.05 || no.has(q.join())) continue; const room = !/hall|lobby|corridor/.test(z.use); if (d >= thin && !(d < 521 && len > Math.max(1800, 4 * d) && room && z.area > 5) && (!room || z.area < 3 || len > 6000 || parts(minus(z.loops, q)).filter(p => area(p) > 0.6).length < 2)) continue; if (!R || size(q) > size(R)) { R = q; W = w; } } continue; }
      const d = f[0] - e[0]; if (d <= 0 || d >= neck) continue; const s0 = Math.max(Math.min(e[1], e[2]), Math.min(f[1], f[2])), s1 = Math.min(Math.max(e[1], e[2]), Math.max(f[1], f[2])); if (s1 - s0 < 30) continue; const q = w ? [e[0], s0, f[0], s1] : [s0, e[0], s1, f[0]]; if (size(q) - overlap(z.loops, q) > 0.0005) continue; const arm = d < 520 && s1 - s0 > Math.max(1800, 4 * d) && !/hall|lobby|corridor/.test(z.use) && z.area > 5; if (d >= thin && !arm && (/hall|lobby|corridor/.test(z.use) || z.area < 3 || s1 - s0 > 6000 || parts(minus(z.loops, q)).filter(p => area(p) > 0.6).length < 2)) continue; if ((!R || size(q) > size(R)) && !no.has(q.join())) { R = q; W = w; } } }
    if (!R) break; const key = R.join(); no.add(key); if (size(R) > z.area - 0.05) continue; let p = within(z.loops, R), to = null, best = 0; for (const o of P.zones) if (o !== z && o.k === z.k && !/stair|lift|well/.test(o.use)) { const t = touching(o.loops, p); if (t > best) { best = t; to = o; } } if (!to) continue;
    if (best < Math.max(R[2] - R[0], R[3] - R[1]) * 0.6) { const c = contacts(p, to.loops).filter(c => Math.abs(c.n[W]) < 0.1).sort((a, b) => b.len - a.len)[0]; if (!c || c.len < 600) continue; const u = [c.a[W], c.b[W]].sort((a, b) => a - b).map(Math.round); R = W ? [R[0], u[0], R[2], u[1]] : [u[0], R[1], u[1], R[3]]; p = within(z.loops, R); if (!p.length || size(R) > z.area - 0.05) continue; } // a neighbour along a part of it takes that part
    z.loops = minus(z.loops, R); to.loops = join([to.loops, p]); z.area = area(z.loops); to.area = area(to.loops); moved++; const ps = parts(z.loops); if (ps.length > 1) { z.loops = ps[0]; z.area = area(ps[0]); for (const q of ps.slice(1)) { let o = null, c = 0; for (const n of P.zones) if (n !== z && n.k === z.k && !/stair|lift|well/.test(n.use)) { const t = touching(n.loops, q); if (t > c) { c = t; o = n; } } if (o && area(q) < 3) { o.loops = join([o.loops, q]); o.area = area(o.loops); } else zone(P, P.at.get(z.k), z.home, area(q) > 7 ? 'big' : 'small', q, { public: z.public, through: true, cellar: z.cellar }); } }
  } } if (!moved) break; }
}
// A window on every light shaft for each room that touches it.
function lightShafts(P) { for (const w of P.wells) { w.to = P.levels.at(-1).k; for (const l of P.levels) if (l.k >= w.from) { let p = within(l.loops, w.rect); if (!p.length) continue; for (const s of P.stairs) if ((s.from === l.k || s.to === l.k) && p.length) p = minus(p, s.rect); if (P.lift?.levels.includes(l.k) && p.length) p = minus(p, P.lift.rect);
  // floors that were divided without knowing of the shaft: rooms give way to it, stairs and lifts do not, and halls only if one still gets past
  for (const z of P.zones.slice()) { if (z.k !== l.k) continue; const on = within(z.loops, w.rect); if (!on.length || area(on) < 0.02) continue; if (z.well) { p = rest(p, parts(on)).flat(); continue; } const left = /stair|lift/.test(z.use) ? [] : parts(minus(z.loops, w.rect)).filter(q => area(q) > 0.02); if (!left.length || /lobby|corridor|hall/.test(z.use) && (left.length > 1 || cutoff(left[0]) > cutoff(z.loops) + 0.2)) { p = rest(p, parts(on)).flat(); continue; } z.loops = left[0]; z.area = area(left[0]); for (const q of left.slice(1)) if (z.home < 0) spare(P, l, q); else zone(P, l, z.home, area(q) > 6 ? z.use : 'small', q, { through: true }); }
  if (p.length && area(p) > 0.2) zone(P, l, -1, 'well', p, { well: true }); } } }
