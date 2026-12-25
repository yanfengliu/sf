// The helper that knows what everybody near the camera does: on foot (stream.js) and at the wheel (driving.js). The page says where it looks and what time it is; this fetches the files around and sends back motion.
//   in   { open: { reach, most, cars, lights } }                      once. most, cars: how many people and cars at the same time
//        { jump: { day, T, x, z, off, epoch } }                        another day or hour. T: seconds after 04:00; off: clock of the page minus T
//        { at: { T, x, z, look, rails } }                             about five times a second. look: { x, z, wide } where the camera looks and the cosine of half its angle, null when it looks down; rails: the cable cars (cable.js)
//        { ask, near: [x, z, r], wheels }                             answered with { ask, near: [...] }: people, with `wheels` cars
//        { ask, tell: id } or { ask, car: [slot, key] }               answered with { ask, tell: { who, what, why, others } }: all in words, fetched when somebody or a car is clicked
//   out  { epoch, zero, n, pieces, come, go, seen, waiting }           people. pieces: PIECE numbers each, times after `zero`; come: [slot, id, body, tall, t] …; go: [slot, t] …
//        { epoch, cars: { fresh, models, zero, n, states, come, go } } cars (rolling.js). fresh: all others are gone and the slots begin anew
import { unpack } from '../pack.js'; import { boxOf, sheetsNear } from '../sheets.js'; import { Stream, PIECE } from './stream.js'; import { Driving, STATE } from './driving.js';
const ROOT = '/world/life/', AHEAD = 420, PART = 1200, PARTS = 72, LEAP = 300 /* metres the camera moves at once when somebody jumps elsewhere */, files = new Map(); let S = null, D = null, about = null, now = null, reach = 1100, loading = 0, driving = false;
const get = async f => { const r = await fetch(ROOT + f); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error('missing ' + f); return unpack(await r.arrayBuffer()); }, gap = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

// ---- files. Each has a name here: 'J3' the footways, 'J3/179/8' an hour of the people, 'roads' the streets for cars, 'cars/179/25' twenty minutes of trips
const url = k => { const [a, d, n] = k.split('/'); return a === 'roads' ? 'roads.bin' : a === 'cars' ? `drives/${d}/${n}.bin` : d === undefined ? `${a}/net.bin` : k + '.bin'; }, isCars = k => k === 'roads' || k.startsWith('cars/'), hasCars = () => about?.days?.[now?.day]?.cars !== undefined && files.get('roads') !== 'gone';
// Which of them should be here now, the most urgent first: the footways and this hour of the sheets around, the next hour some minutes before it begins, then the cars that are under way.
function wanted() {
  const day = about?.days?.[now.day], out = []; if (!day) return out; const have = new Set(day.sheets), h = Math.min(23, Math.floor(now.T / 3600)), next = Math.min(23, Math.floor((now.T + AHEAD) / 3600)); for (const n of sheetsNear(now.x, now.z, reach).filter(n => have.has(n)).map(n => [gap(boxOf(n), now.x, now.z), n]).sort((a, b) => a[0] - b[0]).map(q => q[1])) { out.push(n, `${n}/${now.day}/${h}`); if (next !== h) out.push(`${n}/${now.day}/${next}`); }
  if (hasCars()) { const p = Math.floor(now.T / PART), q = Math.floor((now.T + AHEAD) / PART); out.push('roads', ...[p, p - 1, p - 2, q === p ? -1 : q].filter(k => k >= 0 && k < PARTS).map(k => `cars/${now.day}/${k}`)); } return out;
}
function put(k, items) { const [a, d, n] = k.split('/'); if (a === 'roads') D.addRoads(items); else if (a === 'cars') D.addTrips(+n, items); else if (d === undefined) S.addNet(a, items); else S.addHour(a, +n, items); }
function drop(k) { const [a, d, n] = k.split('/'); if (a === 'cars') D.drop(+n); else if (d === undefined) { S.drop(a); for (const q of [...files.keys()]) if (q.startsWith(a + '/') && files.get(q) === 'here') files.delete(q); /* its hours go with it and have to be fetched again when the camera comes back */ } else S.drop(a, +n); files.delete(k); }
function tidy(W) { const want = new Set(W), part = Math.floor(now.T / PART); for (const [k, v] of [...files]) { if (v !== 'here' || k === 'roads' || want.has(k)) continue; const [a, d, n] = k.split('/'), old = d !== undefined && +d !== now.day; if (a === 'cars' ? old || +n < part - 2 || +n > part + 1 : d === undefined ? gap(boxOf(a), now.x, now.z) > reach + 300 : old || +n < Math.floor(now.T / 3600)) drop(k); } }
function fill() { // two at a time, so that the pictures and houses of the page are not held up
  if (!now || !about) return; const W = wanted(); tidy(W); for (const k of W) { if (loading >= 2) return; if (files.has(k)) continue; files.set(k, 'coming'); loading++; bring(k).catch(err => { files.set(k, 'gone'); console.warn('[sf] life:', err.message); }).finally(() => { loading--; fill(); }); }
  if (!driving && D.R && hasCars() && W.every(k => !isCars(k) || files.get(k) === 'here' || files.get(k) === 'gone')) { driving = true; D.zero = now.T; D.off = now.off; D.rails = []; D.jump(now.T, now.x, now.z); drive(true); }
}
async function bring(k) {
  const items = await get(url(k)), [a, d] = k.split('/'); if (d !== undefined && +d !== now.day) { files.delete(k); return; } const first = a === 'cars' ? 'roads' : d === undefined ? null : a; // an hour waits for its footways, trips for the streets
  if (first) { while (files.get(first) === 'coming') await new Promise(r => setTimeout(r, 20)); if (files.get(first) !== 'here' || +d !== now.day) { files.delete(k); return; } } put(k, items); files.set(k, 'here');
}

