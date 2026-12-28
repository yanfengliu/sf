// Public shops and addresses at the houses built or found after the survey.
//   node tools/data/late.mjs                         counts only
//   const rows = await latePlaces()                  keyed by the local house number
//   rows.get(i) -> { addressed, fronts, inside, site }
// A front is already on the page. A pin inside the footprint is a possible
// tenant, never a new street door. Its level is the one on the open map, or
// null. A site is the public address of a school or shopping centre, not a
// number on this building. Keep it out of people's records and panels.
// City address points and schools, © OpenStreetMap contributors, ODbL.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, WORK } from './lib.mjs';
import { inRing } from './kit.mjs';
import { load } from './index.mjs';
import { parse } from './places.mjs';
import { unpack } from '../bake/pack.mjs';
import { SECTIONS, centre, unfold } from '../../src/world/town/record.js';
import { sheetsNear } from '../../src/world/sheets.js';
import { FROM_MAP } from '../../src/world/buildings/trades.js';

const read = f => JSON.parse(fs.readFileSync(path.join(WORK, f), 'utf8'));
const plain = s => (s ?? '').toLowerCase().replace(/^the /, '').replace(/\b(llc|inc|corp|company|limited|ltd)\b/g, '').replace(/[^a-z0-9]/g, '');
function same(a, b) {
  const x = plain(a), y = plain(b);
  return x && y && (x === y || Math.min(x.length, y.length) > 3 && (x.includes(y) || y.includes(x)));
}
const address = s => {
  const a = s.number && s.street && parse(s.number + ' ' + s.street);
  return a?.number && a.street ? a.number + ' ' + a.street : null;
};

// Large sites have several buildings. Require the address of the institution
// or at least two public tenants to agree with a city point on the same lot.
function siteOf(h, data) {
  if (h.no || h.homes || !h.lot) return null;
  const school = h.hall === 'school', retail = h.kind === 'shop';
  if (!school && !retail) return null;
  const lot = q => q.lot === h.lot;
  const points = data.addresses.filter(lot), signs = (school ? data.schools : data.shops).filter(q => lot(q) && q.name && !q.hidden && (school || q.group === 'shop'));
  const at = signs.map(address).filter(Boolean);
  if (new Set(at).size !== 1 || at.length < (school ? 1 : 2)) return null;
  const point = points.find(q => address(q) === at[0]);
  return point ? { number: point.number, street: point.street } : null;
}

export async function latePlaces() {
  const buildings = Object.values(read('houses/late.json')).filter(h => !h.hidden);
  const list = read('shops/list.json'), used = new Map(), out = new Map(), cache = new Map();
  for (const q of list) {
    const b = used.get(q.house) ?? []; b.push(q); used.set(q.house, b);
  }
  const sheet = (name, s) => {
    const k = name + s;
    if (!cache.has(k)) cache.set(k, load(name, { sheet: s, reach: false }));
    return cache.get(k);
  };
  for (let k = 0; k < SECTIONS; k++) {
    const [item] = await unpack(fs.readFileSync(path.join(ROOT, 'public/world/homes', k + '.bin')));
    const T = unfold(item);
    for (const h of buildings) {
      const i = h.house - T.from;
      if (i < 0 || i >= T.n) continue;
      const [x, z] = centre(T, i), ring = [];
      for (let j = T.start[i]; j < T.start[i + 1]; j++) ring.push([x + T.p[2 * j] / 50, z + T.p[2 * j + 1] / 50]);
      const radius = Math.max(...ring.map(([u, v]) => Math.hypot(x - u, z - v)));
      const parts = sheetsNear(x, z, radius + 1), rows = name => parts.flatMap(s => sheet(name, s));
      const shops = rows('shops'), own = used.get('c' + h.house) ?? [];
      const fronts = own.map(({ x, z, trade }) => ({ x, z, trade })), inside = [];
      for (const q of shops) {
        if (!q.name || q.hidden || !FROM_MAP[q.kind] || !inRing(ring, q.x, q.z)) continue;
        // A mall and its tenants share the same roof. Count only the tenants.
        if (q.kind === 'mall' || !(q.group === 'shop' || /^(restaurant|bar|cafe|fast_food|fitness_centre|ice_cream|pub)$/.test(q.kind))) continue;
        if (own.some(p => same(p.name, q.name)) || list.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 70 && same(p.name, q.name))) continue;
        inside.push({ x: q.x, z: q.z, trade: FROM_MAP[q.kind], level: q.level });
      }
      const addressed = !!(h.no && h.street);
      const site = addressed ? null : siteOf(h, { shops, schools: rows('schools'), addresses: rows('addresses') });
      out.set(h.house, { addressed, fronts, inside, site });
    }
  }
  if (out.size !== buildings.length) throw new Error('Check late building numbers against the current city files');
  return out;
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const rows = [...(await latePlaces()).values()], pins = rows.flatMap(r => r.inside);
  console.log(rows.length, 'buildings,', rows.filter(r => r.addressed).length, 'numbered,', rows.filter(r => r.site).length, 'with a site address only');
  console.log(rows.flatMap(r => r.fronts).length, 'shop fronts in', rows.filter(r => r.fronts.length).length, 'buildings');
  console.log(pins.length, 'other mapped businesses in', rows.filter(r => r.inside.length).length, 'buildings,', pins.filter(p => p.level !== null).length, 'with a floor recorded');
}
