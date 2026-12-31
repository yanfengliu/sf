// Works out who is where in a house, away from the main thread: it plans the house as the helpers of the rooms do (../../interiors/worker.js), looks up who lives there (days.js) and gives everybody their places (places.js, link.js).
//   { i, r, known, key, sheet, day, cast, number } → { i, day, cast: that number, planned, people, stays, clips, ons, guests, rooms, homes, shops, spare, left }       people: null if the house has no rooms or nothing fits; cast: homes for a film, see settle() in link.js
//   planned: false if the files know nobody in that house. It is not planned then, which takes 30 milliseconds and in a big block many seconds
//   people   [{ p, look, tall, age, sex, guest, home, mate, first, n }]       their stays are lines first … first + n - 1 of `stays`, FIELDS numbers each, in the order of the day (stays.js reads them)
//   rooms    [{ id, home, name, y, h, wins: [{ x, y, z, n: the way out, half, high: half the width and height, side, i, cover }], doors: [{ x, z, to }] }], all in the world
//   { drop: i }      house i is no longer wanted: if its turn has not come yet, it is answered without having been planned. Nothing of a house is kept here once it is answered
import { openings } from '../../buildings/openings.js'; import { marker } from '../../regions.js'; import { layout } from '../../interiors/inside.js'; import { vast } from '../../interiors/facts.js'; import { misfit, unseen } from '../../interiors/cell.js'; import { unpack } from '../../pack.js';
import { opened } from './days.js'; import { placesOf } from './places.js'; import { shopsOf } from './shops.js'; import { laid } from './tables.js'; import { settle, shape } from './link.js'; import { Shelf } from './shelf.js'; import { pack } from './stays.js';

const { max } = Math, marks = marker(), line = []; let busy = false;
// Who is at home on that sheet (home), and who sits in its restaurants (out). No file: nobody.
const READ = { home: opened, out: laid }, shelf = new Shelf((what, day, sheet) => fetch(`/world/life/${what}/${day}/${sheet}.bin`).then(r => (r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.arrayBuffer() : null)).then(async b => (b ? READ[what](await unpack(b)) : null)));

function link(L, Q, families, out, day, cast) {
  const S = settle(Q, families, day, cast, out), { P } = L, rooms = [], c = Math.cos(P.r.a), s = Math.sin(P.r.a), world = p => { const [u, v] = P.S.house(p[0], p[1]); return [P.r.o[0] + u * c + v * s, P.r.o[1] - u * s + v * c]; };
  for (const z of Q.rooms.values()) {
    const wins = [], doors = []; for (const g of z.w.segs) {
      const at = (u, d = 0) => world([g.a[0] + g.t[0] * u + g.n[0] * d, g.a[1] + g.t[1] * u + g.n[1] * d]), o = at(0), out = at(0, -1000), n = [out[0] - o[0], out[1] - o[1]];
      for (const w of g.wins) { if (w.win?.shaft !== undefined) continue; const [x, y] = at((w.s0 + w.s1) / 2); wins.push({ x, z: y, y: P.r.y + z.y + (w.sill + w.head) / 2000, n, half: (w.s1 - w.s0) / 2000, high: (w.head - w.sill) / 2000, side: w.win?.side ?? 0, i: w.win?.i ?? -1, cover: w.win?.cover ?? 0 }); if (z.shop && w.win?.cover > 3) wins.pop(); /* slats, a shutter, paper: nobody sees in */ }
      for (const d of g.doors) { const [x, y] = at((d.s0 + d.s1) / 2); doors.push({ x, z: y, to: d.door ? (d.door.a === z.id ? d.door.b : d.door.a) : -1 }); }
    } rooms.push({ id: z.id, home: z.home, name: z.name, y: P.r.y + z.y, h: z.h, wins, doors });
  } return { ...pack(S, shape), rooms, homes: S.homes.map(h => h.id).filter(h => !Q.shops.some(s => s.id === h)), shops: Q.shops.map(s => s.id), spare: S.spare, left: S.left.length };
}

// One house after the other, and between two of them whatever else has arrived is read, so that a house one has left behind meanwhile costs nothing.
onmessage = ({ data: d }) => { if (d.drop !== undefined) { for (const q of line) if (q.i === d.drop) q.dropped = true; return; } line.push(d); if (!busy) work(); };
async function work() { busy = true; while (line.length) { await new Promise(ok => setTimeout(ok)); const k = line.findIndex(q => q.cast?.length); await answer(line.splice(max(0, k), 1)[0]); /* what a film waits for goes first */ } busy = false; }
async function answer(d) {
  const mark = await marks; let out = { planned: false, people: null, rooms: [], homes: [], shops: [], spare: [], left: 0 };
  if (!d.dropped) try {
    const r = mark(d.r), of = async what => (await shelf.get(what, d.day, d.sheet))?.houses.get(d.key) ?? [], cast = d.cast ?? [], here = await of('home'), sat = here.length || cast.length ? null : await of('out');
    if ((here.length || cast.length || sat.length) && !r.gone && !vast(r)) { const ops = openings(r), L = layout(r, ops, d.known); if (L.P.zones?.length && !misfit(unseen(L, ops))) { const Q = shopsOf(L, placesOf(L)); out = link(L, Q, here, Q.shops.length ? sat ?? await of('out') : [], d.day, cast); } out.planned = true; }
  } catch (e) { out.error = String(e?.stack || e); } postMessage({ i: d.i, day: d.day, cast: d.number ?? 0, ...out }, out.stays ? [out.stays.buffer] : []);
}
