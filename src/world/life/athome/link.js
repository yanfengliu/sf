// Joins the households of the simulation to the homes of a plan, and every stay at home to a place in it. Pure: the same house, people and day always give the same answer, for any hour and in any order of questions.
//   const S = settle(placesOf(L), families, day)      families: [{ people: [{ p, age, sex, mate, guest, kin, stays: [[from, until, DO, group], …] }] }], seconds after four in the morning; mate: number in the list of the person they share a bed with, or -1;
//                                                     guest: does not live there; kin: belongs to the family (flatmates keep to their own rooms); group: the same number for all who do it together, 0 for alone
//   S.homes      [{ id, family, people: [{ …person, nest, stays: [{ from, until, do, q, clip, part, dark }] }] }]      q: the place (places.js) or null: at home but not to be seen (on the steps, at the bins), clip null: behind a door that stays shut
//   S.spare      homes of the plan nobody lives in; S.left: families for whom the plan has no home
//   at(S, T)     → [{ person, home, room, place, act, clip, heading, seat, light, x, y, z, on }]                      everybody who is at home at that second
//   lamps(S, T)  → Map room → 0 dark, 1 one lamp, 2 all, 3 the television and a lamp                                  what the people need; rooms that are missing are dark
import { DO, DOING, WANTS, lightOf } from './doing.js';
import { sizes } from './places.js';
import { evening, serve, told } from './shops.js';

const mix = (...a) => { let h = 2166136261; for (const v of a) { h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; } return (h >>> 0) / 4294967296; };
const BEDROOM = /^(bed|guest)/, WET = /bath|wc/, PRIVATE = new Set([DO.phone, DO.read, DO.desk, DO.write, DO.rest, DO.lie, DO.stretch, DO.yoga, DO.call, DO.nap, DO.play, DO.fold]), TOGETHER = new Set([DO.homework, DO.tutor, DO.eat, DO.talk, DO.cards, DO.watch, DO.toys, DO.mind, DO.feed, DO.help, DO.coffee]), FLOOR = /^(floor|play|tvfloor|open)$/;
const MORNING = 7.5 * 3600, BREW = 420, SPRAWL = .4; // until half past eleven; seconds it takes to make a cup; how many of those who have the television to themselves lie down before it
// By day, from seven to half past seven, whoever has time gets up now and then, about every EVERY seconds, and looks out of a window for some minutes, in the morning with a cup in the hand.
const IDLE = new Set([DO.rest, DO.read, DO.phone, DO.desk, DO.write, DO.watch, DO.coffee, DO.stand, DO.lie, DO.call, DO.clean]), DAY = [3 * 3600, 15.5 * 3600], EVERY = 4500, GLANCE = [360, 780], EARLY = ['drink', 'look', 'drink', 'crossed'], LATER = ['look', 'drink', 'crossed', 'look', 'phone'];
// Who does things together: children at play and whoever minds them are one group.
const kindOf = d => d === DO.mind || d === DO.toys ? DO.toys : d === DO.tutor ? DO.homework : d === DO.help ? DO.talk : d === DO.feed ? DO.eat : d;

// The biggest household gets the home with the most beds, and so on down; homes to the street go first where they are alike. Spare homes stay empty.
export function match(homes, families) {
  const F = families.map((f, i) => [i, f.people.filter(p => !p.guest).length]).sort((a, b) => b[1] - a[1] || a[0] - b[0]), H = homes.slice().sort((a, b) => (a.kind === 'guest') - (b.kind === 'guest') || b.sleeps - a.sleeps || b.front - a.front || b.area - a.area || a.id - b.id), of = new Map(); F.slice(0, H.length).forEach(([i], k) => of.set(H[k].id, i)); return { of, left: F.slice(H.length).map(f => f[0]) };
}

