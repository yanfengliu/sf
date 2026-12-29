// The steps behind the street door. A door seldom lies level with a floor of the house: behind it comes a landing at the height of its sill, then steps up or down to the floor.
// The strip they need is cut out of the floor before it is divided, and the door moves to the inner end of it, so that every kind of plan works as if the door were level. Afterwards the strip goes to the hall it leads into.
// Millimetres of the plan; heights in metres in the frame of the house. A strip has two directions: u across it, v along it from its outer end into the house.
import { area, clip, holds, join, minus, parts, within } from './shape.js';
import { touching } from './plan.js';

const FITS = [[950, 250, 0.2, 900], [900, 240, 0.205, 900], [850, 230, 0.212, 800], [760, 220, 0.222, 700]], HEAD = 2.0, RISE = 0.185; // landing, tread, highest riser, room to stand at the other end, from comfortable to steep; headroom under the steps
export const LEVEL = 0.06; // less than this is a door sill, not a step

// Free stretch of a shape through a point, along x (axis 0) or z (axis 1).
export function free(loops, c, axis, u) { const o = 1 - axis, xs = []; for (const p of loops) for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][o] > c) !== (p[k][o] > c)) xs.push((p[k][axis] - p[i][axis]) * (c - p[i][o]) / (p[k][o] - p[i][o]) + p[i][axis]); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i] <= u && xs[i + 1] >= u) return [xs[i], xs[i + 1]]; return null; }
const along = (side, at, v) => Math.round(side ? at - side * v : at + v), boxOf = (side, at, u0, v0, u1, v1) => { const a = along(side, at, v0), b = along(side, at, v1); return (side ? [Math.min(a, b), u0, Math.max(a, b), u1] : [u0, Math.min(a, b), u1, Math.max(a, b)]).map(Math.round); };

