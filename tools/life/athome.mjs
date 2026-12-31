// People at home: does everybody whom the simulation has at home get a place in their rooms that suits what they do? In Node, without a page.
//   node tools/life/athome.mjs                        the checks: over 300 homes of sheet J3 at four hours of a Tuesday, about a minute
//   node tools/life/athome.mjs --house 77 --hours 7.75,20.9        who is where in one house of J3 (number in data/work/buildings.json), in words
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { open, box, args, memory } from './open.mjs'; import { records, facts } from '../bake/interiors/pool.mjs';
import { View } from '../../src/life/view.js'; import { indoors } from '../../src/life/indoors.js'; import { ACT } from '../../src/life/acts.js'; import { AT, homeLoc } from '../../src/life/world.js'; import { clock } from '../../src/life/calendar.js';
import { openings } from '../../src/world/buildings/openings.js'; import { layout } from '../../src/world/interiors/inside.js'; import { vast } from '../../src/world/interiors/facts.js'; import { misfit, unseen } from '../../src/world/interiors/cell.js';
import { away, gap, placesOf } from '../../src/world/life/athome/places.js'; import { at, lamps, settle } from '../../src/world/life/athome/link.js'; import { DO, DOING, knows, lightOf } from '../../src/world/life/athome/doing.js';
const day = +(args.day ?? 179), t0 = performance.now(), sec = () => ((performance.now() - t0) / 1000).toFixed(1) + ' s', T = h => ((h + 20) % 24) * 3600;

// The rooms of a house as the page's helper makes them (src/world/interiors/worker.js), or null where it makes none.
const plan = (r, known) => { if (!r || r.gone || vast(r)) return null; const ops = openings(r), L = layout(r, ops, known); return !L.P.zones?.length || misfit(unseen(L, ops)) ? null : L; };
// The homes of the simulation in each record of J3.
const byRecord = W => { const m = new Map(); for (let h = 0; h < W.nHomes; h++) { const i = W.house.hrec[W.homeHouse[h]]; if (i < 0) continue; if (!m.has(i)) m.set(i, []); m.get(i).push(h); } return m; };

async function look(i, hours) {
  const life = await open(+(args.seed ?? 1)), W = life.W, R = records()[i], K = facts()[i], homes = new Set(byRecord(W).get(i)), d = life.day(day, { box: [R.o[0] - 15, R.o[1] - 15, R.o[0] + 15, R.o[1] + 15], guests: false }); d.run(); const F = indoors(new View(d), { homes }), Q = placesOf(plan(R, K)), S = settle(Q, F, day);
  console.log(`house ${i}: ${Q.homes.length} homes in the plan, ${F.length} households; without a home in the plan ${S.left.length}, empty homes ${S.spare.length}`);
  for (const h of hours) { const t = T(h), lit = lamps(S, t); console.log(`${clock(t)}   lamps: ${[...lit].filter(l => l[1]).map(([r, l]) => `${Q.rooms.get(r).name} ${r} ${['', 'one', 'all', 'television'][l]}`).join(', ')}`); for (const q of at(S, t)) { const x = S.homes.find(f => f.id === q.home).people.find(p => p.p === q.person); console.log(`   home ${q.home}  ${x.age} ${'mf'[x.sex - 1]}${x.guest ? ' visitor' : ''}  ${q.act} ${q.room < 0 ? '' : `${Q.rooms.get(q.room).name} ${q.room}, ${q.kind}, ${q.clip}, x ${q.x.toFixed(2)} y ${q.y.toFixed(2)} z ${q.z.toFixed(2)}`}`); } }
}

