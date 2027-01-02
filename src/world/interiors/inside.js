// The inside of a house as a pure function of its record: floors, homes, rooms, doors, stairs, beds and every place where somebody can do something. No three.js, no clock, no chance beyond the house's own seed.
// Answers are in the house's own axes in metres: [u, y, v]; toWorld turns them into world coordinates. A private plan is a best guess from size, year, use and windows, never a copy of a real home.
import { openings } from '../buildings/openings.js';
import { planOf } from './plan.js';
import { nameRooms } from './rooms.js';
import { roomsOf } from './walls.js';
import { fitDrive } from './drive.js';
import { fitDoors } from './hang.js';
import { furnish } from './furnish.js';
import { byHand } from './byhand.js';
import { area, box, holds, within } from './shape.js';
import { STEP, ceiling } from './lids.js';

// Everything that belongs to one house, in the millimetres of its plan. The geometry is built from this.
export function layout(r, ops = openings(r), known = null) {
  // Trace the same level sill that set the basement outline. The
  // sloping concrete is fitted to that floor after furnishing.
  // Keep the surveyed outline when a bay returns over the door.
  const survey = r.o2?.groveApron || ops.bayReturn ? { ...r, survey: true } : r;
  const own = byHand(r), P = lower(nameRooms(planOf(survey, ops, own?.known ? { ...known, ...own.known } : known))), W = roomsOf(P), F = furnish(P, W);
  const L = { P, W, F };
  own?.furnish?.(L); // a home arranged by hand
  if (L.way) for (const p of F.pieces) p.show = true; // for a film's lens, which comes close: such a home gets the fine things, every other one the plain ones
  if (r.o2?.groveApron) fitDrive(L);
  fitDoors(L);
  own?.doors?.(P);
  return L;
}

// Rooms under a low part of the roof. Where more than half of a room lies under one flat roof, its whole ceiling goes under it, as far as its windows allow; everywhere else the ceiling follows the roof (lids.js).
// Where the floor above lies deeper than its storey - the steps behind a street door, or a whole lobby at the height of the street - the ceiling below goes down with it.
function sunk(P) {
  if (P.S.traced) return; for (const q of P.zones ?? []) { if (/well|void|lift|stair/.test(q.use) || !q.loops.length) continue; const up = P.at.get(q.k), low = q.step?.up > 0 ? q.step.sill : q.y; if (up.y - low < 0.06) continue; const l = P.S.levels.filter(l => l.k < q.k).at(-1); if (!l || l.y + l.h < low - 0.2) continue;
    const s = q.step?.up > 0 ? q.step : null, h = (low - 0.2 - l.y) * 1000, bits = []; if (!s) bits.push([q.loops, [0, 0, h]]); else { const c = v => (s.side ? s.at - s.side * v : s.at + v), R = s.rect, to = v => (s.side ? (s.side > 0 ? [Math.max(R[0], c(v[1])), R[1], Math.min(R[2], c(v[0])), R[3]] : [Math.max(R[0], c(v[0])), R[1], Math.min(R[2], c(v[1])), R[3]]) : [R[0], Math.max(R[1], c(v[0])), R[2], Math.min(R[3], c(v[1]))]), k = s.up * 1000 / (s.len - s.land); bits.push([within(q.loops, to([-1e4, s.land])), [0, 0, h]], [within(q.loops, to([s.land, 1e5])), s.side ? [-s.side * k, 0, h + s.side * k * c(s.land)] : [0, k, h - k * c(s.land)]]); } // level under the landing, then the slope of the steps
    for (const [loops, plane] of bits) { const xs = [...new Set(loops.flat().map(v => v[0]))].sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i++) for (const p of within(loops, [xs[i], -1e9, xs[i + 1], 1e9])) if (area([p]) > 0.005 && Math.max(...p.map(v => plane[0] * v[0] + plane[1] * v[1] + plane[2])) > 1200) (l.over ??= []).push({ loop: wider(p, xs[i], xs[i + 1]), h: Infinity, p: plane }); } }
}
// A strip with two upright sides, a hand's breadth bigger all round: it has to cover the walls beneath it, too.
const wider = (p, x0, x1) => p.map(([x, z]) => { const same = p.filter(v => v[0] === x).map(v => v[1]), lo = Math.min(...same), hi = Math.max(...same); return [x === x0 ? x - 100 : x === x1 ? x + 100 : x, lo === hi ? z : z === lo ? z - 100 : z === hi ? z + 100 : z]; });
function lower(P) {
  const S = P.S; sunk(P); for (const z of P.zones ?? []) { if (/well|void|lift/.test(z.use)) continue; const l = P.at.get(z.k), head = () => Math.max(0, ...l.wins.filter(w => holds(z.loops, w.at[0] - w.n[0] * 200, w.at[1] - w.n[1] * 200)).map(w => w.head / 1000 + l.y - z.y));
    if (S.traced) { if (S.solid) { const y = S.solid.high(z.loops, z.y, z.h + 0.12, 0.985); if (y < 1e8) z.h = Math.min(z.h, Math.max(2.05, y - 0.22 - z.y)); z.h = Math.min(z.h, Math.max(1.9, S.solid.lid(z.loops, z.y, 130) - 0.14 - z.y)); continue; } /* the walls of a room are as high as its ceiling and a hand's breadth more: under a slope their outer faces come through the roof first */ if (z.use === 'stair') continue; const y = S.roofOver(z.loops, z.y + z.h + 0.12); if (y < 1e8) z.h = Math.min(z.h, Math.max(2.05, head() + 0.06, y - 0.14 - z.y)); continue; }
    if (z.use === 'stair') { const b = box(z.loops), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (P.zones.some(q => q.k === z.k + 1 && q.use === 'stair' && holds(q.loops, c[0], c[1]))) continue; } // goes on up
    const look = () => ceiling(S.tops, l.over ?? [], z.loops, z.y * 1000, z.h * 1000); let c = look(); if (!c) continue; const high = p => Math.max(...p.loops.flat().map(v => p.p[0] * v[0] + p.p[1] * v[1] + p.p[2])), all = c.parts.map(p => [high(p), Math.abs(area(p.loops)), !p.p[0] && !p.p[1]]).sort((a, b) => a[0] - b[0]), sum = all.reduce((a, q) => a + q[1], 0); const wide = all.filter(q => q[1] > sum * 0.03), least = head() * 1000 + 60; let h = (wide.at(-1) ?? all.at(-1))[0], got = 0; for (const q of wide) if (q[2] && q[0] > h - STEP && q[0] >= least) { h = q[0]; break; } for (const q of all) { got += q[1]; if (q[2] && got > sum * 0.55) { h = Math.min(h, Math.max(q[0], least)); break; } if (!q[2] && got > sum * 0.02) break; }
    if (h < z.h * 1000 - 1) { z.h = Math.max(2.05, h / 1000); c = look(); } if (c) z.lid = true;
  } S.solid = null; return P;
}

