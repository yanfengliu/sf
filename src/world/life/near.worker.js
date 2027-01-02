// The helper that knows what everybody near the camera does: on foot (stream.js) and at the wheel (driving.js). The page says where it looks and what time it is; this fetches the files around and sends back motion.
//   in   { open: { reach, most, cars, buses, lights } }               once. most, cars: how many people and cars at the same time; buses: somebody draws them (fleet.js)
//        { jump: { day, T, x, z, off, epoch } }                        another day or hour. T: seconds after 04:00; off: clock of the page minus T
//        { at: { T, x, z, look } }                             about five times a second. look: { x, z, wide } where the camera looks and the cosine of half its angle, null when it looks down
//        { ask, near: [x, z, r], wheels }                             answered with { ask, near: [...] }: people, with `wheels` cars
//        people inside a bus are among them: their pieces are in the frame of the bus (riders.js)
//        { ask, tell: id } or { ask, car: [slot, key] }               answered with { ask, tell: { who, what, why, others, home, work, day … } }: all in words (tell.js), fetched when somebody or a car is clicked
//        { ask, parked: [x, z] }                                      answered with { ask, parked, tell }, both the same: whose car stands along the curb there
//        { ask, where: id }                                           answered with { ask, where: { slot } or { car } or { bus } or { in } or { at } or { away } }: where somebody is who may have gone out of sight
//   out  { epoch, zero, n, pieces, come, go, dogs, runs, guests, seen, waiting }  people, and who has a dog along (../play/walkies.js). pieces: PIECE numbers each, times after `zero`; come: [slot, id, body, tall, t] …; go: [slot, t] …
//        { epoch, cycles: { … } }                                      the same for bicycles (cycles.js), when the page has said cycles: true in `open`
//        { epoch, cars: { fresh, models, zero, n, states, come, go, buses, signs } } cars (rolling.js). fresh: all others are gone and the slots begin anew; buses: what each of them in `come` (vehicle below zero) is, signs: which ones have become another trip, for fleet.js
import { unpack } from '../pack.js'; import { boxOf, sheetsNear } from '../sheets.js'; import { Stream, PIECE } from './stream.js'; import { BIKES, Driving, STATE } from './driving.js'; import { Riders } from './riders.js'; import { Cabs } from './cabs.js'; import { Tell } from './tell.js'; import { Playing } from '../play/playing.js'; import { Walkies } from '../play/walkies.js';
const ROOT = '/world/life/', AHEAD = 420, PART = 1200, PARTS = 72, LEAP = 300 /* metres the camera moves at once when somebody jumps elsewhere */, files = new Map(); let S = null, D = null, Y = null /* those on bicycles */, B = null, K = null, about = null, now = null, reach = 1100, loading = 0, driving = false, cast = [] /* vehicles of a film (driving.js, invite) */, shows = [] /* those of them that look like the city's own (show) */, free = [[], []] /* places it keeps free and where its own people are (kept.js) */, buses = false;
const get = async f => { const r = await fetch(ROOT + f); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error('missing ' + f); return unpack(await r.arrayBuffer()); }, gap = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

