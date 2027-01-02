// node regions/silhouettes/check.mjs  (needs the data of this computer: public/world, data/work)
// Every tower stands inside the outline of its church in the map, its top agrees with the laser scan within 1.5 m, no tower stands in a street, and no church reaches into a neighbour's house.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), at = p => import(pathToFileURL(path.join(ROOT, p)).href), disk = p => path.join(ROOT, p);
for (const f of ['public/world/homes/0.bin', 'data/work/houses/scan.top.u16', 'data/work/osm/city.json']) if (!fs.existsSync(disk(f))) { console.log('skipped: no ' + f); process.exit(0); }
const { unpack } = await at('tools/bake/pack.mjs'), { unpack: open } = await at('src/world/pack.js'), { centre, recordOf, sampler, unfold } = await at('src/world/town/record.js');
const { CHURCHES, ringOf, world } = await at('regions/silhouettes/plan.js'), { STEEPLES } = await at('regions/silhouettes/steeples.js'), { Recorder } = await at('src/world/assets/landmarks/recorder.js'), { church, steeple } = await at('regions/silhouettes/churches.js');

const land = fs.readFileSync(disk('public/world/land.bin'));
const [l] = await open(land.buffer.slice(land.byteOffset, land.byteOffset + land.byteLength), async b => new Uint8Array(zlib.inflateRawSync(b)), (it, k) => k === 'city');
const ground = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array });
const homes = []; for (let k = 0; k < 14; k++) { const f = disk(`public/world/homes/${k}.bin`); if (fs.existsSync(f)) homes.push(unfold((await unpack(fs.readFileSync(f)))[0])); }
const where = []; for (const t of homes) for (let i = 0; i < t.n; i++) { const c = centre(t, i); where.push([c[0], c[1], t, i]); }
const near = (x, z, d) => where.filter(w => Math.abs(w[0] - x) < d && Math.abs(w[1] - z) < d).map(([, , t, i]) => recordOf(t, t.from + i, ground));
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const away = (P, x, z) => Math.min(...P.map((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }));
const ringW = r => r.ring.map(([u, v]) => { const c = Math.cos(r.a), s = Math.sin(r.a); return [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]; });

const M = JSON.parse(fs.readFileSync(disk('data/work/houses/scan.json'))), fd = fs.openSync(disk('data/work/houses/scan.top.u16'));
const laser = (x, z, r, keep) => { let top = -1e9; const row = new Uint16Array(Math.ceil(2 * r / M.res) + 1); for (let j = Math.floor((z - r - M.z0) / M.res); j <= (z + r - M.z0) / M.res; j++) { const i = Math.floor((x - r - M.x0) / M.res); fs.readSync(fd, Buffer.from(row.buffer), 0, row.length * 2, (j * M.W + i) * 2); for (let k = 0; k < row.length; k++) if (row[k] && keep(M.x0 + (i + k + 0.5) * M.res - x, M.z0 + (j + 0.5) * M.res - z)) top = Math.max(top, row[k] / 20 - 50); } return top; };

const osm = JSON.parse(fs.readFileSync(disk('data/work/osm/city.json'))), HALF = { primary: 7, secondary: 6, tertiary: 5, residential: 4, unclassified: 4, living_street: 3 };
const roads = (Array.isArray(osm.ways) ? osm.ways : Object.values(osm.ways)).filter(w => HALF[w.t?.highway]);
const street = (x, z) => { let best = 1e9; for (const w of roads) for (let i = 0; i + 1 < w.p.length; i++) { const a = w.p[i], b = w.p[i + 1]; if (Math.abs(a[0] - x) > 200 || Math.abs(a[1] - z) > 200) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - HALF[w.t.highway]); } return best; };

let bad = 0; const no = s => { bad++; console.log('  WRONG ' + s); };
const all = [...Object.entries(CHURCHES).map(([id, p]) => ({ id, p, build: church(id), at: world(p, ...p.in), towers: p.towers, y: p.y, turn: p.a, o: p.o })),
  ...STEEPLES.map(t => ({ id: 'steeple-' + t[7], build: steeple(t), at: [t[0], t[1]], towers: [[0, 0, t[4] * 2, t[5]]], y: t[2], turn: t[3], o: [t[0], t[1]] }))];
for (const e of all) {
  const round = near(e.at[0], e.at[1], 140), own = round.find(r => inPoly(ringW(r), ...e.at));
  if (!own) { no(`${e.id}: no house of the map under it`); continue; }
  const mine = ringW(own), c = new Recorder(true); await e.build(c, true); const P = c.single().position, cs = Math.cos(e.turn), sn = Math.sin(e.turn), line = [];
  for (const [u, v, w, apex] of e.towers) {
    const h = w / 2, T = (du, dv) => [e.o[0] + (u + du) * cs + (v + dv) * sn, e.o[1] - (u + du) * sn + (v + dv) * cs], [x, z] = T(0, 0);
    const out = Math.max(...[[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => { const q = T(a, b); return inPoly(mine, ...q) ? 0 : away(mine, ...q); }));
    let model = -1e9; for (let i = 0; i < P.length; i += 3) { const a = P[i] - x, b = P[i + 2] - z; if (Math.abs(a * cs - b * sn) < h + 0.2 && Math.abs(a * sn + b * cs) < h + 0.2) model = Math.max(model, P[i + 1] - e.y); }
    const seen = laser(x, z, (h + 0.5) * 1.42, (a, b) => Math.abs(a * cs - b * sn) < h + 0.4 && Math.abs(a * sn + b * cs) < h + 0.4) - e.y, room = street(x, z) - h;
    line.push(`${model.toFixed(1)}/${seen.toFixed(1)}`);
    if (out > (e.id === 'tin-how' ? 2 : 0.75)) no(`${e.id}: a tower at u ${u} v ${v} reaches ${out.toFixed(1)} m out of its church`);
    if (Math.abs(model - seen) > 1.5) no(`${e.id}: the tower at u ${u} v ${v} is ${model.toFixed(1)} m high, the laser has ${seen.toFixed(1)}`);
    if (Math.abs(apex - model) > 1.5) no(`${e.id}: plan says ${apex}, the shape reaches ${model.toFixed(1)}`);
    if (room < 0) no(`${e.id}: a tower stands ${(-room).toFixed(1)} m into a street`);
  }
  // nothing grows into a neighbour: corners of the shape outside the own outline, inside another house, below its roof
  const others = round.filter(r => r.id !== own.id).map(r => ({ r, W: ringW(r) })); let into = 0, far = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], z = P[i + 2]; if (inPoly(mine, x, z)) continue; far = Math.max(far, away(mine, x, z)); for (const o of others) if (P[i + 1] > o.r.y + 0.5 && P[i + 1] < o.r.y + (o.r.top ?? o.r.h) && inPoly(o.W, x, z) && away(o.W, x, z) > 0.4) { into++; break; } }
  if (into) no(`${e.id}: ${into} corners of the shape are inside a neighbour's house`);
  if (!e.id.startsWith('steeple')) console.log(`${e.id.padEnd(26)} towers model/laser ${line.join(' ') || '-'}; reaches ${far.toFixed(1)} m past its outline`);
}
console.log(`${all.length} places, ${all.reduce((a, e) => a + e.towers.length, 0)} towers: ${bad ? bad + ' things to put right' : 'nothing wrong'}`); process.exit(bad ? 1 : 0);
