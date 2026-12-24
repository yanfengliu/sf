// Every building of the city that holds homes or work, with its front door on the walking net → data/work/life/houses.json
//   { cols, rows }: lot, x, z (middle), door (spot on walk.bin), no, street, homes, m2 (floor area of a home), beds (bedrooms of a home), year, floors, block (index into blocks.json), kind (roll), then floor area in m² for
//   culture and schools, health, offices, shops, workshops, hotels; and rec: number of the record in data/work/buildings.json on the finished sheet, else -1
// Homes and floor areas: the city's land use database. Year, bedrooms, kind: assessor's roll. Doors: the city's address points. Outlines: the building survey, on J3 the traced houses.
// node tools/bake/life/homes.mjs
import fs from 'node:fs'; import path from 'node:path'; import { RAW, WORK, toLocal } from '../../data/lib.mjs'; import { load } from '../../data/index.mjs'; import { unpack } from '../pack.mjs';
import { DIR, read, proper } from './weave.mjs'; import { Walk, spot, WAY } from '../../../src/life/net.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), FT = 0.0929;
const rows = d => { const p = path.join(RAW, 'sfgov', d); return fs.readdirSync(p).filter(f => /^\d+\.json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(path.join(p, f), 'utf8'))); };
const walk = new Walk(await unpack(fs.readFileSync(path.join(DIR, 'walk.bin')))); log('streets');

// Lots: which parcels belong together, what stands on them.
const lotOf = new Map(rows('lotfacts').map(q => [q.blklot, q.mapblklot])), lots = new Map(), lot = k => { let l = lots.get(k); if (!l) lots.set(k, l = { k, homes: 0, use: [0, 0, 0, 0, 0, 0], years: [], m2: 0, beds: 0, n: 0, floors: 0, kinds: {}, at: [], built: [] }); return l; }, USE = ['cie', 'med', 'mips', 'retail', 'pdr', 'visitor'];
const whole = new Map(); for (const q of rows('landuse')) { const ids = [...(q.mapblklot ?? '').matchAll(/[0-9A-Z]{7,8}/g)].map(m => m[0]); if (!ids.length) continue; const [x, z] = toLocal(+q.centroid_1, +q.centroid_l), l = lot(ids[0]); l.homes += +q.resunits || 0; l.x = x; l.z = z; USE.forEach((u, i) => { l.use[i] += (+q[u] || 0) * FT; }); for (const id of ids) whole.set(id, l); }
for (const q of rows('roll')) { const l = whole.get(lotOf.get(q.parcel_number) ?? q.parcel_number); if (!l) continue; const y = +q.year_property_built; if (y > 1840 && y < 2027) l.years.push(y); l.m2 += (+q.property_area || 0) * FT; l.beds += +q.number_of_bedrooms || 0; l.n += +q.number_of_units || 0; l.floors = Math.max(l.floors, +q.number_of_stories || 0); l.kinds[q.use_code] = (l.kinds[q.use_code] ?? 0) + 1; }
const bases = new Set(); for (const q of rows('addresses')) { if (bases.has(q.eas_baseid)) continue; bases.add(q.eas_baseid); const l = whole.get(lotOf.get(q.parcel_number) ?? q.parcel_number); if (!l) continue; const [x, z] = toLocal(+q.longitude, +q.latitude); l.at.push({ x, z, no: +q.address_number || 0, st: proper({ street: q.street_name, st_type: q.street_type }) }); }
log(`${lots.size} lots with ${[...lots.values()].reduce((s, l) => s + l.homes, 0)} homes`);

// Outlines.
const HERO = [-420, -900, 620, 420], inHero = (x, z) => x > HERO[0] && x < HERO[2] && z > HERO[1] && z < HERO[3];
const middle = p => { let s = 0, x = 0, z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; z += (a[1] + b[1]) * c; } return Math.abs(s) < 1 ? null : { x: x / s / 3, z: z / s / 3, a: Math.abs(s) / 2 }; };
let lost = 0; for (const f of fs.readdirSync(path.join(RAW, 'datasf/footprints')).filter(f => /^\d+\.json$/.test(f))) for (const q of JSON.parse(fs.readFileSync(path.join(RAW, 'datasf/footprints', f), 'utf8'))) {
  const l = whole.get((q.mblr ?? '').slice(2)); if (!l) { lost++; continue; } (q.shape?.coordinates ?? []).forEach((poly, part) => { const m = middle(poly[0].map(c => toLocal(c[0], c[1]))); if (!m || m.a < 25 || inHero(m.x, m.z)) return; l.built.push({ ...m, h: +q.hgt_median_m || 3, key: +q.sf16_bldgid.split('.')[1] * 8 + part, rec: -1 }); });
}
JSON.parse(fs.readFileSync(path.join(WORK, 'buildings.json'), 'utf8')).forEach((q, i) => { const l = whole.get(lotOf.get(q.lot) ?? q.lot); if (!l) return; l.built.push({ x: q.o[0], z: q.o[1], a: q.area, h: q.h, key: i, rec: i }); l.hero = true; });
log(`outlines matched, ${lost} belong to no lot`);

