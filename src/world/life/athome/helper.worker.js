// Works out who is where in a house, away from the main thread: it plans the house as the helpers of the rooms do (../../interiors/worker.js), looks up who lives there (days.js) and gives everybody their places (places.js, link.js).
//   { i, job, r, known, key, sheet, day, cast, number } → { i, job, day, cast: that number, planned, people, stays, clips, ons, guests, rooms, homes, shops, spare, left }       people: null if the house has no rooms or nothing fits; cast: homes for a film, see settle() in link.js
//   job      a number of its own for everything the page asks. The answer carries it, so that nothing old is taken for the answer to something new
//   planned: false if the files know nobody in that house. It is not planned then, which takes 30 milliseconds and in a big block many seconds
//   people   [{ p, look, tall, age, sex, guest, home, mate, first, n }]       their stays are lines first … first + n - 1 of `stays`, FIELDS numbers each, in the order of the day (stays.js reads them)
//   rooms    [{ id, home, name, y, h, wins: [{ x, y, z, n: the way out, half, high: half the width and height, side, i, cover }], doors: [{ x, z, to }] }], all in the world
//   { drop: i }      house i is no longer wanted: if its turn has not come yet, all it gets is { i, job, dropped: true }. Nothing of a house is kept here once it is answered
//   { i, job, failed: why }       a file of that house has not come, for want of the network or within WAIT milliseconds: the page asks again later. A file that does not exist is no failure: then nobody is known to live on that sheet
import { openings } from '../../buildings/openings.js'; import { marker } from '../../regions.js'; import { layout } from '../../interiors/inside.js'; import { vast } from '../../interiors/facts.js'; import { misfit, unseen } from '../../interiors/cell.js'; import { unpack } from '../../pack.js';
import { opened } from './days.js'; import { placesOf } from './places.js'; import { shopsOf } from './shops.js'; import { laid } from './tables.js'; import { settle, shape } from './link.js'; import { Shelf } from './shelf.js'; import { pack } from './stays.js';

const marks = marker(), line = [], WAIT = 30000; let busy = false, wake = null;
// Who is at home on that sheet (home), and who sits in its restaurants (out). No file: nobody.
const READ = { home: opened, out: laid }, shelf = new Shelf(async (what, day, sheet) => { const r = await fetch(`/world/life/${what}/${day}/${sheet}.bin`, { signal: AbortSignal.timeout(WAIT) }); if (r.status > 499 || r.status === 408 || r.status === 429) throw new Error('answer ' + r.status); return r.ok && !/html/.test(r.headers.get('content-type') || '') ? READ[what](await unpack(await r.arrayBuffer())) : null; });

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

// The files of everybody who waits are fetched side by side, and a house is begun as soon as its own are there: one that hangs holds up nobody else. The houses themselves come one after the other, and between two of them whatever else has arrived is read, so that a house one has left behind meanwhile costs nothing.
onmessage = ({ data: d }) => {
  if (d.drop !== undefined) { for (const q of line) if (q.i === d.drop) q.dropped = true; } else { line.push(d); Promise.all(['home', 'out'].map(what => shelf.get(what, d.day, d.sheet))).then(l => { d.files = l; }, e => { d.failed = String(e?.message || e); }).then(() => wake?.()); }
  wake?.(); if (!busy) work();
};
async function work() {
  busy = true; while (line.length) {
    await new Promise(ok => setTimeout(ok)); const can = line.filter(q => q.dropped || q.files || q.failed); if (!can.length) { await new Promise(ok => { wake = ok; }); wake = null; continue; }
    const q = can.find(q => q.dropped) ?? can.find(q => q.cast?.length) /* what a film waits for goes first */ ?? can[0]; line.splice(line.indexOf(q), 1); await answer(q);
  } busy = false;
}
async function answer(d) {
  const { i, job } = d; if (d.dropped || d.failed) { postMessage({ i, job, dropped: !!d.dropped, failed: d.dropped ? null : d.failed }); return; } const mark = await marks; let out = { planned: false, people: null, rooms: [], homes: [], shops: [], spare: [], left: 0 };
  try {
    const r = mark(d.r), [here, sat] = d.files.map(D => D?.houses.get(d.key) ?? []), cast = d.cast ?? [];
    if ((here.length || cast.length || sat.length) && !r.gone && !vast(r)) { const ops = openings(r), L = layout(r, ops, d.known); if (L.P.zones?.length && !misfit(unseen(L, ops))) { const Q = shopsOf(L, placesOf(L)); out = link(L, Q, here, Q.shops.length ? sat : [], d.day, cast); } out.planned = true; }
  } catch (e) { out.error = String(e?.stack || e); } postMessage({ i, job, day: d.day, cast: d.number ?? 0, ...out }, out.stays ? [out.stays.buffer] : []);
}