// ---- words: what everybody does in an hour, and who they are
const words = new Map(), read = f => { let p = words.get(f); if (!p) { p = fetch(ROOT + f).then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json() : null).catch(() => null); words.set(f, p); if (words.size > 32) words.delete(words.keys().next().value); } return p; }, whoIn = (q, day) => q < (about.people ?? 0) ? `who/${q >> 9}.bin` : `who/${day}/${q >> 9}.bin`;
async function tell(id) {
  const g = S?.people.get(id)?.party; if (!g) return null; const { f, i, walk } = g.it, day = now.day, ids = S.ids(g.it).map(row => f.P.id[row]);
  const [say, ...who] = await Promise.all([read(`${f.name}/${day}/${f.hour}.say.bin`), ...ids.map(q => read(whoIn(q, day)))]), text = ids.map((q, k) => who[k]?.[q] ?? ''), [what = '', why = ''] = (say?.s[(walk ? say.w : say.y)[i]] ?? '').split('|'); return { id, who: text[ids.indexOf(id)] ?? '', what, why, lead: ids[0] === id, others: text.filter((t, k) => t && ids[k] !== id) };
}
async function tellCar([slot, key]) {
  const c = D?.bySlot(slot); if (!c || c.key !== key) return null; const t = D.trip(c), day = now.day, [say, who] = await Promise.all([read(`drives/${day}/${t.part}.say.bin`), read(whoIn(t.id, day))]), [what = '', why = '', others = ''] = (say?.s[say.t[t.no]] ?? '').split('|'); return { id: t.id, who: who?.[t.id] ?? '', what, why, others: others ? others.split('; ') : [] };
}

// ---- motion
function step() { // people who left when the clock was turned are told to the page with the next step
  const o = S.step(now.T, now.x, now.z), pieces = o.pieces.slice(0, o.n * PIECE), come = Float64Array.from(o.come.flat()), go = Float64Array.from(o.go.flat()); let waiting = hasCars() && !driving ? 1 : 0; for (const v of files.values()) if (v === 'coming') waiting++; postMessage({ epoch: now.epoch, zero: S.zero, n: o.n, pieces, come, go, seen: S.seen, waiting }, [pieces.buffer, come.buffer, go.buffer]);
}
function drive(fresh = false) {
  if (!driving || !D.R) return; D.rails = now.rails ?? []; D.railsAt = now.T; const o = D.step(now.T, now.x, now.z, now.look), states = o.states.slice(0, o.n * STATE), come = Float64Array.from(o.come.flat()), go = Float64Array.from(o.go.flat()); if (fresh || o.n || go.length) postMessage({ epoch: now.epoch, cars: { fresh, models: D.parts.values().next().value?.models ?? [], zero: D.zero, n: o.n, states, come, go } }, [states.buffer, come.buffer, go.buffer]);
}
onmessage = async ({ data: m }) => {
  try {
    if (m.open) { const o = m.open; reach = o.reach ?? reach; S = new Stream({ reach, most: o.most }); D = new Driving({ reach, most: o.cars, folk: S }); if (o.lights) { S.setLights(o.lights, 0); D.setLights(o.lights, 0); } about = await fetch(ROOT + 'about.json').then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.json() : { days: {} }, () => ({ days: {} })); postMessage({ about }); fill(); return; }
    if (m.jump) { now = { ...m.jump }; if (!S) return; S.off = now.off; S.zero = now.T; driving = false; if (about) tidy(wanted()); S.jump(now.T, now.x, now.z); step(); fill(); return; } // people first: setting the cars on their way takes up to a second
    if (m.at) { if (!now) return; if (Math.hypot(m.at.x - now.x, m.at.z - now.z) > LEAP) driving = false; /* somewhere else: the streets there have to be busy at once */ Object.assign(now, m.at); step(); drive(); fill(); return; }
    if (m.tell !== undefined) { postMessage({ ask: m.ask, tell: await tell(m.tell) }); return; } if (m.car) { postMessage({ ask: m.ask, tell: await tellCar(m.car) }); return; }
    if (m.ask !== undefined) postMessage({ ask: m.ask, near: S && now ? (m.wheels ? D.near(...m.near) : S.near(...m.near)).slice(0, m.most ?? 50) : [] });
  } catch (e) { console.error('[sf] life', e); }
};
