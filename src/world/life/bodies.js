// Everybody of a day on the page: body, height and pace, and what is needed to read the hours of that day (stream.js). From folk/<day>.bin (tools/bake/life/page.mjs):
//   folk { day, people: number of the first visitor, seed, build: { grown: { body: [middle, spread] }, small: { body: [by age from four on] } } in 1/300 of that height, data: { b } }     tables { … }     per sheet { doors, areas, halves }: how many use each of them
//   const F = new Folk(items)      F.body(id) −1: nobody meets them on that day      F.tall(id) 0.4 + v / 300 of the height the body was made with, 0: too small for any body there is
//   F.pace(id)                     how much longer than usual their ways take. Height and pace follow from the number of a person by the same dice as in the simulation
//   F.at(sheet)                    → { doors, areas, halves } for hour() of squeeze.js, F.T its tables
//   paceOf(own, others, run)       the pace of a group: whoever leads waits for the slowest, and small children are carried when they cannot keep up
import { roll } from '../../life/rand.js'; import { pace } from '../../life/pace.js'; import { Often, Read, Tables, folk } from './squeeze.js';
export const paceOf = (own, others, run) => { let k = own; for (const c of others) if (c > k) k = c > 1.6 ? 1.35 : c; return run ? k / 2.05 : k; };
export function tallOf(build, seed, id, body, slow, age) { const u = roll(seed, 'tall', id) + roll(seed, 'taller', id) - 1, s = build.small[body], fit = v => Math.max(1, Math.min(255, Math.round(v))); if (s) return age < 4 ? 0 : fit(s[Math.min(s.length - 1, age - 4)] * (1 + u * 0.09) - 120); const [m, d] = build.grown[body]; return fit((m + u * d) * (slow % 16 === 3 ? 0.92 : 1) - 120); } // from 10 to 15 they are not as tall yet as the bodies they have here
export class Folk {
  constructor(items) { const [q, t, ...sheets] = items, T = Tables.open(t.data); Object.assign(this, { day: q.day, people: q.people, seed: q.seed, build: q.build, T, sheets: new Map(sheets.map(s => [s.name, s])), use: new Map(), all: folk(new Read(q.data.b.array ?? q.data.b, T), {}, new Set(Object.keys(q.build.small).map(Number))) }); }
  at(name) { let o = this.use.get(name); if (!o) { const d = this.sheets.get(name)?.data; if (!d) throw new Error(`nothing of day ${this.day} is known about ${name}`); this.use.set(name, o = Object.fromEntries(['doors', 'areas', 'halves'].map(k => [k, new Often(d[k].array ?? d[k])]))); } return o; }
  body(id) { return (this.all.body[id] ?? 0) - 1; }
  tall(id) { const b = this.body(id); return b < 0 ? 0 : tallOf(this.build, this.seed, id, b, this.all.slow[id], this.all.age[id]); }
  pace(id) { return pace(this.seed, id, this.all.slow[id] ?? 4, id >= this.people); }
}