// A strip that begins at `at` and is meant to reach from a0 to a1 across; c: a line along it that has to stay free; land: length of the landing if it is given.
function lane(loops, side, at, c, a0, a1, up, land0) {
  let lo = -1e9, hi = 1e9, deep = 0; const reach = []; for (let v = 60; v < 9000; v += 120) { const s = free(loops, along(side, at, v), side ? 1 : 0, c); if (!s || Math.min(hi, s[1]) - Math.max(lo, s[0]) < 860) break; lo = Math.max(lo, s[0]); hi = Math.min(hi, s[1]); reach.push([v, lo, hi]); deep = v + 60; }
  const q = FITS.map(([land, go, most, stand]) => { const n = Math.max(1, Math.ceil(Math.abs(up) / most - 0.02)); return { land: land0 ?? land, go, n, len: (land0 ?? land) + n * go, stand }; }).find(f => f.len + f.stand <= deep); if (!q) return null; const last = reach.filter(r => r[0] <= q.len + 120).at(-1); lo = last[1]; hi = last[2];
  let u0 = Math.max(a0, lo), u1 = Math.min(a1, hi); if (u1 - u0 < 1000) { const e = (1000 - (u1 - u0)) / 2; u0 = Math.max(lo, u0 - e); u1 = Math.min(hi, u1 + e); } if (u0 - lo < 700) u0 = lo - 40; if (hi - u1 < 700) u1 = hi + 40; // up to the wall if hardly anything would be left between
  return { side, at: Math.round(at), c: Math.round(c), up, land: Math.round(q.land), go: q.go, n: q.n, len: Math.round(q.len), u: [Math.round(u0), Math.round(u1)], in: [Math.round(Math.max(u0, lo)), Math.round(Math.min(u1, hi))], rect: boxOf(side, at, u0, -40, u1, q.len), deep };
}
// Straight on behind the door, or along the front if the house is too shallow for that.
function fit(loops, ent, up, one = null) {
  const side = ent.side ?? 0, at = ent.at, d = one === null ? null : ent.doors[one], a0 = side ? ent.z0 : d ? d[0] - 110 : ent.x0, a1 = side ? ent.z1 : d ? d[1] + 110 : ent.x1, c = (a0 + a1) / 2, q = lane(loops, side, at, c, a0, a1, up); if (q || side || d) return q;
  let best = null; for (const dir of [1, -1]) { let a = -1e9, b = 1e9; for (const v of [60, 360, 660, 940]) { const s = free(loops, at + v, 0, c); a = s ? Math.max(a, s[0]) : 1; b = s ? Math.min(b, s[1]) : 0; } if (b - a < 2500) continue; const far = dir > 0 ? a : b, edge = dir > 0 ? ent.x0 : ent.x1, out = Math.abs(edge - far) < 1500 ? far : edge - dir * 110, t = lane(loops, -dir, out, at + 500, at - 40, at + 1000, up, Math.abs((dir > 0 ? ent.x1 : ent.x0) + dir * 110 - out)); if (t && (!best || t.deep > best.deep)) best = t; }
  return best;
}
// How wide and how deep the floor below can make room for the steps without losing one of its own windows or doors. -> [u0, u1, v]; nothing left when an opening lies right under the door; a window in the side wall beside the steps stays without a room
function beside(l, side, at, q, v, own) {
  let [a, b] = q.u; const deep = p => (side ? (at - p[0]) * side : p[1] - at); for (const w of [...l.wins, ...l.doors]) { if (own.some(d => Math.hypot((d.a[0] + d.b[0]) / 2 - w.at[0], (d.a[1] + d.b[1]) / 2 - w.at[1]) < 700)) continue; /* the street door itself, which may count for the floor below by its height */ const m = side ? w.at[1] : w.at[0], d = deep(w.at), half = w.w * 500 + 130, front = Math.abs(side ? w.n[0] : w.n[1]) > 0.7; if (m < q.u[0] - 250 - half || m > q.u[1] + 250 + half || d < -650 || d > v + 250 + half) continue;
    if (front) { if (d > 600) { if (Math.abs(m - q.c) < 420 + half) v = Math.min(v, d - 300); } else if (m - half > q.c - 60) b = Math.min(b, m - half); else if (m + half < q.c + 60) a = Math.max(a, m + half); else return [0, 0, 0]; } else if (w.kind !== 'window' && m > q.u[0] - 250 && m < q.u[1] + 250) v = Math.min(v, d - half); }
  return v < 600 ? [0, 0, 0] : [a, b, v];
}
// Takes the place under steps, from the front to v, out of the floor below. -> [level, its loops and its area before], or null if nothing was taken
function notch(P, under, side, at, q, v) {
  let [a, b, w] = beside(under, side, at, q, v, P.S.gate?.doors ?? []);
  if (side && w >= 600 && b - a >= 600 && b - a < 700 && P.S.gate?.deep && !P.S.gate.askew && P.r.un === 1 && P.r.use === 'SRES' && !P.r.shops && !P.r.o2?.traced) {
    // A window in the end wall of a turning landing, higher than
    // the landing, belongs to the stairs. Keep the lower openings.
    const low = under.wins.filter(p => p.kind !== 'window' || Math.abs(p.n[0]) < 0.94 || Math.abs(p.at[0] - at) > 80 || !(under.y + p.sill / 1000 >= P.ent.sill));
    const [x, z, d] = beside({ ...under, wins: low }, side, at, q, v, P.S.gate.doors);
    if (z - x >= 900) { a = x; b = z; w = d; }
  }
  if (b - a < 700) { P.notes.push('steps above an opening of the floor below'); return null; }
  const rest = parts(minus(under.loops, boxOf(side, at, a, -400, b, w))).filter(p => area(p) > 1.2), was = [under, under.loops, under.m2]; if (!rest.length) return null; under.loops = rest.flat(); under.m2 = area(under.loops); return was;
}
// The same for a stair to an upper flat that begins behind a door in the front, at the height of its sill: u: how far it reaches across, v: where it begins behind the door, rise: metres it climbs in a millimetre.
const need = l => Math.max(HEAD, Math.min(HEAD + 0.8, l.h - 0.07)); // how high steps must have climbed before the floor below goes on under them: its ceiling must not come out between them
export function under(P, u, v, rise) { const { ent } = P, sill = ent.sill ?? ent.y, l = P.S.levels.find(o => o.k === ent.k - 1), high = l && sill - 0.25 - l.y; if (l && high < need(l) && P.at.get(ent.k).y - sill > 0.35) notch(P, l, 0, ent.at ?? ent.z, { u, c: (u[0] + u[1]) / 2 }, v + (need(l) - high) / rise); }
// Nothing of the house stands in the porch before the street door where one walks in: neither a bay that hangs over it nor the rooms of the floor below.
export function porch(P) { const { ent } = P, g = P.S.gate, y = ent.y; if (!g?.deep || g.askew || ent.side || !ent.drawn || ent.sells) return; const q = [g.x0, -1e6, g.x1, Math.round((ent.at ?? ent.z) - 60)]; for (const l of P.S.levels) { if (l.y > y + 1.9 || l.y + l.h < y + 0.2 || within(l.loops, q).length === 0) continue; const left = parts(minus(l.loops, q)).filter(p => area(p) > 1.2); if (!left.length) continue; l.loops = left.flat(); l.m2 = area(l.loops); if (l.seats) l.seats = l.seats.filter(b => !within([b.loop], q).length); } }
const PLACE = ['side', 'x', 'z', 'x0', 'x1', 'z0', 'z1']; export const NONE = 'no room for the steps at the door';

