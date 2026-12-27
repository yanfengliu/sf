// Every building of the city that holds homes or work, with its front door on the walking net → data/work/life/houses.json
//   { cols, rows }: lot, x, z (middle), door (spot on walk.bin), no, street, homes, m2 (floor area of a home), beds (bedrooms of a home), year, floors, block (index into blocks.json), kind (roll), then floor area in m² for
//   culture and schools, health, offices, shops, workshops, hotels; rec: number of the record in data/work/buildings.json on the finished sheet, else -1; key: the building key (survey number * 8 + part), for houses newer than the survey their number on the open map, 0 where the lot has homes and nobody has drawn the house
// Homes and floor areas: the lots and houses as the data session has mended them. Houses built or pulled down since the survey: data/work/houses/stock.json; the newest: late.json. Doors: the city's address points.
// node tools/bake/life/homes.mjs
import fs from 'node:fs'; import path from 'node:path'; import { RAW, WORK } from '../../data/lib.mjs'; import { load } from '../../data/index.mjs'; import { unpack } from '../pack.mjs';
import { DIR, read, proper } from './weave.mjs'; import { Walk, spot, WAY } from '../../../src/life/net.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a);
const rows = d => { const p = path.join(RAW, 'sfgov', d); return fs.readdirSync(p).filter(f => /^\d+\.json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(path.join(p, f), 'utf8'))); };
const walk = new Walk(await unpack(fs.readFileSync(path.join(DIR, 'walk.bin')))); log('streets');

// Lots: how many homes, how much floor of each kind, what the assessor says. Lots whose numbers hold together count as one, and so do lots under one house.
const USE = ['culture', 'medical', 'office', 'shops', 'industry', 'hotel'], L = load('lots'), B = load('buildings'), up = new Map(), root = k => { let r = k; while (up.has(r)) r = up.get(r); return r; }, join = (a, b) => { const p = root(a), q = root(b); if (p !== q) up.set(q, p); };
const housed = new Set(B.map(b => b.lot)); for (const l of L) for (const k of l.together ?? []) if (k !== l.lot) join(l.lot, k); for (const b of B) for (const k of b.also ?? []) if (!housed.has(k)) join(b.lot, k);
const lots = new Map(), lotOf = k => { const r = root(k); let l = lots.get(r); if (!l) lots.set(r, l = { k: r, homes: 0, use: [0, 0, 0, 0, 0, 0], years: [], m2: 0, beds: 0, n: 0, floors: 0, kinds: {}, at: [], built: [], land: 0 }); return l; };
for (const q of L) { const l = lotOf(q.lot); l.homes += q.homes ?? 0; USE.forEach((u, i) => { l.use[i] += q[u] ?? 0; }); if ((q.area ?? 1) > l.land) { l.land = q.area ?? 1; l.x = q.x; l.z = q.z; } for (const p of q.parcels ?? []) { if (p.year > 1840 && p.year < 2027) l.years.push(p.year); l.m2 += p.area ?? 0; l.beds += p.bedrooms ?? 0; l.n += p.units ?? 0; l.floors = Math.max(l.floors, p.stories ?? 0); if (p.use) l.kinds[p.use] = (l.kinds[p.use] ?? 0) + 1; } }
// Houses drawn since late December whose homes and floors the assessor's roll does not have yet: data/work/houses/late.json.
{ const f = path.join(WORK, 'houses/late.json'); let homes = 0, floors = 0; if (fs.existsSync(f)) for (const q of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')))) { if (!q.lot) continue; const l = lotOf(q.lot); if ((q.homes ?? 0) > l.homes) { homes += q.homes - l.homes; l.homes = q.homes; } USE.forEach((u, i) => { if ((q[u] ?? 0) > l.use[i]) { floors += q[u] - l.use[i]; l.use[i] = q[u]; } }); } log(`${homes} homes and ${Math.round(floors)} m² of new houses the roll does not have`); }
const keyed = new Map(load('addresses').map(a => [a.address, a])), own = new Map(), bases = new Set(); for (const q of rows('addresses')) { if (bases.has(q.eas_baseid)) continue; bases.add(q.eas_baseid); const a = keyed.get(+q.eas_baseid); if (!a?.lot) continue; const at = { x: a.x, z: a.z, no: +q.address_number || 0, st: proper({ street: q.street_name, st_type: q.street_type }) }; lotOf(a.lot).at.push(at); if (a.building) { const l = own.get(a.building); if (l) l.push(at); else own.set(a.building, [at]); } }
log(`${lots.size} lots with ${[...lots.values()].reduce((s, l) => s + l.homes, 0)} homes`);

// Houses: those of the survey that still stand, and the ones built since.
const file = path.join(WORK, 'houses/stock.json'), stock = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { gone: [], added: [] }, keyOf = id => { const [n, part] = id.split('.')[1].split('_'); return +n * 8 + +(part ?? 0); }, gone = new Set(stock.gone.map(keyOf)); let lost = 0;
for (const b of B) { if (gone.has(b.key)) continue; if (!b.lot) { lost++; continue; } if (b.main) lotOf(b.lot).built.push({ x: b.x, z: b.z, a: b.area, h: b.height || 3, key: b.key, rec: -1 }); }
const middle = p => { let s = 0, x = 0, z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; z += (a[1] + b[1]) * c; } return [x / s / 3, z / s / 3]; };
for (const o of stock.added) { if (!o.lot) continue; const [x, z] = middle(o.ring); lotOf(o.lot).built.push({ x, z, a: o.area, h: o.height || o.h || (o.floors ?? 3) * 3.1, key: o.id, rec: -1, fresh: true }); }
// The finished sheet draws its houses from records of its own: the one on the same lot whose middle is nearest.
const mine = JSON.parse(fs.readFileSync(path.join(WORK, 'buildings.json'), 'utf8')), near = new Map(); mine.forEach((q, i) => { const l = lots.get(root(q.lot)); if (l) { l.hero = true; const k = near.get(l); if (k) k.push(i); else near.set(l, [i]); } });
for (const [l, list] of near) { const free = new Set(list); for (const b of l.built) { let best = 30, r = -1; for (const i of free) { const d = Math.hypot(mine[i].o[0] - b.x, mine[i].o[1] - b.z); if (d < best) { best = d; r = i; } } if (r >= 0) { b.rec = r; free.delete(r); } } if (l.built.length === 0) for (const i of list) l.built.push({ x: mine[i].o[0], z: mine[i].o[1], a: mine[i].area, h: mine[i].h, key: 0, rec: i }); }
log(`${gone.size} houses gone, ${stock.added.length} new, ${lost} on no lot`);

// Census block of a point.
const list = read('blocks.json').list, index = new Map(list.map((b, i) => [b.id, i])), C = 100, grid = new Map(), polys = [];
for (const b of load('blocks')) { const i = index.get(b.block); if (i === undefined || !b.shape) continue; for (const [ring] of b.shape) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const p = polys.push({ i, ring, x0, x1, z0, z1 }) - 1; for (let u = Math.floor(x0 / C); u <= Math.floor(x1 / C); u++) for (let v = Math.floor(z0 / C); v <= Math.floor(z1 / C); v++) { const k = u * 4096 + v, l = grid.get(k); if (l) l.push(p); else grid.set(k, [p]); } } }
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const blockAt = (x, z) => { for (const p of grid.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) ?? []) { const q = polys[p]; if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && inside(q.ring, x, z)) return q.i; } let best = 1e9, r = -1; for (let i = 0; i < list.length; i++) { const d = Math.hypot(list[i].x - x, list[i].z - z); if (d < best) { best = d; r = i; } } return r; };