// ---- files. Each has a name here: 'J3' the footways, 'folk/179' everybody of a day, 'J3/179/8' an hour of the people, 'roads' the streets for cars, 'cars/179/25' twenty minutes of trips, 'lines' the ways of the buses, 'rails' the tracks of the streetcars, 'runs/179' when they run, 'ride/179/3' who rides in 256 of these trips
const url = k => { const [a, d, n] = k.split('/'); return a === 'roads' || a === 'lines' || a === 'rails' ? a + '.bin' : a === 'runs' ? `lines/${d}.bin` : a === 'ride' ? `lines/${d}/${n}.bin` : a === 'cars' ? `drives/${d}/${n}.bin` : d === undefined ? `${a}/net.bin` : k + '.bin'; }, isCars = k => /^(roads|lines|rails|cars\/|runs\/|ride\/)/.test(k), FIRST = (a, d, n) => a === 'cars' || a === 'lines' || a === 'rails' ? ['roads'] : a === 'runs' ? ['lines'] : a === 'ride' ? ['lines', 'folk/' + d] : n !== undefined ? [a, 'folk/' + d] : [], /* what has to be here before */ hasCars = () => about?.days?.[now?.day]?.cars !== undefined && files.get('roads') !== 'gone';
// Only today's current hour and its seven-minute look-ahead need to run.
// Walks and stays are present in every hour they cross (tools/bake/life/page.mjs).
const hour = t => Math.min(23, Math.floor(t / 3600)), saved = new Map();
function restore(k, f) {
  saved.delete(k);
  S.files.set(f.key, f);
  files.set(k, 'here');
}
// Keep one previous hour for scrubbing back and forth. Keep it out of
// the live schedule. Restore it before jump runs the walking warm-up.
function revisit(to) {
  if (!now || now.day !== to.day) { saved.clear(); return; }
  const before = hour(now.T), next = hour(to.T);
  if (before === next) return;
  const old = [...S.files.values()].filter(f => f.hour === before);
  for (const [k, f] of saved) if (f.hour === next && !files.has(k)) restore(k, f);
  if (!old.length) return; // another jump while the hour is still loading
  saved.clear();
  for (const f of old) saved.set(f.name + '/' + now.day + '/' + before, f);
}
// Which of them should be here now, the most urgent first: the footways and this hour of the sheets around, the next hour some minutes before it begins, then the cars that are under way.
function wanted() {
  const day = about?.days?.[now.day], out = ['folk/' + now.day]; if (!day) return []; const have = new Set(day.sheets), h = hour(now.T), next = hour(now.T + AHEAD); for (const n of sheetsNear(now.x, now.z, reach).filter(n => have.has(n)).map(n => [gap(boxOf(n), now.x, now.z), n]).sort((a, b) => a[0] - b[0]).map(q => q[1])) { out.push(n, `${n}/${now.day}/${h}`); if (next !== h) out.push(`${n}/${now.day}/${next}`); }
  if (hasCars()) { const p = Math.floor(now.T / PART), q = Math.floor((now.T + AHEAD) / PART); out.push('roads', ...(buses && about.days[now.day].lines !== undefined ? ['lines', 'rails', `runs/${now.day}`, ...B.wanted(now.T).map(k => `ride/${now.day}/${k}`)] : []), ...[p, p - 1, p - 2, q === p ? -1 : q].filter(k => k >= 0 && k < PARTS).map(k => `cars/${now.day}/${k}`)); } return out;
}
function put(k, items) { const [a, d, n] = k.split('/'); if (a === 'roads') { D.addRoads(items); if (Y && items.some(i => i.name === 'bikes')) { Y.addRoads(items); Y.other = D; D.other = Y; } } else if (a === 'lines') D.lines.addLines(items); else if (a === 'rails') D.tracks.add(items); else if (a === 'runs') D.lines.addRuns(+d, items); else if (a === 'ride') B.add(+n, items); else if (a === 'cars') { D.addTrips(+n, items); const w = D.other && items.find(i => i.name === 'bikes'); if (w) Y.addTrips(+n, [w]); } else if (a === 'folk') S.addFolk(items); else if (d === undefined) S.addNet(a, items); else S.addHour(a, +n, items); }
function drop(k) { const [a, d, n] = k.split('/'); if (a === 'cars') { D.drop(+n); D.other?.drop(+n); } else if (a === 'runs') D.lines.dropRuns(); else if (a === 'ride') B.drop(+n); else if (a === 'folk') S.folk = null; else if (d === undefined) { S.drop(a); for (const [key, f] of saved) if (f.name === a) saved.delete(key); for (const q of [...files.keys()]) if (q.startsWith(a + '/') && files.get(q) === 'here') files.delete(q); /* its hours go with it and have to be fetched again when the camera comes back */ } else S.drop(a, +n); files.delete(k); }
function tidy(W) { const want = new Set(W), part = Math.floor(now.T / PART), first = hour(now.T), last = hour(now.T + AHEAD); for (const [k, v] of [...files]) { if (v !== 'here' || k === 'roads' || k === 'lines' || k === 'rails' || want.has(k)) continue; const [a, d, n] = k.split('/'), old = d !== undefined && +d !== now.day; if (a === 'runs' || a === 'folk' ? old : a === 'ride' ? true : a === 'cars' ? old || +n < part - 2 || +n > part + 1 : d === undefined ? gap(boxOf(a), now.x, now.z) > reach + 300 : old || +n < first || +n > last) drop(k); } }
function fill() { // two at a time, so that the pictures and houses of the page are not held up
  if (!now || !about) return; const W = wanted(); tidy(W); for (const k of W) { if (loading >= 2) return; if (files.has(k)) continue;
    // The clock can also reach the saved hour at normal speed.
    const f = saved.get(k);
    if (f) { restore(k, f); S.catchUp(f, true); continue; }
    files.set(k, 'coming'); loading++; bring(k).catch(err => { files.set(k, 'gone'); console.warn('[sf] life:', err.message); }).finally(() => { loading--; fill(); }); }
  if (!driving && D.R && hasCars() && W.every(k => !isCars(k) || files.get(k) === 'here' || files.get(k) === 'gone')) { driving = true; for (const W of [D, D.other]) if (W) { W.zero = S.zero; /* the page counts all times from the jump, however long the trips took to arrive */ W.off = now.off; } B?.reset(); K.reset(); D.jump(now.T, now.x, now.z); drive(true); }
}
async function bring(k) {
  const items = await get(url(k)), [a, d, n] = k.split('/'); if (d !== undefined && +d !== now.day) { files.delete(k); return; } // an hour waits for its footways and the people of the day, trips for the streets
  for (const first of FIRST(a, d, n)) { while (files.get(first) === 'coming') await new Promise(r => setTimeout(r, 20)); if (files.get(first) === 'gone' && isCars(k)) { files.set(k, 'gone'); return; } if (files.get(first) !== 'here' || d !== undefined && +d !== now.day) { files.delete(k); return; } }
  // The clock may have moved again while this page was on the way.
  if (n !== undefined && !isCars(k) && (+n < hour(now.T) || +n > hour(now.T + AHEAD))) { files.delete(k); return; }
  put(k, items); files.set(k, 'here');
}

