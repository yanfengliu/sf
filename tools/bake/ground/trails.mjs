// Is a footpath whose surface nobody wrote into the map a trail of bare earth? It is when wild ground lies on both sides of it and the aerial picture shows it in a warm colour: along paths known to be asphalt or concrete red is never more than 1.1 percent of the brightness above blue, along dirt nearly always more than 1.5 (compared on 18 sheets, tools/data set roads).
//   const earthen = await trails(sheet);  earthen(line, width) -> true: trodden earth;  earthen.wild(line, width) -> true: wild ground on both sides, where steps are boxes of timber
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { unpack } from '../pack.mjs'; import { boxOf } from '../../../src/world/sheets.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), SOFT = 170, SPOT = 0.65, ACROSS = 1600, WARM = 1.5;
export async function trails(S) {
  // The map of yards of the last bake says where the ground is wild; that hardly ever changes.
  const pic = path.join(ROOT, `data/work/raster/naip_${S}.png`), yard = path.join(ROOT, 'public/world/sheets', S, 'yard.bin'), none = () => false; if (!fs.existsSync(pic) || !fs.existsSync(yard)) return Object.assign(() => false, { wild: none });
  const { data: A, info } = await sharp(pic).removeAlpha().raw().toBuffer({ resolveWithObject: true }), [x0, z0, x1] = boxOf(S), R = info.width / (x1 - x0), D = (await unpack(fs.readFileSync(yard)))[0].data, id = D.id.array, soft = D.soft.array;
  const colour = (x, z) => { const i = Math.floor((x - 0.57 - x0) * R), j = Math.floor((z - z0) * R); return i < 0 || j < 0 || i >= info.width || j >= info.height ? null : (j * info.width + i) * info.channels; };
  const wild = (x, z) => { const i = Math.floor((x - x0) / SPOT), j = Math.floor((z - z0) / SPOT), k = i < 0 || i >= ACROSS || j < 0 ? 0 : id[j * ACROSS + i]; return k >= SOFT && k < 255 && soft[(k - SOFT) * 6 + 4] === 1; };
  const look = (line, width = 1.8) => {
    let n = 0, both = 0, r = 0, b = 0, all = 0; const side = width / 2 + 1.1;
    for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, l = Math.hypot(dx, dz); if (l < 0.01) continue; const m = Math.max(1, Math.round(l / 2)); for (let q = 0; q < m; q++) { const x = ax + dx * (q + 0.5) / m, z = az + dz * (q + 0.5) / m, o = colour(x, z); if (o === null) continue; n++; if (wild(x - dz / l * side, z + dx / l * side) && wild(x + dz / l * side, z - dx / l * side)) both++; const s = A[o] + A[o + 1] + A[o + 2]; if (s > 240) { r += A[o]; b += A[o + 2]; all += s; } } } // not in the shade of trees
    return { wild: n > 1 && both > n * 0.6, warm: n > 3 && all > 0 && (r - b) / all * 300 > WARM }; };
  return Object.assign((l, w) => { const o = look(l, w); return o.wild && o.warm; }, { wild: (l, w) => look(l, w).wild });
}