const nameOf = new Map(walk.names.map((n, i) => [n, i])), side = i => walk.kind[i] === WAY.WALK || walk.kind[i] === WAY.PLAZA || walk.kind[i] === WAY.ROAD, any = i => side(i) || walk.kind[i] === WAY.PATH || walk.kind[i] === WAY.STEPS, out = [], mid = a => a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 0; let named = 0, far = 0;
for (const l of lots.values()) {
  if (!l.homes && l.use.every(u => u < 20)) continue; let B = l.built.map(b => ({ ...b, w: b.a * Math.max(1, Math.round(b.h / 3.1)) })).sort((a, b) => b.w - a.w); if (!B.length) { if (l.homes < 1 || !(l.x > -9600 && l.x < 5000)) continue; B = [{ x: l.x, z: l.z, a: 100, h: 9, key: 0, rec: -1, w: 1 }]; }
  B = B.filter(b => b.w > B[0].w * (l.homes > 12 ? 0.2 : l.homes > 4 ? 0.45 : 0.75)); const W = B.reduce((s, b) => s + b.w, 0), size = l.m2 > 0 && l.n > 0 ? l.m2 / l.n : 0, kind = Object.entries(l.kinds).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''; let left = l.homes;
  B.forEach((b, i) => {
    const homes = i === B.length - 1 ? left : Math.min(left, Math.round(l.homes * b.w / W)); left -= homes; const at = (own.get(b.key) ?? l.at).map(a => ({ a, d: Math.hypot(a.x - b.x, a.z - b.z) })).sort((p, q) => p.d - q.d)[0]?.a ?? null, px = at?.x ?? b.x, pz = at?.z ?? b.z, n = at ? nameOf.get(at.st) : undefined;
    let e = n === undefined ? null : walk.near(px, pz, i => walk.name[i] === n && any(i), 70); if (e) named++; else { e = walk.near(px, pz, side, 90) ?? walk.near(px, pz, any, 400); if (!e) { far++; return; } }
    out.push([l.k, +b.x.toFixed(1), +b.z.toFixed(1), spot(e.edge, e.t), at?.no ?? 0, at?.st ?? '', homes, Math.round(size || (homes ? b.w * 0.82 / homes : 0)), l.n && l.beds ? +(l.beds / l.n).toFixed(1) : 0, mid(l.years), Math.round(l.floors || b.h / 3.1), blockAt(b.x, b.z), kind, ...l.use.map(u => Math.round(u * b.w / W)), b.rec, b.key]);
  });
}
const cols = ['lot', 'x', 'z', 'door', 'no', 'street', 'homes', 'm2', 'beds', 'year', 'floors', 'block', 'kind', 'culture', 'health', 'office', 'shop', 'work', 'hotel', 'rec', 'key']; fs.writeFileSync(path.join(DIR, 'houses.json'), JSON.stringify({ cols, rows: out }));
const total = i => out.reduce((s, r) => s + r[i], 0); log(`${out.length} buildings, ${total(6)} homes, ${named} doors on the street of their address, ${far} without a street; m²: ${cols.slice(13, 19).map((c, i) => c + ' ' + (total(13 + i) / 1e6).toFixed(2) + ' M').join(', ')}`);

// Against the census, block by block.
const got = new Int32Array(list.length); for (const r of out) got[r[11]] += r[6]; let off = 0, sum = 0, short = 0; list.forEach((b, i) => { sum += b.units; off += Math.abs(b.units - got[i]); short += Math.max(0, b.size[0] - got[i]); }); log(`census ${sum} homes in 2020; blocks differ by ${(off / sum * 100).toFixed(1)} % in all; ${short} lived-in homes are missing in their block`);
const J = out.filter(r => r[19] >= 0); log(`J3: ${J.length} buildings, ${J.reduce((s, r) => s + r[6], 0)} homes`);
