// Markets, feasts, ball games and small customs with a place and an hour (tools/life/customs.json), and what the regions' sessions add or correct (regions/<region>/places.js).
//   const R = await regions(kinds, log)      → { places, events, habits } of all regions; a broken file or line is reported and left out
//   const list = customs({ places, put, log, events, habits })      → entries for life.bin as src/life/customs.js reads them; put(kind, name, x, z) makes a new place and returns its number, or -1
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { ROOT, toLocal } from '../../data/lib.mjs'; import { ACTS } from '../../../src/life/acts.js';
export const plain = s => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const hyp = Math.hypot, num = v => typeof v === 'number' && Number.isFinite(v), pair = v => Array.isArray(v) && v.length === 2 && v.every(num);
export async function regions(kinds, log, dir = path.join(ROOT, 'regions')) {
  const out = { places: [], events: [], habits: [] }; for (const r of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    const f = path.join(dir, r, 'places.js'); if (!fs.existsSync(f)) continue; let D; try { D = (await import(pathToFileURL(f))).default; } catch (e) { log(`regions/${r}/places.js cannot be read: ${e.message}`); continue; }
    const bad = (what, q, why) => log(`regions/${r}/places.js: ${what} "${q.name ?? q.doing ?? '?'}" left out, ${why}`); let n = 0;
    for (const q of D?.places ?? []) { if (!q.name || !pair(q.at)) bad('place', q, 'needs name and at'); else if (q.kind && !(q.kind in kinds)) bad('place', q, `no kind "${q.kind}"`); else if (!q.src) bad('place', q, 'has no source'); else { n++; out.places.push({ name: q.name, near: q.at, kind: q.kind, hours: q.hours, seats: q.seats, size: q.size, rooms: q.rooms, level: q.level, food: q.food, called: q.called, closed: q.gone || undefined, region: r }); } }
    for (const what of ['events', 'habits']) for (const q of D?.[what] ?? []) { const at = q.at ?? q.route?.[Math.floor(q.route.length / 2)]; if (!pair(at)) bad(what, q, 'needs at or route'); else if (!num(q.from) || !num(q.to) || !num(q.people)) bad(what, q, 'needs from, to and people'); else if (!q.src) bad(what, q, 'has no source'); else { n++; out[what].push({ ...q, id: `${r}-${plain(q.name ?? q.doing)}`, xz: at }); } }
    log(`regions/${r}/places.js: ${n} entries`);
  } return out;
}
// What people do there: a word of ACTS where one fits, else the phrase of the list. Whoever moves is counted under sport.
const SPORT = new Set(['dance', 'skate', 'bocce', 'bowls', 'football', 'archery', 'run', 'bike', 'exercise', 'yoga', 'tennis', 'climb']), kindOf = q => { const s = `${q.name ?? ''} ${q.say ?? q.doing ?? ''}`.toLowerCase(); return /market/.test(s) ? 'market' : /parade/.test(s) ? 'parade' : /firework/.test(s) ? 'fireworks' : /food truck/.test(s) ? 'food' : /concert|music/.test(s) ? 'concert' : /\bmass\b|service|prayer/.test(s) ? 'service' : 'fair'; };
const PLACE = { market: 'market', food: 'market', night: 'market', game: 'arena' }, OPEN = new Set(['park', 'beach', 'playground', 'court', 'sight', 'dogpark']);
export function customs({ places, put, log, events = [], habits = [], file = path.join(ROOT, 'tools/life/customs.json') }) {
  const D = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { events: [], habits: [] }, out = [], here = q => q.xz ?? toLocal(q.ll[1], q.ll[0]);
  const near = (x, z, ok, reach) => { let best = -1, low = reach; for (const p of places) { if (!ok(p)) continue; const d = hyp(p.x - x, p.z - z); if (d < low) { low = d; best = p.id; } } return best; };
  const add = (q, habit) => {
    if (q.skip) return; const [x, z] = here(q), kind = habit ? 'habit' : q.kind ?? kindOf(q), name = q.name ?? '', word = q.doing in ACTS && !q.shifts ? q.doing : null, act = q.shifts ? 'perform' : kind === 'market' ? 'shop' : word && ACTS[word].now.includes('{at}') && !/^(music|cards|dance|chess)$/.test(word) ? word : SPORT.has(q.doing) ? 'active' : 'event';
    let say = q.say ?? (word ? ACTS[word].now.replace(/\s*\{\w+\}/g, '') : q.doing), did = q.did ?? (word ? ACTS[word].then.replace(/\s*\{\w+\}/g, '') : 'was ' + say); let loc = -1; if (kind === 'service') loc = near(x, z, p => p.kind === 'church' && p.name, 130); else if (q.place) loc = near(x, z, p => plain(p.name) === plain(q.place), 900); else if (!(kind in PLACE)) loc = near(x, z, p => OPEN.has(p.kind) && p.name, 90);
    if (loc < 0) loc = put(PLACE[kind] ?? 'spot', q.place ?? (kind in PLACE ? name : ''), x, z); if (loc < 0) { log(`no way leads to ${q.id}`); return; } const at = places[loc].name, where = !!at && !/ (at|in|on|along) /.test(' ' + say + ' '); // is the name of the place still to be said?
    out.push({ id: q.id, name, loc, on: q.on ?? { wd: q.days ?? 'Mo-Su' }, from: q.from, to: q.to, people: q.people, stay: q.stay, act, say, did, where, kind, habit, visitors: q.visitors ?? 0, ...(q.who ? { who: q.who } : {}), ...(q.shifts ? { shifts: q.shifts } : {}), ...(q.closes?.length ? { closes: q.closes } : {}) });
  };
  for (const q of [...events, ...(D.events ?? [])]) add(q, false); for (const q of [...habits, ...(D.habits ?? [])]) add(q, true);
  log(`${out.length} customs: ${out.filter(c => !c.habit).length} organized, ${out.filter(c => c.habit).length} of their own accord; at a corner without a name: ${out.filter(c => !places[c.loc].name).map(c => c.id).join(', ') || 'none'}`); return out;
}