// A shed has one floor where its door is, whatever the storeys of the record say.
export function flush(P) { const { S, ent } = P, l = P.at.get(ent.k), up = l.y - ent.y; if (!ent.drawn || ent.sells || Math.abs(up) < LEVEL) return; S.levels = S.levels.filter(q => q.k >= ent.k || (P.at.delete(q.k), false)); l.y -= up; l.h = Math.max(2.05, Math.min(l.h + up, S.roofOver(l.loops, 1e9) - 0.14 - l.y)); for (const w of [...l.wins, ...l.doors]) for (const e of ['sill', 'head']) if (w[e] !== undefined) w[e] += Math.round(up * 1000); }

// hall: the floor of the door is a garage floor or a cellar, and the way in is a hall of its own there; it lies as high as the door, and whoever goes from there to the garage takes the steps. one: only the door with this number needs the steps, the other one has a stair right behind it.
export function stoop(P, { hall = false, one = null } = {}) {
  const { ent } = P, l = P.at.get(ent.k), up = l.y - (ent.sill ?? ent.y); ent.sill ??= ent.y; ent.at ??= ent.side ? ent.x : ent.z + (ent.more ?? 0); if (ent.sells || Math.abs(up) < LEVEL) return null; if (hall) { P.raise = true; return null; }
  // The recess before the door may end under this floor: the piece of floor above it, between the front and the steps, stays out of the plan and goes to a room beside it in the end.
  const g = P.S.gate, over = g?.deep && !g.askew && !ent.side && g.top < l.y + 0.05 ? [g.x0 - 120, -1e6, g.x1 + 120, Math.round(ent.at)] : null, base = over ? minus(l.loops, over) : l.loops, q = fit(base, ent, up, one), miss = () => { P.notes.push(NONE); return null; }; if (!q) return miss(); const { side, at, u: [u0, u1], rect: R } = q, inner = side ? [along(side, at, 400), q.c] : [q.c, along(side, at, 400)], own = ent.in && !side ? [R[0], Math.round(ent.z) - 120, R[2], R[3]] : R, main = parts(within(base, own)).find(p => holds(p, ...inner)); if (!main || area(main) < (u1 - u0 - 80) * q.len / 1e6 * 0.85) return miss();
  const was = { loops: l.loops, m2: l.m2, ent: { ...ent }, below: null }, free = parts(minus(base, own)); let nook = []; if (over) { const big = free.filter(p => area(p) > 1.2); nook = parts(minus(within(l.loops, over), own)).concat(big.length ? free.filter(p => area(p) <= 1.2) : []); l.loops = (big.length ? big : free).flat(); } else l.loops = free.flat(); l.m2 = area(l.loops); P.keep.push(own); // behind a slanted door the corner up to the leaf goes with the steps
  ent.y = l.y;
  if (side) { if (!ent.side) [ent.z0, ent.z1] = q.in; ent.side = side; ent.x = along(side, at, q.len); } else ent.z = along(side, at, q.len);
  // the floor below ends where the steps hang lower than a head
  const under = P.S.levels.find(o => o.k === ent.k - 1); if (under && l.y - under.y < 4.6 && up > 0.35) { const y0 = ent.sill - 0.25 - under.y; if (y0 < need(under)) was.below = notch(P, under, side, at, q, Math.min(q.len, q.land + (need(under) - y0) / up * (q.len - q.land))); }
  P.stoop = { ...q, k: ent.k, sill: ent.sill, nook, loops: main, whole: was.loops, m2: was.m2, door: Object.fromEntries(PLACE.map(k => [k, was.ent[k]])) }; return () => { l.loops = was.loops; l.m2 = was.m2; for (const k of PLACE) ent[k] = was.ent[k]; ent.y = was.ent.y; if (was.below) { was.below[0].loops = was.below[1]; was.below[0].m2 = was.below[2]; } P.keep.pop(); P.stoop = null; };
}
// Steps inside a room that already stands, behind a door that leads into it at another height. door: { side, at, x0, x1 or z0, z1 }
export function stepIn(P, z, door, sill) { const up = z.y - sill; if (z.step || Math.abs(up) < LEVEL) return; const g = fit(z.loops, door, up); if (g) z.step = stepOf(g, sill); else P.notes.push(NONE); }
const stepOf = (q, sill) => ({ rect: q.rect, c: q.c, u: q.u, side: q.side, at: q.at, up: q.up, land: q.land, go: q.go, n: q.n, len: q.len, sill });

