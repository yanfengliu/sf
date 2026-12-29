// The way in. On the floor of the street door a hall has to lead from the door to the stair, or to the corridor the homes lie on. Where a plan has left rooms in between, the best way is looked for on a grid
// and cut out of them: short, with few turns, away from windows and not through the hall of somebody else's home. Millimetres of the plan.
import { Grid, area, box, cutoff, holds, join, minus, overlap, parts, peel, smooth, within } from './shape.js';
import { bayOf, touching } from './plan.js';

export const STEP = 100, HALL = /hall|lobby|corridor/, SOLID = /stair|well|lift/, DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Smallest first.
export class Heap { constructor() { this.k = []; this.v = []; } get size() { return this.k.length; }
  push(key, val) { const { k, v } = this; let i = k.length; k.push(key); v.push(val); while (i) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; }
  pop() { const { k, v } = this, key = k[0], val = v[0], a = k.pop(), b = v.pop(), n = k.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= a) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = a; v[i] = b; } return [key, val]; } }

// The floor before the first or the last step of a stair that comes without landings of its own.
const step = (s, first) => { const [a, , b] = first ? s.path[0] : s.path.at(-1), [c, , d] = first ? s.path[1] : s.path.at(-2), x = c - a, z = d - b; return Math.abs(x) > Math.abs(z) ? [x > 0 ? a - 1000 : a, b - 500, x > 0 ? a : a + 1000, b + 500] : [a - 500, z > 0 ? b - 1000 : b, a + 500, z > 0 ? b : b + 1000]; };

export function wayIn(P, zone) {
  const { ent } = P, l = P.at.get(ent.k), side = ent.side ?? 0; if (ent.sells || /shop|shed|works|parking|hall/.test(P.kind)) return; const mid = P.stoop?.c ?? (side ? ent.z0 + ent.z1 : ent.x0 + ent.x1) / 2, c = ent.in && !P.stoop ? ent.in : side ? [ent.x - side * 300, mid] : [mid, ent.z + 300], zs = P.zones.filter(z => z.k === ent.k), at = zs.find(z => holds(z.loops, ...c)); if (!at || at.single || HALL.test(at.use) || SOLID.test(at.use) || at.use === 'garage' && !(P.homes.filter(h => h.kind === 'home').length > 1 && zs.some(z => z.public && z.area > 1 && /lobby|corridor/.test(z.use)))) return;
  let pub = P.homes.filter(h => h.kind === 'home').length > 1 || P.homes.some(h => h.kind !== 'home') || P.zones.some(z => z.public && /lobby|corridor/.test(z.use)), goals = zs.filter(z => HALL.test(z.use) && z.area > 1 && (z.public || !pub)); const lands = goals.length ? [] : P.stairs.filter(s => (s.from === l.k || s.to === l.k) && (s.owner < 0 || !pub)).map(s => (s.from === l.k ? s.foot : s.head) ?? step(s, s.from === l.k)), look = () => (goals.length || lands.length ? [pub ? 6 : 5, 4].reduce((w, R) => w ?? find(P, l, zs, goals, lands, c, R, pub), null) : null);
  // no way to the common stair: the door belongs to the home behind it
  let way = look(); if (!way && pub && at.home >= 0) { pub = false; lands.length = 0; goals = zs.filter(z => HALL.test(z.use) && z.home === at.home && z.area > 1); way = look(); } if (!way) { P.notes.push('no hall from the street door'); return; }
  // the strip goes to the hall it reaches, or becomes one
  const to = goals.find(z => holds(z.loops, ...way.end)) ?? null, bits = [], hurt = new Set(); bits.push(...carve(l, zs, way.rects.map(q => widen(q, zs)), z => z === to || SOLID.test(z.use), hurt)); if (!bits.length) return;
  const H = parts(join(bits)), main = H.reduce((a, p) => (holds(p, ...c) ? p : a), H[0]); if (to) { to.loops = join([to.loops, ...bits]); to.area = area(to.loops); const ps = parts(to.loops); if (ps.length > 1) { to.loops = ps[0]; to.area = area(ps[0]); for (const p of ps.slice(1)) zone(P, l, to.home, to.use, p, { public: to.public, entry: true }); } } else for (const p of H) zone(P, l, pub ? -1 : at.home, p === main ? (pub ? 'lobby' : 'hall') : 'small', p, { public: pub, entry: p === main, through: true });
  mendZones(P, l, hurt, zone); P.notes.push('hall cut from the street door');
}

