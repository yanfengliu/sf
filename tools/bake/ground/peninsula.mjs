// Surveyed heights beyond the last detailed street. The elevation tiles
// continue another 540 m into the surrounding landscape. Blend back to
// the regional survey over the final 160 m, including at the coast.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { WORK } from '../../data/lib.mjs';
import { grid } from '../../build/geo.mjs';
import { sheetAt } from '../../../src/world/sheets.js';
import { clamp, inPoly } from '../lib.mjs';
import { CITY, BED, height as regional } from '../far.mjs';
import { houseSections } from './sections.mjs';
import { centre } from '../../../src/world/town/record.js';

const tiles = new Map(), edge = CITY[3], left = -7690, right = 2690;
export const fineSouth = (x, z) => z >= edge - 80 && z < 12300 && x > left && x < right;

export function height(x, z) {
  const coarse = regional(x, z);
  if (!fineSouth(x, z)) return coarse;
  const name = sheetAt(x, z);
  if (!tiles.has(name)) tiles.set(name, grid('dem_' + name));
  const g = tiles.get(name), y = g.at(x, z);
  if (!g.has(x, z) || !Number.isFinite(y)) throw new Error('Missing southern heights at ' + [x, z]);
  const t = clamp(Math.min(x - left, right - x, 12300 - z) / 160, 0, 1);
  return coarse + (Math.max(y, BED) - coarse) * t * t * (3 - 2 * t);
}

// The city's aerial image stops at z=11760. Keep the last 540 m of the
// same NAIP sheets on the regional mesh. Two metres per pixel instead
// of sixteen lets a running track or a road keep its width at the join.
export async function southernPhoto() {
  const dir = path.join(WORK, 'raster'), parts = [], width = 5200, height = 270;
  for (const c of 'CDEFGHIJKL') {
    const p = path.join(dir, 'naip_' + c + '12');
    const { x0, z0, res, W, H } = JSON.parse(fs.readFileSync(p + '.json'));
    const left = (x0 + 7700) / 2, top = Math.round((edge - z0) / res);
    if (left !== parts.length * 520 || W * res !== 1040 || z0 + res * H !== 12300) throw Error('Check southern aerial alignment at ' + c);
    const input = await sharp(p + '.png').extract({ left: 0, top, width: W, height: H - top })
      .removeAlpha().resize(520, height, { fit: 'fill' }).raw().toBuffer();
    parts.push({ left, top: 0, input, raw: { width: 520, height, channels: 3 } });
  }
  const pixels = await sharp({ create: { width, height, channels: 3, background: '#000' } })
    .composite(parts).removeAlpha().raw().toBuffer();
  if (pixels.length !== width * height * 3) throw Error('Expected RGB');
  // As on the islands, calibrate the whole strip together so that tile
  // boundaries fall away. Leave the bottom of deep shadows above black.
  const hist = Array.from({ length: 3 }, () => new Uint32Array(256));
  for (let i = 0; i < pixels.length; i += 3) if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 24) for (let k = 0; k < 3; k++) hist[k][pixels[i + k]]++;
  const curve = hist.map(a => {
    const n = a.reduce((v, w) => v + w, 0), linear = i => ((i / 255 + 0.055) / 1.055) ** 2.4;
    const level = q => { let t = n * q; for (let i = 0; i < 256; i++) if ((t -= a[i]) <= 0) return linear(i); };
    const dark = level(0.004) * 0.91, gain = 0.70 / (level(0.9975) - dark);
    return Float32Array.from(a, (_, i) => clamp((linear(i) - dark) * gain, 0.008, 0.82));
  });
  for (let i = 0; i < pixels.length; i += 3) {
    const r = curve[0][pixels[i]], g = curve[1][pixels[i + 1]], b = curve[2][pixels[i + 2]];
    const l = r * 0.213 + g * 0.715 + b * 0.072, sat = b > r || Math.min(r, b) > g * 1.07 ? 0.34 : 0.86;
    for (let k = 0; k < 3; k++) {
      const v = l + (curve[k][pixels[i + k]] - l) * sat;
      pixels[i + k] = Math.round(255 * (1.055 * v ** (1 / 2.4) - 0.055));
    }
  }
  const avif = await sharp(pixels, { raw: { width, height, channels: 3 } }).avif({ quality: 49, effort: 4 }).toBuffer();
  return { name: 'edge', data: { avif: new Uint8Array(avif) } };
}

export async function southernEdge() {
  // A footprint that straddles the edge can be in both sets of
  // outlines. Compare the actual plans of the last rows on both sides.
  const last = [];
  for await (const { table: T, south } of houseSections()) {
    if (!south) continue;
    for (let i = 0; i < T.n; i++) {
      const [x, z] = centre(T, i);
      if (z < edge - 220) continue;
      const ring = [];
      for (let s = T.start[i]; s < T.start[i + 1]; s++) ring.push([x + T.p[s * 2] / 50, z + T.p[s * 2 + 1] / 50]);
      last.push({ x, z, ring });
    }
  }
  return (x, z, ring) => z < edge + 200 && last.some(h => Math.hypot(h.x - x, h.z - z) < 220 &&
    (inPoly(h.ring, x, z) || inPoly(ring, h.x, h.z)));
}