// A split-level house can have a low roof over the real entrance and
// the first habitable storey behind it. Keep its existing stair and carry
// the bottom landing out to the leaf, through the void cut by porch().
function landingToDoor(P, l, z, q) {
  const g = P.S.gate, below = P.at.get(l.k - 1);
  if (!g?.deep || g.askew || !P.S.split || !below || q.side || g.doors.length !== 1 || q.up < LEVEL) return;
  const front = g.z + 110, add = q.at - front;
  if (add < 700 || !(g.top >= g.doors[0].y1 && g.top >= q.sill + HEAD)) return;
  const rear = free(q.loops, q.at, 0, q.c);
  if (!rear) return;
  const left = Math.max(g.x0, Math.round(rear[0])), right = Math.min(g.x1, Math.round(rear[1]));
  if (right - left < 850 || Math.min(q.c - left, right - q.c) < 360) return;
  const patch = [[[g.x0, front], [g.x1, front], [right, q.at], [left, q.at]]];
  // The whole landing, not just the centre, must lie within the envelope.
  // Leave the shared 60 mm wall at its join to the tread.
  const span = [g.x0, front, g.x1, q.at - 60];
  if (within(l.loops, span).length || within(below.loops, span).length) return;
  const covered = area(P.S.P0.map(p => clip(p, patch[0])));
  if (area(patch) - covered > 0.003) return;
  const joined = join([z.loops, patch]);
  if (joined.length !== z.loops.length) return;
  z.loops = joined;
  z.area = area(joined);
  l.loops = join([l.loops, patch]);
  l.m2 = area(l.loops);
  // A covered entrance continues below the high front wall. Leave
  // the wall and its glass above a ceiling at the porch lintel.
  const t = z.step;
  t.soffit = { loop: patch[0], end: q.at, h: Math.round((g.top - z.y) * 1000) };
  t.threshold = [g.x0, g.x1];
  t.u = [Math.min(t.u[0], g.x0), Math.max(t.u[1], g.x1)];
  t.rect = [t.u[0], t.rect[1] - add, t.u[1], t.rect[3]];
  t.at = P.ent.z = P.ent.at = front;
  t.land += add;
  t.len += add;
}

