// What the helper answers to a click (src/app/panel.js asks): who somebody is, what they do and why, where they live and work, their day; who drives a car and where to; where somebody is who has gone out of sight; whose parked car that is.
//   const A = new Tell(get)                        get(file) → the items of a file under world/life/, null when there is none
//   A.open({ S, D, B, Y, K, people })              Y: those on bicycles (null: none), K: their bodies (cabs.js), S: everybody on foot (stream.js), D: everything that drives (driving.js), B: who rides in the buses (riders.js), people: how many residents there are
//   await A.person(id, { day, T })                 { id, who, what, why, lead, others, family, home, work, car, day }      T: seconds after 04:00
//      to               { x, z, door, at } of somebody who is under way to a place that is neither their home nor their work
//      others, riders   [{ id, text }]             home, work   { x, z, door, at, name }, hotel: true for visitors, school: true for the camp or nursery of a child; { town } outside the city; null
//      car              where the car of the household stands, null while somebody drives it            day   [{ t, end, text, x, z, door, name }], five to twelve lines
//   await A.car([slot, key], { day, T })           the same about whoever is at the wheel, and { to: { x, z, at }, arrives, riders }; for a bus { bus, who, id, to, stops: [{ name, t, x, z }] }
//   await A.where(id, { day, T })                  { slot } on foot here, { car: [slot, key] }, { bus: [slot, key] }, { in: { x, z, door, name, at }, until, then }, { at: [x, z] } out of reach, { away: 'Oakland', until }
//   await A.parked([x, z], { day, T })             the owner of the car along the curb there: like person(), what: since when it stands there, why: what the owner is doing now; null when nobody knows
// where() gives the numbers of cars and buses as the page counts them: half: [of the cars, of the buses], which half of its places the page uses now (rolling.js, fleet.js).
// The heading of a door is the page's here, like that of a camera: 0 looks north, a quarter turn to the west.
import { Cards } from './cards.js'; import { doing, now as line, short, stay } from '../../life/short.js'; import { ACT } from '../../life/acts.js'; import { gateAt, said, stranger } from '../../life/strangers.js';
const TAU = Math.PI * 2, DAY = 86400, FOREIGN = 5e9 /* drivers from outside the city have numbers from here on, and no card */, KEEP = 80, CAR = 2 /* bit of MEANS */, HALF = 2048 /* places in one half (rolling.js) */;
const hour = s => { const m = Math.round(s / 60) + 240, h = Math.floor(m / 60) % 24; return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
// 'the Hotel Zelos' → 'Hotel Zelos', 'the sea lions at Pier 39' → 'The sea lions at Pier 39': names stand alone in the panel.
const title = n => n && (/^the [A-Z]/.test(n) ? n.slice(4) : n[0].toUpperCase() + n.slice(1));
// A point just behind the door: surely inside the building the door belongs to, which the middle of a lot or of a pier is not.
const inside = p => p.door ? [p.door[0] - Math.sin(p.door[2]) * 2.2, p.door[1] - Math.cos(p.door[2]) * 2.2] : [p.x, p.z], half = v => Math.round(v * 10) / 10;
const door = d => d && [d[0], d[1], (d[2] + Math.PI) % TAU], place = p => !p ? null : p.x !== undefined ? { x: half(inside(p)[0]), z: half(inside(p)[1]), door: door(p.door), ...(p.at && { at: p.at }), ...(p.name && !p.home && { name: title(p.name) }) } : p.town !== undefined ? { town: p.town || 'another town' } : null;
// The curb in front of a door, where a car would stand.
const curb = p => p?.x === undefined ? null : p.door ? { x: p.door[0] + Math.sin(p.door[2]) * 4.5, z: p.door[1] + Math.cos(p.door[2]) * 4.5 } : { x: p.x, z: p.z };

export class Tell {
  constructor(get) { this.C = new Cards(get); this.kept = new Map(); }
  open({ S = null, D = null, B = null, Y = null, K = null, people }) { Object.assign(this, { S, D, B, Y, K }); this.C.people = people; }
  // The card and the lines of a day of somebody, kept for a while: the panel asks again every second.
  known(id, day) { const k = day + '/' + id; let p = this.kept.get(k); if (p) return p; p = (async () => { const me = await this.C.card(id, day); return me && { me, lines: await this.C.day(id, day, me) ?? [], days: null }; })().catch(e => { console.warn('[sf] life:', e.message); return null; }); this.kept.set(k, p); p.then(o => { if (!o) this.kept.delete(k); }); if (this.kept.size > KEEP) this.kept.delete(this.kept.keys().next().value); return p; }
  async names(ids, day) { return (await Promise.all(ids.map(async id => ({ id, text: (await this.C.card(id, day))?.text ?? '' })))).filter(q => q.text); }

  // ---- where they are among those who move here: with whom, in what, doing what
  live(id, T) {
    const { S, D, B } = this, p = S?.people.get(id), ride = p && B?.ride(p); if (ride) return { bus: ride.c, driver: ride.driver || ride.conductor, second: ride.conductor, act: 'aboard', line: ride.driver || ride.conductor ? '' : D.lines.about(ride.c).line, ids: [id, ...(ride.w ?? [])] };
    if (p?.party) { const g = p.party, act = ACT[g.act], w = act === 'stop' ? B?.aboard(id, T, true) : null; return { slot: p.slot, act, line: w?.line, stop: w?.stop, ids: S.ids(g.it).map(row => g.it.f.P.id[row]) }; }
    const c = D?.cars.find(c => !c.bus && D.aboard(c).includes(id)); if (c) { const ids = D.aboard(c), act = ACT[c.e.P.d.dx[c.e.i]]; return { c, act: act === 'fare' && ids[0] !== id ? 'cab' : act, rides: ids[0] !== id, ids }; }
    const y = this.Y?.R && this.Y.cars.find(c => !c.own && this.Y.aboard(c).includes(id)); if (y) { const ids = this.Y.aboard(y); return { y, slot: this.K?.near.get(y)?.who[0], act: 'bike', rides: ids[0] !== id, ids }; } return null;
  }
  async person(id, { day, T }) {
    const L = this.live(id, T); if (id >= FOREIGN) { if (!L?.bus) return null; const t = this.D.lines.about(L.bus); return { id, title: 'At the wheel', who: t.owner ? `Drives for ${t.owner} and lives outside San Francisco.` : 'Lives outside San Francisco.', what: this.drives(t), why: '', lead: true, others: [] }; }
    if (stranger(id)) { /* on a bicycle, and only the way is known */ const { Y } = this, y = L?.y ?? Y?.cars.find(c => Y.aboard(c)[0] === id), end = y && !y.own && Y.goal(y, T); return { id, ...said(id), ...(end && { to: { x: end.x, z: end.z } }), lead: true, others: [] }; }
    const o = await this.known(id, day); if (!o) return null; const { me, lines } = o, q = L?.driver ? { what: this.drives(this.D.lines.about(L.bus), L.second), why: '' } : L?.c?.own ? { what: this.parks1(ACT[L.c.e.P.d.dx[L.c.e.i]]), why: '' } : doing(lines, me, T, L), with_ = L?.driver ? [] : L ? L.ids : line(lines, T)?.mates ?? []; o.days ??= short(lines, me).map(e => e.door ? { ...e, x: half(inside(e)[0]), z: half(inside(e)[1]), door: door(e.door) } : e); const [others, car] = await Promise.all([this.names(with_.filter(q => q !== id), day), this.parks(o, { day, T })]);
    if (q.to) { const g = q.to.home || q.to.work ? null : place(q.to); if (g?.x !== undefined) q.to = { x: g.x, z: g.z, door: g.door, at: g.name ?? g.at }; else delete q.to; } return { id, who: me.text, ...q, lead: !L || L.ids[0] === id, others, family: me.family.map(q => ({ id: q, name: me.called[me.ids.indexOf(q)], kin: me.kin(q) })), home: me.home && { ...place(me.home), ...(me.visitor && me.home.x !== undefined && { hotel: true }) }, work: this.work(o), car, day: o.days };
  }
  work({ me, lines }) { return lines.camp ? { ...place(lines.camp), school: true } : me.work && me.work.name !== 'at home' ? { ...place(me.work), ...(me.work.what && { what: me.work.what }) } : null; }
  // What the driver of a car does that has arrived and goes round the block.
  parks1(n) { return { fare: 'on the way to the next ride', tofare: 'waiting for a passenger', bringmeal: 'looking for a space to stop' }[n] ?? 'looking for a space to park'; }
  drives(t, second) { return `${second ? 'conductor on' : /cable car/.test(t.line) ? 'at the grip of' : 'driving'} ${t.line}${t.head ? ' to ' + t.head : ''}`; }
  // Where the car of the household stands at T: where the last of them who drove it got out.
  async parks({ me, lines }, { day, T }) {
    if (!me.car) return null; const all = me.car.many > 1 || !me.family.length ? [lines] : [lines, ...(await Promise.all(me.family.slice(0, 7).map(q => this.known(q, day)))).map(o => o?.lines ?? [])]; let last = null; for (const l of all) for (const q of l) if (q.way && q.means & CAR && q.t <= T && (!last || q.t > last.t)) last = q; if (last && last.end > T) return null; const at = curb(last ? last.to : me.home), q = at && await this.C.space([...new Set([...me.ids, ...me.family])], at.x, at.z, day, T); return q && { x: q[0], z: q[1] };
  }

  // ---- cars and buses
  async car([slot, key], { day, T }) {
    const { D } = this, c = D?.bySlot(slot); if (!c || c.key !== key) return null; if (c.bus) return this.bus(c, { day, T }); const t = D.trip(c), n = ACT[t.act], ids = D.aboard(c), end = D.goal(c, T); if (stranger(ids[0])) { /* a driver from another town, of whom only the way is known */ const [a, b] = D.ends(c); return { ...said(ids[0], gateAt(...a), gateAt(...b)), to: { x: end.x, z: end.z }, arrives: end.t, riders: [] }; } const hired = n === 'cab' || n === 'lift' /* the driver is nobody known: whoever is in the file rides */, o = await this.known(ids[0], day); if (!o) return null;
    const { me, lines } = o, { aim, to: next, ...q } = doing(lines, me, T, { act: n }), w = line(lines, T), goal = next ?? (w?.way ? w.to : null), at = aim ?? (goal?.town !== undefined ? goal.town : goal?.name && !goal.home ? goal.name : goal?.at) ?? (n === 'crooked' ? 'Lombard Street, Russian Hill' : undefined), to = { x: end.x, z: end.z, ...(at && { at }) }; if (c.own) { q.what = this.parks1(n); q.why = ''; } if (hired) return { who: n === 'cab' ? 'A taxi driver from outside the city.' : 'A colleague from work.', what: `driving ${me.name}${w?.way && w.now ? ' ' + w.now : ''}`, why: q.why, to, arrives: end.t, riders: await this.names(ids, day) };
    const riders = await this.names(ids.slice(1), day); return { id: ids[0], who: me.text, ...q, to, ...(!c.own && { arrives: end.t }), riders, others: riders, home: me.home && { ...place(me.home), ...(me.visitor && me.home.x !== undefined && { hotel: true }) }, work: this.work(o) };
  }
  async bus(c, { day, T }) { const { D } = this, t = D.lines.about(c), stops = D.lines.ahead(c, T, 6), last = D.lines.ahead(c, T, 200).at(-1); return { bus: t, id: t.id, who: t.id < 0 ? '' : (await this.C.card(t.id, day))?.text ?? '', stops, ...(last && { to: { x: last.x, z: last.z, at: last.name }, arrives: last.t }) }; }

  // ---- a car that stands at the curb
  async parked([x, z], { day, T }) {
    const c = await this.C.owner(x, z, day, T), p = c && await this.person(c.id, { day, T }); if (!p) return null; const name = (await this.C.card(c.id, day)).name, still = c.from <= 0, stays = c.until >= DAY;
    return { ...p, what: `parked here ${still ? stays ? 'since yesterday and not needed today' : `since yesterday evening, until about ${hour(c.until)}` : `since ${hour(c.from)}${stays ? ' and over night' : `, until about ${hour(c.until)}`}`}`, why: p.what ? `${name} is ${p.what} now`.replace(/ now( now)?$/, ' now') : '', others: [], riders: [], car: null, to: null };
  }

  // ---- somebody who has gone out of sight
  async where(id, { day, T, half = [0, 0] }) {
    const L = this.live(id, T), at = (c, k) => [c.slot + half[k] * HALF, c.key]; if (L?.bus) return { bus: at(L.bus, 1) }; if (L?.slot >= 0) return { slot: L.slot }; if (L?.c) return L.c.made ? { bus: at(L.c, 1) } /* a truck, drawn with the buses */ : { car: at(L.c, 0) }; const { D, B } = this; if (id >= FOREIGN) return null;
    const run = B?.aboard(id, T), e = run ? D?.trips.find(e => e.way && e.r === run.r) ?? D?.tracks.trips.find(e => e.r === run.r) : D?.trips.find(e => !e.way && !e.done && D.holds(e, id)); if (e?.car) return e.way ? { bus: at(e.car, 1) } : { car: at(e.car, 0) }; if (e) { const q = D.spot(e, T); if (q) return { at: q }; } const { Y } = this, w = Y?.R && Y.trips.find(e => !e.done && Y.holds(e, id)), at1 = w && Y.spot(w, T); if (at1) return { at: at1 }; // on a bicycle, out of sight
    const o = await this.known(id, day), q = o && stay(o.lines, o.me, T); if (!q) return null; if (q.away !== undefined) return { away: q.away || true, until: q.until }; if (q.in) { const p = q.in, name = p.home ? o.me.visitor && o.me.home.x !== undefined ? o.me.home.name : `${o.me.name}’s home` : p.name; return p.x === undefined ? null : p.open ? { at: [p.x, p.z], until: q.until, then: q.then } : { in: { ...place(p), name }, until: q.until, then: q.then }; }
    const a = q.from.door ?? [q.from.x, q.from.z], b = q.to.door ?? [q.to.x, q.to.z]; return a[0] === undefined || b[0] === undefined ? null : { at: [a[0] + (b[0] - a[0]) * q.way, a[1] + (b[1] - a[1]) * q.way] };
  }
}
