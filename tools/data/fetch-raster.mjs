// USGS terrain (3DEP) and aerial imagery (NAIP), both public domain, resampled onto local-frame grids.
import path from 'node:path'; import fs from 'node:fs'; import sharp from 'sharp';
import { cached, get, pool, ORIGIN, RAW, WORK } from './lib.mjs';
import { boxOf } from '../../src/world/sheets.js';
const DEM = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage';
const NAIP = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage';
// name: [x0, z0, x1, z1, metresPerPixel, tilePixels]
const jobs = {
  dem_hero: [DEM, -420, -900, 620, 420, 1, 1400], dem_city: [DEM, -9600, -3600, 5760, 11760, 7.5, 1024], dem_bay: [DEM, -32000, -32000, 32000, 28000, 40, 500], dem_alcatraz: [DEM, -700, -3200, 200, -2400, 1, 1400],
  dem_angel: [DEM, -7200, -12000, 2400, -3600, 6, 1400], dem_ybi: [DEM, 4200, -4200, 8400, 600, 6, 1400], // Angel Island, Tiburon and Sausalito; Treasure Island and Yerba Buena
  naip_hero: [NAIP, -420, -900, 620, 420, 0.3, 2000], naip_near: [NAIP, -1536, -2048, 1536, 1024, 0.75, 1024], naip_city: [NAIP, -9600, -3600, 5760, 11760, 1.875, 2048], naip_bay: [NAIP, -32000, -32000, 32000, 28000, 16, 2048], naip_alcatraz: [NAIP, -700, -3200, 200, -2400, 0.3, 3000],
  dem_gate: [DEM, -7600, -5000, -4000, -200, 2, 1200], naip_gate: [NAIP, -7600, -5000, -4000, -200, 1, 1800], nir_gate: [NAIP, -7600, -5000, -4000, -200, 1, 1800, '3,0,1'], // both ends of the Golden Gate Bridge, whose cliffs one sees from near
  naip_angel: [NAIP, -7200, -12000, 2400, -3600, 2, 2000], naip_ybi: [NAIP, 4200, -4200, 8400, 600, 2, 2100],
  // Near-infrared, red, green: leaves are bright in the infrared, shadow and asphalt are not. Tells plants from everything else.
  nir_hero: [NAIP, -420, -900, 620, 420, 0.3, 2000, '3,0,1'],
  nir_near: [NAIP, -1536, -2048, 1536, 1024, 0.75, 1024, '3,0,1'], nir_city: [NAIP, -9600, -3600, 5760, 11760, 1.875, 1024, '3,0,1'], nir_angel: [NAIP, -7200, -12000, 2400, -3600, 4, 1050, '3,0,1'],
};
// Tiles that are entirely nodata (open sea) arrive as sparse TIFFs with zero-length blocks, which libvips rejects. This reads just what the service sends.
function floatTiff(b) {
  const u16 = o => b.readUInt16LE(o), u32 = o => b.readUInt32LE(o), ifd = u32(4), n = u16(ifd), tag = {};
  for (let i = 0; i < n; i++) { const o = ifd + 2 + i * 12, t = u16(o + 2), c = u32(o + 4), sz = t === 3 ? 2 : 4, at = c * sz <= 4 ? o + 8 : u32(o + 8); if (t === 3 || t === 4) tag[u16(o)] = Array.from({ length: c }, (_, k) => (sz === 2 ? u16(at + k * 2) : u32(at + k * 4))); }
  const W = tag[256][0], H = tag[257][0], out = new Float32Array(W * H); if ((tag[259]?.[0] ?? 1) !== 1 || tag[258][0] !== 32) throw new Error('unexpected TIFF layout');
  const tiled = !!tag[324], tw = tiled ? tag[322][0] : W, th = tiled ? tag[323][0] : (tag[278]?.[0] ?? H), off = tag[324] || tag[273], len = tag[325] || tag[279], across = Math.ceil(W / tw);
  off.forEach((o, k) => { if (!len[k]) return; const x0 = (k % across) * tw, y0 = Math.floor(k / across) * th; for (let y = 0; y < th && y0 + y < H; y++) for (let x = 0; x < tw && x0 + x < W; x++) { const v = b.readFloatLE(o + (y * tw + x) * 4); out[(y0 + y) * W + x0 + x] = v > -1e4 && v < 1e5 ? v : 0; } });
  return { data: Buffer.from(out.buffer), info: { width: W, height: H, channels: 1 } };
}
const only = process.argv.slice(2);
// One sheet of the map (src/world/sheets.js): dem_K3 is its terrain, a metre a pixel and ten metres beyond its edges; naip_K3 and nir_K3 the pictures from above.
for (const n of only) { const m = /^(dem|naip|nir)_([A-O]\d+)$/.exec(n); if (!m || jobs[n]) continue; const [x0, z0, x1, z1] = boxOf(m[2]), M = 10; jobs[n] = m[1] === 'dem' ? [DEM, x0 - M, z0 - M, x1 + M, z1 + M, 1, 1400] : [NAIP, x0, z0, x1, z1, 0.4, 1650, m[1] === 'nir' ? '3,0,1' : '0,1,2']; }
fs.mkdirSync(path.join(WORK, 'raster'), { recursive: true });
// The service drops connections under load: one layer at a time, three requests in flight, patient retries.
for (const [k, [svc, x0, z0, x1, z1, res, tp, bands = '0,1,2']] of Object.entries(jobs).filter(([k]) => !only.length || only.includes(k))) {
  const t0 = Date.now(), W = Math.round((x1 - x0) / res), H = Math.round((z1 - z0) / res), isDem = svc === DEM, tiles = [];
  for (let y = 0; y < H; y += tp) for (let x = 0; x < W; x += tp) tiles.push([x, y, Math.min(tp, W - x), Math.min(tp, H - y)]);
  const out = isDem ? new Float32Array(W * H) : Buffer.alloc(W * H * 3);
  try {
    await pool(tiles, 3, async ([x, y, w, h]) => {
      const ask = async (x, y, w, h, tries) => {
        const e0 = ORIGIN[0] + x0 + x * res, e1 = e0 + w * res, n1 = ORIGIN[1] - (z0 + y * res), n0 = n1 - h * res;
        const q = new URLSearchParams({ bbox: [e0, n0, e1, n1].join(), bboxSR: 26910, imageSR: 26910, size: w + ',' + h, format: isDem ? 'tiff' : 'jpg', interpolation: 'RSP_BilinearInterpolation', f: 'json', ...(isDem ? { pixelType: 'F32' } : { compressionQuality: 95, bandIds: bands }) });
        const j = await get(svc + '?' + q, { type: 'json', timeout: 110000, tries }); if (!j.href) throw new Error(JSON.stringify(j).slice(0, 160)); return get(j.href, { timeout: 90000 });
      };
      // Some places fail again and again at full size; four quarters usually get through.
      const quarters = async () => { const a = w >> 1, b = h >> 1, parts = []; for (const [dx, dy, pw, ph] of [[0, 0, a, b], [a, 0, w - a, b], [0, b, a, h - b], [a, b, w - a, h - b]]) parts.push({ input: Buffer.from(await ask(x + dx, y + dy, pw, ph, 6)), left: dx, top: dy }); return sharp({ create: { width: w, height: h, channels: 3, background: '#000' } }).composite(parts).jpeg({ quality: 97 }).toBuffer(); };
      const rel = `raster/${k}/${x}_${y}.${isDem ? 'tif' : 'jpg'}`, decode = b => (isDem && b.readUInt16LE(0) === 0x4949 ? sharp(b).raw({ depth: 'float' }).toBuffer({ resolveWithObject: true }).catch(() => floatTiff(b)) : sharp(b, { limitInputPixels: false }).removeAlpha().raw({ depth: isDem ? 'float' : 'uchar' }).toBuffer({ resolveWithObject: true }));
      let s; for (let t = 0; !s; t++) {
        try { s = await decode(await cached(rel, async () => { try { return await ask(x, y, w, h, isDem ? 6 : 2); } catch (e) { if (isDem || w < 800) throw e; return quarters(); } })); if (s.info.width !== w || s.info.height !== h) { const got = `${s.info.width}x${s.info.height}`; s = null; throw new Error(`${rel} is ${got}, expected ${w}x${h}`); } } // a cached tile from an earlier tile size would be copied in sheared
        catch (e) { fs.rmSync(path.join(RAW, rel), { force: true }); if (t > 4) throw e; await new Promise(r => setTimeout(r, 3000 * (t + 1))); } // truncated responses happen
      }
      const c = s.info.channels, src = isDem ? new Float32Array(s.data.buffer, s.data.byteOffset, s.data.length / 4) : s.data;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = (y + j) * W + x + i, q = (j * w + i) * c; if (isDem) out[d] = src[q]; else { out[d * 3] = src[q]; out[d * 3 + 1] = src[q + 1]; out[d * 3 + 2] = src[q + 2]; } }
    });
    if (isDem) { fs.writeFileSync(path.join(WORK, 'raster', k + '.f32'), Buffer.from(out.buffer)); let mn = 1e9, mx = -1e9; for (const v of out) if (v > -1e4 && v < 1e5) { mn = Math.min(mn, v); mx = Math.max(mx, v); } console.log(k, W, H, 'min', mn.toFixed(1), 'max', mx.toFixed(1), ((Date.now() - t0) / 1000 | 0) + 's'); }
    else { await sharp(out, { raw: { width: W, height: H, channels: 3 }, limitInputPixels: false }).png({ compressionLevel: 3 }).toFile(path.join(WORK, 'raster', k + '.png')); console.log(k, W, H, ((Date.now() - t0) / 1000 | 0) + 's'); }
    fs.writeFileSync(path.join(WORK, 'raster', k + '.json'), JSON.stringify({ x0, z0, x1, z1, res, W, H }));
  } catch (e) { console.log(k, 'ERR', e.message.slice(0, 90)); }
}
