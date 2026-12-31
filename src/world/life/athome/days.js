// Who is at home when and what they do there, for the houses of one map sheet on one day: public/world/life/home/<day>/<sheet>.bin, written by tools/life/athome.mjs --write from the day that has happened (src/life/indoors.js), read by the page.
//   const D = await opened(items)      items: the unpacked file      D.houses: Map from place() of a house (../../interiors/stock.js) → [{ people: [{ p, body, tall, age, sex, mate, guest, kin, stays: [[from, until, DO, group], …] }] }], as settle() in link.js takes them, seconds after four in the morning
//   items(D)                           the other way round, for the writer; D: { day, seed, build, bodies, sheet, houses }      build: how tall which body may be (../bodies.js), bodies: their names in the order of their numbers; look: the name of the body somebody has
// Times are whole minutes. Whoever leaves does so a little earlier, whoever comes home a little later than in the simulation, so that nobody is in two places.
// Numbers go through the coder of squeeze.js: home() is the same for counting, writing and reading.
import { Count, Read, Tables, Write } from '../squeeze.js'; import { tallOf } from '../bodies.js'; import { boxOf } from '../../sheets.js'; import { DO } from './doing.js';
const MIN = 60, F = { SIZE: 0, X: 1, Z: 2, HOMES: 3, MANY: 4, WHO: 5, AGE: 6, SEX: 7, BODY: 8, SMALL: 9, MATE: 10, KIND: 11, STAYS: 12, GAP: 13, DOES: 14, LONG: 15, GROUP: 16 };
const PART = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 4, 4, 4, 4, 5, 5, 6, 6, 6, 6, 6], classOf = age => age < 7 ? 0 : age < 13 ? 1 : age < 20 ? 2 : age < 32 ? 3 : age < 45 ? 4 : age < 60 ? 5 : age < 75 ? 6 : 7;

// L: [{ x, z: quarters of a metre from the corner of the sheet, families: [{ people: [{ p, age, sex, body, small, mate, kind, stays: [[from, until, do, group], …] }] }] }]; small: shorter than others of that age, kind: 1 a guest, 2 one of the family
export function home(io, L, size) {
  const n = io.num(F.SIZE, 0, L.length); let last = 0;
  for (let i = 0; i < n; i++) {
    const h = L[i] ??= { families: [] }; h.x = io.pick(size[0], h.x); h.z = io.pick(size[1], h.z); const m = io.num(F.HOMES, 0, h.families.length);
    for (let j = 0; j < m; j++) {
      const f = h.families[j] ??= { people: [] }, k = io.sym(F.MANY, 0, f.people.length); let kind = 2;
      for (let w = 0; w < k; w++) {
        const x = f.people[w] ??= { stays: [] }; kind = x.kind = io.sym(F.KIND, kind * 2 + (w ? 1 : 0), x.kind); const p = x.p = last + io.num(F.WHO, kind === 1 ? 2 : w ? 1 : 0, x.p - last); if (kind !== 1) last = p;
        x.sex = io.sym(F.SEX, w ? f.people[w - 1].sex : 0, x.sex); x.age = io.sym(F.AGE, w ? 1 + classOf(f.people[w - 1].age) : 0, x.age); x.body = io.sym(F.BODY, classOf(x.age) * 2 + x.sex - 1, x.body); x.small = io.sym(F.SMALL, 0, x.small); x.mate = io.sym(F.MATE, Math.min(3, w), x.mate + 1) - 1;
        const s = io.num(F.STAYS, kind === 1 ? 1 : 0, x.stays.length); let t = 0, was = -1; for (let q = 0; q < s; q++) { const e = x.stays[q] ??= [0, 0, 0, 0], a = e[0] = t + io.num(F.GAP, q ? was + 1 : 0, e[0] - t), d = e[2] = io.sym(F.DOES, (was + 1) * 8 + PART[Math.min(23, Math.floor(a / 60))], e[2]); t = e[1] = a + io.num(F.LONG, d * 2 + (a > 960 ? 1 : 0), e[1] - a); e[3] = d === DO.watch ? io.sym(F.GROUP, 0, e[3]) : 0; was = d; }
      }
    }
  } return L;
}
const sizeOf = sheet => { const [a, b, c, d] = boxOf(sheet); return [(c - a) * 4 + 1, (d - b) * 4 + 1]; };

export function items(D) {
  const [x0, z0] = boxOf(D.sheet), L = [...D.houses].map(([key, families]) => { const [x, z] = key.split(',').map(Number); return { x: x - x0 * 4, z: z - z0 * 4, families: families.map(f => ({ people: f.people.map(x => ({ p: x.p, age: x.age, sex: x.sex, body: x.body, small: x.small ? 1 : 0, mate: x.mate, kind: x.guest ? 1 : x.kin ? 2 : 0, stays: whole(x.stays) })) })) }; }).sort((a, b) => a.families[0].people[0].p - b.families[0].people[0].p);
  const size = sizeOf(D.sheet), count = new Count(); home(count, L, size); const T = Tables.of(count), w = new Write(T); home(w, L, size); return { items: [{ day: D.day, seed: D.seed, build: D.build, bodies: D.bodies, sheet: D.sheet, data: { b: w.done(), ...T.data() } }], cost: count.cost().map(([f, b, c]) => [Object.keys(F).find(k => F[k] === f), Math.round(b), c]) };
}
// To whole minutes: what follows at once stays joined, an end before a gap goes down, a beginning after one goes up.
function whole(stays) { const out = []; stays.forEach(([a, b, d, g], i) => { const joined = i && a - stays[i - 1][1] < 2, on = stays[i + 1] && stays[i + 1][0] - b < 2, from = joined ? Math.round(a / MIN) : Math.ceil(a / MIN), until = Math.min(1440, on ? Math.round(b / MIN) : Math.floor(b / MIN)); if (until > from) out.push([from, until, d, g]); }); return out; }

export function opened([q]) {
  const D = q.data, T = Tables.open(D), [x0, z0] = boxOf(q.sheet), houses = new Map(); for (const h of home(new Read(D.b.array ?? D.b, T), [], sizeOf(q.sheet))) houses.set(`${h.x + x0 * 4},${h.z + z0 * 4}`, h.families.map(f => ({ people: f.people.map(x => ({ p: x.p, age: x.age, sex: x.sex, body: x.body, look: q.bodies[x.body], tall: tallOf(q.build, q.seed, x.p, x.body, x.small ? 3 : 0, x.age), mate: x.mate, guest: x.kind === 1, kin: x.kind === 2, stays: x.stays.map(([a, b, d, g]) => [a * MIN, b * MIN, d, g]) })) })));
  return { day: q.day, seed: q.seed, sheet: q.sheet, houses };
}
