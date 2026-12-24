// The inside of a house as a pure function of its record: floors, homes, rooms, doors, stairs, beds and every place where somebody can do something. No three.js, no clock, no chance beyond the house's own seed.
// Answers are in the house's own axes in metres: [u, y, v]; toWorld turns them into world coordinates. A private plan is a best guess from size, year, use and windows, never a copy of a real home.
import { openings } from './openings.js';
import { planOf } from './plan.js';
import { nameRooms } from './rooms.js';
import { roomsOf } from './walls.js';
import { furnish } from './furnish.js';

// Everything that belongs to one house, in the millimetres of its plan. The geometry is built from this.
export function layout(r, ops = openings(r), known = null) { const P = nameRooms(planOf(r, ops, known)), W = roomsOf(P), F = furnish(P, W); return { P, W, F }; }

// record: a house from buildings.json; ops: its openings; known: its line in interiors.json, if there is one.
// -> { kind, guess, entrances: [{ id, floor, at, yaw, garden, assumed }], floors: [{ k, y, h, area, rooms: [id] }], units: [{ id, kind, floors, area, rooms: [id], beds, baths, door, people }],
//      rooms: [{ id, floor, unit, name, area, y, h, at, loops }], doors: [{ id, floor, a, b, kind, at, yaw, w }], stairs: [{ id, from, to, a, b, unit, w, path }], lift, uses: [{ id, kind, at, yaw, room, unit, places, on, lie }], lack }
// unit -1 is common ground. Door b -1 is outside. yaw turns +z to where the person looks (or, for a door, from room a into room b). on: the person sits on the piece itself, at its middle; lie: middle of the bed.
export function inside(r, ops = openings(r), known = null) {
  if (r.gone) return null; const L = layout(r, ops, known), { P, W, F } = L, S = P.S; if (!P.zones?.length) return { kind: P.kind, entrances: [], floors: [], units: [], rooms: [], doors: [], stairs: [], lift: null, uses: [], lack: ['no floor'] };
  const f = v => Math.round(v * 1000) / 1000, pt = (x, z, y) => { const q = S.house(x, z); return [f(q[0]), f(y), f(q[1])]; }, o0 = S.house(0, 0), yaw = n => { const q = S.house(n[0] * 1000, n[1] * 1000); return f(Math.atan2(q[0] - o0[0], q[1] - o0[1])); }, floor = k => P.at.get(k), live = P.zones.filter(z => !/stair|well|lift|void/.test(z.use) && W.get(z.id)?.segs.length);
  const rooms = live.map(z => { const b = W.get(z.id), l = floor(z.k), c = middle(b.loops); return { id: z.id, floor: z.k, unit: z.home, name: z.name, area: f(b.area), y: f(z.y), h: f(l.h), at: pt(c[0], c[1], z.y), loops: b.loops.map(p => p.map(q => S.house(q[0], q[1]).map(f))), ...(z.trade ? { trade: z.trade } : {}) }; });
  const doors = P.doors.map(d => { const m = [(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2], n = through(P, W, d); return { id: d.id, floor: d.k, a: d.a, b: d.b, kind: d.kind, at: pt(m[0], m[1], floor(d.k).y), yaw: yaw(n), w: f(d.w / 1000), ...(d.assumed ? { assumed: true } : {}), ...(d.garden ? { garden: true } : {}) }; });
  const uses = F.uses.map(u => ({ id: u.id, kind: u.kind, at: pt(u.at[0], u.at[1], P.zones[u.room].y), yaw: yaw(u.n), room: u.room, unit: u.unit, places: u.places, with: u.piece, ...(u.on ? { on: true } : {}), ...(u.lie ? { lie: pt(u.lie[0], u.lie[1], P.zones[u.room].y) } : {}) })), front = h => doors.find(d => (d.kind === 'front' || d.kind === 'street') && [d.a, d.b].some(i => i >= 0 && P.zones[i].home === h.id));
  return { kind: P.kind, guess: P.F.guess, year: P.F.year, entrances: doors.filter(d => d.b < 0).map(d => ({ id: d.id, floor: d.floor, room: d.a, at: d.at, yaw: d.yaw, garden: !!d.garden, assumed: !!d.assumed })), floors: S.levels.map(l => ({ k: l.k, y: f(l.y), h: f(l.h), area: f(l.m2), rooms: rooms.filter(q => q.floor === l.k).map(q => q.id) })),
    units: P.homes.map(h => ({ id: h.id, kind: h.kind, floors: h.floors, area: f(h.area), rooms: rooms.filter(q => q.unit === h.id).map(q => q.id), beds: h.beds ?? 0, baths: h.baths ?? 0, sleeps: uses.filter(u => u.unit === h.id && u.kind === 'sleep').reduce((s, u) => s + u.places, 0), people: h.kind === 'home' || h.kind === 'guest' ? P.tastes[h.id].people : 0, door: front(h)?.id ?? null })),
    rooms, doors, stairs: P.stairs.map(s => ({ id: s.id, from: s.from, to: s.to, a: s.a, b: s.b, unit: s.owner, w: f(s.w / 1000), steps: s.n, path: s.path.map(p => pt(p[0], p[2], p[1])) })), lift: P.lift ? { floors: P.lift.levels, at: pt((P.lift.rect[0] + P.lift.rect[2]) / 2, (P.lift.rect[1] + P.lift.rect[3]) / 2, 0) } : null, uses, lack: P.lack };
}
export const toWorld = (r, [u, y, v]) => { const c = Math.cos(r.a), s = Math.sin(r.a); return [r.o[0] + u * c + v * s, y + (r.y0 ?? 0), r.o[1] - u * s + v * c]; };
function middle(loops) { let a = 0, x = 0, z = 0; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j][0] * p[i][1] - p[i][0] * p[j][1]; a += c; x += (p[j][0] + p[i][0]) * c; z += (p[j][1] + p[i][1]) * c; } return [x / (3 * a), z / (3 * a)]; }
// The way a door leads out of its first room.
function through(P, W, d) { const s = W.get(d.a)?.segs.find(q => q.doors.some(x => x.door === d)); if (s) return [-s.n[0], -s.n[1]]; const x = d.q[0] - d.p[0], z = d.q[1] - d.p[1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; }
