// The last 540 m in the southern sheets have the same aerial survey as
// the streets. Keep those colours and the measured lots for the regional
// mesh. The distant view needs the road widths but no individual kerbs.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { WORK } from '../../data/lib.mjs';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { clamp } from '../lib.mjs';
import { HAND, halfOf } from './lines.mjs';
import { CITY_SOUTH } from '../../../src/world/ground/facts.js';
import { W, H, SOFT, TONE } from '../../../src/world/ground/yards.js';

const width = 8000, height = 416, across = width / 10, dx = 10400 / width, dz = 540 / height;
const linear = i => i < 11 ? i / (255 * 12.92) : ((i / 255 + 0.055) / 1.055) ** 2.4;
const byte = v => Math.round(255 * (1.055 * clamp(v, 0.007, 0.65) ** (1 / 2.4) - 0.055));
const levels = Float32Array.from({ length: 256 }, (_, i) => linear(i));

// At a junction, pavement outranks a sidewalk even when the latter was
// drawn in another pass. Do not draw a path through a building or a tunnel.
function roads() {
  const mask = new Float32Array(width * height);
  const file = path.join(WORK, 'osm/peninsula.json');
  if (!fs.existsSync(file)) throw Error('Run tools/data/osm.mjs peninsula before baking the bay');
  const { ways } = JSON.parse(fs.readFileSync(file));
  for (const { t, p } of ways) {
    if (!/^(residential|living_street|tertiary|secondary|primary|unclassified|trunk|motorway|service)(_link)?$/.test(t.highway)
      || t.tunnel === 'yes' || Number(t.layer) < 0 || t.service === 'driveway' || t.service === 'parking_aisle') continue;
    const express = /motorway|trunk/.test(t.highway), service = t.highway === 'service';
    const wide = parseFloat(t.width);
    const half = Number.isFinite(wide) && wide > 2 && wide < 32 && !/ft|'/.test(t.width) ? wide / 2
      : service ? 2.3 : express ? 1.81 * (parseInt(t.lanes, 10) || (t.highway.endsWith('_link') ? 1 : 3)) + 0.9 : halfOf(t);
    const extra = !express && !service && t.sidewalk !== 'no' ? 1.65 : 0;
    for (let j = 1; j < p.length; j++) {
      const ax = p[j - 1][0] + HAND[0] + 7700, az = p[j - 1][1] + HAND[1] - CITY_SOUTH;
      const u = p[j][0] - p[j - 1][0], v = p[j][1] - p[j - 1][1], l2 = u * u + v * v;
      if (l2 < 0.001) continue;
      const m = half + extra + 1;
      const x0 = Math.max(0, Math.floor((ax + Math.min(0, u) - m) / dx));
      const x1 = Math.min(width - 1, Math.floor((ax + Math.max(0, u) + m) / dx));
      const z0 = Math.max(0, Math.floor((az + Math.min(0, v) - m) / dz));
      const z1 = Math.min(height - 1, Math.floor((az + Math.max(0, v) + m) / dz));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const X = dx * (x + 0.5) - ax, Z = dz * (z + 0.5) - az;
        const t = clamp((X * u + Z * v) / l2, 0, 1);
        const d = Math.hypot(X - t * u, Z - t * v) - half, k = z * width + x;
        if (d < 0.65) mask[k] = Math.max(mask[k], clamp(0.5 - d / 1.3, 0, 1));
        else if (mask[k] === 0 && d < extra + 0.65) mask[k] = -Math.min(1, 0.5 + (extra - d) / 1.3);
      }
    }
  }
  return mask;
}

export async function southernPhoto() {
  const road = roads(), pixels = Buffer.alloc(width * height * 3);
  const sheets = process.env.SF_SHEETS || path.join(OUT, 'sheets');
  for (let n = 0; n < 10; n++) {
    const name = 'CDEFGHIJKL'[n] + '12', file = path.join(WORK, 'raster', 'naip_' + name);
    const { x0, z0, res, W: w, H: h } = JSON.parse(fs.readFileSync(file + '.json'));
    const top = Math.round((CITY_SOUTH - z0) / res);
    if (x0 !== -7700 + 1040 * n || w * res !== 1040 || z0 + res * h !== 12300) throw Error('Check southern aerial alignment at ' + name);
    const photo = await sharp(file + '.png').extract({ left: 0, top, width: w, height: h - top })
      .removeAlpha().resize(across, height, { fit: 'fill' }).raw().toBuffer();
    if (photo.length !== across * height * 3) throw Error('Expected RGB at ' + name);
    // The yard map has already distinguished vegetation from paving using
    // the infrared survey. Use the same palette on the other side of the join.
    const [{ data: yard }] = await unpack(fs.readFileSync(path.join(sheets, name, 'yard.bin')));
    const { id, hard, soft, tone } = yard;
    for (let j = 0; j < height; j++) {
      const row = Math.min(H - 1, Math.floor(H * (CITY_SOUTH + (j + 0.5) * dz - z0) / (h * res)));
      for (let i = 0; i < across; i++) {
        const o = j * width + n * across + i, a = (j * across + i) * 3;
        const col = Math.floor(W * (i + 0.5) / across), k = id.array[row * W + col];
        const table = k < SOFT ? hard.array : soft.array, l = 6 * (k - (k < SOFT ? 1 : SOFT));
        const scale = 2 ** ((tone.array[(row >> 2) * (W >> 2) + (col >> 2)] - 128) / TONE);
        const kind = k ? table[l] : -1, cover = kind === 13 || kind === 11 ? 0.95 : k ? 0.72 : 0;
        // The tops of the blades and soil between them are shaded in
        // the street shader. At this scale keep their average reflectance.
        const shade = kind === 15 ? 0.66 : kind === 11 ? 0.73 : kind === 9 || kind === 10 ? 0.83 : 1;
        const r = road[o], sunlight = clamp((photo[a + 1] - 120) / 120, -0.7, 0.8);
        for (let c = 0; c < 3; c++) {
          // Remove the aerial survey's colour cast and lift its hard shadows.
          const sky = c === 0 ? 0.034 : c === 1 ? 0.041 : 0.059;
          const raw = Math.max(0.012, (levels[photo[a + c]] - sky) * 0.60);
          const land = cover ? (raw * (1 - cover) + cover * levels[table[l + 1 + c]] * scale) * shade : raw;
          const paving = (r > 0 ? 0.105 + c * 0.003 : 0.305 - c * 0.011) * (1 + sunlight * 0.47);
          const mix = Math.abs(r) * (r > 0 ? 0.84 : 0.58);
          pixels[o * 3 + c] = byte(land + (paving - land) * mix);
        }
      }
    }
  }
  const avif = await sharp(pixels, { raw: { width, height, channels: 3 } }).avif({ quality: 56, effort: 4 }).toBuffer();
  return { name: 'edge', data: { avif: new Uint8Array(avif) } };
}
