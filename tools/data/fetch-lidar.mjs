// 2023 USGS lidar (public domain) for a local box, straight from the public EPT store.
// Usage: node tools/data/fetch-lidar.mjs <name> <xmin> <zmin> <xmax> <zmax> <maxDepth>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { cached, get, pool, localToLonLat, toLocal, WORK } from './lib.mjs';
const { createLazPerf } = createRequire(import.meta.url)('laz-perf');
const [name, x0, z0, x1, z1, maxD] = [process.argv[2], ...process.argv.slice(3).map(Number)];
const BASE = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SanFrancisco_1_B23/';
const R = 6378137, merc = (lon, lat) => [R * lon * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
const unmerc = (X, Y) => [X / R * 180 / Math.PI, (2 * Math.atan(Math.exp(Y / R)) - Math.PI / 2) * 180 / Math.PI];
const ept = JSON.parse(await cached('lidar/ept.json', () => get(BASE + 'ept.json')));
const [bx, by, bz, BX] = ept.bounds, span = BX - bx;
const cs = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => merc(...localToLonLat(x, z)));
const q = [Math.min(...cs.map(c => c[0])), Math.min(...cs.map(c => c[1])), Math.max(...cs.map(c => c[0])), Math.max(...cs.map(c => c[1]))];
const hits = k => { const [d, x, y] = k.split('-').map(Number), s = span / 2 ** d; return d <= maxD && bx + x * s < q[2] && bx + (x + 1) * s > q[0] && by + y * s < q[3] && by + (y + 1) * s > q[1]; };
const nodes = [], seen = new Set();
async function walk(k) {
  if (seen.has(k)) return; seen.add(k);
  const h = JSON.parse(await cached(`lidar/h/${k}.json`, () => get(`${BASE}ept-hierarchy/${k}.json`)));
  const sub = [];
  for (const [kk, c] of Object.entries(h)) if (hits(kk)) { if (c === -1) sub.push(kk); else if (c > 0) nodes.push(kk); }
  await Promise.all(sub.map(walk));
}
await walk('0-0-0-0');
const uniq = [...new Set(nodes)];
console.log(name, 'tiles', uniq.length, 'by depth', JSON.stringify(uniq.reduce((o, k) => { const d = k.split('-')[0]; o[d] = (o[d] || 0) + 1; return o; }, {})));
if (process.argv.includes('--list')) process.exit();
const t0 = Date.now(); let bytes = 0;
const bufs = await pool(uniq, 24, async k => { const b = await cached(`lidar/t/${k}.laz`, () => get(`${BASE}ept-data/${k}.laz`)); bytes += b.length; return b; });
console.log('fetched MB', (bytes / 1e6).toFixed(1), ((Date.now() - t0) / 1000).toFixed(1) + 's');
const LP = await createLazPerf(); const out = [];
let total = 0;
for (const b of bufs) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), fmt = b[104] & 63, len = dv.getUint16(105, true);
  const cnt = b[25] >= 4 ? Number(dv.getBigUint64(247, true)) : dv.getUint32(107, true);
  const sc = [131, 139, 147].map(o => dv.getFloat64(o, true)), of = [155, 163, 171].map(o => dv.getFloat64(o, true));
  const fp = LP._malloc(b.length); LP.HEAPU8.set(b, fp); const z = new LP.LASZip(); z.open(fp, b.length); const pp = LP._malloc(len);
  const v = new Float32Array(cnt * 3), c = new Uint8Array(cnt * 2); let m = 0;
  for (let i = 0; i < cnt; i++) {
    z.getPoint(pp); const h = new DataView(LP.HEAPU8.buffer, pp, len);
    const X = h.getInt32(0, true) * sc[0] + of[0], Y = h.getInt32(4, true) * sc[1] + of[1]; if (X < q[0] || X > q[2] || Y < q[1] || Y > q[3]) continue;
    const [x, zz] = toLocal(...unmerc(X, Y)); if (x < x0 || x > x1 || zz < z0 || zz > z1) continue;
    v[m * 3] = x; v[m * 3 + 1] = h.getInt32(8, true) * sc[2] + of[2]; v[m * 3 + 2] = zz;
    const rb = h.getUint8(14), ret = fmt >= 6 ? rb & 15 : rb & 7, nr = fmt >= 6 ? rb >> 4 : (rb >> 3) & 7;
    c[m * 2] = fmt >= 6 ? h.getUint8(16) : h.getUint8(15) & 31; c[m * 2 + 1] = ret * 16 + nr; m++;
  }
  z.delete(); LP._free(pp); LP._free(fp); out.push([v.subarray(0, m * 3), c.subarray(0, m * 2)]); total += m;
}
const V = new Float32Array(total * 3), C = new Uint8Array(total * 2); let o = 0; for (const [v, c] of out) { V.set(v, o * 3); C.set(c, o * 2); o += v.length / 3; }
fs.mkdirSync(path.join(WORK, 'lidar'), { recursive: true });
fs.writeFileSync(path.join(WORK, 'lidar', name + '.xyz.bin'), Buffer.from(V.buffer)); fs.writeFileSync(path.join(WORK, 'lidar', name + '.cls.bin'), Buffer.from(C.buffer));
const cc = {}; for (let i = 0; i < total; i++) cc[C[i * 2]] = (cc[C[i * 2]] || 0) + 1;
console.log('points', total, 'per m2', (total / ((x1 - x0) * (z1 - z0))).toFixed(1), 'classes', JSON.stringify(cc), ((Date.now() - t0) / 1000).toFixed(1) + 's');