// cast: homes with people of a film instead of those who live there: [{ home, people: [{ p, age, sex, mate, kin, near, want, spot, on, stays }] }]. home: number of the plan's home; left out, the one of the first `spot`, or the one nearest to the first `near`. near: [x, y, z], a place in the world they keep close to, such as the window they are to be seen in; want: a list as in WANTS (doing.js) instead of the usual one; on: sizes that shall differ from those of their place.
// or [{ shop: true or number of the plan's shop or 'all', near, full, seed, bodies }]: guests in a restaurant, customers in a shop, see evening() in shops.js; near: [x, y, z] a place in the world close to its window.
// spot: { at: [x, y, z], heading, seat, clip, on }: exactly there, whatever the plan has in that place. y: anywhere in the storey; heading and on: as in ../../assets/folk/crowd.js; seat: how high they sit above the floor, 0: they stand.
// out: what the simulation knows about the restaurants of the house, see tables.js: their guests sit there all day long, each for as long as they stay (many: they are too many to be kept as people of a home, see pack() in stays.js).
export function settle(places, families, day = 0, cast = [], out = []) {
  const film = new Map(cast.filter(c => c.shop === undefined).map(c => [c.home ?? places.roomAt(...(c.people.find(p => p.spot)?.spot.at ?? [1e9, 0, 0]))?.home ?? closest(places.list, c.people.find(p => p.near)?.near), c])), { of, left } = match(places.homes.filter(h => !film.has(h.id)), families), homes = [], spare = []; for (const h of places.homes) { if (film.has(h.id)) { homes.push(live(places, h, film.get(h.id), -1, day)); continue; } const i = of.get(h.id); if (i === undefined) { spare.push(h.id); continue; } homes.push(live(places, h, families[i], i, day)); }
  const guests = places.shops?.length && out.length ? told(places, out) : null; for (const s of places.shops ?? []) { const c = cast.find(c => c.shop === s.id || c.shop === true && closest(places.list.filter(q => q.glass !== undefined), c.near) === s.id) ?? cast.find(c => c.shop === 'all'); if (c) homes.push(serve(places, s, evening(places, s, c.shop === 'all' ? { ...c, seed: (c.seed ?? 1) * 41 + s.id } : c), day)); else if (guests?.has(s.id)) homes.push({ ...serve(places, s, guests.get(s.id), day), many: true }); } return { homes, spare, left, places };
}

const closest = (list, at) => { let b = null, d = 1e9; if (at) for (const q of list) { const e = Math.hypot(q.x - at[0], (q.y + 1.2 - at[1]) * 2, q.z - at[2]); if (e < d) { d = e; b = q; } } return b?.home; };

