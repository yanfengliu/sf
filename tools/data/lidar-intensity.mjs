// How strongly the ground reflects the lidar's infrared light, 0.1 m per pixel: paint, rails and patches show up in the survey's own frame.
// hero.int.u16 holds all last returns (paint under trees too), hero.int1.u16 only pulses that hit nothing on the way (true surface tone).
// Usage: node --max-old-space-size=8000 tools/data/lidar-intensity.mjs   (tiles come from fetch-lidar.mjs)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { toLocal, WORK, RAW } from './lib.mjs';
const { createLazPerf } = createRequire(import.meta.url)('laz-perf'), [x0, z0, x1, z1] = [-230, -360, 360, 200], RES = 0.1, W = Math.round((x1 - x0) / RES), H = Math.round((z1 - z0) / RES);
const R = 6378137, unmerc = (X, Y) => [X / R * 180 / Math.PI, (2 * Math.atan(Math.exp(Y / R)) - Math.PI / 2) * 180 / Math.PI], G = new Float32Array(fs.readFileSync(path.join(WORK, 'lidar', 'hero.ground.f32')).buffer.slice(0)), GW = 2360, GH = G.length / GW;
const sum = new Float32Array(W * H), cnt = new Uint16Array(W * H), sum1 = new Float32Array(W * H), cnt1 = new Uint16Array(W * H), LP = await createLazPerf(), dir = path.join(RAW, 'lidar', 't'), t0 = Date.now(); let n = 0;
for (const f of fs.readdirSync(dir)) {
  const b = fs.readFileSync(path.join(dir, f)), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), len = dv.getUint16(105, true), v14 = (b[104] & 63) >= 6, total = b[25] >= 4 ? Number(dv.getBigUint64(247, true)) : dv.getUint32(107, true);
  const sc = [131, 139, 147].map(o => dv.getFloat64(o, true)), of = [155, 163, 171].map(o => dv.getFloat64(o, true)), fp = LP._malloc(b.length); LP.HEAPU8.set(b, fp); const z = new LP.LASZip(); z.open(fp, b.length); const pp = LP._malloc(len);
  for (let i = 0; i < total; i++) {
    z.getPoint(pp); const h = new DataView(LP.HEAPU8.buffer, pp, len), rb = h.getUint8(14); if (v14 ? (rb & 15) !== rb >> 4 : (rb & 7) !== ((rb >> 3) & 7)) continue; // last returns only
    const [x, zz] = toLocal(...unmerc(h.getInt32(0, true) * sc[0] + of[0], h.getInt32(4, true) * sc[1] + of[1])); if (x < x0 || x >= x1 || zz < z0 || zz >= z1) continue;
    const y = h.getInt32(8, true) * sc[2] + of[2], g = G[Math.min(GH - 1, Math.floor((zz - z0) * 4)) * GW + Math.min(GW - 1, Math.floor((x - x0) * 4))]; if (Math.abs(y - g) > 0.22) continue;
    const o = Math.floor((zz - z0) / RES) * W + Math.floor((x - x0) / RES); const q = h.getUint16(12, true); sum[o] += q; cnt[o]++; n++; if ((v14 ? rb >> 4 : (rb >> 3) & 7) === 1) { sum1[o] += q; cnt1[o]++; } // whole pulses only: leaves above steal part of the others
  }
  z.delete(); LP._free(pp); LP._free(fp);
}
const mean = (s, c) => { const o = new Uint16Array(W * H); for (let i = 0; i < W * H; i++) o[i] = c[i] ? Math.min(65535, Math.max(1, Math.round(s[i] / c[i]))) : 0; return o; }, save = (n, a) => fs.writeFileSync(path.join(WORK, 'lidar', n), Buffer.from(a.buffer));
const out = mean(sum, cnt), one = mean(sum1, cnt1); save('hero.int.u16', out); save('hero.int1.u16', one);
for (const [k, a] of [['last returns', out], ['whole pulses', one]]) { const v = a.filter(q => q).sort(); console.log(k, 'cells filled', (v.length / (W * H)).toFixed(3), 'levels', [0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map(q => v[Math.floor(v.length * q)]).join(' ')); } console.log('ground points', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
