// Who sits in the restaurants, cafés and bars of one map sheet on one day, and who looks round in its shops: public/world/life/out/<day>/<sheet>.bin, written by tools/life/athome.mjs --out from the day that has happened (eaters() in src/life/indoors.js), read by the page.
//   const D = laid(items)              items: the unpacked file      D.houses: Map from place() of a house (../../interiors/stock.js) → [{ x, z, food, parties: [{ from, until, does, people: [{ p, look, tall, age, sex }] }] }], as serve() in shops.js takes them; x, z: the door in the world, food: FOOD, seconds after four in the morning
//   items(D)                           the other way round, for the writer; D: { day, seed, build, bodies: [[name, sex, age], …], sheet, houses }: people have only body, the number of theirs
// Times are whole minutes. Who exactly somebody is does not stand in here, only what they look like: p is a number nobody of the city has.
// Numbers go through the coder of squeeze.js: rounds() is the same for counting, writing and reading.
import { Count, Read, Tables, Write } from '../squeeze.js'; import { tallOf } from '../bodies.js'; import { boxOf } from '../../sheets.js';
export const FOOD = ['restaurant', 'cafe', 'bakery', 'bar', 'other', 'wares'], DOES = ['eat', 'coffee', 'drinks', 'tables', 'counter', 'look']; // tables, counter: they work there; wares, look: a shop without tables
const MIN = 60, F = { SIZE: 0, X: 1, Z: 2, SHOPS: 3, FOOD: 4, DX: 5, DZ: 6, PARTIES: 7, GAP: 8, DOES: 9, LONG: 10, MANY: 11, BODY: 12 }, part = t => Math.min(11, Math.floor(t / 120));

// L: [{ x, z: quarters of a metre from the corner of the sheet, shops: [{ dx, dz: quarters of a metre from there, food, parties: [{ from, until, does, people: [body, …] }] }] }]
export function rounds(io, L, size) {
  const n = io.num(F.SIZE, 0, L.length); for (let i = 0; i < n; i++) {
    const h = L[i] ??= { shops: [] }; h.x = io.pick(size[0], h.x); h.z = io.pick(size[1], h.z); const m = io.num(F.SHOPS, 0, h.shops.length); for (let j = 0; j < m; j++) {
      const s = h.shops[j] ??= { parties: [] }, food = s.food = io.sym(F.FOOD, 0, s.food); s.dx = io.num(F.DX, 0, s.dx); s.dz = io.num(F.DZ, 0, s.dz); const k = io.num(F.PARTIES, food, s.parties.length); let t = 0;
      for (let q = 0; q < k; q++) { const g = s.parties[q] ??= { people: [] }; t = g.from = t + io.num(F.GAP, food * 12 + part(t), g.from - t); const d = g.does = io.sym(F.DOES, food * 12 + part(t), g.does); g.until = t + io.num(F.LONG, food * 6 + d, g.until - t); const many = io.sym(F.MANY, food * 6 + d, g.people.length); for (let w = 0; w < many; w++) g.people[w] = io.sym(F.BODY, d === 3 || d === 4 ? 0 : w ? 2 : 1, g.people[w]); }
    }
  } return L;
}
const sizeOf = sheet => { const [a, b, c, d] = boxOf(sheet); return [(c - a) * 4 + 1, (d - b) * 4 + 1]; };

export function items(D) {
  const [x0, z0] = boxOf(D.sheet), L = [...D.houses].map(([key, shops]) => { const [x, z] = key.split(',').map(Number); return { x: x - x0 * 4, z: z - z0 * 4, shops: shops.map(s => ({ dx: Math.round(s.x * 4) - x, dz: Math.round(s.z * 4) - z, food: Math.max(0, FOOD.indexOf(s.food)), parties: s.parties.map(g => ({ from: Math.ceil(g.from / MIN), until: Math.min(1440, Math.floor(g.until / MIN)), does: DOES.indexOf(g.does), people: g.people.map(x => x.body) })).filter(g => g.until > g.from && g.people.length).sort((a, b) => a.from - b.from || a.until - b.until) })) }; }).sort((a, b) => a.x - b.x || a.z - b.z);
  const size = sizeOf(D.sheet), count = new Count(); rounds(count, L, size); const T = Tables.of(count), w = new Write(T); rounds(w, L, size); return { items: [{ day: D.day, seed: D.seed, build: D.build, bodies: D.bodies, sheet: D.sheet, data: { b: w.done(), ...T.data() } }], cost: count.cost().map(([f, b, c]) => [Object.keys(F).find(k => F[k] === f), Math.round(b), c]) };
}

export function laid([q]) {
  const D = q.data, T = Tables.open(D), [x0, z0] = boxOf(q.sheet), houses = new Map(); let p = 2e6; for (const h of rounds(new Read(D.b.array ?? D.b, T), [], sizeOf(q.sheet))) { const x = h.x + x0 * 4, z = h.z + z0 * 4; houses.set(`${x},${z}`, h.shops.map(s => ({ x: (x + s.dx) / 4, z: (z + s.dz) / 4, food: FOOD[s.food], parties: s.parties.map(g => ({ from: g.from * MIN, until: g.until * MIN, does: DOES[g.does], people: g.people.map(b => { const [look, sex, age] = q.bodies[b], id = p++; return { p: id, look, sex, age, tall: tallOf(q.build, q.seed, id, b, 0, age) }; }) })) }))); }
  return { day: q.day, seed: q.seed, sheet: q.sheet, houses };
}