function live(places, h, family, number, day) {
  const Q = places.list.filter(q => q.home === h.id), rooms = places.rooms, by = id => places.list[id], people = family.people.map(p => ({ ...p, nest: null, stays: [], last: null })), busy = []; // busy: what is taken from when to when: { from, until, q, take, all, who, do, group }. take: their part of the place, all: that and whatever else the place needs, as a bed that folds out of a sofa needs its seats
  nests(people, Q, rooms, day);
  const whole = (q, take) => (q.also ? [...take, ...q.also] : take), clash = (q, take, from, until, who, shy = true) => { const all = whole(q, take); for (const b of busy) { if (b.until <= from || b.from >= until || b.who === who) continue; if (b.q === q ? b.take.some(t => take.includes(t)) : b.all.some(t => all.includes(t)) || shy && q.shy?.has(b.q.id)) return true; } return false; };
  const put = (w, from, until, d, q, clip, group = 0, part = 0) => { const s = { from, until, do: d, q, clip: clip === 'pour' && q?.tea ? 'tea' : clip, part, group }; people[w].stays.push(s); if (q) { const take = part && q.take.length > 1 ? [q.take[part > 0 ? 0 : 1]] : q.take; busy.push({ from, until, q, take, all: whole(q, take), who: w, do: d, group }); } return s; };

  // First of all the beds, because they are taken for hours. Whoever has an exact spot in a film is there all day.
  const later = []; people.forEach((x, w) => { if (x.spot) { const { at, heading = 0, seat = 0, clip = 'idle', on = {} } = x.spot, room = places.roomAt(...at), q = { id: -2 - w, home: h.id, room: room?.id ?? -1, kind: 'spot', x: at[0], y: room ? places.floorOf(room) : at[1], z: at[2], heading, up: seat, take: ['film' + w, ...Q.filter(o => o.room === room?.id && Math.hypot(o.x - at[0], o.z - at[2]) < .5).flatMap(o => o.take)], p: [0, 0], n: [0, 1], on }; for (const [from, until, d, group = 0] of family.people[w].stays) put(w, from, until, d, q, clip, group); return; } for (const [from, until, d, group = 0] of family.people[w].stays) { const n = x.nest; if ((d === DO.sleep || d === DO.inbed) && n) { const take = n.part && n.q.take.length > 1 ? [n.q.take[n.part > 0 ? 0 : 1]] : n.q.take; if (!clash(n.q, take, from, until, w, false)) { put(w, from, until, d, n.q, 'sleep', group, n.part); continue; } } later.push({ w, from, until, d: d === DO.sleep ? DO.nap : d, group }); } });
  // Where coffee is made by hand, whoever has some in the morning makes it first, one after the other.
  if (Q.some(q => q.kind === 'brew')) for (const e of later.filter(e => e.d === DO.coffee && e.from < MORNING).sort((a, b) => a.from - b.from || a.w - b.w)) { const until = Math.min(e.from + BREW, (e.from + e.until) / 2); if (later.some(o => o.d === DO.brew && o.from < until && o.until > e.from)) continue; later.push({ ...e, until, d: DO.brew }); e.from = until; }
  // Then everything else in the order in which it begins: everybody takes the best place that is free for as long as they need it.
  later.sort((a, b) => a.from - b.from || (a.d === DO.cook ? -1 : 0) - (b.d === DO.cook ? -1 : 0) || a.w - b.w);
  for (const e of later) {
    const { w, from, until, d, group } = e, x = people[w], want = x.want ?? WANTS[DOING[d]]; if (!want.length) { put(w, from, until, d, null, null); continue; }
    const now = busy.filter(b => b.from < until && b.until > from && b.who !== w), before = busy.filter(b => b.who === w && b.until <= from + 1).sort((a, b) => b.until - a.until)[0]?.q, kin = TOGETHER.has(d) ? now.filter(b => kindOf(b.do) === kindOf(d) && (!group || !b.group || b.group === group) && Math.min(b.until, until) - Math.max(b.from, from) > 60) : [], own = x.nest?.q.room, sprawls = d === DO.watch && x.age > 8 && mix(x.p, day, 17) < SPRAWL && !later.some(o => o !== e && o.d === DO.watch && o.from < until && o.until > from), story = d === DO.story ? now.find(b => b.do === DO.inbed || b.do === DO.sleep && people[b.who].age < 13) : null;
    let best = null, cost = 1e9; for (const [kind, base, clips] of want) for (const q of Q) {
      if (q.kind !== kind || kind === 'beside' && !x.want && !kin.some(b => b.q.piece && b.q.piece === q.piece) /* nobody leans over an empty chair */ || q.bed !== undefined && (by(q.bed).shut) || kind === 'sofabed' && d === DO.watch && !x.want && !sprawls) continue; const can = x.want || q.spread || !clips.includes('fold') ? clips : clips.filter(c => c !== 'fold'); /* nobody folds in the air or inside a wardrobe */ if (!can.length) continue; const room = rooms.get(q.room); let c = base + mix(x.p, q.id, day) * 3 + (can === clips ? 0 : 6); if (c > cost + 60) continue;
      if (x.near) c += 12 * Math.hypot(q.x - x.near[0], (q.y + 1.2 - x.near[1]) * 2, q.z - x.near[2]);
      if (before) c += q === before ? -3 : q.room === before.room ? 0 : room.k === rooms.get(before.room).k ? 1.5 : 4;
      if (BEDROOM.test(room.name)) { const owners = people.filter(y => y.nest?.q.room === q.room && !y.guest); if (owners.includes(x)) c -= PRIVATE.has(d) && (!x.kin || x.age > 11 && x.age < 25) ? 7 : 0; else c += owners.length ? d === DO.clean || d === DO.fold || d === DO.laundry ? 5 : d === DO.story || d === DO.mind || kin.some(b => b.q.room === q.room) ? 2 : 30 : 5; }
      if (q.roomy !== undefined && (d === DO.clean || d === DO.stretch || d === DO.yoga)) c += Math.max(0, 620 - q.roomy) / 25;
      if (q.kind === 'edge' && x.nest && q.bed !== x.nest.q.id && !story) c += 12;
      if (now.some(b => b.q.room === q.room && (b.do === DO.sleep || b.do === DO.inbed)) && d !== DO.nap && d !== DO.inbed && !(d === DO.story && story?.q.room === q.room) && room.name !== 'studio') c += 35;
      if (story) c += q.room === story.q.room ? q.bed === story.q.id ? -26 : -14 : 20;
      if (kin.length) { const same = kin.filter(b => b.q.room === q.room); if (!same.length) c += 7; else { c -= 9; if (q.table !== undefined && q.table !== null) c += same.some(b => b.q.table === q.table) ? -14 : 10; if (d === DO.talk || d === DO.toys || d === DO.mind || d === DO.help || d === DO.tutor) { const l = Math.min(...same.map(b => Math.hypot(b.q.x - q.x, b.q.z - q.z))); c += l < .45 ? 6 : l < 2.6 ? -4 : (l - 2.6) * 2; } } }
      else if (PRIVATE.has(d)) c += 2 * now.filter(b => b.q.room === q.room).length; if (WET.test(room.name) && now.some(b => b.q.room === q.room)) c += x.age < 10 || people[now.find(b => b.q.room === q.room).who].age < 10 ? 4 : 34;
      if (d !== DO.watch && !TOGETHER.has(d) && now.some(b => b.q.room === q.room && b.do === DO.watch)) c += d === DO.rest || d === DO.nap || d === DO.phone ? 0 : 5;
      if (FLOOR.test(q.kind)) { if (x.age > 64) c += 40; else if (x.age < 13 && (d === DO.watch || d === DO.cards || d === DO.phone)) c -= 14; } if (!x.want && /^tv/.test(q.kind) && d !== DO.watch) continue;
      if (c >= cost) continue; if (clash(q, q.take, from, until, w)) continue; cost = c; best = [q, can];
    }
    // The seats before the television are ordinary seats as well.
    if (!best || cost > 6) for (const [kind, base, clips] of want) { const twin = { sofa: 'tvsofa', arm: 'tvarm', floor: 'tvfloor' }[kind]; if (!twin || d === DO.watch) continue; for (const q of Q) { if (q.kind !== twin) continue; let c = base + 1 + mix(x.p, q.id, day) * 3 + (before && q.room === before.room ? 0 : 1.5); const room = rooms.get(q.room), same = kin.some(b => b.q.room === q.room); if (kin.length) c += same ? -11 : 7; if (now.some(b => b.q.room === q.room && b.do === DO.sleep) && room.name !== 'studio') c += 35; if (FLOOR.test(q.kind) && x.age > 64) c += 40; if (c >= cost || clash(q, q.take, from, until, w)) continue; cost = c; best = [q, clips]; } }
    // So full that nothing suits: any seat or bit of floor that is free, in the end closer to others than people like.
    if (!best) for (const shy of [true, false]) { for (const q of Q) { if (/^(bed|sofabed|pallet|tub|piano|stove|play|edge|open)$/.test(q.kind) || clash(q, q.take, from, until, w, shy)) continue; const c = (q.kind === 'spot' ? 0 : q.up ? 8 : 16) + (WET.test(rooms.get(q.room).name) ? 40 : 0) + mix(x.p, q.id, day) * 3; if (c < cost) { cost = c; best = [q, q.up ? ['sit'] : ['idle']]; } } if (best) break; }
    if (!best) { put(w, from, until, d, null, null).lost = true; continue; }
    const [q, clips] = best; put(w, from, until, d, q, clips[Math.floor(mix(x.p, d, day, 7) * clips.length)], group);
  }
  for (const x of people) x.stays.sort((a, b) => a.from - b.from);
  // Their seat stays theirs meanwhile. Best is a window without a net, to the street, in the room they are in; nobody goes where somebody sleeps or into the bedroom of others. The people of a film do what they were told and nothing else.
  const views = number < 0 ? [] : Q.filter(q => q.kind === 'view' && q.clear > .2 && !WET.test(rooms.get(q.room).name)); if (views.length) people.forEach((x, w) => {
    if (x.age < 5) return; const all = []; for (const s of x.stays) { all.push(s); if (!s.q || s.q.kind === 'view' || !IDLE.has(s.do)) continue; const a = Math.max(s.from, DAY[0]), b = Math.min(s.until, DAY[1]), n = Math.floor((b - a) / EVERY + mix(x.p, s.from, day, 5)), part = (b - a) / n;
      for (let k = 0; k < n; k++) { const long = GLANCE[0] + (GLANCE[1] - GLANCE[0]) * mix(x.p, s.from, k, day, 6); if (part < long + 120) break; const from = Math.round(a + part * k + (part - long) * mix(x.p, s.from, k, day, 7)), until = Math.round(from + long); let best = null, cost = 1e9; for (const q of views) { const owners = people.filter(y => y.nest?.q.room === q.room && !y.guest), c = (q.room === s.q.room ? 0 : 4) + (1 - q.clear) * 8 + (q.front ? 0 : 3) + (!owners.length || owners.includes(x) ? 0 : owners.some(y => y.kin && x.kin) ? 6 : 1e9) + mix(x.p, q.id, k, day) * 4; if (c >= cost || clash(q, q.take, from, until, w) || busy.some(e => e.q.room === q.room && e.who !== w && e.from < until && e.until > from && (e.do === DO.sleep || e.do === DO.inbed || e.do === DO.nap))) continue; cost = c; best = q; }
        if (!best) continue; const clips = from < 6.5 * 3600 ? EARLY : LATER, last = all.pop(), look = { from, until, do: DO.look, q: best, clip: clips[Math.floor(mix(x.p, from, day, 8) * clips.length)], part: 0, group: 0 }; if (from > last.from) all.push({ ...last, until: from }); all.push(look); if (until < last.until) all.push({ ...last, from: until }); busy.push({ from, until, q: best, take: best.take, all: whole(best, best.take), who: w, do: DO.look, group: 0 }); if (until >= last.until) break; }
    } x.stays = all;
  });
  return { id: h.id, family: number, people };
}