// ---- words: who somebody is, what they do and where they are (tell.js)
const A = new Tell(async f => { const r = await fetch(ROOT + f); if (r.status === 404 || /html/.test(r.headers.get('content-type') || '')) return null; if (!r.ok) throw new Error(r.status + ' ' + f); return unpack(await r.arrayBuffer()); });

// ---- motion
function step() { // people who left when the clock was turned are told to the page with the next step
  const o = S.step(now.T, now.x, now.z, now.look?.zoom), pieces = o.pieces.slice(0, o.n * PIECE), come = Float64Array.from(o.come.flat()), go = Float64Array.from(o.go.flat()); let waiting = hasCars() && !driving ? 1 : 0; for (const v of files.values()) if (v === 'coming') waiting++; const balls = S.play.take(), { dogs, runs } = S.walkies.list(S); postMessage({ epoch: now.epoch, zero: S.zero, n: o.n, pieces, come, go, balls, dogs, runs, guests: S.guests, seen: S.seen, waiting }, [pieces.buffer, come.buffer, go.buffer, balls.buffer, ...(dogs ? [dogs.buffer] : [])]);
}
function send(name, W, o, fresh) { const states = o.states.slice(0, o.n * STATE), come = Float64Array.from(o.come.flat()), go = Float64Array.from(o.go.flat()); if (fresh || o.n || go.length) postMessage({ epoch: now.epoch, [name]: { fresh, models: W.parts.values().next().value?.models ?? [], zero: W.zero, n: o.n, states, come, go, buses: o.buses, signs: o.signs } }, [states.buffer, come.buffer, go.buffer]); }
function drive(fresh = false) {
  if (!driving || !D.R) return; D.railsAt = now.T; send('cars', D, D.step(now.T, now.x, now.z, now.look), fresh); const y = D.other?.out; if (y) { send('cycles', D.other, y, fresh); D.other.out = null; }
}
const keep = () => { const [list, guests] = free, lens = list.filter(q => q.lens); S?.keepFree(list.filter(q => !q.lens), guests); for (const W of [D, Y]) W?.keepFree(lens); };
const show = () => { const names = about?.bodies ?? []; for (const W of [D, Y]) W?.show(shows.filter(q => !!q.wheel === W.wheels).map(q => ({ ...q, who: Math.max(0, names.indexOf(q.who)) }))); };
onmessage = async ({ data: m }) => {
  try {
    if (m.open) { const o = m.open; reach = o.reach ?? reach; buses = !!o.buses; S = new Stream({ reach, most: o.most }); D = new Driving({ reach, most: o.cars, folk: S }); D.invite(cast); if (o.cycles) Y = new Driving({ ...BIKES, folk: S, wheels: true }); if (buses) B = new Riders(S, D); K = new Cabs(S, D, Y); keep(); if (o.lights) for (const W of [S, D, Y]) W?.setLights(o.lights, 0); const played = fetch(new URL('../play.json', new URL(ROOT + 'about.json', location.href))).then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.json() : null, () => null) /* courts and playgrounds */; about = await fetch(ROOT + 'about.json').then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.json() : { days: {} }, () => ({ days: {} })); S.play = new Playing(); S.walkies = new Walkies(); S.play.slim = (about.bodies ?? []).map(n => /Female/.test(n)); S.play.high = (about.bodies ?? []).map(n => /Child/.test(n) ? 1.43 : /Female/.test(n) ? 1.74 : 1.81); { const b = await played; if (b) { S.play.set(b); S.walkies.set(b.spots); } } S.kids = new Set((about.bodies ?? []).flatMap((n, i) => /Child/.test(n) ? [i] : [])); /* which bodies are children's: they play while their parents sit */ A.open({ S, D, B, Y, K, people: about.people ?? 0 }); show(); postMessage({ about }); fill(); return; }
    if (m.cast) { cast = m.cast; shows = m.shows ?? []; D?.invite(cast); if (about) show(); return; }
    if (m.free) { free = m.free; keep(); return; }
    if (m.jump) { if (S) revisit(m.jump); now = { ...m.jump }; if (!S) return; S.off = now.off; S.zero = now.T; driving = false; if (about) tidy(wanted()); S.jump(now.T, now.x, now.z); step(); fill(); return; } // people first: setting the cars on their way takes up to a second
    if (m.at) { if (!now) return; if (Math.hypot(m.at.x - now.x, m.at.z - now.z) > LEAP) driving = false; /* somewhere else: the streets there have to be busy at once */ Object.assign(now, m.at); step(); drive(); fill(); return; }
    if (m.tell !== undefined || m.car || m.parked || m.where !== undefined) { const at = now && { day: now.day, T: now.T, half: now.half }, k = m.where !== undefined ? 'where' : 'tell'; let r = null; try { if (at && S) r = await (m.car ? A.car(m.car, at) : m.parked ? A.parked(m.parked, at) : k === 'where' ? A.where(m.where, at) : A.person(m.tell, at)); } finally { postMessage({ ask: m.ask, [k]: r, ...(m.parked && { parked: r }) }); } return; }
    if (m.ask !== undefined) postMessage({ ask: m.ask, near: S && now ? (m.wheels ? [...D.near(...m.near), ...(D.other?.near(...m.near) ?? [])].sort((a, b) => a.d - b.d) : S.near(...m.near).filter(q => q.slot >= 0) /* only who is on the page already */).slice(0, m.most ?? 50) : [] });
  } catch (e) { console.error('[sf] life', e); }
};