async function check() {
  const bad = new Map(), say = (what, text) => { const l = bad.get(what) ?? []; l.push(text); bad.set(what, l); }, life = await open(+(args.seed ?? 1)), W = life.W, d = life.day(day, { box: box('J3'), guests: false }); d.run(); const view = new View(d); console.log(`the day has happened after ${sec()}, ${memory()}`);
  const R = records(), K = facts(), of = byRecord(W), step = +(args.step ?? 19), hours = [7.75, 13, 19.5, 23], seen = [...of.keys()].sort((a, b) => a - b).filter((i, n) => n % step === (+(args.from ?? 0))), wanted = new Set(seen.flatMap(i => of.get(i))), F = indoors(view, { homes: wanted }), fam = new Map(F.map(f => [f.home, f])); let homes = 0, people = 0, stays = 0, left = 0, spare = 0, ms = 0, worst = 0, slow = 0, houses = 0; const where = {}, table = { sat: 0, all: 0 }, tv = { facing: 0, all: 0 }, bed = {}, everywhere = hours.map(() => new Map());
  for (const i of seen) {
    const L = plan(R[i], K[i]); if (!L) continue; const list = of.get(i).map(h => fam.get(h)).filter(Boolean); if (!list.length) continue; houses++; const a = performance.now(), Q = placesOf(L), S = settle(Q, list, day), took = performance.now() - a; ms += took; if (took > worst) { worst = took; slow = i; } left += S.left.length; spare += S.spare.length; homes += S.homes.length;
    const again = settle(placesOf(L), list, day), plain = s => JSON.stringify(s.homes.map(h => h.people.map(x => x.stays.map(y => [y.from, y.until, y.do, y.q?.id, y.clip, y.part])))); if (plain(S) !== plain(again)) say('another answer the second time', i);
    for (const h of S.homes) for (const x of h.people) { people++; let last = 0; for (const s of x.stays) { stays++; if (s.from < last) say('in two stays at once', `house ${i} ${x.p}`); last = s.until; if (s.lost) say('at home without a place', `house ${i} home ${h.id} ${DOING[s.do]} ${clock(s.from)}`); if (s.q) { const k = DOING[s.do]; (where[k] ??= {})[s.q.kind] = (where[k][s.q.kind] ?? 0) + s.until - s.from; } } }
    hours.forEach((hour, n) => {
      const t = T(hour), all = at(S, t), lit = lamps(S, t), taken = new Map(); for (const h of S.homes) for (const x of h.people) { const e = view.entries(x.p).find(e => t >= e.t && t < e.end), home = e && e.a === homeLoc(list[h.family].home) && e.b < 0, s = all.find(q => q.person === x.p && q.home === h.id); if (!!home !== !!s && !x.stays.some(s => Math.abs(s.from - t) < 200 || Math.abs(s.until - t) < 200)) say('the simulation says otherwise', `house ${i} ${x.p} ${clock(t)} ${e ? ACT[e.what] : '-'}`); }
      for (const q of all) {
        if (everywhere[n].has(q.person)) say('one person twice', `${q.person} ${clock(t)}`); everywhere[n].set(q.person, i); if (!q.place && q.place !== 0) continue; const p = Q.list[q.place], room = Q.rooms.get(q.room), text = `house ${i} home ${q.home} ${q.act} ${p.kind} in ${room.name} ${room.id} ${clock(t)}`, lying = /^(bed|sofabed|pallet)$/.test(p.kind), x = S.homes.find(h => h.id === q.home).people.find(x => x.p === q.person);
        if (room.home !== q.home) say('in a room of another home', text); const ids = p.kind === 'bed' && /together/.test(q.clip) ? [] : p.take; for (const k of ids) { if (taken.has(k) && !(p.kind === 'bed' && Q.list[taken.get(k)].kind === 'bed')) say('two in one place', text); taken.set(k, q.place); }
        if (!lying) { const g = gap(room, p.p, [p.piece, p.by].filter(Boolean)); if (g < (p.up || /bath|wc/.test(room.name) ? 60 : p.piece ? 120 : 160)) say('in a wall or in furniture', `${text}: ${Math.round(g)} mm`); } else if (p.kind !== 'pallet' && away(p.piece, p.p) > -200) say('not on the bed', text);
        if (q.act === 'sleep') { bed[p.kind] = (bed[p.kind] ?? 0) + 1; if (!lying) say('asleep outside a bed', text); if (lit.get(q.room) && !all.some(o => o.room === q.room && o !== q && lightOf(DO[o.act]))) say('asleep with the light on', text); } else if (q.clip && lightOf(DO[q.act]) && !lit.get(q.room)) say('sits in the dark', text);
        if (q.act === 'eat') { table.all++; if (p.kind === 'chair') { table.sat++; if (!p.by) say('a chair without a table', text); } else if (Q.list.some(o => o.kind === 'chair' && o.home === q.home && !all.some(r => r.place === o.id))) say('eats elsewhere though a chair is free', text); }
        if (q.act === 'watch') { tv.all++; if (p.look) tv.facing++; }
        for (const o of all) if (o !== q && o.place !== null && o.room === q.room && o.person < q.person && Math.abs(o.y - q.y) < 1 && !(/^(bed|edge)$/.test(p.kind) && /^(bed|edge)$/.test(Q.list[o.place].kind))) { const dist = Math.hypot(o.x - q.x, o.z - q.z); if (dist < .34) say('two people in one another', `${text} and ${o.act} ${Q.list[o.place].kind}: ${dist.toFixed(2)} m`); }
        if (x.mate >= 0 && q.act === 'sleep') { const m = S.homes.find(h => h.id === q.home).people[x.mate], o = m && all.find(r => r.person === m.p); if (o?.act === 'sleep' && o.place !== q.place && Q.list.some(b => b.kind === 'bed' && b.home === q.home && b.places > 1 && !b.shut)) say('a couple in two beds', text); }
      }
    });
  }
  for (const [p] of everywhere[0]) for (const e of view.entries(p)) if (e.a >= AT.HOME && e.a < AT.HOME + W.nHomes && e.b < 0 && !knows(ACT[e.what])) say('no idea where one does that', ACT[e.what]);
  const share = k => Object.entries(where[k] ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, v]) => `${n} ${Math.round(100 * v / Object.values(where[k]).reduce((s, q) => s + q, 0))} %`).join(', ');
  console.log(`${houses} houses, ${homes} homes with ${people} people and ${stays} stays; ${left} households for which the plans have no home, ${spare} homes of the plans stay empty`); console.log(`places and link: ${(ms / houses).toFixed(1)} ms a house, at most ${worst.toFixed(0)} ms (house ${slow})`);
  console.log(`eaters at a table: ${table.sat} of ${table.all}; watchers with the television before them: ${tv.facing} of ${tv.all}; asleep in: ${Object.entries(bed).map(([k, n]) => `${k} ${n}`).join(', ')}`); for (const k of ['cook', 'dishes', 'eat', 'watch', 'read', 'talk', 'phone', 'write', 'desk', 'toys', 'mind', 'call', 'wash', 'laundry', 'cards', 'play', 'clean', 'stand', 'nap', 'coffee']) console.log(`   ${k}: ${share(k)}`);
  const least = homes < 300 ? [`only ${homes} homes looked at`] : []; for (const [k, l] of bad) console.log(`FAIL ${k}: ${l.length}, for example ${l.slice(0, 4).join('; ')}`); for (const l of least) console.log('FAIL ' + l); console.log(`${bad.size + least.length ? 'not good' : 'ok'} after ${sec()}`); if (bad.size + least.length) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await (args.house !== undefined ? look(+args.house, String(args.hours ?? '7.75,20.9').split(',').map(Number)) : check());
