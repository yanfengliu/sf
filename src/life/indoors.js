// Who is at home when, and what they do there: the hours at home of a day that has happened, for the rooms behind the windows (../world/life/athome/).
//   const homes = indoors(new View(day), { box })      → [{ house, home, people: [{ p, age, sex, mate, guest, kin, stays: [[from, until, DO, group], …] }] }], seconds after four in the morning
// house, home: the numbers of the simulation (world.js). mate: number in the list of whoever shares the bed, or -1. guest: a visitor, a nanny, a carer, somebody who cleans. kin: one of the family, not a flatmate.
// group: two who watch different things have different numbers; 0 where it does not matter. Children under four are not in the list, because nobody that small is drawn. Pure: reads the record of the day and changes nothing.
import { ACT } from './acts.js'; import { supper } from './acts.js'; import { AT, homeLoc } from './world.js'; import { DO, doingOf } from '../world/life/athome/doing.js';
const SMALL = 4, BRIEF = 150; // years; seconds: whatever is shorter belongs to what they did before
const word = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 1 + h % 15; };

export function indoors(view, { box = null, homes = null } = {}) {
  const { S, W, day } = view, out = new Map(), at = h => { const k = W.homeHouse[h]; return [W.house.hxz[k * 2], W.house.hxz[k * 2 + 1]]; }, wanted = h => { if (homes) return homes.has(h); if (!box) return true; const [x, z] = at(h); return x >= box[0] && x < box[2] && z >= box[1] && z < box[3]; };
  const add = (h, p, e) => { let l = out.get(h); if (!l) out.set(h, l = new Map()); let q = l.get(p); if (!q) l.set(p, q = []); q.push(e); };
  for (let p = 0; p < W.nPeople; p++) if (S.loaded[p]) for (const e of view.entries(p)) { const h = e.a - AT.HOME; if (e.b >= 0 || h < 0 || h >= W.nHomes || e.a !== homeLoc(h) || !wanted(h)) continue; add(h, p, e); }
  const list = []; for (const [h, who] of [...out].sort((a, b) => a[0] - b[0])) {
    const own = W.members(h), ids = [...own.filter(p => who.has(p)), ...[...who.keys()].filter(p => W.homeOf[p] !== h).sort((a, b) => a - b)], rel = p => W.get(p, 'rel'), pair = couples(W, own), big = ids.filter(p => W.age(p) >= SMALL), kids = big.filter(p => W.age(p) < 13), family = own.some(p => rel(p) > 20 && rel(p) < 34);
    const people = big.map(p => { const age = W.age(p), guest = W.homeOf[p] !== h, stays = []; for (const e of who.get(p)) {
      const from = Math.round(e.t), until = Math.round(e.end), act = ACT[e.what], task = (e.task ?? '').split('|')[0]; if (until <= from) continue; let d = doingOf(act, task, age, supper(e.t, e.end)); const host = guest && act === 'visit' || act === 'talk' || act === 'host'; if (host && supper(e.t, e.end)) d = DO.eat; if (guest && act === 'calls') d = DO.out; // a plumber between two jobs waits in the van
      if ((d === DO.mind || d === DO.story || d === DO.feed) && !kids.some(k => k !== p && who.get(k).some(o => o.t < e.end - 60 && o.end > e.t + 60))) d = d === DO.story ? DO.stand : DO.rest; // only a baby, who is not drawn
      const g = d === DO.watch && task ? word(task) : 0, l = stays.at(-1); if (l && from - l[1] < 2 && (l[2] === d && l[3] === g || until - from < BRIEF && d !== DO.out)) l[1] = until; else stays.push([from, until, d, g]); }
      return { p, age, sex: W.sex(p), mate: big.indexOf(pair.get(p) ?? -1), guest, kin: !guest && family && rel(p) < 34, stays }; }).filter(x => x.stays.length);
    for (const x of people) x.mate = x.mate < 0 ? -1 : people.findIndex(y => y.p === big[x.mate]); if (people.length) list.push({ house: W.homeHouse[h], home: h, people }); } return list;
}
// The couples of a household by the census's word for how each is related to the first person: 20 that one, 21 to 24 wife, husband or partner, 25 to 27 child, 29 parent, 31 parent-in-law, 32 child-in-law.
function couples(W, l) { const m = new Map(), of = (...r) => l.filter(p => !m.has(p) && r.includes(W.get(p, 'rel'))), tie = (a, b) => { if (a !== undefined && b !== undefined && a !== b) { m.set(a, b); m.set(b, a); } }, wed = p => W.get(p, 'mar') === 1; tie(of(20)[0], of(21, 22, 23, 24)[0]); for (const r of [29, 31]) { const q = of(r).filter(wed); tie(q[0], q[1]); } for (const p of of(32)) tie(p, of(25, 26, 27).filter(q => wed(q) && Math.abs(W.age(q) - W.age(p)) < 15)[0]); return m; }