// record: a house from buildings.json; ops: its openings; known: its line in interiors.json, if there is one.
// -> { kind, guess, entrances: [{ id, floor, at, yaw, garden, assumed }], floors: [{ k, y, h, area, rooms: [id] }], units: [{ id, kind, floors, area, rooms: [id], beds, baths, door, people }],
//      rooms: [{ id, floor, unit, name, area, y, h, at, loops }], doors: [{ id, floor, a, b, kind, at, yaw, w }], stairs: [{ id, from, to, a, b, unit, w, path }], lift, uses: [{ id, kind, at, yaw, room, unit, places, what, table, path, size, on, lie }], lack }
// kind: sleep, sit, cook, wash, work, sell, wait, learn, pray, and free floor to move or play (size: metres of its side). what says more: eat, tv, rest, drink, read (sit) | bathe, toilet, basin, dishes, laundry (wash) | desk, service, stage, bench (work) | till, bar (sell) | queue, service (wait) | dance (move). table: the same number for all who sit together. path: where people stand in line, the first at the counter.
// units come in the order of their floors; street: a window of theirs looks at the street. rooms[].windows: numbers in the list of openings, so that a lit window belongs to a room.
// unit -1 is common ground. Door b -1 is outside. yaw turns +z to where the person looks (or, for a door, from room a into room b). on: the person sits on the piece itself, at its middle; lie: middle of the bed.
export function inside(r, ops = openings(r), known = null) {
  if (r.gone) return null; const L = layout(r, ops, known), { P, W, F } = L, S = P.S; if (!P.zones?.length) return { kind: P.kind, entrances: [], floors: [], units: [], rooms: [], doors: [], stairs: [], lift: null, uses: [], lack: ['no floor'] };
  const f = v => Math.round(v * 1000) / 1000, pt = (x, z, y) => { const q = S.house(x, z); return [f(q[0]), f(y), f(q[1])]; }, o0 = S.house(0, 0), yaw = n => { const q = S.house(n[0] * 1000, n[1] * 1000); return f(Math.atan2(q[0] - o0[0], q[1] - o0[1])); }, floor = k => P.at.get(k), live = P.zones.filter(z => !/stair|well|lift|void/.test(z.use) && W.get(z.id)?.segs.length);
  const rooms = live.map(z => { const b = W.get(z.id), c = middle(b.loops); return { id: z.id, floor: z.k, unit: z.home, name: z.name, area: f(b.area), y: f(z.y), h: f(z.h), at: pt(c[0], c[1], z.y), loops: b.loops.map(p => p.map(q => S.house(q[0], q[1]).map(f))), windows: [...new Set(z.wins.filter(w => w.i !== undefined).map(w => w.i))], street: z.front > 0.3, ...(P.homes[z.home]?.trade ? { trade: P.homes[z.home].trade } : {}) }; });
  const doors = P.doors.map(d => { const m = [(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2], n = through(P, W, d); return { id: d.id, floor: d.k, a: d.a, b: d.b, kind: d.kind, at: pt(m[0], m[1], d.y ?? Math.max(P.zones[d.a]?.y ?? floor(d.k).y, P.zones[d.b]?.y ?? -1e9)), yaw: yaw(n), w: f(d.w / 1000), ...(d.shop ? { shop: true } : {}), ...(d.assumed ? { assumed: true } : {}), ...(d.garden ? { garden: true } : {}) }; });
  const uses = F.uses.map(u => ({ id: u.id, kind: u.kind, at: pt(u.at[0], u.at[1], P.zones[u.room].y), yaw: yaw(u.n), room: u.room, unit: u.unit, places: u.places, with: u.piece, ...(u.what ?? WHAT[u.piece] ? { what: u.what ?? WHAT[u.piece] } : {}), ...(u.table ? { table: u.table } : {}), ...(u.size ? { size: u.size / 1000 } : {}), ...(u.path ? { path: u.path.map(p => pt(p[0], p[1], P.zones[u.room].y)) } : {}), ...(u.on ? { on: true } : {}), ...(u.lie ? { lie: pt(u.lie[0], u.lie[1], P.zones[u.room].y) } : {}) })), front = h => doors.find(d => (d.kind === 'front' || d.kind === 'street') && [d.a, d.b].some(i => i >= 0 && P.zones[i].home === h.id));
  return { kind: P.kind, guess: P.F.guess, year: P.F.year, entrances: doors.filter(d => d.b < 0).map(d => ({ id: d.id, floor: d.floor, room: d.a, at: d.at, yaw: d.yaw, garden: !!d.garden, assumed: !!d.assumed })), floors: S.levels.map(l => ({ k: l.k, y: f(l.y), h: f(l.h), area: f(l.m2), rooms: rooms.filter(q => q.floor === l.k).map(q => q.id) })),
    units: P.homes.map(h => ({ id: h.id, kind: h.kind, floors: h.floors, area: f(h.area), rooms: rooms.filter(q => q.unit === h.id).map(q => q.id), beds: h.beds ?? 0, baths: h.baths ?? 0, sleeps: uses.filter(u => u.unit === h.id && u.kind === 'sleep').reduce((s, u) => s + u.places, 0), people: h.kind === 'home' || h.kind === 'guest' ? P.tastes[h.id].people : 0, door: front(h)?.id ?? null, street: rooms.some(q => q.unit === h.id && q.street), ...(h.trade ? { trade: h.trade } : {}) })).sort((a, b) => Math.min(...a.floors) - Math.min(...b.floors) || a.id - b.id),
    rooms, doors, steps: P.zones.filter(z => z.step).map(z => { const s = z.step, c = v => (s.side ? [s.at - s.side * v, s.c] : [s.c, s.at + v]); return { room: z.id, floor: z.k, n: s.n, w: f((s.u[1] - s.u[0]) / 1000), path: [pt(...c(0), s.sill), pt(...c(s.land), s.sill), pt(...c(s.len), z.y)] }; }), stairs: P.stairs.map(s => ({ id: s.id, from: s.from, to: s.to, a: s.a, b: s.b, unit: s.owner, w: f(s.w / 1000), steps: s.n, path: s.path.map(p => pt(p[0], p[2], p[1])) })), lift: P.lift ? { floors: P.lift.levels, at: pt((P.lift.rect[0] + P.lift.rect[2]) / 2, (P.lift.rect[1] + P.lift.rect[3]) / 2, 0) } : null, uses, lack: P.lack };
}
const WHAT = { tub: 'bathe', shower: 'bathe', toilet: 'toilet', basin: 'basin', vanity: 'basin', sink: 'dishes', kitchenette: 'dishes', washer: 'laundry', dryer: 'laundry', desk: 'desk', bench: 'bench' };
export const toWorld = (r, [u, y, v]) => { const c = Math.cos(r.a), s = Math.sin(r.a); return [r.o[0] + u * c + v * s, y + r.y, r.o[1] - u * s + v * c]; };
function middle(loops) { let a = 0, x = 0, z = 0; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j][0] * p[i][1] - p[i][0] * p[j][1]; a += c; x += (p[j][0] + p[i][0]) * c; z += (p[j][1] + p[i][1]) * c; } return [x / (3 * a), z / (3 * a)]; }
// The way a door leads out of its first room.
function through(P, W, d) { const s = W.get(d.a)?.segs.find(q => q.doors.some(x => x.door === d)); if (s) return [-s.n[0], -s.n[1]]; const x = d.q[0] - d.p[0], z = d.q[1] - d.p[1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; }
