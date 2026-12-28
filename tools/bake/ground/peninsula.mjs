// Surveyed heights beyond the last detailed street. The elevation tiles
// continue another 540 m into the surrounding landscape. Blend back to
// the regional survey over the final 160 m, including at the coast.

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

export { southernPhoto } from './cover.mjs';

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
