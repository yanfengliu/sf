// Lists of freely licensed photographs with their place: what is known about each picture, never the picture itself.
//   node tools/data/commons.mjs              Wikimedia Commons: every picture with coordinates in the city → data/raw/commons/  (an hour or two: ten questions a minute are allowed; goes on where it stopped)
//   node tools/data/commons.mjs panoramax    Panoramax: street photographs with their direction → data/raw/panoramax/
//   --fresh asks again. sets/photos.mjs makes the set `photos` out of both, also out of a list that is not finished.
// Both answer without account. No names of photographers are kept here beyond the raw answers; whoever uses a picture credits its author from the page the link leads to.
import fs from 'node:fs'; import path from 'node:path'; import { RAW } from './lib.mjs'; import { CLIENT, TODAY } from './kit.mjs';
const BOX = [-122.53, 37.69, -122.345, 37.845], DIR = path.join(RAW, 'commons'), PAN = path.join(RAW, 'panoramax'), API = 'https://commons.wikimedia.org/w/api.php', args = process.argv.slice(2), fresh = args.includes('--fresh'), wait = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(6) + ' s ', ...a);
// One question after the other, six seconds apart; when the service says it is too much, everybody waits as long as it asks for.
let due = 0;
async function ask(url, params) {
  const body = new URLSearchParams({ ...params, format: 'json', formatversion: '2', maxlag: '5' });
  for (let t = 0; ; t++) {
    while (due > Date.now()) await wait(due - Date.now()); due = Date.now() + 6100;
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'user-agent': CLIENT, 'content-type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(90000) });
      if (r.status === 429 || r.status >= 500) { const s = Math.max(+r.headers.get('retry-after') || 0, 10 * 2 ** Math.min(t, 5)); due = Date.now() + s * 1000; log('answer', r.status + ', waiting', s, 's'); throw new Error('answer ' + r.status); }
      const j = await r.json(); if (j.error?.code === 'maxlag') throw new Error('busy'); if (j.error) throw Object.assign(new Error(JSON.stringify(j.error).slice(0, 200)), { stop: true }); return j;
    } catch (e) { if (e.stop || t > 9) throw e; await wait(1500 * 2 ** Math.min(t, 5)); }
  }
}
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), save = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.new', JSON.stringify(d)); fs.renameSync(f + '.new', f); }, have = f => !fresh && fs.existsSync(f), pool = async (n, list, f) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await f(list[i++]); })); };
async function commons() {
  const G = path.join(DIR, 'places.json'), K = path.join(DIR, 'search.json'), O = path.join(DIR, 'order.json'), CELL = 40, MOST = 20; let all;
  if (have(G)) all = read(G); else { // squares are quartered until fewer than 500 pictures are in each, but not below 100 m², which the service refuses
    all = new Map(); let asked = 0; const todo = [], busy = new Set(), keep = () => save(K, { all: [...all.values()], todo: [...busy, ...todo] }); if (have(K)) { const k = read(K); for (const q of k.all) all.set(q[0], q); todo.push(...k.todo); log('goes on with', all.size, 'pictures,', todo.length, 'squares left'); } else for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) todo.push([BOX[0] + (BOX[2] - BOX[0]) * i / 6, BOX[1] + (BOX[3] - BOX[1]) * j / 6, BOX[0] + (BOX[2] - BOX[0]) * (i + 1) / 6, BOX[1] + (BOX[3] - BOX[1]) * (j + 1) / 6]);
    while (todo.length) {
      const b = todo.pop(); busy.add(b); const j = await ask(API, { action: 'query', list: 'geosearch', gsbbox: `${b[3].toFixed(6)}|${b[0].toFixed(6)}|${b[1].toFixed(6)}|${b[2].toFixed(6)}`, gsnamespace: '6', gslimit: '500', gsprimary: 'all' }), l = j.query.geosearch; asked++;
      if (l.length >= 500 && b[2] - b[0] > 0.0003) { const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; todo.push([b[0], b[1], x, y], [x, b[1], b[2], y], [b[0], y, x, b[3]], [x, y, b[2], b[3]]); } else { if (l.length >= 500) log('more than 500 pictures at one spot, only 500 kept:', b.map(v => v.toFixed(5)).join(' ')); for (const q of l) all.set(q.pageid, [q.pageid, q.title, q.lat, q.lon, q.primary ? 1 : 0]); }
      busy.delete(b); if (asked % 5 === 0) keep(); if (asked % 20 === 0) log('squares asked', asked, 'left', todo.length, 'pictures', all.size);
    }
    all = [...all.values()].sort((a, b) => a[0] - b[0]); save(G, all); log('pictures with a place', all.length);
  }
  // First one picture of every square of 40 m, then a second one, and so on: a list that is not finished covers the whole city. Museums and conferences have hundreds of pictures at one spot; twenty are enough.
  let order; if (have(O)) order = read(O); else { const at = new Map(), l = []; for (const q of [...all].sort((a, b) => b[0] - a[0])) { const k = Math.floor(q[3] * 88000 / CELL) + ' ' + Math.floor(q[2] * 111000 / CELL), n = at.get(k) ?? 0; at.set(k, n + 1); if (n < MOST) l.push([n, q[0]]); } order = l.sort((a, b) => a[0] - b[0]).map(q => q[1]); save(O, order); log(at.size, 'squares with pictures,', order.length, 'of', all.length, 'pictures to ask about'); }
  const parts = []; for (let i = 0; i < order.length; i += 50) parts.push([i / 50, order.slice(i, i + 50)]); const left = parts.filter(([i]) => !have(path.join(DIR, 'info', i + '.json'))); let n = 0; log(left.length, 'of', parts.length, 'portions to ask');
  for (const [i, ids] of left) {
    const j = await ask(API, { action: 'query', pageids: ids.join('|'), prop: 'imageinfo|coordinates|revisions', iiprop: 'extmetadata|size|mime|timestamp', iiextmetadatafilter: 'LicenseShortName|License|DateTimeOriginal|AttributionRequired|ImageDescription|Categories|Restrictions', iiextmetadatalanguage: 'en', coprop: 'type|dim', coprimary: 'all', colimit: '500', rvprop: 'content', rvslots: 'mediainfo' });
    save(path.join(DIR, 'info', i + '.json'), j.query.pages.filter(p => p.imageinfo).map(p => {
      const q = p.imageinfo[0], m = q.extmetadata ?? {}, of = v => v?.mainsnak?.datavalue?.value; let s = {}; try { const e = JSON.parse(p.revisions?.[0]?.slots?.mediainfo?.content ?? '{}').statements; if (e && !Array.isArray(e)) s = e; } catch { /* nothing told */ } const cam = s.P1259?.[0], c = of(cam), o = of(s.P9149?.[0]), told = of(s.P571?.[0]), ids = k => (s[k] ?? []).map(v => of(v)?.id).filter(Boolean);
      return { id: p.pageid, title: p.title, w: q.width, h: q.height, mime: q.mime, put: q.timestamp, licence: m.LicenseShortName?.value, code: m.License?.value, date: m.DateTimeOriginal?.value, credit: m.AttributionRequired?.value, limits: m.Restrictions?.value || null, text: m.ImageDescription?.value?.slice(0, 1500), cats: m.Categories?.value, at: p.coordinates?.map(k => [k.lat, k.lon, k.type ?? null, k.dim ?? null, k.primary ? 1 : 0]), camera: c ? [c.latitude, c.longitude] : null, heading: cam?.qualifiers?.P7787?.[0]?.datavalue?.value?.amount ?? null, object: o ? [o.latitude, o.longitude] : null, day: told?.time ?? null, precision: told?.precision ?? null, given: ids('P275'), status: ids('P6216')[0] ?? null, shows: ids('P180'), quality: ids('P6731') };
    })); if (++n % 20 === 0) log('portions', n, 'of', left.length);
  }
  // Names of what the pictures show, in English, for things shown more than once.
  const count = new Map(); for (const [i] of parts) for (const q of read(path.join(DIR, 'info', i + '.json'))) for (const s of q.shows) count.set(s, (count.get(s) || 0) + 1); const L = path.join(DIR, 'things.json'), known = fs.existsSync(L) ? read(L) : {}, want = [...count].filter(([k, c]) => c > 1 && !(k in known)).sort((a, b) => b[1] - a[1]).map(q => q[0]), lots = []; for (let i = 0; i < want.length; i += 50) lots.push(want.slice(i, i + 50)); log(count.size, 'things shown,', want.length, 'more than once');
  for (const l of lots) { const j = await ask('https://www.wikidata.org/w/api.php', { action: 'wbgetentities', ids: l.join('|'), props: 'labels|claims', languages: 'en' }); for (const e of Object.values(j.entities ?? {})) known[e.id] = { name: e.labels?.en?.value ?? null, kinds: (e.claims?.P31 ?? []).map(s => s.mainsnak?.datavalue?.value?.id).filter(Boolean).slice(0, 4) }; save(L, known); }
  save(path.join(DIR, 'about.json'), { name: 'Wikimedia Commons, pictures with coordinates in San Francisco', url: 'https://commons.wikimedia.org/', licence: 'each picture its own, see its page', day: TODAY, rows: order.length, found: all.length }); log('done', order.length, 'of', all.length, 'pictures,', Object.keys(known).length, 'things shown');
}
async function panoramax() {
  const F = path.join(PAN, 'places.json'); if (have(F)) return log('there already'); const all = new Map(), n = 24, todo = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) todo.push([BOX[0] + (BOX[2] - BOX[0]) * i / n, BOX[1] + (BOX[3] - BOX[1]) * j / n, BOX[0] + (BOX[2] - BOX[0]) * (i + 1) / n, BOX[1] + (BOX[3] - BOX[1]) * (j + 1) / n]); let asked = 0;
  await pool(3, todo, async function one(b) { for (let t = 0; ; t++) try { const r = await fetch(`https://api.panoramax.xyz/api/search?bbox=${b.map(v => v.toFixed(6)).join(',')}&limit=1000`, { headers: { 'user-agent': CLIENT }, signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error('answer ' + r.status); const l = (await r.json()).features ?? []; asked++; for (const q of l) { const p = q.properties, lic = q.links?.find(k => k.rel === 'license'); all.set(q.id, { id: q.id, at: q.geometry.coordinates, heading: p['view:azimuth'] ?? null, date: p.datetime ?? null, licence: p.license ?? lic?.title ?? null, field: p['pers:interior_orientation']?.field_of_view ?? null, size: p['pers:interior_orientation']?.sensor_array_dimensions ?? null, collection: q.collection }); } if (l.length >= 1000 && b[2] - b[0] > 0.0002) { const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; for (const c of [[b[0], b[1], x, y], [x, b[1], b[2], y], [b[0], y, x, b[3]], [x, y, b[2], b[3]]]) await one(c); } if (asked % 100 === 0) log('squares', asked, 'photographs', all.size); return; } catch (e) { if (t > 5) throw e; await wait(1500 * 2 ** t); } });
  save(F, [...all.values()]); save(path.join(PAN, 'about.json'), { name: 'Panoramax, street photographs in San Francisco', url: 'https://panoramax.xyz/', licence: 'CC BY-SA 4.0 or as given with each photograph', day: TODAY, rows: all.size }); log('photographs', all.size);
}
if (args.includes('panoramax')) await panoramax(); else await commons();