// Who sleeps where, for the whole day: couples in a wide bed, the old before the young, everybody else in a bed of their own as long as there are any, then children two in a wide bed, then the sofa, a bed on the floor, and at last whoever still has room beside them.
function nests(people, Q, rooms, day) {
  const beds = Q.filter(q => q.kind === 'bed' && !q.shut).map(q => ({ q, who: [] })), room = b => rooms.get(b.q.room), wide = b => b.q.places > 1, rank = b => (BEDROOM.test(room(b).name) ? 0 : 1) + (b.q.folds ? 2 : 0), done = new Set(), set = (w, b, part) => { people[w].nest = { q: b.q, part, number: b.q.id * 97 + day }; b.who.push(w); done.add(w); };
  const live = people.map((_, i) => i).filter(i => !people[i].guest); // guests who sleep do it on what is left
  for (const w of live.slice().sort((a, b) => (people[b].age > 67) - (people[a].age > 67) || a - b)) { const m = people[w].mate; if (m < 0 || done.has(w) || done.has(m) || !people[m]) continue; const b = beds.filter(b => !b.who.length && wide(b)).sort((a, c) => rank(a) - rank(c) || c.q.wide - a.q.wide || a.q.id - c.q.id)[0]; if (b) { set(w, b, 1); set(m, b, -1); } }
  const one = live.filter(w => !done.has(w)).sort((a, b) => (people[b].age > 17) - (people[a].age > 17) || people[b].age - people[a].age || a - b);
  for (const w of one) { const child = people[w].age < 18, b = beds.filter(b => !b.who.length).sort((a, c) => rank(a) - rank(c) || (child ? a.q.wide - c.q.wide : c.q.wide - a.q.wide) || a.q.id - c.q.id)[0]; if (b) set(w, b, wide(b) ? mix(people[w].p, 3) < .5 ? 1 : -1 : 0); }
  const share = (w, fits) => { const b = beds.filter(b => b.who.length === 1 && wide(b) && fits(people[b.who[0]])).sort((a, c) => Math.abs(people[a.who[0]].age - people[w].age) - Math.abs(people[c.who[0]].age - people[w].age) || a.q.id - c.q.id)[0]; if (b) set(w, b, -people[b.who[0]].nest.part || 1); return !!b; };
  const rest = [...live, ...people.map((_, i) => i).filter(i => people[i].guest)].filter(w => !done.has(w)), spare = Q.filter(q => q.kind === 'sofabed' || q.kind === 'pallet').sort((a, b) => (a.kind === 'pallet') - (b.kind === 'pallet') || a.id - b.id);
  for (const w of rest) { const x = people[w]; if (x.age < 13 && share(w, y => y.age < 13)) continue; if (x.age < 6 && share(w, y => y.age > 20)) continue; if (x.kin && share(w, y => y.kin && y.sex === x.sex && Math.abs(y.age - x.age) < 16)) continue; const k = spare.findIndex(q => !people.some(({ nest: y }) => y && (q.take.some(t => y.q.take.includes(t) || y.q.also?.includes(t)) || q.shy?.has(y.q.id)))), q = k < 0 ? null : spare.splice(k, 1)[0]; /* not on the sofa that is somebody's bed already, nor half on another bed on the floor */ if (q) { x.nest = { q, part: 0, number: q.id }; done.add(w); continue; } if (share(w, y => y.sex === x.sex || y.kin && x.kin)) continue; share(w, () => true); }
}

