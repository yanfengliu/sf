// Works out who is where in a house, away from the main thread: it plans the house as the helpers of the rooms do (../../interiors/worker.js), looks up who lives there (days.js) and gives everybody their places (places.js, link.js).
//   { i, r, known, key, sheet, day, cast, number } → { i, day, cast: that number, people, stays, clips, ons, guests, rooms, homes, shops, spare, left }       people: null if the house has no rooms or nothing fits; cast: homes for a film, see settle() in link.js
//   people   [{ p, look, tall, age, sex, guest, home, mate, first, n }]       their stays are lines first … first + n - 1 of `stays`, FIELDS numbers each, in the order of the day (stays.js reads them)
//   rooms    [{ id, home, name, y, h, wins: [{ x, y, z, n: the way out, half, high: half the width and height, side, i, cover }], doors: [{ x, z, to }] }], all in the world
//   { i, way: [from, to], ask } → { ask, way: corners [[x, height, z], …] in the world or null }: the way on foot from one place of house i to another, through the doors and over the stairs. { drop: i }: forget the house
import { openings } from '../../buildings/openings.js'; import { marker } from '../../regions.js'; import { layout } from '../../interiors/inside.js'; import { vast } from '../../interiors/facts.js'; import { misfit, unseen } from '../../interiors/cell.js'; import { Ways, ways } from '../../interiors/ways.js'; import { unpack } from '../../pack.js';
import { opened } from './days.js'; import { placesOf } from './places.js'; import { shopsOf } from './shops.js'; import { laid } from './tables.js'; import { settle, shape } from './link.js'; import { pack } from './stays.js';

const marks = marker(), files = new Map(), houses = new Map();
// Who is at home on that sheet (home), and who sits in its restaurants (out). No file: nobody.
const READ = { home: opened, out: laid }, told = (what, day, sheet) => { const k = what + '/' + day + '/' + sheet; if (!files.has(k)) files.set(k, fetch(`/world/life/${k}.bin`).then(r => (r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.arrayBuffer() : null)).then(async b => (b ? READ[what](await unpack(b)) : null)).catch(e => { console.error('[sf] people at home', k, e.message); return null; })); return files.get(k); };

function link(L, Q, families, out, day, cast) {
  const S = settle(Q, families, day, cast, out), { P } = L, rooms = [], c = Math.cos(P.r.a), s = Math.sin(P.r.a), world = p => { const [u, v] = P.S.house(p[0], p[1]); return [P.r.o[0] + u * c + v * s, P.r.o[1] - u * s + v * c]; };
  for (const z of Q.rooms.values()) {
    const wins = [], doors = []; for (const g of z.w.segs) {
      const at = (u, d = 0) => world([g.a[0] + g.t[0] * u + g.n[0] * d, g.a[1] + g.t[1] * u + g.n[1] * d]), o = at(0), out = at(0, -1000), n = [out[0] - o[0], out[1] - o[1]];
      for (const w of g.wins) { if (w.win?.shaft !== undefined) continue; const [x, y] = at((w.s0 + w.s1) / 2); wins.push({ x, z: y, y: P.r.y + z.y + (w.sill + w.head) / 2000, n, half: (w.s1 - w.s0) / 2000, high: (w.head - w.sill) / 2000, side: w.win?.side ?? 0, i: w.win?.i ?? -1, cover: w.win?.cover ?? 0 }); if (z.shop && w.win?.cover > 3) wins.pop(); /* slats, a shutter, paper: nobody sees in */ }
      for (const d of g.doors) { const [x, y] = at((d.s0 + d.s1) / 2); doors.push({ x, z: y, to: d.door ? (d.door.a === z.id ? d.door.b : d.door.a) : -1 }); }
    } rooms.push({ id: z.id, home: z.home, name: z.name, y: P.r.y + z.y, h: z.h, wins, doors });
  } return { Q, out: { ...pack(S, shape), rooms, homes: S.homes.map(h => h.id).filter(h => !Q.shops.some(s => s.id === h)), shops: Q.shops.map(s => s.id), spare: S.spare, left: S.left.length } };
}

function way(h, [from, to]) {
  const W = h.W ??= new Ways(ways(h.L)), [a, b] = [h.Q.list[from], h.Q.list[to]], y = h.L.P.r.y, feet = q => h.L.P.zones[q.room].y, l = W.route(a.foot[0] / 1000, a.foot[1] / 1000, feet(a), b.foot[0] / 1000, b.foot[1] / 1000, feet(b));
  return l?.map(q => { const [x, z] = W.toWorld(q[0], q[1]); return [x, y + (W.floor(q[0], q[1], q[2] ?? feet(a))?.y ?? q[2] ?? feet(a)), z]; }) ?? null;
}

onmessage = async ({ data: d }) => {
  if (d.drop !== undefined) { houses.delete(d.drop); return; }
  if (d.way) { let l = null; try { const h = houses.get(d.i); if (h) l = way(h, d.way); } catch (e) { console.error('[sf] way at home', d.i, e.message); } postMessage({ ask: d.ask, way: l }); return; }
  const mark = await marks; let out = { people: null, rooms: [], homes: [], shops: [], spare: [], left: 0 };
  try {
    const r = mark(d.r); if (!r.gone && !vast(r)) { const ops = openings(r), L = layout(r, ops, d.known); if (L.P.zones?.length && !misfit(unseen(L, ops))) { const Q = shopsOf(L, placesOf(L)), [D, E] = await Promise.all([told('home', d.day, d.sheet), Q.shops.length ? told('out', d.day, d.sheet) : null]), q = link(L, Q, D?.houses.get(d.key) ?? [], E?.houses.get(d.key) ?? [], d.day, d.cast ?? []); houses.set(d.i, { L, Q: q.Q }); out = q.out; } }
  } catch (e) { out.error = String(e?.stack || e); } postMessage({ i: d.i, day: d.day, cast: d.number ?? 0, ...out }, out.stays ? [out.stays.buffer] : []);
};