// Census block of a point.
const list = read('blocks.json').list, index = new Map(list.map((b, i) => [b.id, i])), C = 100, grid = new Map(), polys = [];
for (const b of load('blocks')) { const i = index.get(b.block); if (i === undefined || !b.shape) continue; for (const [ring] of b.shape) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const p = polys.push({ i, ring, x0, x1, z0, z1 }) - 1; for (let u = Math.floor(x0 / C); u <= Math.floor(x1 / C); u++) for (let v = Math.floor(z0 / C); v <= Math.floor(z1 / C); v++) { const k = u * 4096 + v, l = grid.get(k); if (l) l.push(p); else grid.set(k, [p]); } } }
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const blockAt = (x, z) => { for (const p of grid.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) ?? []) { const q = polys[p]; if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && inside(q.ring, x, z)) return q.i; } let best = 1e9, r = -1; for (let i = 0; i < list.length; i++) { const d = Math.hypot(list[i].x - x, list[i].z - z); if (d < best) { best = d; r = i; } } return r; };

const nameOf = new Map(walk.names.map((n, i) => [n, i])), side = i => walk.kind[i] === WAY.WALK || walk.kind[i] === WAY.PLAZA || walk.kind[i] === WAY.ROAD, any = i => side(i) || walk.kind[i] === WAY.PATH || walk.kind[i] === WAY.STEPS, out = [], mid = a => a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 0; let named = 0, far = 0;
for (const l of lots.values()) {
  if (!l.homes && l.use.every(u => u < 20)) continue; let B = l.built.map(b => ({ ...b, w: b.a * Math.max(1, Math.round(b.h / 3.1)) })).sort((a, b) => b.w - a.w); if (!B.length) { if (l.homes < 1 || !(l.x > -9600 && l.x < 5000)) continue; B = [{ x: l.x, z: l.z, a: 100, h: 9, key: -1, rec: -1, w: 1 }]; }
  B = B.filter(b => b.w > B[0].w * (l.homes > 12 ? 0.2 : l.homes > 4 ? 0.45 : 0.75)); const W = B.reduce((s, b) => s + b.w, 0), size = l.m2 > 0 && l.n > 0 ? l.m2 / l.n : 0, kind = Object.entries(l.kinds).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''; let left = l.homes;
  B.forEach((b, i) => {
    const homes = i === B.length - 1 ? left : Math.min(left, Math.round(l.homes * b.w / W)); left -= homes; const at = l.at.map(a => ({ a, d: Math.hypot(a.x - b.x, a.z - b.z) })).sort((p, q) => p.d - q.d)[0]?.a ?? null, px = at?.x ?? b.x, pz = at?.z ?? b.z, n = at ? nameOf.get(at.st) : undefined;
    let e = n === undefined ? null : walk.near(px, pz, i => walk.name[i] === n && any(i), 70); if (e) named++; else { e = walk.near(px, pz, side, 90) ?? walk.near(px, pz, any, 400); if (!e) { far++; return; } }
    out.push([l.k, +b.x.toFixed(1), +b.z.toFixed(1), spot(e.edge, e.t), at?.no ?? 0, at?.st ?? '', homes, Math.round(size || (homes ? b.w * 0.82 / homes : 0)), l.n && l.beds ? +(l.beds / l.n).toFixed(1) : 0, mid(l.years), Math.round(l.floors || b.h / 3.1), blockAt(b.x, b.z), kind, ...l.use.map(u => Math.round(u * b.w / W)), b.rec]);
  });
}
const cols = ['lot', 'x', 'z', 'door', 'no', 'street', 'homes', 'm2', 'beds', 'year', 'floors', 'block', 'kind', 'culture', 'health', 'office', 'shop', 'work', 'hotel', 'rec']; fs.writeFileSync(path.join(DIR, 'houses.json'), JSON.stringify({ cols, rows: out }));
const total = i => out.reduce((s, r) => s + r[i], 0); log(`${out.length} buildings, ${total(6)} homes, ${named} doors on the street of their address, ${far} without a street; m²: ${cols.slice(13, 19).map((c, i) => c + ' ' + (total(13 + i) / 1e6).toFixed(2) + ' M').join(', ')}`);

// Against the census, block by block.
const got = new Int32Array(list.length); for (const r of out) got[r[11]] += r[6]; let off = 0, sum = 0, short = 0; list.forEach((b, i) => { sum += b.units; off += Math.abs(b.units - got[i]); short += Math.max(0, b.size[0] - got[i]); }); log(`census ${sum} homes in 2020; blocks differ by ${(off / sum * 100).toFixed(1)} % in all; ${short} lived-in homes are missing in their block`);
const J = out.filter(r => r[19] >= 0); log(`J3: ${J.length} buildings, ${J.reduce((s, r) => s + r[6], 0)} homes`);
