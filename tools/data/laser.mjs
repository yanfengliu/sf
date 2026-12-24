// The 2023 USGS laser scan (public domain) of a map sheet, straight from the public point store into grids. No raw point is ever written to disk.
//   node tools/heavy.mjs bake --as data --gb 10 -- node --max-old-space-size=12000 tools/data/laser.mjs I3 J4
//   node ... tools/data/laser.mjs --box probe 0 0 260 260        any box, for tests
// data/work/lidar/<name>.*  0.25 m a cell: top.f32 highest return (single points far above the rest are birds and wires), p80.f32 the height below which 80 in 100 returns lie, ground.f32 returns the survey calls ground, multi.u8 share of returns that belong to a pulse with several echoes (leaves), 255 is all,
//                           0.1 m a cell: int.u16 how strongly the ground sends back the infrared light, from all last returns; int1.u16 only from pulses that touched nothing on their way. Nought means no return.
// The names and the shape are those of fetch-lidar.mjs, rasterize-lidar.mjs and lidar-intensity.mjs, which made the first area; the results are the same.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { cached, get, pool, localToLonLat, toLocal, WORK } from './lib.mjs'; import { boxOf } from '../../src/world/sheets.js';
const BASE = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SanFrancisco_1_B23/', R = 6378137, FINE = 0.1, RES = 0.25, OFF = 0xffffffff;
const merc = (lon, lat) => [R * lon * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))], unmerc = (X, Y) => [X / R * 180 / Math.PI, (2 * Math.atan(Math.exp(Y / R)) - Math.PI / 2) * 180 / Math.PI];
if (!isMainThread) {
  const { box: [x0, z0, x1, z1], q } = workerData, LP = await createRequire(import.meta.url)('laz-perf').createLazPerf(), W = Math.round((x1 - x0) / RES), H = Math.round((z1 - z0) / RES), W1 = Math.round((x1 - x0) / FINE), H1 = Math.round((z1 - z0) / FINE);
  parentPort.on('message', async k => { try {
    const b = await get(`${BASE}ept-data/${k}.laz`, { tries: 7, timeout: 90000 }), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), v14 = (b[104] & 63) >= 6, len = dv.getUint16(105, true), n = b[25] >= 4 ? Number(dv.getBigUint64(247, true)) : dv.getUint32(107, true);
    const sc = [131, 139, 147].map(o => dv.getFloat64(o, true)), of = [155, 163, 171].map(o => dv.getFloat64(o, true)), fp = LP._malloc(b.length); LP.HEAPU8.set(b, fp); const z = new LP.LASZip(); z.open(fp, b.length); const pp = LP._malloc(len);
    const cell = new Uint32Array(n), fine = new Uint32Array(n), y = new Float32Array(n), kind = new Uint8Array(n), light = new Uint16Array(n); let m = 0, h = new DataView(LP.HEAPU8.buffer, pp, len);
    for (let i = 0; i < n; i++) {
      z.getPoint(pp); if (h.buffer !== LP.HEAPU8.buffer) h = new DataView(LP.HEAPU8.buffer, pp, len);
      const c = v14 ? h.getUint8(16) : h.getUint8(15) & 31; if (c === 7 || c === 18) continue; // the survey's own word for noise
      const X = h.getInt32(0, true) * sc[0] + of[0], Y = h.getInt32(4, true) * sc[1] + of[1]; if (X < q[0] || X > q[2] || Y < q[1] || Y > q[3]) continue;
      const [x, zz] = toLocal(...unmerc(X, Y)), gx = Math.floor((x - x0) / RES), gz = Math.floor((zz - z0) / RES); if (gx < 0 || gz < 0 || gx >= W || gz >= H) continue;
      const rb = h.getUint8(14), ret = v14 ? rb & 15 : rb & 7, of_ = v14 ? rb >> 4 : (rb >> 3) & 7, fx = Math.floor((x - x0) / FINE), fz = Math.floor((zz - z0) / FINE);
      cell[m] = gz * W + gx; fine[m] = fx < W1 && fz < H1 ? fz * W1 + fx : OFF; y[m] = h.getInt32(8, true) * sc[2] + of[2]; kind[m] = (c === 2 ? 1 : 0) | (of_ > 1 ? 2 : 0) | (ret === of_ ? 4 : 0) | (of_ === 1 ? 8 : 0); light[m] = h.getUint16(12, true); m++;
    }
    z.delete(); LP._free(pp); LP._free(fp); const o = { k, bytes: b.length, cell: cell.slice(0, m), fine: fine.slice(0, m), y: y.slice(0, m), kind: kind.slice(0, m), light: light.slice(0, m) }; parentPort.postMessage(o, [o.cell.buffer, o.fine.buffer, o.y.buffer, o.kind.buffer, o.light.buffer]);
  } catch (e) { parentPort.postMessage({ k, error: e.message }); } });
}
async function tiles(q) {
  const ept = JSON.parse(await cached('lidar/ept.json', () => get(BASE + 'ept.json'))), [bx, by, , BX] = ept.bounds, span = BX - bx, out = new Set(), seen = new Set();
  const hits = k => { const [d, x, y] = k.split('-').map(Number), s = span / 2 ** d; return bx + x * s < q[2] && bx + (x + 1) * s > q[0] && by + y * s < q[3] && by + (y + 1) * s > q[1]; };
  const walk = async k => { if (seen.has(k)) return; seen.add(k); const h = JSON.parse(await cached(`lidar/h/${k}.json`, () => get(`${BASE}ept-hierarchy/${k}.json`))), sub = []; for (const [kk, c] of Object.entries(h)) if (hits(kk)) { if (c === -1) sub.push(kk); else if (c > 0) out.add(kk); } await pool(sub, 8, walk); };
  await walk('0-0-0-0'); return [...out];
}
// Holes are filled from coarser and coarser averages of what lies around them.
function fill(a, W, H) {
  const lv = [{ w: W, h: H, v: a }], wt = [Float32Array.from(a, v => v < -1e8 ? 0 : 1)];
  while (lv.at(-1).w > 1 || lv.at(-1).h > 1) { const p = lv.at(-1), pw = wt.at(-1), w = Math.max(1, p.w + 1 >> 1), h = Math.max(1, p.h + 1 >> 1), v = new Float32Array(w * h), ww = new Float32Array(w * h); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x, o = (y >> 1) * w + (x >> 1); if (pw[i] > 0) { v[o] += p.v[i] * pw[i]; ww[o] += pw[i]; } } for (let i = 0; i < v.length; i++) { if (ww[i]) v[i] /= ww[i]; ww[i] = Math.min(1, ww[i]); } lv.push({ w, h, v }); wt.push(ww); }
  for (let l = lv.length - 2; l >= 0; l--) { const p = lv[l], c = lv[l + 1]; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x; if (wt[l][i] > 0) continue; const fx = Math.max(0, Math.min(c.w - 1, x / 2 - 0.25)), fy = Math.max(0, Math.min(c.h - 1, y / 2 - 0.25)), xa = Math.floor(fx), ya = Math.floor(fy), xb = Math.min(c.w - 1, xa + 1), yb = Math.min(c.h - 1, ya + 1), tx = fx - xa, ty = fy - ya; p.v[i] = (c.v[ya * c.w + xa] * (1 - tx) + c.v[ya * c.w + xb] * tx) * (1 - ty) + (c.v[yb * c.w + xa] * (1 - tx) + c.v[yb * c.w + xb] * tx) * ty; } }
  return a;
}
export async function laser(name, box, { workers = 12, log = console.log } = {}) {
  const t0 = Date.now(), [x0, z0, x1, z1] = box, cs = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => merc(...localToLonLat(x, z))), q = [Math.min(...cs.map(c => c[0])) - 1, Math.min(...cs.map(c => c[1])) - 1, Math.max(...cs.map(c => c[0])) + 1, Math.max(...cs.map(c => c[1])) + 1];
  const list = await tiles(q), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s', parts = []; let n = 0, bytes = 0, next = 0; log(name, list.length, 'tiles', secs());
  await Promise.all(Array.from({ length: Math.min(workers, list.length) }, () => new Promise((ok, bad) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { box, q } }), more = () => { if (next < list.length) w.postMessage(list[next++]); else { w.terminate(); ok(); } }; w.on('error', bad); w.on('message', m => { if (m.error) { w.terminate(); bad(new Error(`${m.k}: ${m.error}`)); return; } parts.push(m); n += m.y.length; bytes += m.bytes; if (parts.length % 200 === 0) log(' ', parts.length, 'tiles', (n / 1e6).toFixed(1), 'million points', (bytes / 1e6).toFixed(0), 'MB', secs()); more(); }); more(); })));
  const W = Math.round((x1 - x0) / RES), H = Math.round((z1 - z0) / RES), N = W * H, cnt = new Uint32Array(N + 1), multi = new Uint16Array(N), gs = new Float64Array(N), gc = new Uint16Array(N);
  for (const p of parts) for (let i = 0; i < p.y.length; i++) { const k = p.cell[i], f = p.kind[i]; cnt[k + 1]++; if (f & 1) { gs[k] += p.y[i]; gc[k]++; } if (f & 2) multi[k]++; }
  for (let k = 0; k < N; k++) cnt[k + 1] += cnt[k]; const ys = new Float32Array(n), cur = cnt.slice(0, N); for (const p of parts) for (let i = 0; i < p.y.length; i++) ys[cur[p.cell[i]]++] = p.y[i];
  const top = new Float32Array(N).fill(-1e9), p80 = new Float32Array(N).fill(-1e9), ground = new Float32Array(N).fill(-1e9), many = new Uint8Array(N); let empty = 0;
  for (let k = 0; k < N; k++) { const a = cnt[k], b = cnt[k + 1], c = b - a; if (!c) { empty++; continue; } if (c > 60) ys.subarray(a, b).sort(); else for (let i = a + 1; i < b; i++) { const v = ys[i]; let j = i - 1; while (j >= a && ys[j] > v) { ys[j + 1] = ys[j]; j--; } ys[j + 1] = v; } top[k] = c > 6 && ys[b - 1] - ys[b - 2] > 2.5 ? ys[b - 2] : ys[b - 1]; p80[k] = ys[a + Math.floor((c - 1) * 0.8)]; many[k] = Math.round(255 * multi[k] / c); if (gc[k]) ground[k] = gs[k] / gc[k]; }
  log(name, (n / 1e6).toFixed(1), 'million points,', (n / ((x1 - x0) * (z1 - z0))).toFixed(0), 'on a square metre, cells without any', (empty / N).toFixed(3), secs()); fill(ground, W, H); fill(top, W, H); fill(p80, W, H);
  const W1 = Math.round((x1 - x0) / FINE), H1 = Math.round((z1 - z0) / FINE), mean = pick => { const s = new Float32Array(W1 * H1), c = new Uint16Array(W1 * H1), o = new Uint16Array(W1 * H1); for (const p of parts) for (let i = 0; i < p.y.length; i++) if ((p.kind[i] & pick) === pick && p.fine[i] !== OFF && Math.abs(p.y[i] - ground[p.cell[i]]) <= 0.22) { s[p.fine[i]] += p.light[i]; c[p.fine[i]]++; } for (let i = 0; i < o.length; i++) if (c[i]) o[i] = Math.min(65535, Math.max(1, Math.round(s[i] / c[i]))); return o; };
  const dir = path.join(WORK, 'lidar'), save = (s, a) => { const f = path.join(dir, `${name}.${s}`); fs.writeFileSync(f + '.new', Buffer.from(a.buffer, a.byteOffset, a.byteLength)); fs.renameSync(f + '.new', f); }; fs.mkdirSync(dir, { recursive: true });
  save('top.f32', top); save('p80.f32', p80); save('ground.f32', ground); save('multi.u8', many); save('int.u16', mean(4)); save('int1.u16', mean(12)); const about = { x0, z0, x1, z1, res: RES, W, H, points: n, perM2: +(n / ((x1 - x0) * (z1 - z0))).toFixed(1), empty: +(empty / N).toFixed(4), fine: { res: FINE, W: W1, H: H1 }, day: new Date().toISOString().slice(0, 10) }; fs.writeFileSync(path.join(dir, name + '.grid.json'), JSON.stringify(about)); log(name, 'written', secs()); return about;
}
if (isMainThread && path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) { const a = process.argv.slice(2); if (a[0] === '--box') await laser(a[1], a.slice(2, 6).map(Number)); else for (const s of a) await laser(s, boxOf(s)); }