// Behind a door in a slanted wall the hall takes the whole corner up to the leaf.
export function corner(P, zone) {
  const e = P.ent, l = P.at.get(e.k), zs = P.zones.filter(z => z.k === e.k && z.loops.length), at = e.in && !P.stoop && zs.find(z => holds(z.loops, ...e.in)); if (!at || !HALL.test(at.use)) return; const g = P.S.gate, p = g.doors.flatMap(d => [d.a, d.b]), n = g.doors[0].n, behind = [0.1, 0.5, 0.9].flatMap(k => g.doors.map(d => [d.a[0] + (d.b[0] - d.a[0]) * k - n[0] * 190, d.a[1] + (d.b[1] - d.a[1]) * k - n[1] * 190]));
  // On an oblique approach the swung leaf can reach across a side room.
  // Let the entry hall own that end of the partition, including its jamb.
  const a = P.r.o2?.approach;
  const inward = a?.slide && !a.outward && g.deep && g.askew && g.doors.length === 1 && !(g.doors[0].leaves > 1) && g.doors[0].hinge;
  if (inward) {
    const d = g.doors[0], end = d.hinge.map((v, i) => v - n[i] * d.w * 1000);
    // Between closed and open the outer corner may reach its full radius.
    p.push(end, [end[0], d.hinge[1] + d.w * 1000]);
    behind.push(end, d.hinge.map((v, i) => (v + end[i]) / 2));
  }
  if (behind.every(q => !holds(l.loops, ...q) || holds(at.loops, ...q))) return;
  const xs = p.map(q => q[0]), zz = p.map(q => q[1]), pad = inward ? 120 : 60,
    q = [Math.min(...xs) - pad, Math.min(...zz) - pad, Math.max(...xs) + pad, Math.max(...zz) + (inward ? pad : 520)].map(Math.round), hurt = new Set(), cut = carve(l, zs, [q], z => z === at || SOLID.test(z.use), hurt); if (!cut.length) return; const ps = parts(join([at.loops, ...cut])); at.loops = inward ? smooth(ps[0], 2) : ps[0]; at.area = area(at.loops); for (const p of ps.slice(1)) if (area(p) > 0.02) zone(P, l, at.home, 'small', p, { public: at.public }); mendZones(P, l, hurt, zone);
}
// The best way as rectangles: a square of 2R + 1 cells moves over the floor. -> { rects, end } or null
function find(P, l, zs, goals, lands, c, R, pub) {
  const { ent } = P, B = box(l.loops), g = new Grid(l.loops, STEP, B), { w, h } = g, n = w * h, cost = new Float32Array(n), aim = new Uint8Array(n), side = ent.side ?? 0, V = w + 1; for (let i = 0; i < n; i++) cost[i] = g.a[i] ? 1.2 : 0;
  for (const z of zs) { const q = g.window(z.loops), goal = goals.includes(z), v = SOLID.test(z.use) ? 0 : goal ? 0.05 : HALL.test(z.use) ? (pub ? 7 : 0.3) : z.use === 'garage' ? 2 : z.use === 'small' ? 1.2 : 1; if (q) for (let y = 0; y < q.h; y++) for (let x = 0, i = (y + q.j0) * w + q.i0, o = y * q.w; x < q.w; x++, i++, o++) if (q.a[o] && g.a[i]) { cost[i] = v; if (goal) aim[i] = 1; } }
  const over = (r, f) => { for (let j = Math.max(0, g.row(r[1])), j1 = Math.min(h - 1, g.row(r[3])); j <= j1; j++) for (let i = Math.max(0, g.col(r[0])), i1 = Math.min(w - 1, g.col(r[2])); i <= i1; i++) f(j * w + i); }, before = (x, z, nx, nz, half, deep) => { const t = [Math.abs(nz) * half, Math.abs(nx) * half], a = [x - t[0], z - t[1]], b = [x + t[0], z + t[1]], e = [nx * deep, nz * deep]; return [Math.min(a[0], a[0] + e[0]), Math.min(a[1], a[1] + e[1]), Math.max(b[0], b[0] + e[0]), Math.max(b[1], b[1] + e[1])]; };
  for (const v of l.light) over(before(v.x, v.z, v.nx, v.nz, v.w / 2, 900), i => { if (cost[i] > 0.06) cost[i] += 2.5; }); for (const d of l.doors) if (d.kind === 'garage') over(before(d.at[0], d.at[1], -d.n[0], -d.n[1], d.w * 500, 5200), i => { if (cost[i] > 0.06) cost[i] += 5; }); for (const u of l.fronts ?? []) for (const f of u.faces) over(before((f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2, -f.n[0], -f.n[1], Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) / 2, 3200), i => { if (cost[i] > 0.06) cost[i] += 4; });
  for (const r of lands) over(r.map((v, i) => v + (i < 2 ? 200 : -200)), i => { if (cost[i]) aim[i] = 1; });
  const S = new Float64Array(V * (h + 1)), F = new Int32Array(V * (h + 1)); for (let j = 0; j < h; j++) for (let i = 0, s = 0, f = 0; i < w; i++) { const k = j * w + i; s += cost[k]; f += cost[k] ? 0 : 1; S[(j + 1) * V + i + 1] = S[j * V + i + 1] + s; F[(j + 1) * V + i + 1] = F[j * V + i + 1] + f; }
  const sum = (T, i, j) => T[(j + R + 1) * V + i + R + 1] - T[(j - R) * V + i + R + 1] - T[(j + R + 1) * V + i - R] + T[(j - R) * V + i - R], M = (2 * R + 1) ** 2, price = new Float32Array(n).fill(-1); for (let j = R; j < h - R; j++) for (let i = R; i < w - R; i++) if (!sum(F, i, j)) price[j * w + i] = 0.02 + sum(S, i, j) / M;
  // the square stands right behind the door, at most half a metre to the side of it
  let s0 = -1, bd = 1e9; const X = side ? c[0] + side * 300 - side * (R + 0.5) * STEP : c[0], Z = side || ent.in ? c[1] : c[1] - 300 + (R + 0.5) * STEP; for (let j = Math.max(0, g.row(Z) - 6); j <= Math.min(h - 1, g.row(Z) + 6); j++) for (let i = Math.max(0, g.col(X) - 6); i <= Math.min(w - 1, g.col(X) + 6); i++) { const k = j * w + i; if (price[k] < 0) continue; const dx = (i - g.col(X)) * (side ? 2.5 : 1), dz = (j - g.row(Z)) * (side ? 1 : 2.5), d = dx * dx + dz * dz; if (d < bd) { bd = d; s0 = k; } } if (s0 < 0) return null;
  const best = new Float32Array(n * 4).fill(1e9), from = new Int32Array(n * 4).fill(-1), Q = new Heap(), d0 = side ? (side > 0 ? 2 : 0) : 1; best[s0 * 4 + d0] = 0; Q.push(0, s0 * 4 + d0); let e = -1; while (Q.size) { const [k, s] = Q.pop(); if (k > best[s] + 1e-4) continue; const p = s >> 2, d = s & 3; if (aim[p]) { e = s; break; } for (let t = 0; t < 4; t++) { if (t === ((d + 2) & 3)) continue; const q = p + DIR[t][0] + DIR[t][1] * w; if (price[q] < 0) continue; const v = k + price[q] + (t === d ? 0 : 7), o = q * 4 + t; if (v < best[o] - 1e-4) { best[o] = v; from[o] = s; Q.push(v, o); } } } if (e < 0) return null;
  const cells = []; for (let s = e; s >= 0; s = from[s]) cells.push(s >> 2); cells.reverse(); const pt = k => [g.x0 + (k % w + 0.5) * STEP, g.z0 + (Math.floor(k / w) + 0.5) * STEP], turns = [cells[0]]; for (let i = 1; i + 1 < cells.length; i++) if (cells[i] - cells[i - 1] !== cells[i + 1] - cells[i]) turns.push(cells[i]); if (cells.length > 1) turns.push(cells.at(-1));
  const half = (R + 0.5) * STEP, P0 = turns.map(pt), rects = P0.length > 1 ? P0.slice(1).map((b, i) => { const a = P0[i]; return [Math.min(a[0], b[0]) - half, Math.min(a[1], b[1]) - half, Math.max(a[0], b[0]) + half, Math.max(a[1], b[1]) + half]; }) : [[P0[0][0] - half, P0[0][1] - half, P0[0][0] + half, P0[0][1] + half]], a = P0[0];
  rects.push(side ? [side > 0 ? a[0] - half : ent.x - 60, Math.min(ent.z0, a[1] - half), side > 0 ? ent.x + 60 : a[0] + half, Math.max(ent.z1, a[1] + half)] : [Math.min(ent.x0, a[0] - half), ent.z - 60, Math.max(ent.x1, a[0] + half), a[1] + half]); return { rects: rects.map(r => r.map(Math.round)), end: P0.at(-1) };
}
// Up to the edges of the rooms beside it if only a sliver would be left between.
export function widen(q, zs) {
  const r = q.slice(); for (const z of zs) for (const p of z.loops) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], w = a[0] === b[0] ? 0 : a[1] === b[1] ? 1 : -1; if (w < 0) continue; const o = 1 - w, s0 = Math.min(a[o], b[o]), s1 = Math.max(a[o], b[o]), c = Math.min(s1, q[o + 2]) - Math.max(s0, q[o]); if (c < (q[o + 2] - q[o]) * 0.35) continue; const v = a[w]; if (v < q[w] && v >= q[w] - 260) r[w] = Math.min(r[w], v); if (v > q[w + 2] && v <= q[w + 2] + 260) r[w + 2] = Math.max(r[w + 2], v); } return r;
}
// Cuts strips out of the rooms they cross and gives back what was cut, with the slits between the rooms that belong to nobody: a slit of a centimeter would become a wall across the hall.
export function carve(l, zs, strips, keep, hurt) {
  const bits = []; strips.forEach((q, i) => { let left = within(l.loops, q); for (const e of strips.slice(0, i)) if (left.length) left = minus(left, e); let n = 0; for (const o of zs) { if (!o.loops.length) continue; const p = within(o.loops, q); if (!p.length) continue; const A = area(p); if (left.length) left = peel(left, p); if (keep(o) || A < 0.002) continue; bits.push(p); n++; o.loops = minus(o.loops, q); o.area = area(o.loops); hurt.add(o); }
    if (n) for (const p of parts(left.filter(p => Math.abs(area([p])) > 0.001))) if (area(p) > 0.001) bits.push(p); }); return bits;
}
// Behind every garage door lies a garage. A store there is one already; from other rooms the place for a car is cut out, halls keep their way through.
export function garages(P, zone) {
  if (P.kind === 'shop' && P.at.get(P.ent.k)?.fronts?.length === 0) return; for (const l of P.levels) { const doors = l.doors.filter(d => d.kind === 'garage'), hurt = new Set(); for (const d of doors) {
    const zs = P.zones.filter(z => z.k === l.k && z.loops.length), c = [d.at[0] - d.n[0] * 420, d.at[1] - d.n[1] * 420], at = zs.find(z => holds(z.loops, ...c)); if (!at || at.use === 'garage' || at.unit !== undefined || Math.abs(d.n[0] * d.n[1]) > 0.25) continue; if (at.use === 'store' && at.area > 13 && at.area < (at.home < 0 ? 3000 : 420)) { at.use = 'garage'; at.name = undefined; continue; }
    let best = null; for (const deep of [6000, 5400, 4800]) for (const more of [650, 350, 120]) { const q = widen(bayOf(d, deep, more), zs), all = overlap(l.loops, q); if (all < (q[2] - q[0]) * (q[3] - q[1]) / 1e6 * 0.8 || all < 11) continue; let ok = true, cost = 0; for (const z of zs) { const o = overlap(z.loops, q); if (o < 0.02) continue; if (SOLID.test(z.use)) { ok = false; break; } if (HALL.test(z.use)) { const ps = parts(minus(z.loops, q)).filter(p => area(p) > 0.3); if (ps.length !== 1 || cutoff(ps[0]) > cutoff(z.loops) + 0.2) { ok = false; break; } cost += o; } } if (ok && (!best || cost - deep / 1000 - more / 500 < best.cost)) best = { q, cost: cost - deep / 1000 - more / 500 }; } if (!best) { P.notes.push('no room for a car'); continue; }
    const bits = []; for (const z of zs) { const p = within(z.loops, best.q); if (!p.length || area(p) < 0.002) continue; bits.push(p); z.loops = minus(z.loops, best.q); z.area = area(z.loops); hurt.add(z); } const near = P.zones.find(z => z.k === l.k && z.use === 'garage' && z.made && touching(z.loops, bits.flat()) > 1500), G = parts(join(bits)); if (near) { near.loops = join([near.loops, G[0]]); near.area = area(near.loops); } else zone(P, l, P.homes.length === 1 ? 0 : -1, 'garage', G[0], { public: P.homes.length !== 1, cellar: true, made: true }); for (const p of G.slice(1)) zone(P, l, at.home, 'small', p, { public: at.public, through: true }); }
    if (hurt.size) { mendZones(P, l, hurt, zone); P.notes.push('garage cut out'); } }
}
// What the cut has left of the rooms: a piece on its own becomes a room or goes to its neighbour, and what a home can no longer reach goes to the house.
export function mendZones(P, l, hurt, zone) {
  const lit = p => l.light.some(w => holds(p, w.x + w.nx * 180, w.z + w.nz * 180)), give = (z, p) => { let to = null, best = 0; for (const o of P.zones) if (o !== z && o.k === l.k && o.loops.length && !SOLID.test(o.use)) { const t = touching(o.loops, p) * (o.home === z.home && !HALL.test(o.use) ? 3 : 1); if (t > best) { best = t; to = o; } } if (to) { to.loops = join([to.loops, p]); to.area = area(to.loops); return true; } return false; };
  for (const z of [...hurt]) { const ps = parts(z.loops).filter(p => area(p) > 0.02); z.loops = ps[0] ?? []; z.area = area(z.loops); for (const p of ps.slice(1)) { const A = area(p), b = box(p); if ((A > 7 && lit(p) || A > 3) && Math.min(b[2] - b[0], b[3] - b[1]) > 1100) hurt.add(zone(P, l, z.home, HALL.test(z.use) ? z.use : A > 7 && lit(p) ? 'big' : 'small', p, { public: z.public, through: true, cellar: z.cellar })); else give(z, p); } const b = z.loops.length ? box(z.loops) : null; if (b && (z.area < 1.3 || Math.min(b[2] - b[0], b[3] - b[1]) < 650) && give(z, z.loops)) { z.loops = []; z.area = 0; } else if (b && z.use === 'big' && (z.area < 6 || !lit(z.loops) && z.area < 9)) z.use = 'small'; }
  for (const h of new Set([...hurt].map(z => z.home).filter(h => h >= 0))) { const mine = P.zones.filter(z => z.home === h && z.k === l.k && z.loops.length && !SOLID.test(z.use)), group = new Map(), walk = (z, i) => { group.set(z, i); for (const o of mine) if (!group.has(o) && touching(z.loops, o.loops) > 850) walk(o, i); }; let n = 0; for (const z of mine) if (!group.has(z)) walk(z, n++); if (n < 2) continue; const sums = Array.from({ length: n }, (_, i) => mine.filter(z => group.get(z) === i).reduce((a, z) => a + z.area + (HALL.test(z.use) ? 14 : 0), 0)), keep = sums.indexOf(Math.max(...sums)), shared = P.homes.length > 1; if (shared) for (const z of mine) if (group.get(z) !== keep) { z.home = -1; z.public = true; if (HALL.test(z.use)) z.use = 'small'; } }
  renumber(P);
}
// Rooms that are gone take their numbers with them.
export function renumber(P) { const to = new Map(); P.zones = P.zones.filter(z => z.loops.length); P.zones.forEach((z, i) => { to.set(z.id, i); z.id = i; }); for (const z of P.zones) if (typeof z.through === 'number') z.through = to.get(z.through) ?? true; }