// Everybody who is at home at a second of the day, as the drawing wants them.
export function at(S, T) {
  const out = []; for (const h of S.homes) for (const x of h.people) { const s = x.stays.find(s => s.from <= T && s.until > T); if (s) out.push(shape(h, x, s)); } return out;
}
export function shape(h, x, s) {
  const q = s.q; if (!q) return { person: x.p, home: h.id, room: -1, place: null, act: DOING[s.do], clip: null, heading: 0, seat: 0, light: 0 };
  let { x: X, z: Z, y } = q, on = q.on ?? (s.clip ? sizes(s.clip, q) : {}), clip = s.clip; if (q.kind === 'bed' && s.part) { const n = x.nest; if (n && h.people.some(o => o !== x && o.nest?.q === q)) { clip = 'together'; Object.assign(on, { number: n.number, part: s.part, wide: q.wide }); } else { const e = s.part * q.wide / 4; X += Math.cos(q.heading) * -e; Z += Math.sin(q.heading) * e; on.wide = q.wide / 2; } } // half of a wide bed
  if (clip === 'sofa' && s.do === DO.watch && q.screen) { on.look = q.screen; delete on.tv; } if (x.on) on = { ...on, ...x.on };
  return { person: x.p, home: h.id, room: q.room, place: q.id, act: DOING[s.do], clip, heading: q.heading, seat: q.up, light: lightOf(s.do), x: X, y: y + q.up, z: Z, on, kind: q.kind };
}
// What light the people in each room need after dark: the greatest of all who are in it, but none where somebody sleeps, unless the others there need it to see.
export function lamps(S, T) {
  const out = new Map(), tv = new Set(); for (const h of S.homes) for (const x of h.people) { const s = x.stays.find(s => s.from <= T && s.until > T); if (!s?.q) continue; const l = lightOf(s.do), r = s.q.room; if (l === 3) tv.add(r); out.set(r, Math.max(out.get(r) ?? 0, l === 3 ? 1 : l)); } for (const r of tv) if (out.get(r) < 2) out.set(r, 3); return out;
}