// After the floors are divided: the strip joins the hall at its inner end, or the hall takes the height of the door.
export function rejoin(P, zone) {
  const { ent } = P, q = P.stoop, l = P.at.get(ent.k), zs = P.zones.filter(z => z.k === ent.k && !/stair|well|lift/.test(z.use)), at = (side, o, c, v) => zs.find(z => holds(z.loops, ...(side ? [along(side, o, v), c] : [c, along(side, o, v)])));
  if (P.raise) {
    const s = ent.side ?? 0, c = s ? (ent.z0 + ent.z1) / 2 : (ent.x0 + ent.x1) / 2, z = at(s, ent.at, c, 260) ?? at(s, ent.at, c, 500); const here = ([a, b]) => { const d = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1; return z && [120, 300, 500].some(v => holds(z.loops, a[0] + (a[0] - b[0]) / d * v, a[2] + (a[2] - b[2]) / d * v)); }, ends = P.stairs.flatMap(s => [...(s.from === ent.k ? [[s.path[0], s.path[1]]] : []), ...(s.to === ent.k ? [[s.path.at(-1), s.path.at(-2)]] : [])]).filter(here).map(e => [e[0][1]]),
      sink = all => { for (const f of P.stairs) if (f.from === ent.k && Math.abs(f.y0 - ent.sill) < 0.01 && (all || !here([f.path[0], f.path[1]]))) { const k = (f.y1 - l.y) / (f.y1 - f.y0); for (const p of f.path) p[1] = f.y1 - (f.y1 - p[1]) * k; f.y0 = l.y; f.n = Math.max(3, Math.round((f.y1 - f.y0) / RISE)); } }, /* a stair that does not begin in the raised hall begins on the floor of the storey */ low = ends.some(e => Math.abs(e[0] - ent.sill) < 0.01), even = ends.some(e => Math.abs(e[0] - l.y) < 0.01);
    if (z && /hall|lobby|corridor/.test(z.use) && !(even && !low)) { sink(false); z.y = ent.sill; z.h = l.y + l.h - z.y; for (const f of P.zones) if (f.k === ent.k && f.use === 'stair' && P.stairs.some(s => s.id === f.stair && s.from === f.k && Math.abs(s.y0 - ent.sill) < 0.01)) { f.y = z.y; f.h = z.h; } return; }
    // the door opens straight into the garage or a workshop: the steps stand in there, and no stair begins at the height of the door
    sink(true);
    if (z) stepIn(P, z, ent, ent.sill); return;
  }
  if (!q) return; const end = at(q.side, q.at, q.c, q.len + 250) ?? at(q.side, q.at, q.c, q.len + 60) ?? at(q.side, q.at, q.c, q.len + 500); l.loops = q.whole; l.m2 = q.m2; for (const k of PLACE) ent[k] = q.door[k]; let z = end; if (z) { const near = [], x = q.side ? 1 : 0, y = 1 - x, edge = along(q.side, q.at, q.len); /* a hall that begins a few millimetres behind the last step: what lies between goes with them */ for (const p of z.loops) p.forEach((a, i) => { const b = p[(i + 1) % p.length], d = Math.abs(a[y] - edge), u0 = Math.max(q.u[0], Math.min(a[x], b[x])), u1 = Math.min(q.u[1], Math.max(a[x], b[x])); if (a[y] === b[y] && d > 0 && d < 45 && u1 - u0 > 600) near.push(within(q.whole, boxOf(q.side, q.at, u0, q.len, u1, q.len + (a[y] - edge) * (q.side ? -q.side : 1)))); }); if (near.length === 1 && near[0].length === 1) z.loops = join([z.loops, near[0]]); z.loops = join([z.loops, q.loops]); z.area = area(z.loops); } else { z = zone(P, l, -1, 'hall', q.loops, { public: true, entry: true }); P.notes.push('the steps at the door lead nowhere'); } z.step = stepOf(q, q.sill);
  if (P.r.o2?.approach?.setback) landingToDoor(P, l, z, q);
  for (const p of q.nook) { if (area(p) < 0.02) continue; let to = null, best = 0; for (const o of zs) { if (o === z || !o.loops.length) continue; const t = touching(o.loops, p) * (o.use === 'big' ? 2 : /hall|lobby|corridor/.test(o.use) ? 0.2 : 1); if (t > best) { best = t; to = o; } } if (to && best > 300) { to.loops = join([to.loops, p]); to.area = area(to.loops); } else zone(P, l, z.home, area(p) > 6 ? 'big' : 'small', p, { public: z.public, through: true }); }
  // a second door beside it with nothing but a corner behind: a closet for the meters, level with the door
  for (const d of ent.doors ?? []) { const o = zs.find(o => o !== z && holds(o.loops, (d[0] + d[1]) / 2, q.door.z + 260)); if (o && o.use === 'small' && o.area < 3) { o.y = q.sill; o.h = l.y + l.h - o.y; o.meters = true; } }
}
// Where somebody stands who came in through the street door and took the steps behind it, if there are any before the floor begins.
export const landed = ({ stoop: q }) => q && (q.side ? [along(q.side, q.at, q.len + 450), q.c] : [q.c, along(q.side, q.at, q.len + 450)]);
// Does an opening in the wall belong to the landing?
export function onLanding(s, [x, y]) { const u = s.side ? y : x, v = s.side ? (s.at - x) * s.side : y - s.at; return v > -400 && v < s.land + 100 && u > s.u[0] - 400 && u < s.u[1] + 400; }
// Height of the floor of a zone at a place, in the frame of the house: its steps count, too.
export function floorAt(z, x, y) {
  const s = z.step; if (!s) return z.y; const u = s.side ? y : x, v = s.side ? (s.at - x) * s.side : y - s.at; if (u < s.u[0] - 60 || u > s.u[1] + 60 || v > s.len || v < -600) return z.y; if (v <= s.land) return s.sill; return s.sill + s.up * Math.min(s.n, Math.floor((v - s.land) / s.go) + (s.up > 0 ? 1 : 0)) / s.n;
}
// The steps inside the finished walls of their room: { lo, hi: how far they reach across (mm), shut: [is there a wall on this side, and on that], end: is there one at the outer end, put(u, v): a place in the plan }
export function between(z, loops) { // edges: the wall lines the strip runs along, in metres, up to the end of the landing: [a, b, is there a wall]
  const q = z.step, axis = q.side ? 1 : 0, put = (u, v) => (q.side ? [q.at - q.side * v, u] : [u, q.at + v]); let lo = q.u[0], hi = q.u[1], a = 1e9, b = -1e9; for (let v = 80; v < q.len; v += 160) { const s = free(loops, q.side ? put(0, v)[0] : put(0, v)[1], axis, q.c); if (!s) continue; lo = Math.max(lo, s[0]); hi = Math.min(hi, s[1]); a = Math.min(a, s[0]); b = Math.max(b, s[1]); }
  const e = free(loops, q.c, 1 - axis, put(q.c, 400)[1 - axis]), end = !e || Math.min(...e.map(p => Math.abs(p - q.at))) < 130; const shut = [a > lo - 35, b < hi + 35], at = (u, v) => put(u, v).map(p => p / 1000); // stretches of the front where the room goes on beside a wall that does not reach across the whole strip
  const out = [], inside = u => holds(loops, ...put(u, -140)), turn = (a, b) => { for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (inside(m) === inside(a)) a = m; else b = m; } return (a + b) / 2; }; if (end) for (let u = lo + 15, was = null; u <= hi - 15; u += 30) { const now = inside(u); if (now && !was) out.push([was === null ? lo : turn(u - 30, u), hi]); else if (!now && was) out.at(-1)[1] = turn(u - 30, u); was = now; } for (const q of out) { if (q[0] < lo + 150) q[0] = lo; if (q[1] > hi - 150) q[1] = hi; }
  // The landing can flare to a wider sill. The flight keeps its width.
  const mouth = q.threshold && free(loops, q.at, 0, q.c);
  const x0 = mouth ? Math.max(q.threshold[0], mouth[0]) : lo;
  const x1 = mouth ? Math.min(q.threshold[1], mouth[1]) : hi;
  return { lo, hi, x0, x1, shut, end, put, open: out.filter(q => q[1] - q[0] > 12), edges: [[at(x0, 0), at(x1, 0), end], [at(x0, 0), at(lo, q.land), shut[0]], [at(x1, 0), at(hi, q.land), shut[1]]], sides: [[at(x0, 0), at(lo, q.len), shut[0]], [at(x1, 0), at(hi, q.len), shut[1]], [at(x0, 0), at(x1, 0), end]] };
}
